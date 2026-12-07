'use client';

import React, { useState, useEffect } from 'react';
import { X, Check, Crown, Loader2, CreditCard, ShieldCheck, CheckCircle2, LogIn } from 'lucide-react';
import { GoogleUser } from '@/types/auth';
import { validateEmail, validateMalaysianPhone } from '@/lib/validation';
import { UiLang, UI_TEXT } from '@/lib/i18n';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: GoogleUser | null;
  isPro?: boolean;
  proExpiresAt?: string | null;
  paidCredits?: number;
  uiLang?: UiLang;
  onPaymentVerified?: (result: { plan: string; expiresAt: string | null }) => void;
  onRequireLogin?: () => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  isOpen,
  onClose,
  user,
  isPro = false,
  proExpiresAt = null,
  paidCredits = 0,
  uiLang = 'ms',
  onPaymentVerified,
  onRequireLogin,
}) => {
  const t = UI_TEXT[uiLang];
  const [selectedPlan, setSelectedPlan] = useState<'pay_per_surat' | 'pro' | null>(null);
  const [payerName, setPayerName] = useState(user?.name || '');
  const [payerEmail, setPayerEmail] = useState(user?.email || '');
  const [payerPhone, setPayerPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showClaimBox, setShowClaimBox] = useState(false);
  const [claimBillCode, setClaimBillCode] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState('');

  useEffect(() => {
    if (user) {
      setPayerName((prev) => prev || user.name);
      setPayerEmail((prev) => prev || user.email);
    }
  }, [user]);

  if (!isOpen) return null;

  const emailFeedback = validateEmail(payerEmail, true);
  const phoneFeedback = validateMalaysianPhone(payerPhone, true);

  const handleClaimBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimBillCode.trim()) return;
    setClaimLoading(true);
    setClaimError('');
    try {
      const res = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billCode: claimBillCode.trim(),
          userEmail: user?.email || payerEmail || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onPaymentVerified?.({ plan: data.plan, expiresAt: data.expiresAt });
        setShowClaimBox(false);
        setClaimBillCode('');
        onClose();
      } else {
        setClaimError(data.error || 'Gagal mengesahkan Kod Bil ToyyibPay.');
      }
    } catch {
      setClaimError('Ralat rangkaian semasa menyemak Kod Bil.');
    } finally {
      setClaimLoading(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;

    if (emailFeedback.status === 'error') {
      setErrorMessage(emailFeedback.message || 'Sila masukkan emel yang sah.');
      return;
    }
    if (phoneFeedback.status === 'error') {
      setErrorMessage(phoneFeedback.message || 'Sila masukkan no. telefon Malaysia yang sah.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/create-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan,
          name: payerName,
          email: payerEmail,
          phone: payerPhone,
        }),
      });

      const data = await res.json();

      if (res.ok && data.paymentUrl) {
        // Redirect to ToyyibPay FPX Gateway
        window.location.href = data.paymentUrl;
      } else {
        setErrorMessage(data.error || 'Gagal memulakan pembayaran. Sila cuba sebentar lagi.');
      }
    } catch (err: any) {
      setErrorMessage('Ralat sambungan ke gateway perbankan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="relative p-6 sm:p-8 text-center bg-gradient-to-b from-slate-50 to-white border-b border-slate-100">
          <button
            onClick={() => {
              setSelectedPlan(null);
              onClose();
            }}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            {t.pricingBadge}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">
            {t.pricingTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-lg mx-auto">
            {t.pricingSub}
          </p>

          {isPro && (
            <div className="mt-4 inline-flex flex-col sm:flex-row items-center gap-2 px-4 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900">
              <span className="font-bold flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-500" />
                Status Anda: PRO AKTIF (Tanpa Had)
              </span>
              {proExpiresAt && (
                <span className="text-emerald-700">
                  · Sah sehingga {new Date(proExpiresAt).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          )}

          {!isPro && paidCredits > 0 && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold">
              Baki Kredit Berbayar Anda: {paidCredits} surat
            </div>
          )}
        </div>

        {/* If user is already Pro: Show Active Pro Pass only */}
        {isPro && !selectedPlan ? (
          <div className="p-6 sm:p-8 max-w-lg mx-auto">
            <div className="rounded-2xl p-6 border-2 border-emerald-500 bg-gradient-to-b from-emerald-50/70 to-white shadow-lg space-y-5 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Crown className="w-8 h-8 text-amber-500" />
              </div>

              <div className="space-y-1">
                <span className="inline-block text-[11px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full bg-emerald-600 text-white">
                  PAS PRO 30 HARI AKTIF
                </span>
                <h3 className="text-xl font-black text-slate-900 pt-1">
                  Anda Sedang Menggunakan Versi Pro
                </h3>
                {proExpiresAt && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Sah sehingga{' '}
                    {new Date(proExpiresAt).toLocaleDateString('ms-MY', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                )}
              </div>

              <ul className="space-y-2.5 text-xs text-slate-700 text-left bg-white p-4 rounded-xl border border-emerald-100">
                <li className="flex items-center space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Tanpa had</strong> Penjana Surat Rasmi, Penterjemah Dialek &amp; Transkripsi Audio</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Muat turun Word (.docx) &amp; cetak PDF tanpa watermark</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Tiada auto-debit — tidak akan tolak duit bulan depan</span>
                </li>
              </ul>

              <button
                onClick={onClose}
                className="w-full py-3 px-4 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-md"
              >
                Tutup &amp; Terus Guna
              </button>
            </div>
          </div>
        ) : selectedPlan && !user ? (
          <div className="p-6 sm:p-8 max-w-md mx-auto text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <LogIn className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Log Masuk Google Diperlukan
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sila log masuk akaun Google anda terlebih dahulu sebelum membuat bayaran{' '}
                <strong>{selectedPlan === 'pay_per_surat' ? 'RM2.00' : 'Pas Pro RM10.00'}</strong> supaya status akses &amp; resit dapat disimpan ke akaun anda.
              </p>
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="w-1/3 py-2.5 px-4 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireLogin?.();
                }}
                className="w-2/3 py-2.5 px-4 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center space-x-2 shadow-md"
              >
                <LogIn className="w-4 h-4" />
                <span>Log Masuk Google Sekarang</span>
              </button>
            </div>
          </div>
        ) : selectedPlan ? (
          <form onSubmit={handleCheckout} className="p-6 sm:p-8 max-w-md mx-auto space-y-4">
            <div className="text-center pb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase">Pelan Dipilih:</span>
              <h3 className="text-lg font-extrabold text-slate-900">
                {selectedPlan === 'pay_per_surat' ? 'Pay-Per-Surat / Guna (RM 2.00)' : 'Pas Pro 30 Hari · Tiada Auto-Debit (RM 10.00)'}
              </h3>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Penuh</label>
              <input
                type="text"
                required
                placeholder="Cth: Muhammad Danish"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Alamat Emel (Untuk Resit FPX)</label>
                {user && payerEmail.trim().toLowerCase() === user.email.toLowerCase() && (
                  <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Disahkan Google
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                placeholder="Cth: nama@gmail.com"
                value={payerEmail}
                onChange={(e) => setPayerEmail(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              {payerEmail && emailFeedback.suggestion && (
                <button
                  type="button"
                  onClick={() => setPayerEmail(emailFeedback.suggestion!)}
                  className="mt-1 text-[11px] text-red-600 underline font-semibold"
                >
                  Adakah anda maksudkan {emailFeedback.suggestion}? Klik untuk betulkan
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">No. Telefon (Malaysia)</label>
              <input
                type="tel"
                required
                placeholder="Cth: 0123456789"
                value={payerPhone}
                onChange={(e) => setPayerPhone(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="w-1/3 py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
              >
                Kembali
              </button>

              <button
                type="submit"
                disabled={isLoading}
                className="w-2/3 py-2.5 px-4 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center space-x-2 shadow-md disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyambung ke FPX...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Terus ke FPX Bank</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-center text-slate-500 flex items-center justify-center space-x-1 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Dikuasakan oleh ToyyibPay & Bank Negara Malaysia</span>
            </p>
          </form>
        ) : (
          /* Pricing Cards Grid */
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Percuma */}
            <div className="rounded-xl p-5 border border-slate-200 bg-slate-50 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Percubaan
                </div>
                <h3 className="text-xl font-bold text-slate-900">Percuma</h3>
                <div className="mt-3 flex items-baseline">
                  <span className="text-3xl font-black text-slate-900">RM0</span>
                  <span className="text-xs text-slate-500 ml-1">/ selamanya</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Sesuai untuk mencuba dan melihat format surat rasmi.
                </p>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>3 penggunaan percuma (Surat, Dialek &amp; Audio)</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Akses semua 10 templat surat asas</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Eksport cetak PDF</span>
                  </li>
                </ul>
              </div>

              <button
                disabled
                className="mt-6 w-full py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 text-slate-500 bg-slate-100 cursor-default"
              >
                Pelan Semasa (Sedang Digunakan)
              </button>
            </div>

            {/* Card 2: Pay-per-surat */}
            <div className="rounded-xl p-5 border border-slate-200 bg-white flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
                  Sekali Guna
                </div>
                <h3 className="text-xl font-bold text-slate-900">Pay-Per-Surat</h3>
                <div className="mt-3 flex items-baseline">
                  <span className="text-3xl font-black text-slate-900">RM2.00</span>
                  <span className="text-xs text-slate-500 ml-1">/ surat</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Paling popular untuk pelajar atau urusan sekali-sekala.
                </p>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>1 surat siap format rasmi</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Muat turun fail Word (.docx) & PDF</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Tanpa sebarang watermark</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Jana semula tanpa had dalam 24 jam</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setSelectedPlan('pay_per_surat')}
                className="mt-6 w-full py-2.5 px-4 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
              >
                Bayar RM2.00 (FPX)
              </button>
            </div>

            {/* Card 3: Pro Bulanan */}
            <div className="rounded-xl p-5 border-2 border-emerald-500 bg-gradient-to-b from-emerald-50/50 to-white flex flex-col justify-between relative shadow-lg">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow">
                Paling Bernilai
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1 flex items-center space-x-1">
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                  <span>Akses Penuh</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">{t.proCardTitle}</h3>
                <div className="mt-3 flex items-baseline">
                  <span className="text-3xl font-black text-slate-900">RM10.00</span>
                  <span className="text-xs text-slate-500 ml-1">/ 30 hari (sekali bayar)</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  {t.proCardDesc}
                </p>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span><strong>Tanpa had</strong> Surat Rasmi, Dialek &amp; Transkripsi Audio</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Akses semua 10+ templat premium</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Eksport tanpa had Word (.docx) &amp; PDF</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span><strong>Tiada auto-debit</strong> (tidak tolak duit bulan depan)</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setSelectedPlan('pro')}
                className="mt-6 w-full py-2.5 px-4 text-xs font-bold rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white transition-all shadow-md"
              >
                Aktifkan Pas Pro RM10 (FPX)
              </button>
            </div>
          </div>
        )}

        {/* Recovery section for users who already paid */}
        {!isPro && !selectedPlan && (
          <div className="px-6 sm:px-8 pb-5 text-center">
            {!showClaimBox ? (
              <button
                type="button"
                onClick={() => setShowClaimBox(true)}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Sudah bayar sebelum ini tetapi pelan masih Percuma? Sahkan Kod Bil ToyyibPay di sini
              </button>
            ) : (
              <form
                onSubmit={handleClaimBill}
                className="max-w-md mx-auto p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-left"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Sahkan Bayaran ToyyibPay
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowClaimBox(false)}
                    className="text-[11px] text-slate-500 hover:text-slate-700"
                  >
                    Tutup
                  </button>
                </div>
                <p className="text-[11px] text-slate-600">
                  Masukkan Kod Bil (contoh: <code className="bg-slate-200 px-1 rounded">abc123xy</code> atau pautan <code className="bg-slate-200 px-1 rounded">toyyibpay.com/...</code>) daripada resit bayaran anda.
                </p>
                {claimError && (
                  <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-700">
                    {claimError}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Masukkan Kod Bil ToyyibPay"
                    value={claimBillCode}
                    onChange={(e) => setClaimBillCode(e.target.value)}
                    className="flex-1 text-xs px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={claimLoading}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg disabled:opacity-70"
                  >
                    {claimLoading ? 'Menyemak...' : 'Sahkan'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Footer reassurance */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-[11px] text-slate-500">
          🔒 Pembayaran selamat dikuasakan oleh ToyyibPay & FPX Perbankan Internet Malaysia.
        </div>
      </div>
    </div>
  );
};
