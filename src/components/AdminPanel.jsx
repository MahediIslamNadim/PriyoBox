import React, { useState, useEffect } from 'react';
import { Database, Shield, Gift, Users, LogOut, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check auth state on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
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

// Load users from user_profiles
async function loadUsers() {
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    setUsersList(data || []);
  } catch (err) {
    console.error('Failed to load users:', err);
    setCodeMessage({ type: 'error', text: 'Failed to load users' });
  }
}

export default function AdminPanel({ onClose }) {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState('dashboard');
  const [adminCode, setAdminCode] = useState('');
  const [codeResult, setCodeResult] = useState(null);
  const [codesList, setCodesList] = useState([]);
  const [newCode, setNewCode] = useState('');
  const [codeMessage, setCodeMessage] = useState('');
  const [usersList, setUsersList] = useState([]);
  const [codePrice, setCodePrice] = useState(200);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const setTab = (tab) => {
    setSelectedTab(tab);
    setIsMenuOpen(false);
  };

  // Load codes list
  useEffect(() => {
    loadCodes();
    loadUsers();
  }, []);

  async function loadCodes() {
    try {
      const { data, error } = await supabase
        .from('premium_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCodesList(data || []);
    } catch (err) {
      console.error('Failed to load codes:', err);
      setCodeMessage({ type: 'error', text: 'Failed to load premium codes' });
    }
  }

  async function validateCode() {
    if (!adminCode.trim()) {
      setCodeMessage({ type: 'error', text: 'Enter a premium code' });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('premium_codes')
        .select('*')
        .eq('code', adminCode.trim())
        .single();

      if (error || !data) {
        setCodeMessage({ type: 'error', text: 'Invalid premium code' });
        return;
      }

      if (data.is_used) {
        setCodeMessage({ type: 'error', text: 'This code has already been used' });
        return;
      }

      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setCodeMessage({ type: 'error', text: 'This code has expired' });
        return;
      }

      // Mark as used
      await supabase
        .from('premium_codes')
        .update({ is_used: true, used_at: new Date().toISOString() })
        .eq('code', adminCode.trim());

      setCodeMessage({ type: 'success', text: 'Code validated! Premium activated.' });
      setAdminCode('');

      // Refresh codes list
      loadCodes();

      // Auto-close after 2 seconds
      setTimeout(() => {
        setCodeMessage(null);
      }, 2000);
    } catch (err) {
      console.error('Code validation error:', err);
      setCodeMessage({ type: 'error', text: 'Validation failed' });
    }
  }

  async function createNewCode() {
    if (!newCode.trim()) {
      setCodeMessage({ type: 'error', text: 'Enter a code name/ID' });
      return;
    }

    // Generate a unique code
    const code = newCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') + Date.now().toString(36).slice(-6);

    try {
      const { data, error } = await supabase
        .from('premium_codes')
        .insert({
          code,
          expires_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(), // 1 year
          metadata: { price_tk: codePrice, duration_days: 365 }
        })
        .select()
        .single();

      if (error) throw error;

      setCodeMessage({ type: 'success', text: `Code "${code}" created successfully!` });
      setNewCode('');
      loadCodes();

      setTimeout(() => {
        setCodeMessage(null);
      }, 2000);
    } catch (err) {
      console.error('Create code error:', err);
      setCodeMessage({ type: 'error', text: 'Failed to create code' });
    }
  }

  async function deleteCode(codeId) {
    if (!confirm('Are you sure you want to delete this premium code?')) return;

    try {
      const { error } = await supabase
        .from('premium_codes')
        .delete()
        .eq('id', codeId);

      if (error) throw error;
      loadCodes();
      setCodeMessage({ type: 'success', text: 'Code deleted successfully' });
    } catch (err) {
      console.error('Delete code error:', err);
      setCodeMessage({ type: 'error', text: 'Failed to delete code' });
    }
  }

  async function togglePremium(userId, currentStatus) {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_premium: !currentStatus, premium_expires_at: !currentStatus ? null : new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString() })
        .eq('id', userId);

      if (error) throw error;
      loadUsers();
      loadCodes();
      setCodeMessage({ type: 'success', text: `Premium ${!currentStatus ? 'activated' : 'deactivated'}` });
    } catch (err) {
      console.error('Toggle premium error:', err);
      setCodeMessage({ type: 'error', text: 'Failed to update premium status' });
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-600 flex items-center justify-center">
                <LogOut className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">PriyoBox Admin Panel</h2>
                <p className="text-sm text-white/60">PriyoBox Premium Management</p>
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

        {/* Main Content */}
        <main className="p-4">
          {/* Dashboard Tab */}
          {selectedTab === 'dashboard' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">Dashboard</h3>

              {/* Premium Status Card */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-2">Premium Status</h4>
                <p className="text-white/60 text-sm">
                  {user?.user_metadata?.isPremium ? 'Premium Active' : 'Standard User'}
                </p>
              </div>

              {/* Active Codes Summary */}
              <div>
                <h4 className="font-medium mb-4">Active Premium Codes</h4>
                {codesList.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    {codesList.slice(0, 8).map((code) => (
                      <div
                        key={code.id}
                        className="bg-white/10 rounded-lg p-4 border border-white/20 text-sm"
                      >
                        <div className="font-mono text-amber-400">{code.code}</div>
                        <div className="mt-1">
                          <span className="text-amber-300">Expires:</span>
                          <span className="text-white/60">{new Date(code.expires_at).toLocaleDateString()}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-amber-300">Used:</span>
                          <span className="text-rose-400">{code.is_used ? 'Yes' : 'No'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/50 italic">No active codes</p>
                )}
              </div>
            </div>
          )}

          {/* Codes Management Tab */}
          {selectedTab === 'codes' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">Manage Premium Codes</h3>

              {/* Create New Code Form */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">Create New Premium Code</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-2">Code Identifier</label>
                    <input
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      className="w-full bg-white/20 border border-white/30 rounded-pxl p-3 text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      placeholder="e.g., BIRTHDAY200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-2">Price (Tk)</label>
                    <select
                      value={codePrice}
                      onChange={(e) => setCodePrice(parseInt(e.target.value))}
                      className="w-full bg-white/20 border border-white/30 rounded-pxl p-3 text-white"
                    >
                      <option value="200">200 tk</option>
                      <option value="500">500 tk</option>
                      <option value="1000">1000 tk</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={createNewCode}
                  className="w-full mt-4 px-6 py-2.5 rounded-full bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-sm transition"
                >
                  Generate Code
                </button>
                {codeMessage && (
                  <p className={`mt-3 text-${codeMessage.type === 'success' ? 'emerald' : 'rose'}500 ${codeMessage.type === 'success' ? 'font-medium' : ''}`}>{codeMessage.text}</p>
                )}
              </div>

              {/* Validate Existing Code */}
              <div className="bg-white/10 rounded-lg p-6 border border-white/20">
                <h4 className="font-medium mb-4">Validate Code</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-2">Enter Code</label>
                    <input
                      value={adminCode}
                      onChange={(e) => setAdminCode(e.target.value)}
                      className="w-full bg-white/20 border border-white/30 rounded-pxl p-3 text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      placeholder="e.g., BDAY-PREMIUM"
                    />
                  </div>
                  <div>
                    <button
                      onClick={validateCode}
                      className="w-full px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition"
                    >
                      Validate
                    </button>
                  </div>
                </div>
                {codeMessage && (
                  <p className={`mt-3 text-${codeMessage.type === 'success' ? 'emerald' : 'rose'}500 ${codeMessage.type === 'success' ? 'font-medium' : ''}`}>{codeMessage.text}</p>
                )}
              </div>
            </div>
          )}

          {/* Users Tab */}
          {selectedTab === 'users' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium mb-4">User Management</h3>

              {/* Users List */}
              <div>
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
        </main>
      </div>
    </div>
  );
}