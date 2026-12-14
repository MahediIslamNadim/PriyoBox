import React, { useEffect, useState } from 'react';
import { X, Phone, QrCode, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { supabase, isSupabaseConfigured, isProfilePro } from '../lib/supabase';

export default function UpgradeModal({ user, profile, onClose, onOpenAuth, onUpgradeSuccess }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [latestRequest, setLatestRequest] = useState(null);
  const [formData, setFormData] = useState({
    plan: 'pro_monthly',
    method: 'bkash',
    sender_number: '',
    trx_id: '',
  });

  const alreadyPro = isProfilePro(profile);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase
      .from('payment_requests')
      .select('id, plan, amount_bdt, method, trx_id, status, admin_note, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setLatestRequest(data);
      })
      .catch(() => {});
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet.');
      return;
    }
    if (!user) {
      setError('Please sign in first to submit a payment request.');
      return;
    }
    if (!formData.sender_number.trim() || !formData.trx_id.trim()) {
      setError('Please enter both your sender number and Transaction ID.');
      return;
    }

    setIsSubmitting(true);
    try {
      const amountBdt = formData.plan === 'pro_monthly' ? 99 : 499;
      const { data, error: submitError } = await supabase
        .from('payment_requests')
        .insert({
          user_id: user.id,
          user_email: user.email,
          plan: formData.plan,
          amount_bdt: amountBdt,
          method: formData.method,
          sender_number: formData.sender_number.trim(),
          trx_id: formData.trx_id.trim(),
        })
        .select()
        .single();

      if (submitError) throw submitError;

      setLatestRequest(data);
      setSuccess('Payment request submitted! Admin will verify your TrxID and activate Pro shortly.');
      setFormData((prev) => ({ ...prev, sender_number: '', trx_id: '' }));
      if (onUpgradeSuccess) onUpgradeSuccess();
    } catch (err) {
      if (err?.code === '23505') {
        setError('This Transaction ID (TrxID) has already been submitted.');
      } else {
        setError(err.message || 'Failed to submit payment request');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const planFeatures = {
    free: {
      name: 'Free',
      price: '৳0',
      duration: '72 hours',
      maxPhotos: 3,
      expiry: '72h expiry',
      features: ['3 photos max', '72h auto-expiry', 'Zero-signup recipient link'],
    },
    pro_monthly: {
      name: 'Pro Monthly',
      price: '৳99',
      duration: '30 days',
      maxPhotos: 5,
      expiry: '30 days / 1 year links',
      features: ['Up to 5 photos', 'Voice notes & Video upload', 'Custom link slug & 30d–1y expiry', 'No watermark'],
    },
    pro_yearly: {
      name: 'Pro Yearly',
      price: '৳499',
      duration: '365 days',
      maxPhotos: 5,
      expiry: '365 days',
      features: ['All Pro Monthly features', 'Full 1-year Pro access', 'Best value — save ৳689/year'],
    },
  };

  if (alreadyPro) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Active Pro Plan</h3>
          <p className="text-slate-600 text-sm mb-2">You already have full PriyoBox Pro access!</p>
          {profile?.premium_expires_at && (
            <p className="text-xs text-slate-400 mb-6">
              Valid until {new Date(profile.premium_expires_at).toLocaleDateString()}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-full transition"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Upgrade to PriyoBox Pro</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
              <p className="text-emerald-800 text-sm font-medium">{success}</p>
            </div>
          )}

          {latestRequest && latestRequest.status === 'pending' && !success && (
            <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-amber-900">
                <p className="font-semibold">Pending Payment Verification</p>
                <p className="text-xs mt-0.5">
                  TrxID <span className="font-mono font-bold">{latestRequest.trx_id}</span> ({latestRequest.method.toUpperCase()} • ৳{latestRequest.amount_bdt}) is waiting for admin approval.
                </p>
              </div>
            </div>
          )}

          {/* Plan Comparison */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {Object.entries(planFeatures).map(([key, plan]) => (
              <div
                key={key}
                className={`border-2 rounded-xl p-5 flex flex-col justify-between ${
                  formData.plan === key
                    ? 'border-rose-500 bg-rose-50/70'
                    : key === 'free'
                      ? 'border-slate-200 bg-slate-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">{plan.name}</h3>
                  <div className="mb-3">
                    <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                    <span className="text-slate-500 text-sm"> / {plan.duration}</span>
                  </div>
                  <ul className="space-y-2 mb-5">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {key !== 'free' && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, plan: key }))}
                    className={`w-full py-2 rounded-lg font-semibold text-sm transition ${
                      formData.plan === key
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {formData.plan === key ? 'Selected ✓' : 'Select Plan'}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Payment Submission Form */}
          <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              Pay via bKash / Nagad / Bangla QR ({formData.plan === 'pro_monthly' ? '৳99' : '৳499'})
            </h3>

            {!user ? (
              <div className="text-center py-6">
                <p className="text-slate-600 text-sm mb-4">Please sign in first so we can activate Pro on your account.</p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-full transition text-sm"
                >
                  Sign In / Create Account
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitPayment} className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'bkash', label: 'bKash', icon: Phone },
                    { value: 'nagad', label: 'Nagad', icon: Phone },
                    { value: 'bangla_qr', label: 'Bangla QR', icon: QrCode },
                  ].map((method) => (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, method: method.value }))}
                      className={`border-2 rounded-xl p-3 text-center transition ${
                        formData.method === method.value
                          ? 'border-rose-500 bg-rose-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <method.icon className="w-5 h-5 mx-auto mb-1 text-slate-700" />
                      <span className="text-xs sm:text-sm font-semibold">{method.label}</span>
                    </button>
                  ))}
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-900">
                  {formData.method === 'bkash' && (
                    <p>
                      <strong>bKash Send Money / Payment:</strong>{' '}
                      <span className="font-mono font-bold">{import.meta.env.VITE_BKASH_NUMBER || 'Not configured'}</span>
                    </p>
                  )}
                  {formData.method === 'nagad' && (
                    <p>
                      <strong>Nagad Send Money / Payment:</strong>{' '}
                      <span className="font-mono font-bold">{import.meta.env.VITE_NAGAD_NUMBER || 'Not configured'}</span>
                    </p>
                  )}
                  {formData.method === 'bangla_qr' && (
                    <div className="space-y-2">
                      <p><strong>Scan Bangla QR</strong> using any supported bank/MFS app:</p>
                      {import.meta.env.VITE_BANGLA_QR_URL ? (
                        <img
                          src={import.meta.env.VITE_BANGLA_QR_URL}
                          alt="Bangla QR"
                          className="w-40 h-40 object-contain bg-white p-2 rounded-lg border border-blue-200"
                        />
                      ) : (
                        <p className="text-xs text-blue-700">Bangla QR image URL not configured yet.</p>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-blue-700 mt-2">
                    Send <strong>{formData.plan === 'pro_monthly' ? '৳99' : '৳499'}</strong>, then enter your sender number and TrxID below.
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Number</label>
                    <input
                      type="text"
                      name="sender_number"
                      value={formData.sender_number}
                      onChange={handleInputChange}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-rose-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction ID (TrxID)</label>
                    <input
                      type="text"
                      name="trx_id"
                      value={formData.trx_id}
                      onChange={handleInputChange}
                      placeholder="e.g. BL84K92P1X"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm font-mono focus:ring-2 focus:ring-rose-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Payment Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}