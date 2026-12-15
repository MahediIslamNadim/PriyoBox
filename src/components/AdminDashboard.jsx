import React, { useEffect, useState } from 'react';
import {
  Shield,
  Users,
  Gift,
  CreditCard,
  LayoutDashboard,
  X,
  Trash2,
  Flag,
  Download,
  Ticket,
  Search,
  ExternalLink,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BRAND, FREE_TRIAL_LIMIT, getPlanMeta, getShareUrl } from '../config/brand';

function downloadCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminDashboard({ onClose }) {
  const [selectedTab, setSelectedTab] = useState('payments');
  const [paymentFilter, setPaymentFilter] = useState('pending');
  const [userSearch, setUserSearch] = useState('');
  const [overviewData, setOverviewData] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [premiumCodes, setPremiumCodes] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [codeForm, setCodeForm] = useState({ code: '', priceTk: 199, durationDays: 30 });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    await Promise.all([loadOverview(), loadUsers(), loadCodes(), loadPaymentRequests(), loadReports()]);
  }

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

  async function loadReports() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('page_reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error) setReports(data || []);
    } catch {
      // page_reports may not exist until schema_v3_saas.sql is run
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

  async function handleModerateReport(report, suspend) {
    if (!supabase) return;
    const actionLabel = suspend ? `SUSPEND /b/${report.page_slug}` : `DISMISS report for /b/${report.page_slug}`;
    if (!confirm(`Confirm: ${actionLabel}?`)) return;
    try {
      const { error } = await supabase.rpc('moderate_page', {
        p_slug: report.page_slug,
        p_suspend: suspend,
        p_report_id: report.id,
      });
      if (error) throw error;
      setMessage({
        type: 'success',
        text: suspend ? `Page /b/${report.page_slug} suspended.` : 'Report dismissed.',
      });
      await Promise.all([loadReports(), loadOverview()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Moderation failed' });
    }
  }

  async function loadOverview() {
    if (!supabase) return;
    try {
      const [
        { count: totalUsers },
        { count: totalPremium },
        { count: totalBoxes },
        { data: codes },
        { data: allPayments },
        { count: openReports },
      ] = await Promise.all([
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }).eq('is_premium', true),
        supabase.from('pages').select('*', { count: 'exact', head: true }),
        supabase.from('premium_codes').select('*'),
        supabase.from('payment_requests').select('amount_bdt, status'),
        supabase.from('page_reports').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      ]);

      const activeCodes = (codes || []).filter(
        (c) => !c.is_used && (!c.expires_at || new Date(c.expires_at) > new Date())
      );

      const approvedPayments = (allPayments || []).filter((p) => p.status === 'approved');
      const totalRevenue = approvedPayments.reduce((acc, p) => acc + Number(p.amount_bdt || 0), 0);
      const pendingPayments = (allPayments || []).filter((p) => p.status === 'pending').length;
      const conversionRate = totalUsers ? Math.round(((totalPremium || 0) / totalUsers) * 100) : 0;

      setOverviewData({
        totalUsers: totalUsers || 0,
        totalPremium: totalPremium || 0,
        totalBoxes: totalBoxes || 0,
        totalRevenue,
        approvedCount: approvedPayments.length,
        pendingPayments,
        activeCodes: activeCodes.length,
        openReports: openReports || 0,
        conversionRate,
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
      const durationDays = Number(codeForm.durationDays) || 30;
      const { error } = await supabase.from('premium_codes').insert({
        code: generatedCode,
        expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
        metadata: { price_tk: Number(codeForm.priceTk) || 79, duration_days: durationDays },
      });
      if (error) throw error;
      setMessage({ type: 'success', text: `Promo code "${generatedCode}" (${durationDays} days) created!` });
      setCodeForm((prev) => ({ ...prev, code: '' }));
      await Promise.all([loadCodes(), loadOverview()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to create code' });
    }
  }

  async function deleteCode(codeId) {
    if (!confirm('Delete this promo code?')) return;
    try {
      const { error } = await supabase.from('premium_codes').delete().eq('id', codeId);
      if (error) throw error;
      await Promise.all([loadCodes(), loadOverview()]);
      setMessage({ type: 'success', text: 'Code deleted' });
    } catch {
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

  async function addBoxCredit(userId) {
    try {
      const { error } = await supabase.rpc('grant_box_credits', {
        target_user_id: userId,
        delta: 1,
      });
      if (error) throw error;
      await loadUsers();
      setMessage({ type: 'success', text: 'Added +1 Event Pass credit to user.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to grant credit' });
    }
  }

  async function resetTrialCredits(userId) {
    try {
      const { error } = await supabase.rpc('reset_free_trial_credits', {
        target_user_id: userId,
        new_credits: FREE_TRIAL_LIMIT,
      });
      if (error) throw error;
      await loadUsers();
      setMessage({ type: 'success', text: `Reset user Free Trial credits to ${FREE_TRIAL_LIMIT}.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to reset trial credits' });
    }
  }

  const exportPaymentsCsv = () => {
    downloadCsv(
      `${BRAND.name.toLowerCase()}-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Email', 'Plan', 'Amount_BDT', 'Method', 'Sender', 'TrxID', 'Status', 'AdminNote'],
      paymentRequests.map((r) => [
        r.created_at,
        r.user_email,
        r.plan,
        r.amount_bdt,
        r.method,
        r.sender_number,
        r.trx_id,
        r.status,
        r.admin_note || '',
      ])
    );
  };

  const exportUsersCsv = () => {
    downloadCsv(
      `${BRAND.name.toLowerCase()}-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['UserID', 'Role', 'IsPro', 'FreeTrialCredits', 'EventPassCredits', 'ProExpiresAt', 'CreatedAt'],
      usersList.map((u) => [
        u.id,
        u.role,
        u.is_premium ? 'yes' : 'no',
        u.free_trial_credits ?? FREE_TRIAL_LIMIT,
        u.box_credits || 0,
        u.premium_expires_at || '',
        u.created_at,
      ])
    );
  };

  const filteredPaymentRequests = paymentRequests.filter((req) => req.status === paymentFilter);
  const filteredUsers = usersList.filter(
    (u) => !userSearch.trim() || String(u.id).toLowerCase().includes(userSearch.trim().toLowerCase())
  );
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const tabs = [
    { id: 'payments', label: 'Payments', icon: CreditCard, badge: paymentRequests.filter((r) => r.status === 'pending').length },
    { id: 'overview', label: 'SaaS Metrics', icon: LayoutDashboard },
    { id: 'reports', label: 'Moderation', icon: Flag, badge: openReportsCount },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'codes', label: 'Promo Codes', icon: Gift },
  ];

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between border-b border-stone-800 pb-5 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-800 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="serif-luxury text-xl font-semibold text-white">{BRAND.name} Admin</h2>
              <p className="text-stone-400 text-xs">Manual bKash/Nagad verification, metrics, moderation &amp; promo codes</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-stone-900 border border-stone-800 hover:bg-stone-800 text-xs font-semibold flex items-center gap-1.5 transition"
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

        {/* SaaS Metrics Overview Tab */}
        {selectedTab === 'overview' && overviewData && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-emerald-500/10 rounded-xl p-5 border border-emerald-500/30">
              <p className="text-emerald-300/80 text-xs font-semibold">Total Verified Revenue</p>
              <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                {BRAND.currency}{overviewData.totalRevenue.toLocaleString()}
              </p>
              <p className="text-[11px] text-white/50 mt-1">{overviewData.approvedCount} approved bKash/Nagad orders</p>
            </div>
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Total Users / Pro Conversion</p>
              <p className="text-3xl font-bold mt-1">
                {overviewData.totalUsers}{' '}
                <span className="text-base text-amber-300 font-semibold">({overviewData.conversionRate}% Pro)</span>
              </p>
              <p className="text-[11px] text-white/50 mt-1">{overviewData.totalPremium} active Pro subscribers</p>
            </div>
            <div className="bg-white/10 rounded-xl p-5 border border-white/15">
              <p className="text-white/60 text-xs">Total Gift Boxes Created</p>
              <p className="text-3xl font-bold mt-1">{overviewData.totalBoxes}</p>
              <p className="text-[11px] text-white/50 mt-1">{overviewData.activeCodes} active promo codes</p>
            </div>
            <div className="bg-amber-500/10 rounded-xl p-5 border border-amber-500/30">
              <p className="text-amber-300/80 text-xs">Pending Manual Payments</p>
              <p className="text-3xl font-bold text-amber-400 mt-1">{overviewData.pendingPayments}</p>
            </div>
            <div className="bg-rose-500/10 rounded-xl p-5 border border-rose-500/30">
              <p className="text-rose-300/80 text-xs">Open Abuse Reports</p>
              <p className="text-3xl font-bold text-rose-400 mt-1">{overviewData.openReports}</p>
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {selectedTab === 'payments' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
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
              <button
                type="button"
                onClick={exportPaymentsCsv}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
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
                          {getPlanMeta(req.plan)?.name || req.plan.replace('_', ' ').toUpperCase()} • {BRAND.currency}{req.amount_bdt}
                        </p>
                      </div>
                      <div>
                        <p className="text-white/50 text-xs">Method</p>
                        <p className="text-sm uppercase font-semibold">{req.method}</p>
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
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => confirmPaymentApproval(req.id, true, '')}
                          className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs transition"
                        >
                          Approve &amp; Activate {['event_pass', 'single_box_pass'].includes(req.plan) ? '(+1 Event Pass)' : 'Pro'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const note = prompt('Rejection reason (optional):');
                            if (note !== null) confirmPaymentApproval(req.id, false, note);
                          }}
                          className="px-4 py-2 rounded-lg bg-rose-900/50 hover:bg-rose-800/70 text-rose-200 font-semibold text-xs transition"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Moderation / Abuse Reports Tab */}
        {selectedTab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="bg-white/5 rounded-xl p-10 border border-white/10 text-center text-white/50">
                No abuse reports submitted.
              </div>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-amber-300 font-bold text-sm">/b/{rep.page_slug}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          rep.status === 'open'
                            ? 'bg-rose-500/30 text-rose-200'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-xs text-white/60 capitalize">Reason: {rep.reason}</span>
                    </div>
                    <a
                      href={getShareUrl(rep.page_slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-sky-300 hover:underline inline-flex items-center gap-1"
                    >
                      Inspect Box <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {rep.details && <p className="text-xs text-white/80 bg-white/5 p-2.5 rounded-lg">{rep.details}</p>}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[11px] text-white/45">{new Date(rep.created_at).toLocaleString()}</span>
                    {rep.status === 'open' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleModerateReport(rep, true)}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-semibold"
                        >
                          Suspend Box
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateReport(rep, false)}
                          className="px-3.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Users Tab */}
        {selectedTab === 'users' && (
          <div className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-base">User Profiles ({filteredUsers.length})</h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter by User ID..."
                    className="pl-8 pr-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportUsersCsv}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>
            {filteredUsers.length === 0 ? (
              <p className="text-white/50 text-sm">No user profiles found.</p>
            ) : (
              filteredUsers.map((u) => (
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
                      </span>{' '}
                      • Free Trial: <span className="text-white/90 font-semibold">{u.free_trial_credits ?? FREE_TRIAL_LIMIT}/{FREE_TRIAL_LIMIT}</span>{' '}
                      • Event Passes: <span className="text-indigo-300 font-bold">{u.box_credits || 0}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => resetTrialCredits(u.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 text-xs font-semibold transition"
                    >
                      Reset Trial ({FREE_TRIAL_LIMIT})
                    </button>
                    <button
                      type="button"
                      onClick={() => addBoxCredit(u.id)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <Ticket className="w-3.5 h-3.5" /> +1 Event Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePremium(u.id, u.is_premium)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold transition"
                    >
                      {u.is_premium ? 'Downgrade to Free' : 'Upgrade to Pro'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Promo Codes Tab */}
        {selectedTab === 'codes' && (
          <div className="space-y-5">
            <form onSubmit={handleCreateCode} className="bg-white/10 rounded-xl p-5 border border-white/15 space-y-4">
              <h3 className="font-bold">Generate Promo / Gift Code</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={codeForm.code}
                  onChange={(e) => setCodeForm((prev) => ({ ...prev, code: e.target.value }))}
                  className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white outline-none"
                  placeholder="Prefix (e.g. EID2026)"
                />
                <select
                  value={codeForm.durationDays}
                  onChange={(e) => setCodeForm((prev) => ({ ...prev, durationDays: Number(e.target.value) }))}
                  className="bg-slate-900 border border-white/20 rounded-lg px-3 py-2 text-sm text-white outline-none"
                >
                  <option value={30}>30 Days Pro</option>
                  <option value={90}>90 Days Pro</option>
                  <option value={365}>365 Days Pro</option>
                </select>
                <select
                  value={codeForm.priceTk}
                  onChange={(e) => setCodeForm((prev) => ({ ...prev, priceTk: Number(e.target.value) }))}
                  className="bg-slate-900 border border-white/20 rounded-lg px-3 py-2 text-sm text-white outline-none"
                >
                  <option value={79}>৳79 Value</option>
                  <option value={199}>৳199 Value</option>
                  <option value={499}>৳499 Value</option>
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
              <h3 className="font-bold mb-2">All Promo Codes ({premiumCodes.length})</h3>
              {premiumCodes.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="font-mono text-amber-300 font-bold">{c.code}</span>
                    <span className={c.is_used ? 'text-rose-400' : 'text-emerald-400'}>
                      {c.is_used ? 'Used' : 'Active'}
                    </span>
                    <span className="text-white/60">
                      {c.metadata?.duration_days || 365}d Pro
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
