import React, { useEffect, useState } from 'react';
import { Sparkles, Database, Shield, Users, LogOut, Crown } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import AuthModal from './AuthModal';
import MyBoxesModal from './MyBoxesModal';
import UpgradeModal from './UpgradeModal';

export default function Navbar({ onGoHome }) {
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showMyBoxesModal, setShowMyBoxesModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user?.email?.endsWith('@priyobox.com')) {
        setAdminLoggedIn(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user?.email?.endsWith('@priyobox.com')) {
        setAdminLoggedIn(true);
      } else {
        setAdminLoggedIn(false);
        setShowAuthModal(false);
        setShowMyBoxesModal(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setAdminLoggedIn(false);
    setUser(null);
    setShowAuthModal(false);
    setShowMyBoxesModal(false);
    setShowUpgradeModal(false);
    setIsMenuOpen(false);
  };

  const handleUpgradeSuccess = () => {
    // Refresh user profile to show updated status
    if (supabase && user) {
      supabase.auth.refreshSession();
    }
  };

  return (
    <nav
      className={`sticky top-0 z-40 backdrop-blur-md border-b border-rose-100 ${
        adminLoggedIn ? 'bg-rose-900 text-white' : 'bg-white/85 text-slate-900'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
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
              Free Surprise Maker
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2.5">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${
              isSupabaseConfigured
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {isSupabaseConfigured ? 'Supabase Live' : 'Local Demo Mode'}
          </span>
        </div>

        {/* Modals */}
        {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
        {showMyBoxesModal && <MyBoxesModal onClose={() => setShowMyBoxesModal(false)} />}
        {showUpgradeModal && <UpgradeModal onClose={() => setShowUpgradeModal(false)} onUpgradeSuccess={handleUpgradeSuccess} />}

        {/* Admin Menu / My Boxes (visible only to admin) */}
        {adminLoggedIn ? (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowMyBoxesModal(true)}
              className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-xs font-bold transition flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> My Boxes
            </button>
            <button
              onClick={() => setIsMenuOpen(true)}
              className="p-2 rounded-lg hover:bg-white/10 transition"
              aria-label="Admin menu"
            >
              <Shield className="w-5 h-5" />
            </button>
            {isSupabaseConfigured ? (
              <span className="text-white/80 text-xs hidden sm:inline">Admin</span>
            ) : (
              <span className="text-white/80 text-xs hidden sm:inline">Demo</span>
            )}
          </div>
) : (
          // Non-admin: Show Sign In button
          user === null ? (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 transition"
              >
                <Users className="w-3.5 h-3.5" /> Sign In
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium hover:bg-emerald-200 transition"
              >
                <Crown className="w-3.5 h-3.5 mr-1" /> Upgrade Pro
              </button>
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 transition"
              >
                <Users className="w-3.5 h-3.5" /> Sign In
              </button>
            </div>
          )
        )}

        {/* Mobile Admin Menu Button */}
        {adminLoggedIn && (
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-white/10 transition"
            aria-label="Open admin menu"
          >
            <Shield className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Admin Panel Overlay */}
      {adminLoggedIn && isMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 transition-opacity"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Admin Panel Sidebar */}
      {adminLoggedIn && isMenuOpen && (
        <aside
          className="fixed top-0 right-0 w-72 h-screen bg-white shadow-2xl z-50 flex flex-col text-slate-900"
        >
          <div className="p-6 border-b border-rose-100 flex items-center justify-between">
            <h3 className="text-xl font-bold">Admin Panel</h3>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className="text-slate-400 hover:text-slate-600 text-lg font-bold"
            >
              &times;
            </button>
          </div>
          <div className="p-6 border-b border-rose-100 bg-rose-50/50">
            <p className="text-xs text-slate-500 mb-1">Signed in as</p>
            <p className="text-sm font-semibold text-slate-800 truncate">{user?.email || 'Admin'}</p>
          </div>
          <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
            <button
              onClick={() => {
                setIsMenuOpen(false);
                setShowMyBoxesModal(true);
              }}
              className="w-full text-left px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-sm transition flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> My Boxes Dashboard
            </button>
            <button
              onClick={() => {
                setIsMenuOpen(false);
                window.location.href = '/admin/dashboard';
              }}
              className="w-full text-left px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition flex items-center gap-2"
            >
              <Shield className="w-4 h-4" /> Main Dashboard
            </button>
            <button
              onClick={() => {
                setIsMenuOpen(false);
                window.location.href = '/admin/codes';
              }}
              className="w-full text-left px-4 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-sm transition flex items-center gap-2"
            >
              🔑 Premium Codes
            </button>
            <button
              onClick={() => {
                setIsMenuOpen(false);
                window.location.href = '/admin/users';
              }}
              className="w-full text-left px-4 py-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold text-sm transition flex items-center gap-2"
            >
              👥 User Management
            </button>
          </nav>
          <div className="p-4 border-t border-rose-100">
            <button
              type="button"
              onClick={signOut}
              className="w-full px-4 py-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold text-sm transition flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </aside>
      )}
    </nav>
  );
}
