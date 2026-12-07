import { NextResponse } from 'next/server';
import { isSupabaseConfigured, supabaseFetch } from '@/lib/supabase';

/**
 * Verifies a ToyyibPay billCode directly with ToyyibPay's getBillTransactions API.
 * Used both automatically on ToyyibPay return URL and manually if a user already paid.
 */
export async function POST(req: Request) {
  try {
    const { billCode, userEmail } = await req.json();
    const cleanCode = (billCode || '').trim().replace(/^https?:\/\/toyyibpay\.com\//i, '').split(/[?&#/]/)[0];

    if (!cleanCode) {
      return NextResponse.json({ error: 'Sila masukkan Kod Bil ToyyibPay yang sah.' }, { status: 400 });
    }

    const secretKey = (process.env.TOYYIBPAY_SECRET_KEY || 'k8bb9jnh-ky3j-9spz-nrv3-jneu3t11qqvg').trim();

    const formData = new URLSearchParams();
    formData.append('userSecretKey', secretKey);
    formData.append('billCode', cleanCode);
    formData.append('billpaymentStatus', '1'); // 1 = Successful payment only

    const res = await fetch('https://toyyibpay.com/index.php/api/getBillTransactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: formData.toString(),
    });

    const rawText = (await res.text()).trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            'Tiada rekod ditemui di ToyyibPay. Pastikan anda masukkan Kod Bil (contoh: abc123xy daripada toyyibpay.com/abc123xy), bukan No. Rujukan FPX.',
        },
        { status: 404 }
      );
    }

    let txList: any = null;
    try {
      txList = JSON.parse(rawText);
    } catch {
      console.error('ToyyibPay getBillTransactions non-JSON:', res.status, rawText.slice(0, 200));
      return NextResponse.json(
        {
          error: `ToyyibPay tidak memulangkan data sah (HTTP ${res.status}). Pastikan Kod Bil betul atau cuba sebentar lagi.`,
        },
        { status: 502 }
      );
    }

    if (!Array.isArray(txList) || txList.length === 0) {
      return NextResponse.json(
        { error: 'Tiada transaksi bayaran berjaya ditemui untuk Kod Bil ini.' },
        { status: 404 }
      );
    }

    const paidTx = txList.find((tx) => String(tx.billpaymentStatus) === '1');
    if (!paidTx) {
      return NextResponse.json(
        { error: 'Bayaran untuk Kod Bil ini masih belum selesai atau gagal.' },
        { status: 400 }
      );
    }

    const amountRM = parseFloat(paidTx.billpaymentAmount || '0');
    const isProPass = amountRM >= 10 || String(paidTx.billName || '').toLowerCase().includes('pro');
    const plan = isProPass ? 'pro' : 'pay_per_surat';
    const expiresAt = isProPass
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const targetEmail = (userEmail || paidTx.billEmail || '').trim().toLowerCase();

    if (isSupabaseConfigured() && targetEmail) {
      await supabaseFetch(`users?email=eq.${encodeURIComponent(targetEmail)}`, {
        method: 'PATCH',
        body: JSON.stringify(
          isProPass
            ? { plan: 'pro', pro_expires_at: expiresAt, updated_at: new Date().toISOString() }
            : { updated_at: new Date().toISOString() }
        ),
      }).catch(() => {});

      await supabaseFetch('payments', {
        method: 'POST',
        body: JSON.stringify({
          bill_code: cleanCode,
          ref_no: paidTx.billpaymentInvoiceNo || null,
          status: '1',
          amount_sen: Math.round(amountRM * 100),
          payer_email: targetEmail,
          raw_payload: paidTx,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      plan,
      expiresAt,
      amountRM,
      billCode: cleanCode,
    });
  } catch (err) {
    console.error('Verify payment error:', err);
    return NextResponse.json(
      { error: 'Ralat pelayan semasa mengesahkan pembayaran.' },
      { status: 500 }
    );
  }
}
