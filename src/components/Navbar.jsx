import React from 'react';
import { Shield, LogOut, Crown, FolderHeart, Ticket, User } from 'lucide-react';
import { BRAND, FREE_TRIAL_LIMIT } from '../config/brand';

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7 flex-shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#9F1239" />
      <rect x="8" y="13" width="16" height="11" rx="2" fill="none" stroke="#FAF7F2" strokeWidth="1.8" />
      <path d="M16 13v11M8 17h16" stroke="#FDE68A" strokeWidth="1.6" />
      <path d="M16 13c-2.6-3.2-6-1.8-4.2 0M16 13c2.6-3.2 6-1.8 4.2 0" fill="none" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Navbar({
  user,
  isAdmin,
  isPro,
  boxCredits = 0,
  freeTrialCredits = null,
  onGoHome,
  onOpenAuth,
  onOpenMyBoxes,
  onOpenUpgrade,
  onOpenAdmin,
  onSignOut,
}) {
  return (
    <nav className="sticky top-0 z-40 backdrop-blur-md border-b border-stone-200/80 bg-[#FAF7F2]/92 text-stone-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left group"
        >
          <BrandMark />
          <div className="flex items-baseline gap-2">
            <span className="serif-luxury font-bold text-xl tracking-tight text-stone-900 group-hover:text-rose-800 transition">
              {BRAND.name}
            </span>
            <span className="hidden sm:inline-block text-[11px] text-stone-500 font-medium">
              {BRAND.tagline}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenMyBoxes}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold transition flex items-center gap-1.5 border border-stone-200"
              >
                <FolderHeart className="w-3.5 h-3.5 text-rose-800" /> My Boxes
              </button>

              {!isPro && boxCredits > 0 && (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 text-xs font-semibold border border-amber-200 hover:bg-amber-100 transition"
                  title="Event Pass Credits"
                >
                  <Ticket className="w-3.5 h-3.5" /> {boxCredits} Event Pass
                </button>
              )}

              {!isPro && boxCredits === 0 && freeTrialCredits !== null && (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    freeTrialCredits > 0
                      ? 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                      : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                  }`}
                  title="Lifetime Free Trial Credits"
                >
                  {freeTrialCredits}/{FREE_TRIAL_LIMIT} Free Left
                </button>
              )}

              {isPro ? (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-200 text-xs font-semibold transition"
                >
                  <Crown className="w-3.5 h-3.5" /> Pro
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="px-3 py-1.5 rounded-lg bg-rose-800 hover:bg-rose-900 text-white text-xs font-semibold transition flex items-center gap-1"
                >
                  Upgrade
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="px-3 py-1.5 rounded-lg bg-stone-200/80 hover:bg-stone-200 text-stone-900 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5 text-rose-800" /> Admin
                </button>
              )}

              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs font-medium transition max-w-[165px]"
                title={user.email}
              >
                <User className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                <span className="truncate">{user.email}</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="p-2 rounded-lg hover:bg-stone-200/70 text-stone-500 hover:text-stone-900 transition"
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
                className="px-3 py-1.5 rounded-lg text-stone-700 hover:text-stone-900 hover:bg-stone-200/60 text-xs font-semibold transition"
              >
                Pricing
              </button>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition"
              >
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
