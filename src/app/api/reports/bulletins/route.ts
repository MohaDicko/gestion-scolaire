import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { resolveSubjectLabel, isNonAcademicSubjectLabel, getModuleDedupeKey } from '@/lib/subjectLabels';
import { getGradingPolicyBySchoolType, computeSubjectAverage, computeMention } from '@/lib/gradingPolicy';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.tenantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(request.url);
  const studentId = url.searchParams.get('studentId');
  const academicYearId = url.searchParams.get('academicYearId');
  const trimestre = parseInt(url.searchParams.get('trimestre') || '1');

  if (!studentId || !academicYearId) {
    return NextResponse.json({ error: 'studentId et academicYearId requis' }, { status: 400 });
  }

  const [student, enrollment, school] = await Promise.all([
    prisma.student.findFirst({
      where: { id: studentId, tenantId: session.tenantId },
      include: { campus: { select: { name: true } } },
    }),
    prisma.enrollment.findFirst({
      where: { studentId, academicYearId, classroom: { tenantId: session.tenantId } },
      include: { classroom: { select: { name: true, level: true, id: true } }, academicYear: { select: { name: true } } },
    }),
    prisma.school.findUnique({ where: { id: session.tenantId } }),
  ]);

  if (enrollment) {
    // Add classroomId check to satisfy TypeScript if needed
    (enrollment as any).classroomId = enrollment.classroom.id;
  }

  if (!student) return NextResponse.json({ error: 'Élève non trouvé' }, { status: 404 });

  const timetableSubjects = enrollment
    ? await prisma.timetable.findMany({
        where: { classroomId: enrollment.classroom.id, tenantId: session.tenantId },
        select: { subjectId: true },
        distinct: ['subjectId'],
      })
    : [];
  const timetableSubjectIds = timetableSubjects.map((entry) => entry.subjectId);
  const [timetableSubjectsData, grades, officialSubjects, employees] = await Promise.all([
    timetableSubjectIds.length > 0
      ? prisma.subject.findMany({
          where: { id: { in: timetableSubjectIds }, tenantId: session.tenantId },
          orderBy: { name: 'asc' },
        })
      : Promise.resolve([]),
    prisma.grade.findMany({
      where: { studentId, academicYearId, trimestre },
      include: { subject: true },
    }),
    prisma.subject.findMany({
      where: {
        tenantId: session.tenantId,
        AND: [
          { code: { not: { startsWith: 'SUB-' } } },
          { code: { not: { startsWith: 'SUBJ-' } } },
        ],
      },
      select: { name: true, code: true },
    }),
    prisma.employee.findMany({
      where: { tenantId: session.tenantId },
      select: { firstName: true, lastName: true },
    }),
  ]);

  // Politique pédagogique de l'école (Lycée /20, CFPPAS Agro /100, Santé LMD /20, Fondamental /20)
  const policy = getGradingPolicyBySchoolType(school?.type, school?.gradingScale);
  const scale = policy.defaultScale;

  // Regrouper et dédupliquer les modules (un module avec plusieurs créneaux horaires n'apparaît qu'une seule fois)
  const groupedModules = new Map<
    string,
    {
      name: string;
      code: string;
      coefficient: number;
      subjectIds: string[];
    }
  >();

  const candidateSubjects = [...timetableSubjectsData];
  const seenSubjectIds = new Set(candidateSubjects.map((s) => s.id));
  for (const grade of grades) {
    if (grade.subject && !seenSubjectIds.has(grade.subject.id)) {
      seenSubjectIds.add(grade.subject.id);
      candidateSubjects.push(grade.subject);
    }
  }

  for (const subject of candidateSubjects) {
    if (isNonAcademicSubjectLabel(subject.name)) continue;
    const officialSubject = resolveSubjectLabel(subject, officialSubjects, employees);
    if (isNonAcademicSubjectLabel(officialSubject.name)) continue;

    const key = getModuleDedupeKey(officialSubject.name);
    const existing = groupedModules.get(key);
    if (!existing) {
      groupedModules.set(key, {
        name: officialSubject.name,
        code: officialSubject.code,
        coefficient: subject.coefficient,
        subjectIds: [subject.id],
      });
    } else {
      existing.subjectIds.push(subject.id);
      if (subject.coefficient > existing.coefficient) {
        existing.coefficient = subject.coefficient;
      }
      if ((existing.code.startsWith('SUB-') || existing.code.startsWith('SUBJ-')) &&
          !officialSubject.code.startsWith('SUB-') && !officialSubject.code.startsWith('SUBJ-')) {
        existing.code = officialSubject.code;
        existing.name = officialSubject.name;
      }
    }
  }

  // Calcul moyennes pondérées par coefficient selon la formule officielle du type d'école
  const subjectResults = Array.from(groupedModules.values()).map((mod) => {
    const subjectGrades = grades.filter((grade) => mod.subjectIds.includes(grade.subjectId));
    const { classAverage, compositionAverage, finalAverage: avg, mention } = computeSubjectAverage(
      subjectGrades,
      policy,
      scale
    );
    const lastGrade = subjectGrades[subjectGrades.length - 1];
    return {
      subjectName: mod.name,
      subjectCode: mod.code,
      coefficient: mod.coefficient,
      classAverage,
      compositionAverage,
      score: avg,
      maxScore: scale,
      average: avg,
      weighted: Math.round(avg * mod.coefficient * 100) / 100,
      mention,
      comment: lastGrade?.comment,
      examType: lastGrade?.examType || 'FINAL',
    };
  });

  const totalCoeff = subjectResults.reduce((s, r) => s + r.coefficient, 0);
  const totalWeighted = subjectResults.reduce((s, r) => s + r.weighted, 0);
  const generalAverage = totalCoeff > 0 ? Math.round((totalWeighted / totalCoeff) * 100) / 100 : 0;

  // --- CALCULATION OF RANK ---
  let rank = 1;
  let totalInClass = 1;
  const classroomId = (enrollment as any)?.classroomId;
  
  if (classroomId) {
    // Fetch all active enrollments for this class
    const classmates = await prisma.enrollment.findMany({
      where: { classroomId, academicYearId, status: 'ACTIVE' },
      select: { studentId: true }
    });
    totalInClass = classmates.length;

    // Fetch all grades for these classmates in this period
    const classmateGrades = await prisma.grade.findMany({
      where: { 
        studentId: { in: classmates.map(c => c.studentId) },
        academicYearId,
        trimestre,
        ...(timetableSubjectIds.length > 0 ? { subjectId: { in: timetableSubjectIds } } : {})
      },
      include: { subject: true }
    });

    // Group by student and calculate averages using the exact same school grading policy
    const classmateAverages = classmates.map(c => {
      const sGrades = classmateGrades.filter(g => g.studentId === c.studentId);
      const subjectMap = new Map<string, { coeff: number; grades: typeof sGrades }>();
      for (const g of sGrades) {
        if (!subjectMap.has(g.subjectId)) {
          subjectMap.set(g.subjectId, { coeff: g.subject.coefficient, grades: [] });
        }
        subjectMap.get(g.subjectId)!.grades.push(g);
      }

      let sTotalCoeff = 0;
      let sTotalWeighted = 0;
      for (const [, entry] of Array.from(subjectMap.entries())) {
        const { finalAverage } = computeSubjectAverage(entry.grades, policy, scale);
        sTotalCoeff += entry.coeff;
        sTotalWeighted += finalAverage * entry.coeff;
      }

      return { 
        studentId: c.studentId, 
        avg: sTotalCoeff > 0 ? sTotalWeighted / sTotalCoeff : 0 
      };
    });

    // Sort by average DESC
    classmateAverages.sort((a, b) => b.avg - a.avg);
    
    // Find index
    const myIndex = classmateAverages.findIndex(a => a.studentId === studentId);
    if (myIndex !== -1) rank = myIndex + 1;
  }
  // ---------------------------

  // Mentions selon le barème de l'école
  const generalMention = computeMention(generalAverage, scale);

  return NextResponse.json({
    school: {
      name: school?.name || '',
      motto: school?.motto || '',
      logoUrl: school?.logoUrl,
      type: school?.type || 'LYCEE',
      gradingScale: scale,
      gradingPolicy: {
        profileKey: policy.profileKey,
        shortLabel: policy.shortLabel,
        badgeText: policy.badgeText,
        formulaLabel: policy.formulaLabel,
        reportTitle: policy.terms.reportTitle,
        periodLabelSingular: policy.periodLabelSingular,
      },
    },
    student: {
      id: student.id,
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      dateOfBirth: student.dateOfBirth,
      gender: student.gender,
      campus: student.campus?.name || '',
    },
    enrollment: {
      classroom: enrollment?.classroom?.name || '',
      level: enrollment?.classroom?.level || '',
      academicYear: enrollment?.academicYear?.name || '',
    },
    trimestre,
    subjectResults,
    summary: { 
      generalAverage, 
      generalMention, 
      totalCoeff, 
      totalWeighted, 
      subjectCount: subjectResults.length,
      timetableModuleCount: timetableSubjectIds.length,
      rank,
      totalInClass
    },
  });
}
