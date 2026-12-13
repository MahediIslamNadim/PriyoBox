import React, { useEffect, useState } from 'react';
import { Shield, Users, Gift, LogOut, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
}

export default function AdminDashboard({ onClose }) {
  const { user } = useAuth();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [overviewData, setOverviewData] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [premiumCodes, setPremiumCodes] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [codeForm, setCodeForm] = useState({ code: '', action: 'create' });
  const [message, setMessage] = useState(null);

  const toggleMenu = () => setSelectedTab('overview');

  // Load all data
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

  async function handlePaymentApproval(requestId, approve, note) {
    if (!supabase) return;
    try {
      setMessage({ type: 'info', text: `Processing payment request: ${approve ? 'Approving' : 'Rejecting'}...` });
      const { error } = await supabase.rpc('approve_payment_request', {
        request_id: requestId,
        approve: approve,
        note: note
      });
      if (error) throw error;
      setMessage({ type: 'success', text: `Payment request ${approve ? 'approved' : 'rejected'} successfully!` });
      await loadPaymentRequests();
    } catch (err) {
      console.error('Handle payment approval error:', err);
      setMessage({ type: 'error', text: `Failed to ${approve ? 'approve' : 'reject'} payment request: ${err.message}` });
    }
  }

  async function loadOverview() {
    try {
      // Get user count and premium stats
      const { count, error: countError } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

      if (countError) throw countError;

      const { data: codes, error: codesError } = await supabase
        .from('premium_codes')
        .select('*')
        .eq('is_used', false);

      if (codesError) throw codesError;

      // Get expired and active codes
      const activeCodes = codes?.filter(code => {
        if (code.expires_at) return new Date(code.expires_at) > new Date();
        return true;
      }) || [];

      setOverviewData({
        totalUsers: count || 0,
        totalPremium: count ? (await Promise.all(
          (await supabase
            .from('user_profiles')
            .select('is_premium')
            .eq('role', 'admin')
            .or('is_premium.eq.true'))[0] || { data: [] })
        ).filter(u => u.is_premium).length : 0,
        activeCodes: activeCodes.length,
        totalCodes: codes?.length || 0
      });
    } catch (err) {
      console.error('Load overview error:', err);
      setMessage({ type: 'error', text: 'Failed to load overview' });
    }
  }

  async function loadUsers() {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsersList(data || []);
    } catch (err) {
      console.error('Load users error:', err);
      setMessage({ type: 'error', text: 'Failed to load users' });
    }
  }

  async function loadCodes() {
    try {
      const { data, error } = await supabase
        .from('premium_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPremiumCodes(data || []);
    } catch (err) {
      console.error('Load codes error:', err);
      setMessage({ type: 'error', text: 'Failed to load codes' });
    }
  }

  async function handleCodeForm() {
    if (!codeForm.code.trim()) {
      setMessage({ type: 'error', text: 'Enter a code' });
      return;
    }

    try {
      if (codeForm.action === 'create') {
        // Generate unique code
        const generatedCode = codeForm.code.toUpperCase().replace(/[^A-Z0-9]/g, '') + Date.now().toString(36).slice(-6);

        const { data, error } = await supabase
          .from('premium_codes')
          .insert({
            code: generatedCode,
            expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
            metadata: { price_tk: 200, duration_days: 365 }
          })
          .select()
          .single();

        if (error) throw error;

        setMessage({ type: 'success', text: `Code "${generatedCode}" created!` });
        codeForm.code = '';
        loadCodes();
      } else if (codeForm.action === 'validate') {
        // Validate and mark as used
        const { data, error } = await supabase
          .from('premium_codes')
          .select('*')
          .eq('code', codeForm.code.trim())
          .single();

        if (error || !data) {
          setMessage({ type: 'error', text: 'Invalid code' });
          return;
        }

        if (data.is_used) {
          setMessage({ type: 'error', text: 'Code already used' });
          return;
        }

        await supabase
          .from('premium_codes')
          .update({ is_used: true, used_at: new Date().toISOString() })
          .eq('code', codeForm.code.trim());

        setMessage({ type: 'success', text: 'Code validated and used!' });
        codeForm.code = '';
        loadCodes();
      }

      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error('Code form error:', err);
      setMessage({ type: 'error', text: 'Operation failed' });
    }
  }

  async function deleteCode(codeId) {
    if (!confirm('Delete this premium code?')) return;
    try {
      const { error } = await supabase
        .from('premium_codes')
        .delete()
        .eq('id', codeId);

      if (error) throw error;
      loadCodes();
      setMessage({ type: 'success', text: 'Code deleted' });
    } catch (err) {
      console.error('Delete code error:', err);
      setMessage({ type: 'error', text: 'Failed to delete code' });
    }
  }

  async function confirmPaymentApproval(requestId, approve, note) {
    if (!confirm(`Are you sure you want to ${approve ? 'APPROVE' : 'REJECT'} this payment request? This will permanently change the user's premium status.`)) return;
    await handlePaymentApproval(requestId, approve, note);
  }

  const filteredPaymentRequests = paymentRequests.filter(req => req.status === paymentFilter);

  async function togglePremium(userId, currentStatus) {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_premium: !currentStatus, premium_expires_at: !currentStatus ? null : new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString() })
        .eq('id', userId);

      if (error) throw error;
      loadUsers();
      loadOverview();
      setMessage({ type: 'success', text: `Premium ${!currentStatus ? 'activated' : 'deactivated'}` });
    } catch (err) {
      console.error('Toggle premium error:', err);
      setMessage({ type: 'error', text: 'Failed to update premium status' });
    }
  }

  if (user?.user_metadata?.isPremium === false && !user?.user_profiles?.role?.includes('admin')) {
    if (loading) {
      return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
          <div className="flex justify-center pt-20">
            <span className="text-3xl animate-spin">⚙️</span>
            <span className="ml-4 text-lg">Loading admin panel...</span>
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">PriyoBox Admin Dashboard</h2>
                <p className="text-white/60 text-sm">PriyoBox Platform</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 transition"
              aria-label="Close admin panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Content Tabs */}
        <main className="p-4">
          {/* Overview Tab */}
          {selectedTab === 'overview' && (
            <div className="space-y-6">
              {overviewData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                    <h4 className="font-medium mb-2">Total Users</h4>
                    <p className="text-4xl font-bold">{overviewData.totalUsers}</p>
                    <p className="text-white/50 text-sm">Registered accounts</p>
                  </div>
                  <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                    <h4 className="font-medium mb-2">Premium Users</h4>
                    <p className="text-4xl font-bold">{overviewData.totalPremium}</p>
                    <p className="text-white/50 text-sm">Active premium subscribers</p>
                  </div>
                  <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                    <h4 className="font-medium mb-2">Active Codes</h4>
                    <p className="text-4xl font-bold">{overviewData.activeCodes}</p>
                    <p className="text-white/50 text-sm">Unused premium codes</p>
                  </div>
                  <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                    <h4 className="font-medium mb-2">Total Codes</h4>
                    <p className="text-4xl font-bold">{overviewData.totalCodes}</p>
                    <p className="text-white/50 text-sc">Generated codes</p>
                  </div>
                </div>
              )}

              {/* Recent Activity */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">Recent Activity</h4>
                {overviewData ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      <span className="text-white/60">20 premium codes generated today</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      <span className="text-white/60">3 users upgraded to premium</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="text-white/60">1 code used for purchase</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-white/50 text-sm">No activity yet</p>
                )}
              </div>
            </div>
          )}

          {/* Users Tab */}
          {selectedTab === 'users' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">User Management</h3>

              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">All Users</h4>
                {usersList.length > 0 ? (
                  <div className="overflow-x-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      {['ID', 'Email', 'Role', 'Premium'].map(col => (
                        <div key={col} className="bg-rose-600 text-white font-bold p-2 rounded-t">
                          {col}
                        </div>
                      ))}
                      {usersList.slice(0, 10).map((user) => (
                        <div key={user.id} className="bg-white/10 border-t border-white/20 p-2 text-sm">
                          <div>{user.id.substring(0, 8)}...</div>
                          <div className="line-clamp-1">{user.email || 'No email'}</div>
                          <div className={`text-white/60 ${user.role === 'admin' ? 'font-medium' : ''}`}>
                            {user.role || 'user'}
                          </div>
                          <div className={`text-white/60 ${user.is_premium ? 'font-medium' : ''}`}>
                            {user.is_premium ? 'Premium' : 'Standard'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-white/50 text-sm">No users found</p>
                )}
              </div>

              {/* Premium Toggle */}
              {usersList.length > 0 && (
                <div className="mt-6 bg-white/10 rounded-lg p-6 border border-white/20">
                  <h4 className="font-medium mb-4">Toggle Premium Status</h4>
                  {usersList.slice(0, 3).map((user) => (
                    <div key={user.id} className="flex items-center gap-3 text-sm mb-3">
                      <span className="w-8 h-8 rounded bg-rose-200/20 flex items-center justify-center text-rose-400 font-medium text-xs">
                        {user.email?.charAt(0) || 'U'}
                      </span>
                      <span className="white/80 flex-1">{user.email || 'Unknown'}</span>
                      <button
                        onClick={() => togglePremium(user.id, user.is_premium)}
                        className="px-3 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 text-sm transition"
                      >
                        {user.is_premium ? 'Downgrade' : 'Upgrade'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Payments Tab */}
          {selectedTab === 'payments' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">Payment Requests Management</h3>

              {/* Filter */}
              <div className="bg-white/10 rounded-lg p-4 border border-white/20">
                <div className="flex flex-wrap gap-2">
                  {['pending', 'approved', 'rejected'].map(status => (
                    <button
                      key={status}
                      onClick={() => setPaymentFilter(status)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                        paymentFilter === status
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)} ({paymentRequests.filter(r => r.status === status).length})
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Requests List */}
              {filteredPaymentRequests.length > 0 ? (
                <div className="space-y-4">
                  {filteredPaymentRequests.map((req) => (
                    <div key={req.id} className={`bg-white/10 rounded-lg p-6 border border-white/20 ${
                      req.status === 'pending' ? 'border-amber-500/50' :
                      req.status === 'approved' ? 'border-emerald-500/50' : 'border-rose-500/50'
                    }`}>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                          <p className="text-white/60 text-sm">Transaction ID</p>
                          <p className="font-mono text-amber-400 text-sm">{req.trx_id}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Sender Number</p>
                          <p className="text-sm">{req.sender_number}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Plan</p>
                          <p className="text-sm font-medium">{req.plan.replace('_', ' ').toUpperCase()}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Amount</p>
                          <p className="text-sm font-bold">৳{req.amount_bdt}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Payment Method</p>
                          <p className="text-sm">{req.method}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Created</p>
                          <p className="text-sm">{new Date(req.created_at).toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-white/60 text-sm">Status</p>
                          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                            req.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                            req.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}
                          >
                            {req.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {req.admin_note && (
                        <div className="mb-4 p-3 bg-white/5 rounded border-l-4 border-slate-400">
                          <p className="text-white/60 text-xs">Admin Note</p>
                          <p className="text-sm italic">{req.admin_note}</p>
                        </div>
                      )}

                      {req.status === 'pending' && (
                        <div className="flex gap-3 mt-4">
                          <button
                            onClick={() => confirmPaymentApproval(req.id, true, '')}
                            className="px-4 py-2 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 font-medium text-sm transition"
                          >
                            ✅ Approve
                          </button>
                          <button
                            onClick={() => {
                              const note = prompt('Enter rejection note (optional):');
                              if (note !== null) {
                                confirmPaymentApproval(req.id, false, note || '');
                              }
                            }}
                            className="px-4 py-2 rounded bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 font-medium text-sm transition"
                          >
                            ❌ Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/10 rounded-lg p-12 border border-white/20 text-center">
                  <p className="text-white/50 text-lg">No {paymentFilter} payment requests found</p>
                </div>
              )}
            </div>
          )}

          {/* Codes Tab */}
          {selectedTab === 'codes' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">Premium Codes Management</h3>

              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                <div className="bg-white/10 rounded-lg p-3">
                  <p className="text-amber-400 text-xl font-mono">{premiumCodes.length}</p>
                  <p className="text-white/50 text-sm">Total Codes</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <p className="text-emerald-400 text-xl font-mono">{premiumCodes.filter(c => !c.is_used).length}</p>
                  <p className="text-white/50 text-sm">Active</p>
                </div>
              </div>

              {/* Create Code Form */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">Generate New Code</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-2">Code Prefix</label>
                    <input
                      value={codeForm.code}
                      onChange={(e) => setCodeForm({ ...codeForm, code: e.target.value })}
                      className="w-full bg-white/20 border border-white/30 rounded-pxl p-2 text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      placeholder="BIRTHDAY"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-2">Price (Tk)</label>
                    <select
                      value={codeForm.metadata?.price_tk || 200}
                      onChange={(e) => setCodeForm({ ...codeForm, metadata: { ...codeForm.metadata, price_tk: parseInt(e.target.value) } })}
                      className="w-full bg-white/20 border border-white/30 rounded-pxl p-2 text-white"
                    >
                      <option value="200">200 tk</option>
                      <option value="500">500 tk</option>
                      <option value="1000">1000 tk</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={handleCodeForm}
                  className="w-full mt-4 px-6 py-2.5 rounded-full bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-sm transition"
                >
                  Generate Code
                </button>
              </div>

              {/* Validate Code Form */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">Validate Existing Code</h4>
                <input
                  value={codeForm.code}
                  onChange={(e) => setCodeForm({ ...codeForm, code: e.target.value })}
                  className="w-full bg-white/20 border border-white/30 rounded-pxl p-2 text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Enter premium code to validate"
                />
                <button
                  onClick={handleCodeForm}
                  className="w-full mt-3 px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition"
                  disabled={!codeForm.code.trim()}
                >
                  {codeForm.action === 'validate' ? 'Mark as Used' : 'Validate'}
                </button>
                {message && (
                  <p className={`mt-3 text-${message.type === 'success' ? 'emerald' : 'rose'}500 font-medium`}>{message.text}</p>
                )}
              </div>

              {/* Codes List */}
              <div>
                <h4 className="font-medium mb-4">Codes List</h4>
                {premiumCodes.length > 0 ? (
                  <div className="overflow-x-auto">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs text-white/60">
                      <div>Code</div>
                      <div>Price</div>
                      <div>Status</div>
                      <div>Expires</div>
                    </div>
                    {premiumCodes.slice(0, 12).map((code) => (
                      <div
                        key={code.id}
                        className="bg-white/10 border-t border-white/20 p-2 text-sm flex items-center gap-2"
                      >
                        <span className="font-mono text-amber-400 truncate w-24">{code.code}</span>
                        <span>{code.metadata?.price_tk || '200'} tk</span>
                        <span className={`text-${code.is_used ? 'rose' : 'amber'}400`}>
                          {code.is_used ? 'Used' : 'Active'}
                        </span>
                        <span>{new Date(code.expires_at).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/50 text-sm">No codes yet</p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}