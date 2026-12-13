import React, { useEffect, useState } from 'react';
import { Sparkles, Database, Shield, Users, LogOut } from 'lucide-react';
import { isSupabaseConfigured, checkPremiumStatus, validatePremiumCode } from '../lib/supabase';

export default function Navbar({ onGoHome }) {
  const { user, supabase } = useAuthState();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user?.email?.endsWith('@priyobox.com')) {
        setAdminLoggedIn(true);
        setAdminUser(session.user);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user?.email?.endsWith('@priyobox.com')) {
        setAdminLoggedIn(true);
        setAdminUser(session.user);
      } else {
        setAdminLoggedIn(false);
        setAdminUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const signOut = async () => {
    await supabase.auth.signOut();
    setAdminLoggedIn(false);
    setAdminUser(null);
    setIsMenuOpen(false);
  };

  return (
    <nav
      className={`sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-rose-100 ${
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

        {/* Admin Menu (visible only to admin) */}
        {adminLoggedIn ? (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsMenuOpen(true)}
              className="p-2 rounded-lg hover:bg-white/10 transition"
              aria-label="Admin menu"
            >
              <Shield className="w-5 h-5" />
            </button>
            {isSupabaseConfigured ? (
              <span className="text-white/80 text-xs">Admin</span>
            ) : (
              <span className="text-white/80 text-xs">Demo</span>
            )}
          </div>
        ) : (
          // Non-admin: Show login/signup links
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => window.location.href = '/admin/signup'}
              className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 transition"
            >
              <Users className="w-3.5 h-3.5" /> Sign Up
            </button>
            <button
              onClick={() => window.location.href = '/admin/login'}
              className="px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-bold shadow-sm flex items-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" /> Log In
            </button>
          </div>
        )}

        {/* Admin Panel Dropdown */}
        {adminLoggedIn && (
          <div
            id="admin-dropdown"
            onClick={() => toggleMenu()}
            className="hidden sm:flex items-center gap-1.5 text-white/80 text-sm"
          >
            <span>Admin</span>
          </div>
        )}

        {/* Mobile Admin Menu */}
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
      {adminLoggedIn && (
        <div
          className={`fixed inset-0 bg-black/40 z-50 opacity-0 transition-opacity duration-300 ${
            isMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Admin Panel Sidebar */}
      {adminLoggedIn && (
        <aside
          className={`fixed top-0 right-0 w-64 h-screen bg-white/95 shadow-2xl z-40 transform translate-x-full transition-transform duration-300 ${
            isMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-6 border-b border-rose-100">
            <h3 className="text-xl font-bold mb-4">Admin Panel</h3>
            <button
              type="button"
              onClick={signOut}
              className="w-full text-left text-sm text-rose-500 mb-6 underline"
            >
              Sign Out
            </button>
          </div>
          <nav className="p-3 space-y-2">
            <button
              onClick={() => window.location.href = '/admin/dashboard'}
              className="w-full px-4 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-slate-950 font-medium text-sm transition"
            >
              Dashboard
            </button>
            <button
              onClick={() => window.location.href = '/admin/codes'}
              className="w-full px-4 py-3 rounded-full bg-amber-600 hover:bg-amber-500 text-slate-950 font-medium text-sm transition"
            >
              Premium Codes
            </button>
            <button
              onClick={() => window.location.href = '/admin/users'}
              className="w-full px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-medium text-sm transition"
            >
              Users
            </button>
          </nav>
        </aside>
      )}

      {/* Mobile Menu */}
      {adminLoggedIn && isMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/40">
          {/* Overlay already rendered above */}
        </div>
      )}

      {/* Mobile Admin Panel */}
      {adminLoggedIn && isMenuOpen && (
        <div
          className="fixed top-0 right-0 w-72 h-screen bg-white/95 shadow-2xl z-40 max-h-screen overflow-y-auto"
        >
          <div className="p-6 border-b border-rose-100">
            <h3 className="text-xl font-bold mb-4">Admin Panel</h3>
            <button
              type="button"
              onClick={signOut}
              className="w-full text-left text-sm text-rose-500 mb-6 underline"
            >
              Sign Out
            </button>
          </div>
          <nav className="p-3 space-y-2">
            <button
              onClick={() => window.location.href = '/admin/dashboard'}
              className="w-full px-4 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-slate-950 font-medium text-sm transition"
            >
              Dashboard
            </button>
            <button
              onClick={() => window.location.href = '/admin/codes'}
              className="w-full px-4 py-3 rounded-full bg-amber-600 hover:bg-amber-500 text-slate-950 font-medium text-sm transition"
            >
              Premium Codes
            </button>
            <button
              onClick={() => window.location.href = '/admin/users'}
              className="w-full px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-medium text-sm transition"
            >
              Users
            </button>
          </nav>
        </div>
      )}
    </nav>
  );
}

// Auth state hook
function useAuthState() {
  const [user, setUser] = useState(null);
  const [supabase, setSupabase] = useState(null);

  useEffect(() => {
    const { supabase: ss } = require('../lib/supabase');
    setSupabase(ss);

    ss.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = ss.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, supabase };
}
