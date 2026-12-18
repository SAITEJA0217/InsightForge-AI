import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { getUserProfile, upsertUserProfile } from '@/lib/db/users';
import { profileUpdateSchema } from '@/lib/validations';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const profile =
    (await getUserProfile(session.uid)) ||
    (await upsertUserProfile(session.uid, {
      email: session.email,
      displayName: session.displayName,
    }));

  return NextResponse.json({ success: true, profile, authMode: session.authMode });
}

export async function PATCH(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const safeRole =
      parsed.data.role?.trim().toLowerCase() === 'admin' ? 'Member' : parsed.data.role;

    const updated = await upsertUserProfile(session.uid, {
      email: session.email,
      ...parsed.data,
      role: safeRole,
    });

    return NextResponse.json({ success: true, profile: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update profile';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
