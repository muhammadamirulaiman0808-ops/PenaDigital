'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { LetterTemplate, LetterFormData, LetterTone, LetterLanguage } from '@/types/letter';
import { GoogleUser } from '@/types/auth';
import { UiLang } from '@/lib/i18n';
import {
  validatePersonName,
  validateMalaysianPhone,
  validateEmail,
  validateAddress,
  validateSubject,
  FieldFeedback,
} from '@/lib/validation';
import {
  ArrowLeft,
  Sparkles,
  HelpCircle,
  Building,
  User,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
} from 'lucide-react';

interface LetterFormProps {
  template: LetterTemplate;
  user: GoogleUser | null;
  initialData?: LetterFormData | null;
  uiLang?: UiLang;
  onBack: () => void;
  onSubmit: (formData: LetterFormData) => void;
  isLoading: boolean;
}

const FeedbackBadge: React.FC<{
  feedback: FieldFeedback;
  onApplySuggestion?: (val: string) => void;
}> = ({ feedback, onApplySuggestion }) => {
  if (feedback.status === 'empty' || (!feedback.message && feedback.status === 'valid')) {
    return null;
  }

  if (feedback.status === 'valid') {
    return (
      <p className="mt-1 text-[11px] text-emerald-700 flex items-center gap-1">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{feedback.message}</span>
      </p>
    );
  }

  if (feedback.status === 'warning') {
    return (
      <p className="mt-1 text-[11px] text-amber-700 flex items-center gap-1">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{feedback.message}</span>
      </p>
    );
  }

  return (
    <div className="mt-1 text-[11px] text-red-600 flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{feedback.message}</span>
      </span>
      {feedback.suggestion && onApplySuggestion && (
        <button
          type="button"
          onClick={() => onApplySuggestion(feedback.suggestion!)}
          className="px-2 py-0.5 bg-red-100 hover:bg-red-200 text-red-800 font-bold rounded underline"
        >
          Betulkan
        </button>
      )}
    </div>
  );
};

const getInputBorderClass = (touched: boolean, feedback: FieldFeedback) => {
  if (!touched || feedback.status === 'empty') {
    return 'border-slate-200 focus:ring-emerald-500';
  }
  if (feedback.status === 'error') {
    return 'border-red-400 bg-red-50/40 focus:ring-red-400';
  }
  if (feedback.status === 'warning') {
    return 'border-amber-400 bg-amber-50/30 focus:ring-amber-400';
  }
  return 'border-emerald-400 bg-emerald-50/20 focus:ring-emerald-500';
};

export const LetterForm: React.FC<LetterFormProps> = ({
  template,
  user,
  initialData = null,
  uiLang = 'ms',
  onBack,
  onSubmit,
  isLoading,
}) => {
  const [formData, setFormData] = useState<LetterFormData>(() => {
    if (initialData && initialData.templateId === template.id) {
      return initialData;
    }
    return {
      templateId: template.id,
      language: uiLang,
      senderName: user?.name || '',
      senderPhone: '',
      senderEmail: user?.email || '',
      senderAddress: '',
      recipientTitle: '',
      recipientCompany: '',
      recipientAddress: '',
      salutation: template.defaultSalutation,
      letterDate: new Date().toLocaleDateString('ms-MY', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      refNo: '',
      tone: 'formal',
      subject: template.defaultSubject,
      specificData: {},
      additionalNotes: '',
    };
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState('');

  // Auto-fill when user signs in with Google while on the form
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        senderName: prev.senderName || user.name,
        senderEmail: prev.senderEmail || user.email,
      }));
    }
  }, [user]);

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSpecificChange = (key: string, val: string) => {
    setFormData((prev) => ({
      ...prev,
      specificData: {
        ...prev.specificData,
        [key]: val,
      },
    }));
  };

  // Real-time validations
  const nameFb = useMemo(() => validatePersonName(formData.senderName), [formData.senderName]);
  const phoneFb = useMemo(() => validateMalaysianPhone(formData.senderPhone, true), [formData.senderPhone]);
  const emailFb = useMemo(
    () => validateEmail(formData.senderEmail || '', false),
    [formData.senderEmail]
  );
  const senderAddrFb = useMemo(
    () => validateAddress(formData.senderAddress),
    [formData.senderAddress]
  );
  const recipientAddrFb = useMemo(
    () => validateAddress(formData.recipientAddress),
    [formData.recipientAddress]
  );
  const subjectFb = useMemo(() => validateSubject(formData.subject), [formData.subject]);

  const isGoogleVerifiedEmail = Boolean(
    user?.emailVerified &&
      formData.senderEmail &&
      formData.senderEmail.trim().toLowerCase() === user.email.toLowerCase()
  );

  // Interactive completeness meter
  const completenessPercent = useMemo(() => {
    const requiredTemplateFields = template.fields.filter((f) => f.required);
    const checks = [
      nameFb.status === 'valid',
      phoneFb.status === 'valid',
      senderAddrFb.status === 'valid' || senderAddrFb.status === 'warning',
      formData.recipientTitle.trim().length >= 2,
      formData.recipientCompany.trim().length >= 2,
      recipientAddrFb.status === 'valid' || recipientAddrFb.status === 'warning',
      subjectFb.status === 'valid' || subjectFb.status === 'warning',
      ...requiredTemplateFields.map((f) => Boolean(formData.specificData[f.key]?.trim())),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [
    nameFb,
    phoneFb,
    senderAddrFb,
    recipientAddrFb,
    subjectFb,
    formData,
    template.fields,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    // Mark core fields touched
    setTouched({
      senderName: true,
      senderPhone: true,
      senderEmail: true,
      senderAddress: true,
      recipientTitle: true,
      recipientCompany: true,
      recipientAddress: true,
      subject: true,
    });

    // Rigid checks: block only when genuine format errors exist
    if (nameFb.status === 'error') {
      setSubmitError(nameFb.message || 'Sila semak Nama Penuh anda.');
      return;
    }
    if (phoneFb.status === 'error') {
      setSubmitError(phoneFb.message || 'Sila masukkan No. Telefon Malaysia yang sah.');
      return;
    }
    if (emailFb.status === 'error') {
      setSubmitError(emailFb.message || 'Sila betulkan format Emel anda.');
      return;
    }
    if (senderAddrFb.status === 'error' || recipientAddrFb.status === 'error') {
      setSubmitError('Sila lengkapkan alamat pengirim dan penerima.');
      return;
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tukar Templat</span>
        </button>

        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          {template.name}
        </span>
      </div>

      {/* Interactive Completeness Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">Kelengkapan Maklumat Surat</span>
          <span className="font-extrabold text-emerald-700">{completenessPercent}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
            style={{ width: `${completenessPercent}%` }}
          />
        </div>
      </div>

      {/* Guidance box */}
      <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 flex items-start space-x-3 text-xs text-amber-900">
        <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold block text-amber-950 mb-0.5">Panduan Templat:</strong>
          <span>{template.guidance}</span>
        </div>
      </div>

      {/* SECTION 1: Pengirim */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <User className="w-4 h-4 text-emerald-600" />
            <span>1. Maklumat Anda (Pengirim)</span>
          </div>
          {user && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Auto-isi Google
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Penuh <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Cth: Muhammad Danish bin Roslan"
              value={formData.senderName}
              onBlur={() => markTouched('senderName')}
              onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
              className={`w-full text-xs px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none transition-colors ${getInputBorderClass(
                !!touched.senderName,
                nameFb
              )}`}
            />
            {touched.senderName && <FeedbackBadge feedback={nameFb} />}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              No. Telefon (Malaysia) <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              required
              placeholder="Cth: 013-4567890"
              value={formData.senderPhone}
              onBlur={() => markTouched('senderPhone')}
              onChange={(e) => setFormData({ ...formData, senderPhone: e.target.value })}
              className={`w-full text-xs px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none transition-colors ${getInputBorderClass(
                !!touched.senderPhone,
                phoneFb
              )}`}
            />
            {touched.senderPhone && <FeedbackBadge feedback={phoneFb} />}
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Alamat Emel <span className="text-slate-400 font-normal">(Pilihan — mesti sah jika diisi)</span>
              </label>
              {isGoogleVerifiedEmail && (
                <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Emel Disahkan Google
                </span>
              )}
            </div>
            <input
              type="email"
              placeholder="Cth: nama@gmail.com"
              value={formData.senderEmail || ''}
              onBlur={() => markTouched('senderEmail')}
              onChange={(e) => setFormData({ ...formData, senderEmail: e.target.value })}
              className={`w-full text-xs px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none transition-colors ${getInputBorderClass(
                !!touched.senderEmail,
                emailFb
              )}`}
            />
            {touched.senderEmail && (
              <FeedbackBadge
                feedback={emailFb}
                onApplySuggestion={(fixed) => setFormData({ ...formData, senderEmail: fixed })}
              />
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Pengirim <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              placeholder="Cth: No. 12, Jalan Desa Permai 4, 43000 Kajang, Selangor Darul Ehsan"
              value={formData.senderAddress}
              onBlur={() => markTouched('senderAddress')}
              onChange={(e) => setFormData({ ...formData, senderAddress: e.target.value })}
              className={`w-full text-xs px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none transition-colors ${getInputBorderClass(
                !!touched.senderAddress,
                senderAddrFb
              )}`}
            />
            {touched.senderAddress && <FeedbackBadge feedback={senderAddrFb} />}
          </div>
        </div>
      </div>

      {/* SECTION 2: Penerima */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-slate-100 text-slate-900 font-bold text-sm">
          <Building className="w-4 h-4 text-emerald-600" />
          <span>2. Maklumat Penerima (Organisasi / Majikan / Pihak Berkuasa)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jawatan Penerima <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Cth: Pengarah Urusan / Pegawai Aduan Awam / Dekan"
              value={formData.recipientTitle}
              onChange={(e) => setFormData({ ...formData, recipientTitle: e.target.value })}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Organisasi / Syarikat <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Cth: Majlis Perbandaran Kajang / Syarikat Maju Sdn Bhd"
              value={formData.recipientCompany}
              onChange={(e) => setFormData({ ...formData, recipientCompany: e.target.value })}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap Penerima <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              placeholder="Cth: Menara MPKj, Jalan Cempaka Putih, 43000 Kajang, Selangor"
              value={formData.recipientAddress}
              onBlur={() => markTouched('recipientAddress')}
              onChange={(e) => setFormData({ ...formData, recipientAddress: e.target.value })}
              className={`w-full text-xs px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none transition-colors ${getInputBorderClass(
                !!touched.recipientAddress,
                recipientAddrFb
              )}`}
            />
            {touched.recipientAddress && <FeedbackBadge feedback={recipientAddrFb} />}
          </div>
        </div>
      </div>

      {/* SECTION 3: Butiran Khusus Surat */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-slate-100 text-slate-900 font-bold text-sm">
          <FileText className="w-4 h-4 text-emerald-600" />
          <span>3. Butiran Surat: {template.name}</span>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarikh Surat
              </label>
              <input
                type="text"
                value={formData.letterDate}
                onChange={(e) => setFormData({ ...formData, letterDate: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Rujukan <span className="text-slate-400 font-normal">(Pilihan)</span>
              </label>
              <input
                type="text"
                placeholder="Cth: RUJ/2026/01"
                value={formData.refNo || ''}
                onChange={(e) => setFormData({ ...formData, refNo: e.target.value })}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tajuk Surat (Huruf Besar Mengikut Standard)
            </label>
            <input
              type="text"
              value={formData.subject}
              onBlur={() => markTouched('subject')}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className={`w-full text-xs font-semibold px-3 py-2 bg-slate-50 border rounded-lg focus:bg-white focus:ring-2 focus:outline-none uppercase ${getInputBorderClass(
                true,
                subjectFb
              )}`}
            />
            <FeedbackBadge feedback={subjectFb} />
          </div>

          {template.fields.map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  required={field.required}
                  rows={3}
                  placeholder={field.placeholder}
                  value={formData.specificData[field.key] || ''}
                  onChange={(e) => handleSpecificChange(field.key, e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              ) : (
                <input
                  type="text"
                  required={field.required}
                  placeholder={field.placeholder}
                  value={formData.specificData[field.key] || ''}
                  onChange={(e) => handleSpecificChange(field.key, e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              )}
            </div>
          ))}

          {/* Bahasa Surat (Dwi-Bahasa) */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bahasa Surat (Dwi-Bahasa):
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'ms', label: '🇲🇾 Bahasa Melayu (Standard JPA)' },
                { id: 'en', label: '🇬🇧 English (Formal / Business)' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, language: lang.id as LetterLanguage })}
                  className={`px-3 py-2 text-xs rounded-lg border font-medium transition-all text-center ${
                    (formData.language || 'ms') === lang.id
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Nada Surat */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tahap Nada Surat:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'formal', label: 'Rasmi & Sopan (Standard)' },
                { id: 'sangat_formal', label: 'Sangat Formal & Tertib' },
                { id: 'ringkas', label: 'Ringkas & Padat' },
              ].map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, tone: tone.id as LetterTone })}
                  className={`px-3 py-2 text-xs rounded-lg border font-medium transition-all text-center ${
                    formData.tone === tone.id
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {submitError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* SUBMIT BUTTON */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center space-x-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Menjana Surat Rasmi Mengikut Standard...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Jana Surat Rasmi Sekarang</span>
            </>
          )}
        </button>
        <p className="text-[11px] text-center text-slate-500 mt-2">
          Format menepati garis panduan surat rasmi JPA Malaysia & boleh disunting sebelum dimuat turun.
        </p>
      </div>
    </form>
  );
};
