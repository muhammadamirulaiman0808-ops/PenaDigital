import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const { credential } = await req.json();
    if (!credential || typeof credential !== 'string') {
      return NextResponse.json({ error: 'Token pengesahan Google tidak sah.' }, { status: 400 });
    }

    // Verify ID token directly with Google's tokeninfo endpoint
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: 'Pengesahan akaun Google gagal atau telah tamat tempoh.' },
        { status: 401 }
      );
    }

    const payload = await verifyRes.json();
    const expectedClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

    if (expectedClientId && payload.aud !== expectedClientId) {
      return NextResponse.json(
        { error: 'Client ID Google tidak sepadan dengan aplikasi ini.' },
        { status: 403 }
      );
    }

    const isVerified = payload.email_verified === true || payload.email_verified === 'true';
    if (!payload.email || !isVerified) {
      return NextResponse.json(
        { error: 'Akaun emel Google anda belum disahkan.' },
        { status: 403 }
      );
    }

    const user = {
      sub: payload.sub as string,
      name: (payload.name as string) || payload.email.split('@')[0],
      email: (payload.email as string).toLowerCase(),
      picture: (payload.picture as string) || undefined,
      emailVerified: true,
    };

    if (isSupabaseConfigured()) {
      await supabaseFetch('users?on_conflict=email', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          google_sub: user.sub,
          email: user.email,
          name: user.name,
          picture: user.picture || null,
          updated_at: new Date().toISOString(),
        }),
      }).catch((e) => console.warn('Supabase user sync skipped:', e));
    }

    const res = NextResponse.json({ success: true, user });
    res.cookies.set('penadigital_user', JSON.stringify(user), {
      httpOnly: false,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
    });

    return res;
  } catch (err: unknown) {
    console.error('Google auth error:', err);
    return NextResponse.json(
      { error: 'Ralat pelayan semasa mengesahkan akaun Google.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete('penadigital_user');
  return res;
}
