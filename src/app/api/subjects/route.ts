import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import {
  getModuleDedupeKey,
  isNonAcademicSubjectLabel,
  resolveSubjectLabel,
} from '@/lib/subjectLabels';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.tenantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get('classroomId');

  try {
    const [allTenantSubjects, employees] = await Promise.all([
      prisma.subject.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { name: 'asc' },
      }),
      prisma.employee.findMany({
        where: { tenantId: session.tenantId },
        select: { firstName: true, lastName: true },
      }),
    ]);

    const officialSubjects = allTenantSubjects.filter(
      (s) => !s.code.startsWith('SUB-') && !s.code.startsWith('SUBJ-') && !isNonAcademicSubjectLabel(s.name)
    );

    const cleanAndDedupe = (rawSubjects: typeof allTenantSubjects) => {
      const seen = new Set<string>();
      const result: typeof allTenantSubjects = [];
      for (const subj of rawSubjects) {
        if (isNonAcademicSubjectLabel(subj.name)) continue;
        const resolved = resolveSubjectLabel(subj, officialSubjects, employees);
        if (isNonAcademicSubjectLabel(resolved.name)) continue;
        const key = getModuleDedupeKey(resolved.name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        result.push({
          ...subj,
          name: resolved.name,
          code: resolved.code,
        });
      }
      return result;
    };

    if (classroomId) {
      // Récupérer les matières via l'emploi du temps de la classe
      const timetableEntries = await prisma.timetable.findMany({
        where: { 
          tenantId: session.tenantId,
          classroomId: classroomId
        },
        select: {
          subject: true
        },
        distinct: ['subjectId']
      });
      
      const subjects = cleanAndDedupe(timetableEntries.map(t => t.subject));
      return NextResponse.json(subjects);
    }

    return NextResponse.json(cleanAndDedupe(allTenantSubjects));
  } catch {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.tenantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'SCHOOL_ADMIN', 'DIRECTEUR_DES_ETUDES'].includes(session.role)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }
  try {
    const { name, code, coefficient } = await request.json();
    if (!name || !code) return NextResponse.json({ error: 'name et code sont requis' }, { status: 400 });
    const subject = await prisma.subject.create({
      data: { tenantId: session.tenantId, name, code: code.toUpperCase(), coefficient: parseFloat(coefficient) || 1.0 }
    });
    return NextResponse.json(subject, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') return NextResponse.json({ error: 'Ce code matière existe déjà.' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
