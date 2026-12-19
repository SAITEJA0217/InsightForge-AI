import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import {
  createSessionCookieValue,
  getServerSession,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/session';
import { getUserProfile, upsertUserProfile } from '@/lib/db/users';
import { isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { loginSchema } from '@/lib/validations';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null, profile: null }, { status: 200 });
  }

  const profile = await getUserProfile(session.uid);
  return NextResponse.json({
    authenticated: true,
    user: {
      ...session,
      displayName: profile?.displayName || session.displayName,
    },
    profile,
  });
}

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const secureCookie = isHttpsRequest(request);
  try {
    const body = (await request.json()) as {
      idToken?: string;
      email?: string;
      password?: string;
      displayName?: string;
      mode?: 'firebase' | 'demo';
    };

    // Mode 1: Firebase ID Token verification
    if (body.idToken) {
      if (!isFirebaseAdminConfigured()) {
        return NextResponse.json(
          { success: false, error: 'Firebase Admin SDK is not configured on the server.' },
          { status: 503 }
        );
      }
      const { cookieValue, user } = await createSessionCookieValue({ idToken: body.idToken });
      const profile = await upsertUserProfile(user.uid, {
        email: user.email,
        displayName: body.displayName || user.displayName,
      });

      const response = NextResponse.json({ success: true, user, profile });
      response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
        httpOnly: true,
        sameSite: 'lax',
        secure: secureCookie,
        path: '/',
        maxAge: 60 * 60 * 24 * 5,
      });
      return response;
    }

    // Mode 2: Demo / Local evaluation sign-in (when Firebase is not configured or demo login is requested)
    if (isFirebaseAdminConfigured() && body.mode !== 'demo') {
      return NextResponse.json(
        { success: false, error: 'Firebase ID token is required.' },
        { status: 400 }
      );
    }

    const parsed = loginSchema.safeParse({
      email: body.email || 'demo@insightforge.ai',
      password: body.password || 'demo1234',
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials format', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const uid = `demo-${Buffer.from(normalizedEmail).toString('hex').slice(0, 16)}`;
    const displayName =
      body.displayName ||
      normalizedEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const { cookieValue, user } = await createSessionCookieValue({
      demoUser: {
        uid,
        email: normalizedEmail,
        displayName,
      },
    });

    const profile = await upsertUserProfile(uid, {
      email: normalizedEmail,
      displayName,
      companyName: 'InsightForge Demo Workspace',
      role: 'Growth Lead',
    });

    const response = NextResponse.json({ success: true, user, profile });
    response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookie,
      path: '/',
      maxAge: 60 * 60 * 24 * 5,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Authentication failed';
    return NextResponse.json({ success: false, error: message }, { status: 401 });
  }
}

export async function DELETE(request: Request) {
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(request),
    path: '/',
    maxAge: 0,
  });
  return response;
}
