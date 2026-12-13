import React, { useState, useEffect } from 'react';
import { X, CreditCard, Phone, QrCode, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function UpgradeModal({ onClose, onUpgradeSuccess }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [formData, setFormData] = useState({
    method: 'bkash',
    sender_number: '',
    trx_id: ''
  });

  // Check user authentication status
  useEffect(() => {
    const checkAuth = async () => {
      if (!supabase) return;

      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user);
      setIsAuthenticated(!!session?.user);

      if (session?.user) {
        // Fetch user profile to check current status
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('is_premium, premium_expires_at')
          .eq('id', session.user.id)
          .single();

        if (profile?.is_premium && profile?.premium_expires_at > new Date()) {
          setSuccess('You are already on a Pro plan!');
        }
      }
    };

    checkAuth();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (!formData.sender_number || !formData.trx_id) {
      setError('Please fill in all payment details');
      setIsSubmitting(false);
      return;
    }

    try {
      if (!isAuthenticated) {
        // User needs to sign in first
        throw new Error('Please sign in to proceed with payment');
      }

      // Submit payment request
      const { data, error: submitError } = await supabase
        .from('payment_requests')
        .insert({
          user_id: user.id,
          user_email: user.email,
          plan: formData.plan,
          amount_bdt: formData.plan === 'pro_monthly' ? 99 : 499,
          method: formData.method,
          sender_number: formData.sender_number,
          trx_id: formData.trx_id
        })
        .select()
        .single();

      if (submitError) throw submitError;

      setSuccess('Payment request submitted successfully! Our admin will review it within 24-48 hours.');
      setFormData({ method: 'bkash', sender_number: '', trx_id: '' });

      // Notify parent component
      if (onUpgradeSuccess) onUpgradeSuccess();

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(null);
        onClose();
      }, 3000);

    } catch (err) {
      setError(err.message || 'Failed to submit payment request');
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
      features: ['Basic PriyoBox creation', '3 photos max', '72h expiry']
    },
    pro_monthly: {
      name: 'Pro Monthly',
      price: '৳99',
      duration: '30 days',
      maxPhotos: 5,
      expiry: '30 days',
      features: ['Unlimited PriyoBox creation', '5 photos max', '30 days expiry', 'Voice messages', 'Video support', 'No watermark']
    },
    pro_yearly: {
      name: 'Pro Yearly',
      price: '৳499',
      duration: '365 days',
      maxPhotos: 5,
      expiry: '365 days',
      features: ['All Pro Monthly features', '365 days expiry', 'Best value - save ৳891/year']
    }
  };

  if (success && success.includes('already')) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Active Pro Plan</h3>
          <p className="text-slate-600 mb-6">{success}</p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-full transition"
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
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Upgrade to Pro</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* Plan Comparison */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {Object.entries(planFeatures).map(([key, plan]) => (
              <div
                key={key}
                className={`border-2 rounded-xl p-6 ${
                  key === 'free' ? 'border-slate-200 bg-slate-50' :
                  key === 'pro_monthly' ? 'border-rose-200 bg-rose-50' :
                  'border-emerald-200 bg-emerald-50'
                }`}
              >
                <h3 className="text-lg font-bold text-slate-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                  <span className="text-slate-600"> / {plan.duration}</span>
                </div>
                <div className="text-sm text-slate-600 mb-4">
                  {plan.expiry} • {plan.maxPhotos} photos max
                </div>
                <ul className="space-y-2 mb-4">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                {key !== 'free' && (
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, plan: key }))}
                    className={`w-full py-2 rounded-lg font-semibold transition ${
                      formData.plan === key
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {formData.plan === key ? 'Selected' : 'Select Plan'}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Payment Submission Form */}
          {formData.plan && formData.plan !== 'free' && (
            <div className="bg-slate-50 rounded-xl p-6 mb-6">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Submit Payment Details</h3>

              {!isAuthenticated ? (
                <div className="text-center py-8">
                  <p className="text-slate-600 mb-4">Please sign in to proceed with payment</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-full transition"
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitPayment} className="space-y-4">
                  {/* Payment Method Selection */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: 'bkash', label: 'bKash', icon: Phone },
                        { value: 'nagad', label: 'Nagad', icon: Phone },
                        { value: 'bangla_qr', label: 'Bangla QR', icon: QrCode }
                      ].map((method) => (
                        <button
                          key={method.value}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, method: method.value }))}
                          className={`border-2 rounded-lg p-3 text-center transition ${
                            formData.method === method.value
                              ? 'border-rose-500 bg-rose-50'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <method.icon className="w-6 h-6 mx-auto mb-1 text-slate-700" />
                          <span className="text-sm font-medium">{method.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Payment Instructions */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">Payment Instructions:</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Send payment to the selected method</li>
                      <li>• Keep your transaction ID safe</li>
                      <li>• Fill in the details below after payment</li>
                      <li>• Admin will review and activate within 24-48 hours</li>
                    </ul>
                  </div>

                  {/* Payment Details */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Sender Number
                      </label>
                      <input
                        type="text"
                        name="sender_number"
                        value={formData.sender_number}
                        onChange={handleInputChange}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Transaction ID
                      </label>
                      <input
                        type="text"
                        name="trx_id"
                        value={formData.trx_id}
                        onChange={handleInputChange}
                        placeholder="Enter your Trx ID"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  {/* Method-specific info */}
                  {formData.method === 'bkash' && (
                    <div className="text-sm text-slate-600">
                      <p className="mb-1"><strong>bKash Number:</strong> {import.meta.env.VITE_BKASH_NUMBER || 'Not configured'}</p>
                      <p><strong>Send to:</strong> bKash Merchant Account</p>
                    </div>
                  )}
                  {formData.method === 'nagad' && (
                    <div className="text-sm text-slate-600">
                      <p className="mb-1"><strong>Nagad Number:</strong> {import.meta.env.VITE_NAGAD_NUMBER || 'Not configured'}</p>
                      <p><strong>Send to:</strong> Nagad Merchant</p>
                    </div>
                  )}
                  {formData.method === 'bangla_qr' && (
                    <div className="text-sm text-slate-600">
                      <p className="mb-1"><strong>QR Code:</strong> {import.meta.env.VITE_BANGLA_QR_URL ? 'Available' : 'Not configured'}</p>
                      <p><strong>Scan:</strong> Bangla QR at any participating merchant</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Payment Request'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}