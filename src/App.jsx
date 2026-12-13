import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import TemplateGallery from './components/TemplateGallery';
import CardBuilder from './components/CardBuilder';
import CardExperience from './components/CardExperience';
import AdminDashboard from './components/AdminDashboard';
import { TEMPLATES } from './data/templates';
import { supabase, fetchSurprisePage, fetchTotalPagesCount, incrementPageViews } from './lib/supabase';

function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
}

export default function App() {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const initialSlug = new URLSearchParams(window.location.search).get('p');
  const [isRecipientMode] = useState(Boolean(initialSlug));
  const [view, setView] = useState(initialSlug ? 'experience' : 'gallery'); // gallery | builder | experience
  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0]);
  const [activeCardData, setActiveCardData] = useState(TEMPLATES[0].defaults);
  const [totalPages, setTotalPages] = useState(45013);
  const [loadingSlug, setLoadingSlug] = useState(Boolean(initialSlug));
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [notFoundNotice, setNotFoundNotice] = useState(false);

  // Admin check - determine from user_profiles role via safe query
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user || !supabase) {
      setIsAdmin(false);
      return;
    }
    // Safe check: verify admin role from user_profiles table
    supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        setIsAdmin(data?.role === 'admin' || false);
      })
      .catch(() => {
        setIsAdmin(false);
      });
  }, [user]);

  useEffect(() => {
    if (!initialSlug) {
      fetchTotalPagesCount().then(setTotalPages).catch(() => {});
      return;
    }

    fetchSurprisePage(initialSlug)
      .then((record) => {
        if (record?.expired) {
          setExpiredNotice(true);
        } else if (record && record.data) {
          incrementPageViews(initialSlug);
          setActiveCardData(record.data);
          setView('experience');
        } else {
          setNotFoundNotice(true);
        }
      })
      .catch(() => {
        setNotFoundNotice(true);
      })
      .finally(() => setLoadingSlug(false));
  }, [initialSlug]);

  const handleGoHome = () => {
    if (isRecipientMode) return;
    window.history.replaceState({}, '', '/');
    setView('gallery');
  };

  if (loadingSlug) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-rose-950 via-[#1a0510] to-black text-white p-6 text-center">
        <div className="text-4xl mb-3 animate-bounce">🎁</div>
        <p className="text-sm font-medium text-white/85">Opening your surprise...</p>
      </div>
    );
  }

  if (expiredNotice) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-rose-950 via-[#1a0510] to-black text-white p-6 text-center">
        <div className="text-5xl mb-3">⏳</div>
        <h1 className="text-2xl font-bold mb-2">This Surprise Has Expired</h1>
        <p className="text-xs text-white/75 mb-5 max-w-xs leading-relaxed">
          This private surprise link was set to auto-delete after its viewing window ended.
        </p>
        {!isRecipientMode && (
          <button
            type="button"
            onClick={() => { setExpiredNotice(false); handleGoHome(); }}
            className="px-6 py-2.5 rounded-full bg-amber-400 text-slate-950 font-bold text-xs"
          >
            Create a New Card ✨
          </button>
        )}
      </div>
    );
  }

  if (notFoundNotice) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-rose-950 via-[#1a0510] to-black text-white p-6 text-center">
        <div className="text-5xl mb-3">💌</div>
        <h1 className="text-2xl font-bold mb-2">Surprise Not Found</h1>
        <p className="text-xs text-white/75 max-w-xs leading-relaxed">
          Please double-check the link you received, or ask the sender to share it again.
        </p>
      </div>
    );
  }

  // Admin routes handling - use isAdmin from user_profiles.role
  if (initialSlug === 'admin') {
    return (
      <div className="min-h-[100dvh] flex flex-col overflow-x-hidden">
        <Navbar onGoHome={() => { window.history.replaceState({}, '', '/'); setView('gallery'); }} />
        <AdminDashboard onClose={() => setIsMenuOpen(false)} />
      </div>
    );
  }

  if (isAdmin && initialSlug === 'admin/dashboard') {
    return (
      <div className="min-h-[100dvh] flex flex-col overflow-x-hidden">
        <Navbar onGoHome={() => { window.history.replaceState({}, '', '/'); setView('gallery'); }} />
        <AdminDashboard onClose={() => setIsMenuOpen(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col overflow-x-hidden">
      {!isRecipientMode && view !== 'experience' && <Navbar onGoHome={handleGoHome} />}

      {!isRecipientMode && view === 'gallery' && (
        <TemplateGallery
          totalPages={totalPages}
          onPreviewTemplate={(tpl) => {
            setActiveTemplate(tpl);
            setActiveCardData(tpl.defaults);
            setView('experience');
          }}
          onCustomizeTemplate={(tpl) => {
            setActiveTemplate(tpl);
            setView('builder');
          }}
        />
      )}

      {!isRecipientMode && view === 'builder' && (
        <CardBuilder
          template={activeTemplate}
          onBack={handleGoHome}
          onPreviewData={(tpl, data) => {
            setActiveTemplate(tpl);
            setActiveCardData(data);
            setView('experience');
          }}
        />
      )}

      {(isRecipientMode || view === 'experience') && (
        <CardExperience
          data={activeCardData}
          isRecipient={isRecipientMode}
          onCreateOwn={isRecipientMode ? undefined : handleGoHome}
        />
      )}
    </div>
  );
}