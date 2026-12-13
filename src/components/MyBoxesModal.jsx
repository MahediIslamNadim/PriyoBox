import React, { useState } from 'react';
import { X, Gift, Copy, Trash2, Clock, CheckCircle } from 'lucide-react';
import { deleteMyPage } from '../lib/supabase';

export default function MyBoxesModal({ onClose, userPages, onRefresh }) {
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async (pageId) => {
    if (!confirm('Are you sure you want to delete this PriyoBox?')) return;
    setDeleting(pageId);
    const { error } = await deleteMyPage(pageId);
    setDeleting(null);
    if (error) {
      alert('Error deleting page: ' + error);
    } else {
      onRefresh();
    }
  };

  const copyToClipboard = (slug) => {
    const url = `${window.location.origin}/?p=${slug}`;
    navigator.clipboard.writeText(url);
    alert('Link copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">My PriyoBoxes</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {userPages.length === 0 ? (
            <div className="text-center py-10">
              <Gift className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">You haven't created any boxes yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {userPages.map((page) => (
                <div key={page.id} className="p-4 border rounded-xl flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{page.data?.title || 'Untitled Surprise'}</h3>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(page.expires_at).toLocaleDateString()}</span>
                      <span>{page.views} views</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyToClipboard(page.slug)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                      title="Copy Link"
                    >
                      <Copy className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(page.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      disabled={deleting === page.id}
                    >
                      {deleting === page.id ? '...' : <Trash2 className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}