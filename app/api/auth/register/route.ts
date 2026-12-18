import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import { createSessionCookieValue, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { upsertUserProfile } from '@/lib/db/users';
import { isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { registerSchema } from '@/lib/validations';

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
      displayName?: string;
      email?: string;
      password?: string;
      companyName?: string;
    };

    if (body.idToken && isFirebaseAdminConfigured()) {
      const { cookieValue, user } = await createSessionCookieValue({ idToken: body.idToken });
      const profile = await upsertUserProfile(user.uid, {
        email: user.email,
        displayName: body.displayName || user.displayName,
        companyName: body.companyName || '',
      });
      const response = NextResponse.json({ success: true, user, profile }, { status: 201 });
      response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
        httpOnly: true,
        sameSite: 'lax',
        secure: secureCookie,
        path: '/',
        maxAge: 60 * 60 * 24 * 5,
      });
      return response;
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const uid = `demo-${Buffer.from(normalizedEmail).toString('hex').slice(0, 16)}`;

    const { cookieValue, user } = await createSessionCookieValue({
      demoUser: {
        uid,
        email: normalizedEmail,
        displayName: parsed.data.displayName,
      },
    });

    const profile = await upsertUserProfile(uid, {
      email: normalizedEmail,
      displayName: parsed.data.displayName,
      companyName: parsed.data.companyName,
      role: 'Owner',
      plan: 'pro',
    });

    const response = NextResponse.json({ success: true, user, profile }, { status: 201 });
    response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookie,
      path: '/',
      maxAge: 60 * 60 * 24 * 5,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
