'use client';

import React, { useState } from 'react';
import {
  Languages,
  Mic,
  Sparkles,
  Copy,
  Check,
  Upload,
  AlertCircle,
  Loader2,
  FileAudio,
} from 'lucide-react';

interface LanguageSuiteProps {
  mode: 'dialect' | 'audio';
}

export const LanguageSuite: React.FC<LanguageSuiteProps> = ({ mode }) => {
  // Dialect state
  const [dialectText, setDialectText] = useState('');
  const [sourceDialect, setSourceDialect] = useState('Auto-kesan');
  const [targetStyle, setTargetStyle] = useState<'ms_baku' | 'ms_santai' | 'en_formal'>('ms_baku');
  const [dialectResult, setDialectResult] = useState<{
    detectedDialect?: string;
    translatedText?: string;
    notes?: string;
  } | null>(null);
  const [dialectLoading, setDialectLoading] = useState(false);
  const [dialectError, setDialectError] = useState('');
  const [copiedDialect, setCopiedDialect] = useState(false);

  // Audio state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioMode, setAudioMode] = useState<'transcript' | 'minutes'>('minutes');
  const [audioResult, setAudioResult] = useState<{
    transcript?: string;
    summary?: string;
  } | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [copiedAudio, setCopiedAudio] = useState(false);

  const handleTranslateDialect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialectText.trim()) return;

    setDialectLoading(true);
    setDialectError('');
    setDialectResult(null);

    try {
      const res = await fetch('/api/translate-dialect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: dialectText, sourceDialect, targetStyle }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDialectError(data.error || 'Gagal menterjemah teks.');
      } else {
        setDialectResult(data);
      }
    } catch {
      setDialectError('Ralat rangkaian semasa menghubungi pelayan AI.');
    } finally {
      setDialectLoading(false);
    }
  };

  const handleTranscribeAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) return;

    setAudioLoading(true);
    setAudioError('');
    setAudioResult(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioFile);
      formData.append('mode', audioMode);

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setAudioError(data.error || 'Gagal memproses audio.');
      } else {
        setAudioResult(data);
      }
    } catch {
      setAudioError('Ralat rangkaian semasa memuat naik audio.');
    } finally {
      setAudioLoading(false);
    }
  };

  if (mode === 'dialect') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold">
            <Languages className="w-3.5 h-3.5 text-emerald-600" />
            <span>Fasa 3 · Penterjemah Dialek Malaysia</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tukar Dialek &amp; Manglish ke Bahasa Baku
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            Taip dalam loghat Kelantan, Utara, Sabah, Sarawak, atau Manglish — AI tukarkan kepada Bahasa Melayu Baku atau Formal English.
          </p>
        </div>

        <form onSubmit={handleTranslateDialect} className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dialek Sumber</label>
              <select
                value={sourceDialect}
                onChange={(e) => setSourceDialect(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Auto-kesan">Auto-kesan (Mana-mana dialek Malaysia)</option>
                <option value="Dialek Kelantan">Dialek Kelantan</option>
                <option value="Dialek Utara (Kedah / Penang / Perlis)">Dialek Utara (Kedah / Penang / Perlis)</option>
                <option value="Dialek Terengganu">Dialek Terengganu</option>
                <option value="Dialek Sabah">Dialek Sabah</option>
                <option value="Dialek Sarawak">Dialek Sarawak</option>
                <option value="Dialek Negeri Sembilan">Dialek Negeri Sembilan</option>
                <option value="Manglish (Campur BM & English)">Manglish (Campur BM &amp; English)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Format Hasil</label>
              <select
                value={targetStyle}
                onChange={(e) => setTargetStyle(e.target.value as 'ms_baku' | 'ms_santai' | 'en_formal')}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="ms_baku">🇲🇾 Bahasa Melayu Baku (Rasmi)</option>
                <option value="ms_santai">🇲🇾 Bahasa Melayu Standard (Mesra)</option>
                <option value="en_formal">🇬🇧 Formal English</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">Teks Asal</label>
              <button
                type="button"
                onClick={() =>
                  setDialectText('Kawe nok mitok cuti esok sebb keno gi hospital hantar mok checkup, harap bos boleh lulus.')
                }
                className="text-[11px] text-emerald-700 hover:underline font-medium"
              >
                Cuba Contoh Kelantan
              </button>
            </div>
            <textarea
              required
              rows={4}
              placeholder="Taip ayat dialek atau Manglish di sini..."
              value={dialectText}
              onChange={(e) => setDialectText(e.target.value)}
              className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {dialectError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{dialectError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={dialectLoading}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md disabled:opacity-70"
          >
            {dialectLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sedang Menterjemah...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Terjemah Sekarang</span>
              </>
            )}
          </button>
        </form>

        {dialectResult?.translatedText && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-emerald-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Dikesan: {dialectResult.detectedDialect}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(dialectResult.translatedText || '');
                  setCopiedDialect(true);
                  setTimeout(() => setCopiedDialect(false), 2000);
                }}
                className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 rounded-lg"
              >
                {copiedDialect ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDialect ? 'Disalin!' : 'Salin'}</span>
              </button>
            </div>

            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {dialectResult.translatedText}
            </p>

            {dialectResult.notes && (
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <strong>Nota Bahasa:</strong> {dialectResult.notes}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Audio Transcription mode (Fasa 2)
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold">
          <Mic className="w-3.5 h-3.5 text-emerald-600" />
          <span>Fasa 2 · Transkripsi Audio BM &amp; Manglish</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Tukar Rakaman Kuliah &amp; Mesyuarat Jadi Teks
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
          Muat naik fail audio (`.mp3`, `.wav`, `.m4a`, `.webm` — maks 10MB). AI akan transkripsikan dan hasilkan minit mesyuarat atau nota ringkas secara automatik.
        </p>
      </div>

      <form onSubmit={handleTranscribeAudio} className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'minutes', label: 'Transkripsi + Minit / Nota Ringkas' },
            { id: 'transcript', label: 'Transkripsi Penuh Sahaja' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAudioMode(opt.id as 'transcript' | 'minutes')}
              className={`px-3 py-2 text-xs rounded-lg border font-medium transition-all ${
                audioMode === opt.id
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold ring-1 ring-emerald-500'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/70 transition-colors">
          <input
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
            className="hidden"
            onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
          />
          <div className="flex flex-col items-center space-y-2">
            {audioFile ? (
              <>
                <FileAudio className="w-8 h-8 text-emerald-600" />
                <span className="text-xs font-bold text-slate-800">{audioFile.name}</span>
                <span className="text-[11px] text-slate-500">
                  {(audioFile.size / (1024 * 1024)).toFixed(2)} MB · Klik untuk tukar fail
                </span>
              </>
            ) : (
              <>
                <Upload className="w-8 h-8 text-slate-400" />
                <span className="text-xs font-semibold text-slate-700">
                  Klik untuk pilih fail audio dari peranti anda
                </span>
                <span className="text-[11px] text-slate-500">MP3, WAV, M4A, WEBM (Maksimum 10MB)</span>
              </>
            )}
          </div>
        </label>

        {audioError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={audioLoading || !audioFile}
          className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {audioLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memproses Audio dengan AI...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Jana Transkripsi Sekarang</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-slate-500">
          Privasi PDPA: Fail audio diproses terus secara sementara dan tidak disimpan di pelayan kami.
        </p>
      </form>

      {audioResult && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-emerald-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Hasil Transkripsi</h3>
            <button
              type="button"
              onClick={() => {
                const combined = [audioResult.summary, audioResult.transcript].filter(Boolean).join('\n\n');
                navigator.clipboard.writeText(combined);
                setCopiedAudio(true);
                setTimeout(() => setCopiedAudio(false), 2000);
              }}
              className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 rounded-lg"
            >
              {copiedAudio ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAudio ? 'Disalin!' : 'Salin Semua'}</span>
            </button>
          </div>

          {audioResult.summary && (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
              <div className="text-xs font-bold text-emerald-800">Ringkasan / Minit Mesyuarat:</div>
              <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">{audioResult.summary}</p>
            </div>
          )}

          {audioResult.transcript && (
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-700">Transkripsi Penuh:</div>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {audioResult.transcript}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
