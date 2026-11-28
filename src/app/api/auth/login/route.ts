import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { encrypt } from '@/lib/auth';
import * as bcrypt from 'bcryptjs';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { logAudit } from '@/lib/audit';
import { getGradingPolicyBySchoolType } from '@/lib/gradingPolicy';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Adresse email invalide.').trim().toLowerCase(),
  password: z.string().min(6, 'Mot de passe invalide (minimum 6 caractères).').trim(),
});

export async function POST(request: Request) {
  // ── Rate Limiting: max 10 login attempts per IP per 15 minutes ──
  const ip = getClientIp(request);
  const rl = await rateLimit(`login:${ip}`, { limit: 10, windowSecs: 15 * 60 });

  if (!rl.success) {
    const retryAfterSecs = Math.ceil((rl.resetAt - Date.now()) / 1000);
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${Math.ceil(retryAfterSecs / 60)} minute(s).` },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSecs),
          'X-RateLimit-Limit': '10',
          'X-RateLimit-Remaining': '0',
        }
      }
    );
  }

  try {
    const body = await request.json();
    
    // Validate and sanitize input with Zod
    const result = loginSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error.errors[0].message }, { status: 400 });
    }
    
    const { email, password } = result.data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        role: true,
        tenantId: true,
        isActive: true,
      },
    });

    // --- Domain/Subdomain Verification ---
    const host = request.headers.get('host') || '';
    const isLocal = host.includes('localhost');
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3000';
    
    // Extract subdomain (e.g., 'ecole1' from 'ecole1.votre-erp.com')
    const subdomain = isLocal 
      ? (host !== 'localhost:3000' ? host.split('.')[0] : null)
      : (host !== rootDomain ? host.replace(`.${rootDomain}`, '') : null);

    if (subdomain && subdomain !== 'www' && user && user.role !== 'SUPER_ADMIN') {
      const school = await prisma.school.findFirst({
        where: { OR: [{ subdomain }, { customDomain: host }] }
      });

      if (school && user.tenantId !== school.id) {
        return NextResponse.json({ error: 'Cet utilisateur n\'appartient pas à cet établissement.' }, { status: 401 });
      }
    }

    // Always respond after bcrypt compare — avoids timing attacks / user enumeration
    if (!user) {
      await bcrypt.compare(password, '$2a$10$dummyhashtopreventtimingattack000000000000'); // blind compare
      return NextResponse.json({ error: 'Email ou mot de passe incorrect.' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Ce compte a été désactivé. Contactez l\'administrateur.' }, { status: 403 });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Email ou mot de passe incorrect.' }, { status: 401 });
    }

    return await handleLogin(user);

  } catch (error) {
    // No stack trace in production logs
    console.error('[AUTH] Login error occurred', error);
    return NextResponse.json({ error: 'Erreur interne du serveur.' }, { status: 500 });
  }
}

async function handleLogin(user: any) {
  const sessionPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  };

  // Génération parallèle des jetons JWT + récupération établissement pour une latence minimale
  const [accessToken, refreshToken, school] = await Promise.all([
    encrypt(sessionPayload, '15m'),
    encrypt(sessionPayload, '7d'),
    user.tenantId
      ? prisma.school.findUnique({
          where: { id: user.tenantId },
          select: { name: true, type: true, gradingScale: true },
        })
      : Promise.resolve(null),
  ]);

  const schoolName = school?.name;
  const schoolType = school?.type;
  const gradingScale = school?.gradingScale ?? 100;

  const gradingPolicy = getGradingPolicyBySchoolType(schoolType, gradingScale);

  const response = NextResponse.json({
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      tenantId: user.tenantId,
      schoolName,
      schoolType,
      gradingScale: gradingPolicy.defaultScale,
      gradingPolicy: {
        profileKey: gradingPolicy.profileKey,
        shortLabel: gradingPolicy.shortLabel,
        badgeText: gradingPolicy.badgeText,
        formulaLabel: gradingPolicy.formulaLabel,
        defaultScale: gradingPolicy.defaultScale,
        periodType: gradingPolicy.periodType,
      }
    }
  });

  response.cookies.set('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict', // upgraded from 'lax'
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  // Journalisation asynchrone non bloquante (ne retarde pas la réponse d'authentification)
  void prisma.auditLog.create({
    data: {
      tenantId: user.tenantId || 'SYSTEM',
      userId: user.id,
      userRole: user.role,
      userEmail: user.email,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      description: `Connexion réussie de ${user.email}`,
    }
  }).catch(() => {});

  return response;
}
