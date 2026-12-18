import crypto from 'crypto';
import { cookies } from 'next/headers';
import { getAdminAuth, isFirebaseAdminConfigured } from '../firebase/admin';

export const SESSION_COOKIE_NAME = 'insightforge_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 5; // 5 days

export interface SessionUser {
  uid: string;
  email: string;
  displayName: string;
  authMode: 'firebase' | 'demo';
  isAdmin?: boolean;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.FIREBASE_PRIVATE_KEY?.slice(0, 32) ||
    'insightforge-dev-session-secret-change-in-prod'
  );
}

export function signSessionToken(payload: Omit<SessionUser, 'exp'>): string {
  const fullPayload: SessionUser = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionUser;
    if (!parsed.uid || !parsed.email || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function createSessionCookieValue(params: {
  idToken?: string;
  demoUser?: { uid: string; email: string; displayName: string };
}): Promise<{ cookieValue: string; user: SessionUser }> {
  if (params.idToken && isFirebaseAdminConfigured()) {
    const adminAuth = getAdminAuth()!;
    const decoded = await adminAuth.verifyIdToken(params.idToken);
    const expiresInMs = SESSION_TTL_SECONDS * 1000;
    const sessionCookie = await adminAuth.createSessionCookie(params.idToken, {
      expiresIn: expiresInMs,
    });
    return {
      cookieValue: `fb:${sessionCookie}`,
      user: {
        uid: decoded.uid,
        email: decoded.email || '',
        displayName: decoded.name || decoded.email?.split('@')[0] || 'User',
        authMode: 'firebase',
        isAdmin: Boolean(decoded.admin === true || decoded.role === 'admin'),
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      },
    };
  }

  if (params.demoUser) {
    const userPayload: Omit<SessionUser, 'exp'> = {
      uid: params.demoUser.uid,
      email: params.demoUser.email,
      displayName: params.demoUser.displayName,
      authMode: 'demo',
    };
    return {
      cookieValue: `local:${signSessionToken(userPayload)}`,
      user: {
        ...userPayload,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      },
    };
  }

  throw new Error('Invalid session creation parameters');
}

export async function verifySessionCookieValue(rawValue: string | undefined): Promise<SessionUser | null> {
  if (!rawValue) return null;

  if (rawValue.startsWith('fb:') && isFirebaseAdminConfigured()) {
    const fbCookie = rawValue.slice(3);
    try {
      const adminAuth = getAdminAuth()!;
      const decoded = await adminAuth.verifySessionCookie(fbCookie, true);
      return {
        uid: decoded.uid,
        email: decoded.email || '',
        displayName: decoded.name || decoded.email?.split('@')[0] || 'User',
        authMode: 'firebase',
        isAdmin: Boolean(decoded.admin === true || decoded.role === 'admin'),
        exp: decoded.exp,
      };
    } catch {
      return null;
    }
  }

  if (rawValue.startsWith('local:')) {
    return verifySignedSessionToken(rawValue.slice(6));
  }

  return null;
}

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionCookieValue(raw);
}

export function isAdminSession(session: SessionUser | null): boolean {
  if (!session) return false;
  if (session.isAdmin) return true;

  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (adminEmails.includes(session.email.toLowerCase())) {
    return true;
  }

  if (
    session.authMode === 'demo' &&
    process.env.NODE_ENV !== 'production' &&
    session.email.toLowerCase() === 'admin@insightforge.ai'
  ) {
    return true;
  }

  // Allow designated demo admin email when Firebase Admin is not configured
  if (
    session.authMode === 'demo' &&
    !isFirebaseAdminConfigured() &&
    session.email.toLowerCase() === 'admin@insightforge.ai'
  ) {
    return true;
  }

  return false;
}
