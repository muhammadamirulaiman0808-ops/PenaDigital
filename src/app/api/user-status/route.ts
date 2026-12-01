import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

export async function GET(req: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ enabled: false, isPro: false, credits: 0, payments: [] });
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email')?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Emel diperlukan.' }, { status: 400 });
    }

    const userRes = await supabaseFetch(
      `users?email=eq.${encodeURIComponent(email)}&select=plan,credits,pro_expires_at`,
      { method: 'GET' }
    );

    let isPro = false;
    let credits = 0;
    let proExpiresAt: string | null = null;

    if (userRes && userRes.ok) {
      const users = await userRes.json();
      const u = users?.[0];
      if (u) {
        credits = u.credits || 0;
        proExpiresAt = u.pro_expires_at || null;
        if (u.plan === 'pro' && (!proExpiresAt || new Date(proExpiresAt) > new Date())) {
          isPro = true;
        }
      }
    }

    const payRes = await supabaseFetch(
      `payments?payer_email=eq.${encodeURIComponent(email)}&order=created_at.desc&limit=5`,
      { method: 'GET' }
    );
    const payments = payRes && payRes.ok ? await payRes.json() : [];

    return NextResponse.json({
      enabled: true,
      isPro,
      credits,
      proExpiresAt,
      payments,
    });
  } catch (err) {
    console.error('GET /api/user-status error:', err);
    return NextResponse.json({ enabled: false, isPro: false, credits: 0, payments: [] });
  }
}
