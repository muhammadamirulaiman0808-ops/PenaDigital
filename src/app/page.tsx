'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { TemplateSelector } from '@/components/TemplateSelector';
import { LetterForm } from '@/components/LetterForm';
import { LetterPreview } from '@/components/LetterPreview';
import { PricingModal } from '@/components/PricingModal';
import { GoogleLoginModal } from '@/components/GoogleLoginModal';
import { PwaInstallBanner } from '@/components/PwaInstallBanner';
import { LanguageSuite } from '@/components/LanguageSuite';
import { LetterTemplate, LetterFormData, GeneratedLetter } from '@/types/letter';
import { GoogleUser } from '@/types/auth';
import { formatMalaysianLetter } from '@/lib/letterFormatter';
import { UiLang, UI_TEXT } from '@/lib/i18n';
import {
  CheckCircle,
  ShieldCheck,
  Clock,
  FileDown,
  HelpCircle,
  History,
  Trash2,
  ArrowRight,
  FileText,
  Languages,
  Mic,
} from 'lucide-react';

interface SavedLetterItem {
  id: string;
  title: string;
  date: string;
  letter: GeneratedLetter;
  formData: LetterFormData;
}

export default function Home() {
  const [uiLang, setUiLang] = useState<UiLang>('ms');
  const [activeTool, setActiveTool] = useState<'surat' | 'dialect' | 'audio'>('surat');
  const [selectedTemplate, setSelectedTemplate] = useState<LetterTemplate | null>(null);
  const [step, setStep] = useState<'selector' | 'form' | 'preview'>('selector');
  const [formData, setFormData] = useState<LetterFormData | null>(null);
  const [generatedLetter, setGeneratedLetter] = useState<GeneratedLetter | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [generationMessage, setGenerationMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [freeLettersUsed, setFreeLettersUsed] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [proExpiresAt, setProExpiresAt] = useState<string | null>(null);
  const [paidCredits, setPaidCredits] = useState(0);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [pwaTriggerCount, setPwaTriggerCount] = useState(0);
  const [recentLetters, setRecentLetters] = useState<SavedLetterItem[]>([]);

  useEffect(() => {
    const savedLang = localStorage.getItem('penadigital_lang');
    if (savedLang === 'en' || savedLang === 'ms') {
      setUiLang(savedLang);
    }

    const savedQuota = localStorage.getItem('surat_ai_quota');
    if (savedQuota) {
      setFreeLettersUsed(parseInt(savedQuota, 10) || 0);
    }

    const savedPro = localStorage.getItem('penadigital_pro');
    if (savedPro) {
      try {
        const parsedPro = JSON.parse(savedPro);
        if (parsedPro?.active && (!parsedPro.expiresAt || new Date(parsedPro.expiresAt) > new Date())) {
          setIsPro(true);
          setProExpiresAt(parsedPro.expiresAt || null);
        } else {
          localStorage.removeItem('penadigital_pro');
        }
      } catch {
        localStorage.removeItem('penadigital_pro');
      }
    }

    const savedCredits = localStorage.getItem('penadigital_credits');
    if (savedCredits) {
      setPaidCredits(parseInt(savedCredits, 10) || 0);
    }

    const savedUser = localStorage.getItem('penadigital_user');
    let parsedUser: GoogleUser | null = null;
    if (savedUser) {
      try {
        parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
      } catch {
        localStorage.removeItem('penadigital_user');
      }
    }

    const savedHistory = localStorage.getItem('penadigital_history');
    if (savedHistory) {
      try {
        setRecentLetters(JSON.parse(savedHistory));
      } catch {
        localStorage.removeItem('penadigital_history');
      }
    }

    if (typeof window !== 'undefined') {
      // ToyyibPay sometimes appends a second '?' instead of '&' on billReturnUrl
      const normalizedSearch = window.location.search.replace(/\?/g, '&').replace(/^&/, '?');
      const urlParams = new URLSearchParams(normalizedSearch);
      const paymentParam = urlParams.get('payment');
      const planParam = urlParams.get('plan');
      const statusId = urlParams.get('status_id'); // ToyyibPay: 1 = success, 3 = failed
      const billCode = urlParams.get('billcode');

      if (paymentParam === 'success' && statusId !== '3') {
        setPaymentSuccess(true);
        if (planParam === 'pay_per_surat') {
          const nextCredits = (parseInt(localStorage.getItem('penadigital_credits') || '0', 10) || 0) + 1;
          setPaidCredits(nextCredits);
          localStorage.setItem('penadigital_credits', nextCredits.toString());
        } else {
          const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          setIsPro(true);
          setProExpiresAt(expiresAt);
          localStorage.setItem('penadigital_pro', JSON.stringify({ active: true, expiresAt }));
        }

        if (billCode) {
          fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ billCode, userEmail: parsedUser?.email }),
          }).catch(() => {});
        }

        // Clean URL so refreshing doesn't re-trigger
        window.history.replaceState({}, '', window.location.pathname);
      }
    }

    if (parsedUser?.email) {
      fetch(`/api/user-status?email=${encodeURIComponent(parsedUser.email)}`)
        .then((r) => r.json())
        .then((statusData) => {
          if (statusData?.enabled && statusData.isPro) {
            setIsPro(true);
            setProExpiresAt(statusData.proExpiresAt || null);
            localStorage.setItem(
              'penadigital_pro',
              JSON.stringify({ active: true, expiresAt: statusData.proExpiresAt || null })
            );
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleLoginSuccess = async (loggedInUser: GoogleUser) => {
    setUser(loggedInUser);
    localStorage.setItem('penadigital_user', JSON.stringify(loggedInUser));

    // Fetch saved letters from Supabase if configured
    try {
      const res = await fetch(`/api/letters?email=${encodeURIComponent(loggedInUser.email)}`);
      const data = await res.json();
      if (data.enabled && Array.isArray(data.letters) && data.letters.length > 0) {
        const mapped: SavedLetterItem[] = data.letters.map((row: any) => ({
          id: row.id,
          title: row.subject,
          date: row.letter_date,
          letter: row.letter_json,
          formData: row.form_json,
        }));
        setRecentLetters(mapped);
        localStorage.setItem('penadigital_history', JSON.stringify(mapped.slice(0, 5)));
      }
    } catch {
      // Fallback gracefully to localStorage
    }
  };

  const handleLogout = async () => {
    setUser(null);
    localStorage.removeItem('penadigital_user');
    await fetch('/api/auth/google', { method: 'DELETE' }).catch(() => {});
  };

  const saveToHistory = (letter: GeneratedLetter, data: LetterFormData) => {
    const newItem: SavedLetterItem = {
      id: `${Date.now()}`,
      title: letter.subject,
      date: letter.dateAndRef.date,
      letter,
      formData: data,
    };
    const updated = [newItem, ...recentLetters].slice(0, 5);
    setRecentLetters(updated);
    localStorage.setItem('penadigital_history', JSON.stringify(updated));

    if (user?.email) {
      fetch('/api/letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: user.email,
          templateId: data.templateId,
          subject: letter.subject,
          letterDate: letter.dateAndRef.date,
          letter,
          formData: data,
        }),
      }).catch(() => {});
    }
  };

  const handleClearHistory = () => {
    setRecentLetters([]);
    localStorage.removeItem('penadigital_history');
    if (user?.email) {
      fetch(`/api/letters?email=${encodeURIComponent(user.email)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const handleOpenRecent = (item: SavedLetterItem) => {
    setFormData(item.formData);
    setGeneratedLetter(item.letter);
    setIsMock(false);
    setGenerationMessage('Dibuka daripada rekod sejarah surat anda.');
    setStep('preview');
  };

  const handleSelectTemplate = (template: LetterTemplate) => {
    setSelectedTemplate(template);
    setStep('form');
  };

  const handleBackToSelector = () => {
    setStep('selector');
  };

  const consumeQuotaOrCredit = () => {
    if (isPro) return;
    if (paidCredits > 0) {
      const next = paidCredits - 1;
      setPaidCredits(next);
      localStorage.setItem('penadigital_credits', next.toString());
      return;
    }
    const updatedQuota = freeLettersUsed + 1;
    setFreeLettersUsed(updatedQuota);
    localStorage.setItem('surat_ai_quota', updatedQuota.toString());
  };

  const handleFormSubmit = async (data: LetterFormData) => {
    if (!isPro && paidCredits <= 0 && freeLettersUsed >= 3) {
      setIsPricingOpen(true);
      return;
    }

    setFormData(data);
    setIsLoading(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok && result.letter) {
        setGeneratedLetter(result.letter);
        setIsMock(result.isMock || false);
        setGenerationMessage(result.message || '');
        saveToHistory(result.letter, data);
        setStep('preview');
        consumeQuotaOrCredit();
      } else {
        const fallback = formatMalaysianLetter(data);
        setGeneratedLetter(fallback);
        setIsMock(true);
        setGenerationMessage('Dijana menggunakan enjin templat standard.');
        saveToHistory(fallback, data);
        setStep('preview');
        consumeQuotaOrCredit();
      }
    } catch (err) {
      console.error('API Error:', err);
      const fallback = formatMalaysianLetter(data);
      setGeneratedLetter(fallback);
      setIsMock(true);
      setGenerationMessage('Menjana secara mod templat tempatan.');
      saveToHistory(fallback, data);
      setStep('preview');
      consumeQuotaOrCredit();
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    if (formData) {
      handleFormSubmit(formData);
    }
  };

  const handleNewLetter = () => {
    setStep('selector');
    setSelectedTemplate(null);
    setGeneratedLetter(null);
  };

  const handleChangeUiLang = (lang: UiLang) => {
    setUiLang(lang);
    localStorage.setItem('penadigital_lang', lang);
  };

  const t = UI_TEXT[uiLang];
  const canUseFeature = isPro || paidCredits > 0 || freeLettersUsed < 3;
  const stepIndex = step === 'selector' ? 1 : step === 'form' ? 2 : 3;

  return (
    <>
      <Header
        freeLettersUsed={freeLettersUsed}
        maxFreeLetters={3}
        isPro={isPro}
        paidCredits={paidCredits}
        onOpenPricing={() => setIsPricingOpen(true)}
        user={user}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
        canInstallPwa={canInstallPwa}
        onTriggerInstallPwa={() => setPwaTriggerCount((c) => c + 1)}
        uiLang={uiLang}
        onChangeUiLang={handleChangeUiLang}
      />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
        {/* Top Module Switcher */}
        <div className="flex justify-center mb-6 no-print">
          <div className="inline-flex flex-wrap justify-center gap-1 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-sm">
            {[
              { id: 'surat', label: t.tabSurat, icon: <FileText className="w-4 h-4" /> },
              { id: 'dialect', label: t.tabDialect, icon: <Languages className="w-4 h-4" /> },
              { id: 'audio', label: t.tabAudio, icon: <Mic className="w-4 h-4" /> },
            ].map((tab) => {
              const active = activeTool === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTool(tab.id as 'surat' | 'dialect' | 'audio')}
                  className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Step Interactive Progress Stepper (Surat mode only) */}
        {activeTool === 'surat' && (
        <div className="max-w-xl mx-auto mb-8 no-print">
          <div className="flex items-center justify-between text-xs font-semibold">
            {[
              { num: 1, label: t.step1 },
              { num: 2, label: t.step2 },
              { num: 3, label: t.step3 },
            ].map((s, i) => {
              const isActive = stepIndex === s.num;
              const isDone = stepIndex > s.num;
              return (
                <React.Fragment key={s.num}>
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num === 1) setStep('selector');
                      if (s.num === 2 && selectedTemplate) setStep('form');
                      if (s.num === 3 && generatedLetter) setStep('preview');
                    }}
                    className="flex items-center space-x-2 cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-100'
                          : isDone
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isDone ? '✓' : s.num}
                    </span>
                    <span
                      className={
                        isActive
                          ? 'text-slate-900 font-bold'
                          : isDone
                          ? 'text-emerald-700 hover:underline'
                          : 'text-slate-400'
                      }
                    >
                      {s.label}
                    </span>
                  </button>
                  {i < 2 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 sm:mx-4 rounded ${
                        stepIndex > s.num ? 'bg-emerald-400' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
        )}

        {paymentSuccess && (
          <div className="mb-6 bg-emerald-500 text-white p-4 rounded-xl shadow-lg flex items-center justify-between animate-fade-in no-print">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-6 h-6 shrink-0" />
              <div>
                <h4 className="font-bold text-sm">Pembayaran FPX Anda Berjaya!</h4>
                <p className="text-xs text-emerald-100">
                  Terima kasih kerana melanggan. Akaun anda kini telah dinaik taraf untuk akses penuh.
                </p>
              </div>
            </div>
            <button
              onClick={() => setPaymentSuccess(false)}
              className="text-white hover:text-emerald-200 text-xs font-semibold px-3 py-1 bg-white/20 rounded-lg"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTool !== 'surat' && (
          <LanguageSuite
            mode={activeTool}
            uiLang={uiLang}
            canUseFeature={canUseFeature}
            onConsumeQuota={consumeQuotaOrCredit}
            onRequireUpgrade={() => setIsPricingOpen(true)}
            isPro={isPro}
          />
        )}

        {activeTool === 'surat' && step === 'selector' && (
          <div className="space-y-12">
            {/* Recent Letters History */}
            {recentLetters.length > 0 && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm font-bold text-slate-800">
                    <History className="w-4 h-4 text-emerald-600" />
                    <span>{t.recentTitle}</span>
                  </div>
                  <button
                    onClick={handleClearHistory}
                    className="text-[11px] text-slate-400 hover:text-red-600 flex items-center space-x-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.clearHistory}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {recentLetters.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleOpenRecent(item)}
                      className="text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition-all flex items-center justify-between gap-2 group"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">{item.title}</div>
                        <div className="text-[11px] text-slate-500">{item.date}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <TemplateSelector
              selectedTemplateId={selectedTemplate?.id || ''}
              onSelectTemplate={handleSelectTemplate}
              uiLang={uiLang}
            />

            {/* Why choose this platform section */}
            <div className="pt-8 border-t border-slate-200">
              <h2 className="text-center text-lg font-bold text-slate-800 mb-6">
                {t.whyTitle}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-start space-x-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {uiLang === 'en' ? 'Official Malaysian Standard' : 'Format Piawai Malaysia'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {uiLang === 'en'
                        ? 'Follows official government & corporate layouts: bold subject, numbered paragraphs from paragraph 2, and formal sign-off.'
                        : 'Mengikut susun atur rasmi kerajaan & korporat: tajuk bold, nombor perenggan bermula perenggan kedua, dan penutup rasmi.'}
                    </p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-start space-x-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {uiLang === 'en' ? 'Ready in Under 30 Seconds' : 'Siap Kurang 30 Saat'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {uiLang === 'en'
                        ? 'No need to search Google for old samples. Just fill in 4–5 quick fields and your letter is ready immediately.'
                        : 'Tak perlu cari contoh di Google atau pening memikirkan ayat. Hanya isi 4–5 ruang ringkas dan surat anda terus siap.'}
                    </p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-start space-x-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                    <FileDown className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {uiLang === 'en' ? 'Word (.docx) & PDF Export' : 'Eksport Word (.docx) & PDF'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {uiLang === 'en'
                        ? 'Download directly as Microsoft Word to edit or save, plus clean A4 PDF print support.'
                        : 'Muat turun terus ke Microsoft Word untuk disimpan atau diedit, serta sokongan cetakan terus PDF bersaiz A4.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SEO & FAQ Section */}
            <div className="bg-slate-100/70 rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center space-x-2 text-slate-900 font-bold text-base">
                <HelpCircle className="w-5 h-5 text-emerald-600" />
                <span>{t.faqTitle}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-1">
                    {uiLang === 'en'
                      ? 'Is this letter format accepted by Malaysian government departments and employers?'
                      : 'Adakah format surat ini diterima jabatan kerajaan dan majikan?'}
                  </h4>
                  <p className="text-slate-600">
                    {uiLang === 'en'
                      ? 'Yes. The layout follows official Malaysian correspondence standards including sender/recipient blocks, reference number, date, underlined uppercase subject, and formal closing.'
                      : 'Ya. Susun atur mematuhi panduan penulisan surat rasmi Malaysia dengan kedudukan alamat, nombor rujukan, tarikh, tajuk huruf besar bergaris, dan penutup "Sekian, terima kasih".'}
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-1">
                    {uiLang === 'en' ? 'Is my personal data stored?' : 'Adakah data peribadi saya disimpan?'}
                  </h4>
                  <p className="text-slate-600">
                    {uiLang === 'en'
                      ? 'Your privacy is our priority (PDPA 2010). Recent letter history is stored locally on your device and can be deleted anytime.'
                      : 'Privasi anda adalah keutamaan kami (PDPA). Rekod sejarah disimpan dalam pelayar peranti anda sendiri dan boleh dipadam bila-bila masa.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTool === 'surat' && step === 'form' && selectedTemplate && (
          <LetterForm
            template={selectedTemplate}
            user={user}
            initialData={formData}
            uiLang={uiLang}
            onBack={handleBackToSelector}
            onSubmit={handleFormSubmit}
            isLoading={isLoading}
          />
        )}

        {activeTool === 'surat' && step === 'preview' && generatedLetter && formData && (
          <LetterPreview
            letter={generatedLetter}
            formData={formData}
            isMock={isMock}
            message={generationMessage}
            onRegenerate={handleRegenerate}
            onEditForm={() => setStep('form')}
            onNewLetter={handleNewLetter}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            © {new Date().getFullYear()} <strong>PenaDigital AI</strong>. {uiLang === 'en' ? 'All Rights Reserved (Malaysia).' : 'Hak Cipta Terpelihara (Malaysia).'}
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/terma" className="hover:underline">{uiLang === 'en' ? 'Terms of Service' : 'Syarat Perkhidmatan'}</Link>
            <span>•</span>
            <Link href="/privasi" className="hover:underline">{uiLang === 'en' ? 'Privacy Policy (PDPA)' : 'Dasar Privasi (PDPA)'}</Link>
            <span>•</span>
            <span className="hover:underline cursor-pointer" onClick={() => setIsPricingOpen(true)}>{uiLang === 'en' ? 'Pricing & Plans' : 'Harga & Pakej'}</span>
          </div>
        </div>
      </footer>

      {/* Modals & PWA Banner */}
      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        user={user}
        isPro={isPro}
        proExpiresAt={proExpiresAt}
        paidCredits={paidCredits}
        uiLang={uiLang}
        onRequireLogin={() => setIsLoginOpen(true)}
        onPaymentVerified={({ plan, expiresAt }) => {
          setPaymentSuccess(true);
          if (plan === 'pay_per_surat') {
            const nextCredits = paidCredits + 1;
            setPaidCredits(nextCredits);
            localStorage.setItem('penadigital_credits', nextCredits.toString());
          } else {
            const exp = expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            setIsPro(true);
            setProExpiresAt(exp);
            localStorage.setItem('penadigital_pro', JSON.stringify({ active: true, expiresAt: exp }));
          }
        }}
      />

      <GoogleLoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <PwaInstallBanner
        onInstallAvailabilityChange={setCanInstallPwa}
        externalTriggerCount={pwaTriggerCount}
      />
    </>
  );
}
