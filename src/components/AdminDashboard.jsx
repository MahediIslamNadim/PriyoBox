import React, { useEffect, useState } from 'react';
import { Shield, Users, Gift, CreditCard, LayoutDashboard, X, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AdminDashboard({ onClose }) {
  const [selectedTab, setSelectedTab] = useState('payments');
  const [paymentFilter, setPaymentFilter] = useState('pending');
  const [overviewData, setOverviewData] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [premiumCodes, setPremiumCodes] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [codeForm, setCodeForm] = useState({ code: '', priceTk: 200 });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadOverview();
    loadUsers();
    loadCodes();
    loadPaymentRequests();
  }, []);

  async function loadPaymentRequests() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('payment_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPaymentRequests(data || []);
    } catch (err) {
      console.error('Load payment requests error:', err);
      setMessage({ type: 'error', text: 'Failed to load payment requests' });
    }
  }

  async function handlePaymentApproval(requestId, approve, note = '') {
    if (!supabase) return;
    try {
      setMessage({ type: 'info', text: `${approve ? 'Approving' : 'Rejecting'} payment request...` });
      const { error } = await supabase.rpc('approve_payment_request', {
        request_id: requestId,
        approve,
        note: note || null,
      });
      if (error) throw error;
      setMessage({ type: 'success', text: `Payment request ${approve ? 'approved' : 'rejected'}!` });
      await Promise.all([loadPaymentRequests(), loadUsers(), loadOverview()]);
    } catch (err) {
      console.error('Handle payment approval error:', err);
      setMessage({ type: 'error', text: `Failed: ${err.message}` });
    }
  }

  async function confirmPaymentApproval(requestId, approve, note = '') {
    if (!confirm(`Are you sure you want to ${approve ? 'APPROVE' : 'REJECT'} this payment request?`)) return;
    await handlePaymentApproval(requestId, approve, note);
  }

  async function loadOverview() {
    if (!supabase) return;
    try {
      const [
        { count: totalUsers },
        { count: totalPremium },
        { data: codes },
        { count: pendingPayments },
      ] = await Promise.all([
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }).eq('is_premium', true),
        supabase.from('premium_codes').select('*'),
        supabase.from('payment_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      const activeCodes = (codes || []).filter(
        (c) => !c.is_used && (!c.expires_at || new Date(c.expires_at) > new Date())
      );

      setOverviewData({
        totalUsers: totalUsers || 0,
        totalPremium: totalPremium || 0,
        pendingPayments: pendingPayments || 0,
        activeCodes: activeCodes.length,
        totalCodes: (codes || []).length,
      });
    } catch (err) {
      console.error('Load overview error:', err);
    }
  }

  async function loadUsers() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setUsersList(data || []);
    } catch (err) {
      console.error('Load users error:', err);
    }
  }

  async function loadCodes() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('premium_codes')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPremiumCodes(data || []);
    } catch (err) {
      console.error('Load codes error:', err);
    }
  }

  async function handleCreateCode(e) {
    e.preventDefault();
    if (!codeForm.code.trim()) {
      setMessage({ type: 'error', text: 'Enter a code prefix' });
      return;
    }
    try {
      const cleanPrefix = codeForm.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const generatedCode = `${cleanPrefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const { error } = await supabase.from('premium_codes').insert({
        code: generatedCode,
        expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
        metadata: { price_tk: Number(codeForm.priceTk) || 200, duration_days: 365 },
      });
      if (error) throw error;
      setMessage({ type: 'success', text: `Code "${generatedCode}" created!` });
      setCodeForm((prev) => ({ ...prev, code: '' }));
      await Promise.all([loadCodes(), loadOverview()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to create code' });
    }
  }

  async function deleteCode(codeId) {
    if (!confirm('Delete this premium code?')) return;
    try {
      const { error } = await supabase.from('premium_codes').delete().eq('id', codeId);
      if (error) throw error;
      await Promise.all([loadCodes(), loadOverview()]);
      setMessage({ type: 'success', text: 'Code deleted' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to delete code' });
    }
  }

  async function togglePremium(userId, currentStatus) {
    try {
      const nextStatus = !currentStatus;
      const { error } = await supabase
        .from('user_profiles')
        .update({
          is_premium: nextStatus,
          premium_expires_at: nextStatus ? new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) throw error;
      await Promise.all([loadUsers(), loadOverview()]);
      setMessage({ type: 'success', text: `User ${nextStatus ? 'upgraded to Pro' : 'downgraded to Free'}` });
    } catch (err) {
      console.error('Toggle premium error:', err);
      setMessage({ type: 'error', text: 'Failed to update premium status' });
    }
  }

  const filteredPaymentRequests = paymentRequests.filter((req) => req.status === paymentFilter);

  const tabs = [
    { id: 'payments', label: 'Payments', icon: CreditCard, badge: paymentRequests.filter((r) => r.status === 'pending').length },
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'codes', label: 'Codes', icon: Gift },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-5 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">PriyoBox Admin Dashboard</h2>
              <p className="text-white/60 text-xs">Manage payments, Pro users &amp; promo codes</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <X className="w-4 h-4" /> Back to App
          </button>
        </div>

        {/* Status Message */}
        {message && (
          <div
            className={`mb-5 px-4 py-3 rounded-xl text-sm font-medium border ${
              message.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : message.type === 'error'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                  : 'bg-blue-500/15 border-blue-500/40 text-blue-300'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
                selectedTab === tab.id
                  ? 'bg-rose-600 text-white'
                  : 'bg-white/10 text-white/75 hover:bg-white/15'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {selectedTab === 'overview' && overviewData && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Total Users</p>
              <p className="text-3xl font-bold mt-1">{overviewData.totalUsers}</p>
            </div>
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Pro Subscribers</p>
              <p className="text-3xl font-bold text-emerald-400 mt-1">{overviewData.totalPremium}</p>
            </div>
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Pending Payments</p>
              <p className="text-3xl font-bold text-amber-400 mt-1">{overviewData.pendingPayments}</p>
            </div>
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Active Codes</p>
              <p className="text-3xl font-bold mt-1">{overviewData.activeCodes}</p>
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {selectedTab === 'payments' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {['pending', 'approved', 'rejected'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setPaymentFilter(status)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                    paymentFilter === status
                      ? 'bg-rose-600 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {status.toUpperCase()} ({paymentRequests.filter((r) => r.status === status).length})
                </button>
              ))}
            </div>

            {filteredPaymentRequests.length === 0 ? (
              <div className="bg-white/5 rounded-xl p-10 border border-white/10 text-center text-white/50">
                No {paymentFilter} payment requests found.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPaymentRequests.map((req) => (
                  <div key={req.id} className="bg-white/10 rounded-xl p-5 border border-white/15">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-white/50 text-xs">User Email</p>
                        <p className="text-sm font-medium truncate">{req.user_email}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Transaction ID (TrxID)</p>
                        <p className="font-mono text-amber-300 text-sm font-bold">{req.trx_id}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Sender Number</p>
                        <p className="text-sm">{req.sender_number || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Plan &amp; Amount</p>
                        <p className="text-sm font-bold">
                          {req.plan.replace('_', ' ').toUpperCase()} • ৳{req.amount_bdt}
                        </p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Method</p>
                        <p className="text-sm uppercase">{req.method}</p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Submitted</p>
                        <p className="text-xs">{new Date(req.created_at).toLocaleString()}</p>
                      </div>
                    </div>

                    {req.admin_note && (
                      <p className="text-xs text-white/70 bg-white/5 p-2.5 rounded-lg mb-3">
                        Note: {req.admin_note}
                      </p>
                    )}

                    {req.status === 'pending' && (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => confirmPaymentApproval(req.id, true, '')}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
                        >
                          ✅ Approve &amp; Activate Pro
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const note = prompt('Rejection reason (optional):');
                            if (note !== null) confirmPaymentApproval(req.id, false, note);
                          }}
                          className="px-4 py-2 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 font-semibold text-xs transition"
                        >
                          ❌ Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {selectedTab === 'users' && (
          <div className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-3">
            <h3 className="font-bold text-base mb-2">User Profiles ({usersList.length})</h3>
            {usersList.length === 0 ? (
              <p className="text-white/50 text-sm">No user profiles found.</p>
            ) : (
              usersList.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-white/5 border border-white/10 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs text-white/80">{u.id}</p>
                    <p className="text-xs text-white/50">
                      Role: <span className="text-white">{u.role}</span> • Status:{' '}
                      <span className={u.is_premium ? 'text-emerald-400 font-semibold' : 'text-white/70'}>
                        {u.is_premium ? 'Pro' : 'Free'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePremium(u.id, u.is_premium)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold transition"
                  >
                    {u.is_premium ? 'Downgrade to Free' : 'Upgrade to Pro'}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Codes Tab */}
        {selectedTab === 'codes' && (
          <div className="space-y-5">
            <form onSubmit={handleCreateCode} className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-4">
              <h3 className="font-bold">Generate Premium Code</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={codeForm.code}
                  onChange={(e) => setCodeForm((prev) => ({ ...prev, code: e.target.value }))}
                  className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  placeholder="Prefix (e.g. PRIYOPRO)"
                />
                <select
                  value={codeForm.priceTk}
                  onChange={(e) => setCodeForm((prev) => ({ ...prev, priceTk: Number(e.target.value) }))}
                  className="bg-slate-900 border border-white/20 rounded-lg px-3 py-2 text-sm text-white outline-none"
                >
                  <option value={99}>99 Tk</option>
                  <option value={200}>200 Tk</option>
                  <option value={499}>499 Tk</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition"
              >
                Generate Code
              </button>
            </form>

            <div className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-2">
              <h3 className="font-bold mb-2">All Codes ({premiumCodes.length})</h3>
              {premiumCodes.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 text-xs"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-amber-300 font-bold">{c.code}</span>
                    <span className={c.is_used ? 'text-rose-400' : 'text-emerald-400'}>
                      {c.is_used ? 'Used' : 'Active'}
                    </span>
                    <span className="text-white/50">Exp: {new Date(c.expires_at).toLocaleDateString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCode(c.id)}
                    className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}