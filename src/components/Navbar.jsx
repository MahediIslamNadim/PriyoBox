import React from 'react';
import { Sparkles, Database, Shield, Users, LogOut, Crown, Gift } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export default function Navbar({
  user,
  isAdmin,
  isPro,
  onGoHome,
  onOpenAuth,
  onOpenMyBoxes,
  onOpenUpgrade,
  onOpenAdmin,
  onSignOut,
}) {
  return (
    <nav className="sticky top-0 z-40 backdrop-blur-md border-b border-rose-100 bg-white/85 text-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-left group"
        >
          <span className="text-2xl">🐾</span>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-rose-600 transition">
              PriyoBox
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold">
              Surprise Maker
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${
              isSupabaseConfigured
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {isSupabaseConfigured ? 'Supabase Live' : 'Local Demo Mode'}
          </span>

          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenMyBoxes}
                className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition flex items-center gap-1.5 border border-rose-200"
              >
                <Gift className="w-3.5 h-3.5" /> My Boxes
              </button>

              {isPro ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200">
                  <Crown className="w-3.5 h-3.5 text-amber-600" /> Pro
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition flex items-center gap-1 shadow-sm"
                >
                  <Crown className="w-3.5 h-3.5" /> Upgrade Pro
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5 text-rose-400" /> Admin
                </button>
              )}

              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition max-w-[160px]"
                title={user.email}
              >
                <Sparkles className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                <span className="truncate">{user.email}</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="p-2 rounded-full hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition flex items-center gap-1"
              >
                <Crown className="w-3.5 h-3.5 text-amber-600" /> Pro
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 transition"
              >
                <Users className="w-3.5 h-3.5" /> Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
