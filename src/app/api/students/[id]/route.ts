import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session?.tenantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const student = await prisma.student.findFirst({
      where: { id, tenantId: session.tenantId },
      include: {
        campus: true,
        enrollments: {
          include: { 
            classroom: true,
            academicYear: true 
          },
          orderBy: { academicYear: { startDate: 'desc' } }
        },
        Grade: {
          include: { subject: true, academicYear: true },
          orderBy: { createdAt: 'desc' }
        },
        Attendance: {
          include: { classroom: true },
          orderBy: { date: 'desc' },
          take: 50 // last 50 records
        },
        Invoice: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!student) {
      return NextResponse.json({ error: 'Élève introuvable' }, { status: 404 });
    }

    return NextResponse.json(student);
  } catch (error) {
    console.error('[STUDENT_DETAIL_GET]', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.tenantId) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    if (!['SUPER_ADMIN', 'SCHOOL_ADMIN', 'DIRECTEUR_DES_ETUDES', 'CENSEUR', 'SURVEILLANT_GENERAL'].includes(session.role)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { photoUrl } = body;

    if (typeof photoUrl !== 'string' || photoUrl.length > 1_500_000) {
      return NextResponse.json({ error: 'Photo invalide ou trop volumineuse (max 1 Mo)' }, { status: 400 });
    }

    const existing = await prisma.student.findFirst({
      where: { id, tenantId: session.tenantId },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Élève introuvable' }, { status: 404 });
    }

    const updated = await prisma.student.update({
      where: { id },
      data: { photoUrl },
      select: { id: true, photoUrl: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('[STUDENT_DETAIL_PATCH]', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
