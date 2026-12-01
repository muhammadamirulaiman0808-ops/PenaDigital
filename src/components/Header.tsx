'use client';

import React from 'react';
import { Sparkles, Crown, FileText, LogIn, LogOut, CheckCircle2, Smartphone } from 'lucide-react';
import { GoogleUser } from '@/types/auth';

interface HeaderProps {
  freeLettersUsed: number;
  maxFreeLetters: number;
  isPro?: boolean;
  paidCredits?: number;
  onOpenPricing: () => void;
  user: GoogleUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  canInstallPwa?: boolean;
  onTriggerInstallPwa?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  freeLettersUsed,
  maxFreeLetters,
  isPro = false,
  paidCredits = 0,
  onOpenPricing,
  user,
  onOpenLogin,
  onLogout,
  canInstallPwa = false,
  onTriggerInstallPwa,
}) => {
  const remaining = Math.max(0, maxFreeLetters - freeLettersUsed);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">PenaDigital AI</span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                Malaysia 🇲🇾
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden md:block">Penjana Surat Rasmi Standard Kerajaan & Korporat</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {isPro ? (
            <div className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-bold text-emerald-800">
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>PRO AKTIF · Tanpa Had</span>
            </div>
          ) : paidCredits > 0 ? (
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs font-medium text-amber-900">
              <FileText className="w-4 h-4 text-amber-600" />
              <span>Kredit: <strong>{paidCredits}</strong> surat</span>
            </div>
          ) : (
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-medium text-slate-700">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Had Percuma: <strong className="text-emerald-700">{remaining}/{maxFreeLetters}</strong> surat</span>
            </div>
          )}

          {canInstallPwa && onTriggerInstallPwa && (
            <button
              onClick={onTriggerInstallPwa}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              title="Pasang sebagai Aplikasi (PWA)"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pasang App</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center space-x-2 bg-emerald-50/80 border border-emerald-200 rounded-lg pl-2 pr-1.5 py-1">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-6 h-6 rounded-full border border-emerald-300"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-xs font-bold text-slate-800 max-w-[110px] truncate flex items-center gap-1">
                  {user.name}
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                </span>
                <span className="text-[10px] text-emerald-700 max-w-[120px] truncate">{user.email}</span>
              </div>
              <button
                onClick={onLogout}
                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                title="Log Keluar"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 shadow-sm transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-600" />
              <span>Log Masuk</span>
            </button>
          )}

          <button
            onClick={onOpenPricing}
            className={`flex items-center space-x-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all ${
              isPro
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white'
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>{isPro ? 'Pro Aktif' : <>Pro <span className="hidden sm:inline">(RM10)</span></>}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
