import React, { useState } from 'react';
import { X, Gift, Copy, Check, Trash2, Clock, ExternalLink, Loader2 } from 'lucide-react';
import { deleteMyPage } from '../lib/supabase';

export default function MyBoxesModal({ onClose, userPages = [], loadingPages = false, onRefresh }) {
  const [deleting, setDeleting] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const handleDelete = async (pageId) => {
    if (!confirm('Are you sure you want to delete this PriyoBox?')) return;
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
    const url = `${window.location.origin}/?p=${page.slug}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(page.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[82vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">My PriyoBoxes</h2>
            <p className="text-xs text-slate-500">Manage your saved surprise links</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-full transition"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loadingPages ? (
            <div className="flex items-center justify-center py-12 text-slate-500 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-rose-600" /> Loading your boxes...
            </div>
          ) : userPages.length === 0 ? (
            <div className="text-center py-10">
              <Gift className="w-14 h-14 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">You haven&apos;t created any boxes while signed in yet.</p>
              <p className="text-xs text-slate-400 mt-1">Sign in before creating a card so it saves to your account.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {userPages.map((page) => {
                const title = page.data?.customTitle || page.data?.title || 'Untitled Surprise';
                const recipient = page.data?.recipient ? `For ${page.data.recipient}` : '';
                const url = `${window.location.origin}/?p=${page.slug}`;
                return (
                  <div
                    key={page.id}
                    className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-4 hover:border-rose-200 transition"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 truncate">{title}</h3>
                        {page.is_premium && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            PRO
                          </span>
                        )}
                      </div>
                      {recipient && <p className="text-xs text-rose-600 font-medium">{recipient}</p>}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {page.is_premium ? 'Pro Link' : `Expires ${new Date(page.expires_at).toLocaleDateString()}`}
                        </span>
                        <span>{page.views || 0} views</span>
                        <span className="font-mono text-[11px] text-slate-400">?p={page.slug}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                        title="Open Surprise"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(page)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Copy Link"
                      >
                        {copiedId === page.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(page.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                        disabled={deleting === page.id}
                        title="Delete"
                      >
                        {deleting === page.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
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