import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { calculateClassBulletins, GradeInput } from '@/lib/grading';
import { resolveSubjectLabel, isNonAcademicSubjectLabel } from '@/lib/subjectLabels';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const classroomId  = url.searchParams.get('classroomId');
  const academicYearId = url.searchParams.get('academicYearId');
  const trimestre    = parseInt(url.searchParams.get('trimestre') || '1', 10);

  if (!classroomId || !academicYearId) {
    return NextResponse.json({ error: 'classroomId et academicYearId sont requis' }, { status: 400 });
  }

  if (!['SUPER_ADMIN', 'SCHOOL_ADMIN', 'DIRECTEUR_DES_ETUDES', 'CENSEUR', 'TEACHER'].includes(session.role)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    const classroom = await prisma.classroom.findFirst({
      where: { id: classroomId, tenantId: session.tenantId },
      select: { id: true }
    });
    if (!classroom) {
      return NextResponse.json({ error: 'Classe introuvable ou accès non autorisé' }, { status: 403 });
    }

    // 1. Récupérer toutes les notes de la classe pour ce trimestre (isolé par tenant)
    const grades = await prisma.grade.findMany({
      where: {
        academicYearId,
        trimestre,
        student: {
          tenantId: session.tenantId,
          enrollments: {
            some: {
              classroomId,
              academicYearId
            }
          }
        }
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            studentNumber: true
          }
        },
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
            coefficient: true
          }
        }
      }
    });

    if (grades.length === 0) {
      return NextResponse.json({ 
        message: 'Aucune donnée trouvée pour ce trimestre.',
        bulletins: [] 
      });
    }

    const [officialSubjects, employees] = await Promise.all([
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

    // 2. Transformer pour le moteur de calcul (Inclure ExamType) avec noms de modules nettoyés
    const formattedGrades: GradeInput[] = grades
      .filter(g => !isNonAcademicSubjectLabel(g.subject.name))
      .map(g => {
        const cleanSubject = resolveSubjectLabel(
          { name: g.subject.name, code: g.subject.code },
          officialSubjects,
          employees
        );
        return {
          studentId: g.studentId,
          studentName: `${g.student.firstName} ${g.student.lastName}`,
          studentNumber: g.student.studentNumber,
          subjectId: g.subjectId,
          subjectName: cleanSubject.name,
          coefficient: g.subject.coefficient,
          score: g.score,
          maxScore: g.maxScore,
          examType: g.examType as any, // CONTINUOUS, MIDTERM, FINAL
          trimestre: g.trimestre
        };
      });

    // 3. Calculer les bulletins (Modèle Lycée Pondéré)
    const bulletins = calculateClassBulletins(formattedGrades);

    return NextResponse.json({
      classroomId,
      academicYearId,
      trimestre,
      studentCount: bulletins.length,
      bulletins
    });

  } catch (error: any) {
    console.error('[REPORT BULLETIN GET]', error.message);
    return NextResponse.json({ error: 'Erreur lors du calcul des bulletins' }, { status: 500 });
  }
}
