import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import TemplateGallery from './components/TemplateGallery';
import ErrorBoundary from './components/ErrorBoundary';
import { TEMPLATES } from './data/templates';
import {
  supabase,
  fetchSurprisePage,
  fetchTotalPagesCount,
  incrementPageViews,
  fetchUserProfile,
  fetchMyPages,
  isProfilePro,
} from './lib/supabase';

const CardBuilder = lazy(() => import('./components/CardBuilder'));
const CardExperience = lazy(() => import('./components/CardExperience'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const MyBoxesModal = lazy(() => import('./components/MyBoxesModal'));
const UpgradeModal = lazy(() => import('./components/UpgradeModal'));

function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="text-3xl mb-2 animate-bounce">🎁</div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [userPages, setUserPages] = useState([]);
  const [loadingPages, setLoadingPages] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showMyBoxesModal, setShowMyBoxesModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const initialSlug = new URLSearchParams(window.location.search).get('p');
  const initialAdminPath = window.location.pathname === '/admin';
  const [isRecipientMode] = useState(Boolean(initialSlug));
  const [view, setView] = useState(
    initialSlug ? 'experience' : initialAdminPath ? 'admin' : 'gallery'
  ); // gallery | builder | experience | admin

  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0]);
  const [activeCardData, setActiveCardData] = useState(TEMPLATES[0].defaults);
  const [totalPages, setTotalPages] = useState(45013);
  const [loadingSlug, setLoadingSlug] = useState(Boolean(initialSlug));
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [notFoundNotice, setNotFoundNotice] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const isPro = isAdmin || isProfilePro(profile);

  const refreshProfile = useCallback(async (uid) => {
    if (!uid) {
      setProfile(null);
      return;
    }
    const p = await fetchUserProfile(uid);
    setProfile(p);
  }, []);

  const refreshMyPages = useCallback(async (uid) => {
    if (!uid) {
      setUserPages([]);
      return;
    }
    setLoadingPages(true);
    try {
      const pages = await fetchMyPages(uid);
      setUserPages(pages);
    } finally {
      setLoadingPages(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        await refreshProfile(currentUser.id);
      }
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        refreshProfile(currentUser.id);
      } else {
        setProfile(null);
        setUserPages([]);
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshProfile]);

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

  const handleOpenMyBoxes = () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    refreshMyPages(user.id);
    setShowMyBoxesModal(true);
  };

  const handleOpenAdmin = () => {
    if (!isAdmin) return;
    window.history.replaceState({}, '', '/admin');
    setView('admin');
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setUserPages([]);
    setShowAuthModal(false);
    setShowMyBoxesModal(false);
    setShowUpgradeModal(false);
    if (view === 'admin') {
      handleGoHome();
    }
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
            onClick={() => {
              setExpiredNotice(false);
              handleGoHome();
            }}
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

  if (!isRecipientMode && view === 'admin') {
    if (!authReady) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-slate-950 text-white p-6">
          <div className="text-3xl mb-3 animate-spin">⚙️</div>
          <p className="text-sm text-white/75">Checking admin access...</p>
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <ErrorBoundary>
          <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-slate-950 text-white p-6 text-center">
            <div className="text-4xl mb-3">🔒</div>
            <h1 className="text-xl font-bold mb-2">Admin Access Required</h1>
            <p className="text-xs text-white/70 max-w-xs mb-5">
              {user
                ? 'Your account does not have admin permissions.'
                : 'Please sign in with an admin account to view this page.'}
            </p>
            <div className="flex gap-3">
              {!user && (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={handleGoHome}
                className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
              >
                Back to Home
              </button>
            </div>
            <Suspense fallback={null}>
              {showAuthModal && (
                <AuthModal
                  user={user}
                  isAdmin={isAdmin}
                  isPro={isPro}
                  onClose={() => setShowAuthModal(false)}
                  onOpenMyBoxes={handleOpenMyBoxes}
                  onSignOut={handleSignOut}
                />
              )}
            </Suspense>
          </div>
        </ErrorBoundary>
      );
    }

    return (
      <ErrorBoundary>
        <div className="min-h-[100dvh] flex flex-col overflow-x-hidden">
          <Navbar
            user={user}
            isAdmin={isAdmin}
            isPro={isPro}
            onGoHome={handleGoHome}
            onOpenAuth={() => setShowAuthModal(true)}
            onOpenMyBoxes={handleOpenMyBoxes}
            onOpenUpgrade={() => setShowUpgradeModal(true)}
            onOpenAdmin={handleOpenAdmin}
            onSignOut={handleSignOut}
          />
          <Suspense fallback={<PageLoader label="Loading Admin Dashboard..." />}>
            <AdminDashboard onClose={handleGoHome} />
            {showAuthModal && (
              <AuthModal
                user={user}
                isAdmin={isAdmin}
                isPro={isPro}
                onClose={() => setShowAuthModal(false)}
                onOpenMyBoxes={handleOpenMyBoxes}
                onSignOut={handleSignOut}
              />
            )}
            {showMyBoxesModal && (
              <MyBoxesModal
                userPages={userPages}
                loadingPages={loadingPages}
                onRefresh={() => user && refreshMyPages(user.id)}
                onClose={() => setShowMyBoxesModal(false)}
              />
            )}
            {showUpgradeModal && (
              <UpgradeModal
                user={user}
                profile={profile}
                onOpenAuth={() => {
                  setShowUpgradeModal(false);
                  setShowAuthModal(true);
                }}
                onUpgradeSuccess={() => user && refreshProfile(user.id)}
                onClose={() => setShowUpgradeModal(false)}
              />
            )}
          </Suspense>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-[100dvh] flex flex-col overflow-x-hidden">
        {!isRecipientMode && view !== 'experience' && (
          <Navbar
            user={user}
            isAdmin={isAdmin}
            isPro={isPro}
            onGoHome={handleGoHome}
            onOpenAuth={() => setShowAuthModal(true)}
            onOpenMyBoxes={handleOpenMyBoxes}
            onOpenUpgrade={() => setShowUpgradeModal(true)}
            onOpenAdmin={handleOpenAdmin}
            onSignOut={handleSignOut}
          />
        )}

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

        <Suspense fallback={<PageLoader label="Loading..." />}>
          {!isRecipientMode && view === 'builder' && (
            <CardBuilder
              template={activeTemplate}
              user={user}
              isPro={isPro}
              onOpenUpgrade={() => setShowUpgradeModal(true)}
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

          {!isRecipientMode && showAuthModal && (
            <AuthModal
              user={user}
              isAdmin={isAdmin}
              isPro={isPro}
              onClose={() => setShowAuthModal(false)}
              onOpenMyBoxes={handleOpenMyBoxes}
              onSignOut={handleSignOut}
            />
          )}

          {!isRecipientMode && showMyBoxesModal && (
            <MyBoxesModal
              userPages={userPages}
              loadingPages={loadingPages}
              onRefresh={() => user && refreshMyPages(user.id)}
              onClose={() => setShowMyBoxesModal(false)}
            />
          )}

          {!isRecipientMode && showUpgradeModal && (
            <UpgradeModal
              user={user}
              profile={profile}
              onOpenAuth={() => {
                setShowUpgradeModal(false);
                setShowAuthModal(true);
              }}
              onUpgradeSuccess={() => user && refreshProfile(user.id)}
              onClose={() => setShowUpgradeModal(false)}
            />
          )}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}