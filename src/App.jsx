import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Loader2, Lock, Clock, Mail, Ban } from 'lucide-react';
import Navbar from './components/Navbar';
import TemplateGallery from './components/TemplateGallery';
import ErrorBoundary from './components/ErrorBoundary';
import { TEMPLATES } from './data/templates';
import {
  supabase,
  fetchPagePublicMeta,
  unlockSurprisePage,
  fetchTotalPagesCount,
  incrementPageViews,
  fetchUserProfile,
  fetchMyPages,
  isProfilePro,
  getUserBoxCredits,
  getUserFreeTrialCredits,
} from './lib/supabase';

const CardBuilder = lazy(() => import('./components/CardBuilder'));
const CardExperience = lazy(() => import('./components/CardExperience'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const MyBoxesModal = lazy(() => import('./components/MyBoxesModal'));
const UpgradeModal = lazy(() => import('./components/UpgradeModal'));
const LegalModal = lazy(() => import('./components/LegalModal'));

function getInitialSlug() {
  const querySlug = new URLSearchParams(window.location.search).get('p');
  if (querySlug) return querySlug.trim();
  const match = window.location.pathname.match(/^\/b\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]).trim() : '';
}

function getInitialLegalSection() {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/privacy') return 'privacy';
  if (path === '/terms') return 'terms';
  if (path === '/refund-policy' || path === '/refund') return 'refund';
  if (path === '/contact') return 'contact';
  return null;
}

function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center gap-3">
      <Loader2 className="w-5 h-5 animate-spin text-stone-500" />
      <p className="text-xs font-medium text-stone-500">{label}</p>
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
  const [legalSection, setLegalSection] = useState(() => getInitialLegalSection());

  const [initialSlug] = useState(() => getInitialSlug());
  const initialAdminPath = window.location.pathname === '/admin';
  const [isRecipientMode] = useState(Boolean(initialSlug));
  const [view, setView] = useState(
    initialSlug ? 'experience' : initialAdminPath ? 'admin' : 'gallery'
  ); // gallery | builder | experience | admin

  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0]);
  const [activeCardData, setActiveCardData] = useState(initialSlug ? null : TEMPLATES[0].defaults);
  const [previewOrigin, setPreviewOrigin] = useState('gallery'); // gallery | builder
  const [lockedMeta, setLockedMeta] = useState(null);
  const [activeSlug, setActiveSlug] = useState(initialSlug || '');
  const [duplicateInitialData, setDuplicateInitialData] = useState(null);
  const [editingPage, setEditingPage] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingSlug, setLoadingSlug] = useState(Boolean(initialSlug));
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [suspendedNotice, setSuspendedNotice] = useState(false);
  const [notFoundNotice, setNotFoundNotice] = useState(false);

  const isAdmin = profile?.role === 'admin';
  const isPro = isAdmin || isProfilePro(profile);
  const boxCredits = getUserBoxCredits(profile);
  const freeTrialCredits = getUserFreeTrialCredits(profile);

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

    fetchPagePublicMeta(initialSlug)
      .then((res) => {
        if (!res || res.status === 'not_found') {
          setNotFoundNotice(true);
        } else if (res.status === 'suspended') {
          setSuspendedNotice(true);
        } else if (res.status === 'expired') {
          setExpiredNotice(true);
        } else if (res.status === 'legacy_full' && res.record?.data) {
          incrementPageViews(initialSlug);
          setActiveSlug(initialSlug);
          setLockedMeta(null);
          setActiveCardData(res.record.data);
          setView('experience');
        } else if (res.status === 'ok') {
          setActiveSlug(initialSlug);
          setLockedMeta(res);
          setActiveCardData(null);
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

  const handleUnlockWithPin = useCallback(
    async (pin) => {
      if (!activeSlug) return { ok: false, status: 'not_found' };
      const res = await unlockSurprisePage(activeSlug, pin);
      if (res?.status === 'unlocked' && res.page?.data) {
        setActiveCardData(res.page.data);
        setLockedMeta(null);
        return { ok: true, data: res.page.data };
      }
      return { ok: false, status: res?.status || 'wrong_pin', unlockAt: res?.unlockAt };
    },
    [activeSlug]
  );

  const handleGoHome = () => {
    if (isRecipientMode) return;
    window.history.replaceState({}, '', '/');
    setEditingPage(null);
    setDuplicateInitialData(null);
    setLockedMeta(null);
    setView('gallery');
  };

  const handleExitPreview = () => {
    if (isRecipientMode) return;
    if (previewOrigin === 'builder') {
      setView('builder');
      return;
    }
    handleGoHome();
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

  const handleEditBox = (page) => {
    const matchedTemplate = TEMPLATES.find((t) => t.id === page.template_id) || TEMPLATES[0];
    setActiveTemplate(matchedTemplate);
    setEditingPage(page);
    setDuplicateInitialData(null);
    setShowMyBoxesModal(false);
    window.history.replaceState({}, '', '/');
    setView('builder');
  };

  const handleDuplicateBox = (page) => {
    const matchedTemplate = TEMPLATES.find((t) => t.id === page.template_id) || TEMPLATES[0];
    setActiveTemplate(matchedTemplate);
    setEditingPage(null);
    setDuplicateInitialData(page.data || {});
    setShowMyBoxesModal(false);
    window.history.replaceState({}, '', '/');
    setView('builder');
  };

  const handleOpenLegal = (section) => {
    setLegalSection(section);
  };

  const handleCloseLegal = () => {
    setLegalSection(null);
    if (['/privacy', '/terms', '/refund-policy', '/refund', '/contact'].includes(window.location.pathname)) {
      window.history.replaceState({}, '', '/');
    }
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
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#18070d] text-white p-6 text-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-amber-200/80" />
        <p className="text-xs font-medium text-white/75 tracking-wide">Opening your card...</p>
      </div>
    );
  }

  if (suspendedNotice) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FAF7F2] text-stone-900 p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-center mb-4">
          <Ban className="w-5 h-5" />
        </div>
        <h1 className="serif-luxury text-2xl font-semibold mb-2">This Page Is Unavailable</h1>
        <p className="text-xs text-stone-600 max-w-xs leading-relaxed">
          This link has been suspended due to a policy violation.
        </p>
      </div>
    );
  }

  if (expiredNotice) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FAF7F2] text-stone-900 p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 text-stone-700 flex items-center justify-center mb-4">
          <Clock className="w-5 h-5" />
        </div>
        <h1 className="serif-luxury text-2xl font-semibold mb-2">This Card Has Expired</h1>
        <p className="text-xs text-stone-600 mb-5 max-w-xs leading-relaxed">
          This private link was set to expire after its viewing window ended.
        </p>
        <a
          href="/"
          className="px-5 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition"
        >
          Create a Card
        </a>
      </div>
    );
  }

  if (notFoundNotice) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FAF7F2] text-stone-900 p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 text-stone-700 flex items-center justify-center mb-4">
          <Mail className="w-5 h-5" />
        </div>
        <h1 className="serif-luxury text-2xl font-semibold mb-2">Card Not Found</h1>
        <p className="text-xs text-stone-600 max-w-xs leading-relaxed">
          Please double-check the link you received, or ask the sender to share it again.
        </p>
      </div>
    );
  }

  if (!isRecipientMode && view === 'admin') {
    if (!authReady) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-stone-950 text-white p-6 gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-stone-400" />
          <p className="text-xs text-stone-400">Checking admin access...</p>
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <ErrorBoundary>
          <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-stone-950 text-white p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-stone-900 border border-stone-800 text-stone-300 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="serif-luxury text-xl font-semibold mb-2">Admin Access Required</h1>
            <p className="text-xs text-stone-400 max-w-xs mb-5">
              {user
                ? 'Your account does not have admin permissions.'
                : 'Sign in with an admin account to view this page.'}
            </p>
            <div className="flex gap-3">
              {!user && (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-5 py-2.5 rounded-lg bg-rose-800 hover:bg-rose-900 text-white text-xs font-semibold transition"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={handleGoHome}
                className="px-5 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold transition"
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
                  boxCredits={boxCredits}
                  freeTrialCredits={freeTrialCredits}
                  onClose={() => setShowAuthModal(false)}
                  onOpenMyBoxes={handleOpenMyBoxes}
                  onOpenUpgrade={() => setShowUpgradeModal(true)}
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
            boxCredits={boxCredits}
            freeTrialCredits={freeTrialCredits}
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
                boxCredits={boxCredits}
                freeTrialCredits={freeTrialCredits}
                onClose={() => setShowAuthModal(false)}
                onOpenMyBoxes={handleOpenMyBoxes}
                onOpenUpgrade={() => setShowUpgradeModal(true)}
                onSignOut={handleSignOut}
              />
            )}
            {showMyBoxesModal && (
              <MyBoxesModal
                userPages={userPages}
                isPro={isPro}
                boxCredits={boxCredits}
                freeTrialCredits={freeTrialCredits}
                loadingPages={loadingPages}
                onRefresh={() => user && refreshMyPages(user.id)}
                onEdit={handleEditBox}
                onDuplicate={handleDuplicateBox}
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
            boxCredits={boxCredits}
            freeTrialCredits={freeTrialCredits}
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
              setActiveSlug('');
              setLockedMeta(null);
              setActiveCardData(tpl.defaults);
              setPreviewOrigin('gallery');
              setView('experience');
            }}
            onCustomizeTemplate={(tpl) => {
              setActiveTemplate(tpl);
              setEditingPage(null);
              setDuplicateInitialData(null);
              setPreviewOrigin('gallery');
              setView('builder');
            }}
            onOpenUpgrade={() => setShowUpgradeModal(true)}
            onOpenLegal={handleOpenLegal}
          />
        )}

        <Suspense fallback={<PageLoader label="Loading..." />}>
          {!isRecipientMode && (view === 'builder' || (view === 'experience' && previewOrigin === 'builder')) && (
            <div className={view === 'experience' ? 'hidden' : ''}>
              <CardBuilder
                template={activeTemplate}
                initialData={duplicateInitialData}
                editingPage={editingPage}
                user={user}
                isPro={isPro}
                boxCredits={boxCredits}
                freeTrialCredits={freeTrialCredits}
                onOpenUpgrade={() => setShowUpgradeModal(true)}
                onBoxSaved={() => {
                  if (user) {
                    refreshProfile(user.id);
                    refreshMyPages(user.id);
                  }
                }}
                onBack={handleGoHome}
                onPreviewData={(tpl, data, previewSlug = '') => {
                  setActiveTemplate(tpl);
                  setActiveSlug(previewSlug || '');
                  setLockedMeta(null);
                  setActiveCardData(data);
                  setPreviewOrigin('builder');
                  setView('experience');
                }}
              />
            </div>
          )}

          {(isRecipientMode || view === 'experience') && (
            <CardExperience
              data={activeCardData}
              lockedMeta={lockedMeta}
              onUnlockWithPin={lockedMeta ? handleUnlockWithPin : null}
              pageSlug={activeSlug}
              isRecipient={isRecipientMode}
              onCreateOwn={isRecipientMode ? undefined : handleGoHome}
              onExitPreview={isRecipientMode ? undefined : handleExitPreview}
              previewReturnLabel={previewOrigin === 'builder' ? 'Back to Studio' : 'Back to Templates'}
            />
          )}

          {!isRecipientMode && showAuthModal && (
            <AuthModal
              user={user}
              isAdmin={isAdmin}
              isPro={isPro}
              boxCredits={boxCredits}
              freeTrialCredits={freeTrialCredits}
              onClose={() => setShowAuthModal(false)}
              onOpenMyBoxes={handleOpenMyBoxes}
              onOpenUpgrade={() => setShowUpgradeModal(true)}
              onSignOut={handleSignOut}
            />
          )}

          {!isRecipientMode && showMyBoxesModal && (
            <MyBoxesModal
              userPages={userPages}
              isPro={isPro}
              boxCredits={boxCredits}
              freeTrialCredits={freeTrialCredits}
              loadingPages={loadingPages}
              onRefresh={() => user && refreshMyPages(user.id)}
              onEdit={handleEditBox}
              onDuplicate={handleDuplicateBox}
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

          {!isRecipientMode && legalSection && (
            <LegalModal
              section={legalSection}
              onChangeSection={setLegalSection}
              onClose={handleCloseLegal}
            />
          )}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}
