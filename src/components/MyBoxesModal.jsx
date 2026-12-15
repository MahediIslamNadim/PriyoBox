import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Gift,
  Copy,
  Check,
  Trash2,
  Clock,
  ExternalLink,
  Loader2,
  CopyPlus,
  MessageCircleHeart,
  Pencil,
  Eye,
  Ticket,
  CheckCircle2,
  Download,
  Users,
} from 'lucide-react';
import { deleteMyPage, fetchBoxReactions } from '../lib/supabase';
import { BRAND, FREE_TRIAL_LIMIT, FREE_VALIDITY_HOURS, getShareUrl } from '../config/brand';

function parseRsvpEntry(reaction) {
  const msg = String(reaction?.message || '');
  const match = msg.match(/^RSVP:\s*([^(]+)\((\d+\+?)\s*guests?\)\s*—\s*([^·]+)(?:·\s*"(.*)")?/i);
  if (!match) return null;
  const status = match[1].trim();
  const countRaw = match[2].trim();
  const numericCount = parseInt(countRaw, 10) || 0;
  const guestName = match[3].trim();
  const note = (match[4] || '').trim();
  return {
    id: reaction.id,
    status,
    isAttending: /^attending/i.test(status),
    guestCountLabel: countRaw,
    guestCountNum: /^attending/i.test(status) ? numericCount : 0,
    guestName,
    note,
    createdAt: reaction.created_at,
  };
}

function downloadRsvpCsv(slug, rsvpRows) {
  const escapeCsv = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
  const headers = ['Guest Name', 'Status', 'Guests', 'Note', 'Submitted At'];
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rsvpRows.map((row) =>
      [
        row.guestName,
        row.status,
        row.guestCountLabel,
        row.note,
        new Date(row.createdAt).toLocaleString(),
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `priyobox-rsvp-${slug}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function formatExpiryLabel(isoStr) {
  if (!isoStr) return '';
  const diffMs = new Date(isoStr).getTime() - Date.now();
  if (diffMs <= 0) return `Expired ${new Date(isoStr).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`;
  const totalMins = Math.floor(diffMs / 60000);
  if (totalMins < 24 * 60) {
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `Expires in ${hrs}h ${mins}m` : `Expires in ${mins}m`;
  }
  return `Expires ${new Date(isoStr).toLocaleDateString()}`;
}

function getPageStatus(page) {
  if (page.is_suspended) {
    return {
      key: 'suspended',
      label: 'Suspended',
      className: 'bg-red-100 text-red-700 border border-red-200',
    };
  }

  const now = Date.now();
  const isExpired = page.is_premium
    ? Boolean(page.premium_expires_at && new Date(page.premium_expires_at).getTime() < now)
    : Boolean(page.expires_at && new Date(page.expires_at).getTime() < now);

  if (isExpired) {
    return {
      key: 'expired',
      label: 'Expired',
      className: 'bg-rose-100 text-rose-700 border border-rose-200',
    };
  }

  const unlockMs = page.data?.unlockAt ? new Date(page.data.unlockAt).getTime() : null;
  if (unlockMs && Number.isFinite(unlockMs) && unlockMs > now) {
    return {
      key: 'scheduled',
      label: 'Scheduled',
      className: 'bg-indigo-100 text-indigo-700 border border-indigo-200',
      unlockDate: new Date(unlockMs),
    };
  }

  return {
    key: 'active',
    label: 'Active',
    className: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  };
}

export default function MyBoxesModal({
  onClose,
  userPages = [],
  isPro = false,
  boxCredits = 0,
  freeTrialCredits = null,
  loadingPages = false,
  onRefresh,
  onEdit,
  onDuplicate,
}) {
  const [deleting, setDeleting] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [reactions, setReactions] = useState([]);
  const [loadingReactions, setLoadingReactions] = useState(false);

  const pageSlugsKey = useMemo(
    () => userPages.map((p) => p.slug).filter(Boolean).join(','),
    [userPages]
  );

  useEffect(() => {
    const slugs = pageSlugsKey ? pageSlugsKey.split(',') : [];
    if (slugs.length === 0) {
      setReactions([]);
      return;
    }
    let cancelled = false;
    setLoadingReactions(true);
    fetchBoxReactions(slugs)
      .then((rows) => {
        if (!cancelled) setReactions(rows || []);
      })
      .finally(() => {
        if (!cancelled) setLoadingReactions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pageSlugsKey]);

  const reactionsBySlug = useMemo(() => {
    const grouped = {};
    reactions.forEach((r) => {
      if (!grouped[r.page_slug]) grouped[r.page_slug] = [];
      grouped[r.page_slug].push(r);
    });
    return grouped;
  }, [reactions]);

  const handleDelete = async (pageId) => {
    if (!confirm(`Are you sure you want to delete this ${BRAND.name}?`)) return;
    setDeleting(pageId);
    const { error } = await deleteMyPage(pageId);
    setDeleting(null);
    if (error) {
      alert('Error deleting page: ' + error);
    } else if (onRefresh) {
      onRefresh();
    }
  };

  const copyToClipboard = (page) => {
    const url = getShareUrl(page.slug);
    navigator.clipboard?.writeText(url);
    setCopiedId(page.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 bg-stone-950/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-[#FAF7F2]">
          <div>
            <h2 className="serif-luxury text-xl font-semibold text-stone-900">My Boxes</h2>
            <p className="text-xs text-stone-500">Edit published cards, view opens, and read replies</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-stone-200/70 rounded-lg text-stone-500 hover:text-stone-900 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {boxCredits > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                {boxCredits} unused Event Pass credit{boxCredits > 1 ? 's' : ''} available. Customize any template to publish a 365-day Pro card.
              </span>
            </div>
          )}

          {!isPro && boxCredits === 0 && freeTrialCredits !== null && (
            <div
              className={`p-3 rounded-lg border text-xs font-medium ${
                freeTrialCredits > 0
                  ? 'bg-stone-50 border-stone-200 text-stone-700'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              Free Trial Balance: <strong>{freeTrialCredits}/{FREE_TRIAL_LIMIT}</strong> lifetime card credits remaining ({FREE_VALIDITY_HOURS}-hour link validity).
            </div>
          )}

          {loadingPages ? (
            <div className="flex items-center justify-center py-12 text-stone-500 gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-stone-700" /> Loading your boxes...
            </div>
          ) : userPages.length === 0 ? (
            <div className="text-center py-10">
              <Gift className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <p className="text-stone-700 font-medium text-sm">No saved cards yet.</p>
              <p className="text-xs text-stone-500 mt-1">Sign in before publishing a card so you can edit it or view replies here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {userPages.map((page) => {
                const title = page.data?.customTitle || page.data?.title || 'Untitled Card';
                const recipient = page.data?.recipient ? `For ${page.data.recipient}` : '';
                const url = getShareUrl(page.slug);
                const status = getPageStatus(page);
                const pageReactions = reactionsBySlug[page.slug] || [];

                return (
                  <div
                    key={page.id}
                    className="p-4 border border-stone-200 rounded-xl hover:border-stone-300 transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-semibold text-stone-900 truncate">{title}</h3>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${status.className}`}>
                            {status.label}
                          </span>
                          {page.is_premium && (
                            <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-200 text-[10px] font-semibold">
                              PRO
                            </span>
                          )}
                        </div>
                        {recipient && <p className="text-xs text-rose-800 font-medium mt-0.5">{recipient}</p>}

                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 mt-1.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {status.key === 'scheduled' && status.unlockDate
                              ? `Unlocks ${status.unlockDate.toLocaleString()}`
                              : page.is_premium
                                ? 'Pro Link'
                                : formatExpiryLabel(page.expires_at)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> {page.views || 0} views
                          </span>
                          {page.first_opened_at ? (
                            <span className="flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Opened {new Date(page.first_opened_at).toLocaleDateString()}
                            </span>
                          ) : (
                            <span className="text-stone-400">Not opened yet</span>
                          )}
                          <span className="font-mono text-[11px] text-stone-400">/b/{page.slug}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        {onEdit && status.key !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() => onEdit(page)}
                            className="p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 rounded-lg transition"
                            title="Edit Card"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {onDuplicate && (
                          <button
                            type="button"
                            onClick={() => onDuplicate(page)}
                            className="p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 rounded-lg transition"
                            title="Duplicate Card"
                          >
                            <CopyPlus className="w-4 h-4" />
                          </button>
                        )}
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 rounded-lg transition"
                          title="Open Card"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(page)}
                          className="p-2 text-rose-800 hover:bg-rose-50 rounded-lg transition"
                          title="Copy Link"
                        >
                          {copiedId === page.id ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(page.id)}
                          className="p-2 text-stone-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                          disabled={deleting === page.id}
                          title="Delete"
                        >
                          {deleting === page.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {pageReactions.length > 0 ? (
                      (() => {
                        const rsvpEntries = pageReactions.map(parseRsvpEntry).filter(Boolean);
                        const totalAttendingGuests = rsvpEntries.reduce((sum, r) => sum + r.guestCountNum, 0);
                        const attendingCount = rsvpEntries.filter((r) => r.isAttending).length;
                        return (
                          <div className="pt-2.5 border-t border-stone-100 space-y-2.5">
                            {rsvpEntries.length > 0 && (
                              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs text-emerald-950">
                                  <Users className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                                  <span>
                                    <strong>RSVP Guestbook:</strong> {totalAttendingGuests} attending guest{totalAttendingGuests === 1 ? '' : 's'} ({attendingCount}/{rsvpEntries.length} confirmed)
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => downloadRsvpCsv(page.slug, rsvpEntries)}
                                  className="px-2.5 py-1 rounded-md bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition"
                                >
                                  <Download className="w-3 h-3" /> Export RSVP CSV
                                </button>
                              </div>
                            )}

                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-800 flex items-center gap-1.5">
                              <MessageCircleHeart className="w-3.5 h-3.5" />
                              Replies &amp; RSVPs ({pageReactions.length})
                            </p>
                            <div className="space-y-1.5">
                              {pageReactions.map((r) => {
                                const msg = r.message || 'Sent a thank-you note.';
                                const isRsvp = /^RSVP:/i.test(msg);
                                const isProposal = /^Proposal Reply:/i.test(msg);
                                const isApology = /^Apology Response:/i.test(msg);
                                const isVoucher = /^Voucher Claimed:/i.test(msg);
                                return (
                                  <div
                                    key={r.id}
                                    className="p-2.5 rounded-lg bg-[#FAF7F2] border border-stone-200 flex items-start gap-2.5 text-xs"
                                  >
                                    <span className="text-lg leading-none flex-shrink-0">{r.emoji || '🥰'}</span>
                                    <div className="flex-1 min-w-0">
                                      {(isRsvp || isProposal || isApology || isVoucher) && (
                                        <span className="inline-block mb-1 px-1.5 py-0.5 rounded bg-stone-900 text-amber-200 text-[9px] font-semibold uppercase tracking-wider">
                                          {isRsvp
                                            ? 'Event RSVP'
                                            : isProposal
                                              ? 'Proposal Reply'
                                              : isVoucher
                                                ? 'Voucher Claimed'
                                                : 'Apology Reply'}
                                        </span>
                                      )}
                                      <p className="text-stone-800 whitespace-pre-line break-words">{msg}</p>
                                      <p className="text-[10px] text-stone-400 mt-1">
                                        {new Date(r.created_at).toLocaleString()}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()
                    ) : loadingReactions ? (
                      <p className="text-[11px] text-stone-400 pt-1">Checking replies...</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
