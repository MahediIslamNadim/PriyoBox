import React, { useEffect, useState } from 'react';
import {
  X,
  Phone,
  CheckCircle,
  AlertCircle,
  Clock,
  Copy,
  Check,
  Gift,
  Receipt,
  Ticket,
  Download,
} from 'lucide-react';
import {
  supabase,
  isSupabaseConfigured,
  isProfilePro,
  getUserBoxCredits,
  getUserFreeTrialCredits,
  fetchMyPaymentRequests,
  redeemPremiumCode,
} from '../lib/supabase';
import { BRAND, PLANS, FREE_TRIAL_LIMIT, FREE_VALIDITY_HOURS, getPlanMeta } from '../config/brand';

function downloadReceiptText(req) {
  const lines = [
    `=========================================`,
    `           ${BRAND.name.toUpperCase()} PAYMENT RECEIPT`,
    `=========================================`,
    `Receipt ID : ${req.id}`,
    `Date       : ${new Date(req.created_at).toLocaleString()}`,
    `Plan       : ${getPlanMeta(req.plan)?.name || req.plan}`,
    `Amount     : ${BRAND.currency}${req.amount_bdt} BDT`,
    `Method     : ${String(req.method || '').toUpperCase()} (Manual)`,
    `Sender No. : ${req.sender_number || 'N/A'}`,
    `TrxID      : ${req.trx_id}`,
    `Status     : ${String(req.status || '').toUpperCase()}`,
    req.reviewed_at ? `Verified   : ${new Date(req.reviewed_at).toLocaleString()}` : null,
    req.admin_note ? `Note       : ${req.admin_note}` : null,
    `-----------------------------------------`,
    `Support    : ${BRAND.supportEmail}`,
    `Thank you for choosing ${BRAND.name}!`,
    `=========================================`,
  ].filter(Boolean);

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${BRAND.name.toLowerCase()}-receipt-${req.trx_id}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function UpgradeModal({ user, profile, onClose, onOpenAuth, onUpgradeSuccess }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [history, setHistory] = useState([]);
  const [copiedNum, setCopiedNum] = useState(false);

  // Promo code state
  const [promoCode, setPromoCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [promoStatus, setPromoStatus] = useState(null);

  const [formData, setFormData] = useState({
    plan: 'event_pass',
    method: 'bkash',
    sender_number: '',
    trx_id: '',
  });

  const alreadyPro = isProfilePro(profile);
  const boxCredits = getUserBoxCredits(profile);
  const freeTrialCredits = getUserFreeTrialCredits(profile);

  const allTiers = [PLANS.free, PLANS.event_pass, PLANS.pro_monthly, PLANS.pro_yearly];
  const selectedPlan = PLANS[formData.plan] || PLANS.event_pass;

  useEffect(() => {
    if (!supabase || !user) return;
    fetchMyPaymentRequests(user.id).then(setHistory).catch(() => {});
  }, [user]);

  const latestPending = history.find((r) => r.status === 'pending');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const activePaymentNumber =
    formData.method === 'bkash'
      ? BRAND.payments.bkash || 'Not configured'
      : BRAND.payments.nagad || 'Not configured';

  const handleCopyNumber = () => {
    if (!activePaymentNumber || activePaymentNumber === 'Not configured') return;
    navigator.clipboard?.writeText(activePaymentNumber);
    setCopiedNum(true);
    setTimeout(() => setCopiedNum(false), 1800);
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet.');
      return;
    }
    if (!user) {
      setError('Please sign in first to submit a payment request.');
      return;
    }
    if (!formData.sender_number.trim() || !formData.trx_id.trim()) {
      setError('Please enter both your sender number and Transaction ID (TrxID).');
      return;
    }

    setIsSubmitting(true);
    try {
      const amountBdt = selectedPlan.priceBdt;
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

      setHistory((prev) => [data, ...prev]);
      setSuccess(
        `Payment submitted! Admin will verify your ${formData.method === 'bkash' ? 'bKash' : 'Nagad'} TrxID (${data.trx_id}) and activate ${selectedPlan.name} shortly.`
      );
      setFormData((prev) => ({ ...prev, sender_number: '', trx_id: '' }));
      onUpgradeSuccess?.();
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

  const handleRedeemCode = async (e) => {
    e.preventDefault();
    setPromoStatus(null);
    if (!user) {
      setPromoStatus({ type: 'error', text: 'Please sign in first to redeem a promo code.' });
      return;
    }
    if (!promoCode.trim()) return;
    setRedeeming(true);
    try {
      const res = await redeemPremiumCode(promoCode.trim());
      if (res.valid) {
        setPromoStatus({
          type: 'success',
          text: `Promo code applied! Pro activated for ${res.days || 365} days.`,
        });
        setPromoCode('');
        onUpgradeSuccess?.();
      } else {
        setPromoStatus({ type: 'error', text: res.error || 'Invalid or already used code.' });
      }
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-950/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-[#FAF7F2]/95 backdrop-blur-sm z-10">
          <div>
            <h2 className="serif-luxury text-xl sm:text-2xl font-semibold text-stone-900">
              {alreadyPro ? `${BRAND.name} Pro` : `Upgrade ${BRAND.name}`}
            </h2>
            <p className="text-xs text-stone-500">Manual bKash &amp; Nagad verification · Promo code redemption</p>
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

        <div className="p-6 space-y-6">
          {(alreadyPro || boxCredits > 0) ? (
            <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-emerald-950 text-sm">
                    {alreadyPro ? 'Your Pro plan is active' : `${boxCredits} Event Pass credit${boxCredits > 1 ? 's' : ''} available`}
                  </p>
                  <p className="text-xs text-emerald-800">
                    {alreadyPro && profile?.premium_expires_at
                      ? `Valid until ${new Date(profile.premium_expires_at).toLocaleDateString()}`
                      : 'All Pro studio features unlock automatically when you publish a card.'}
                  </p>
                </div>
              </div>
              {boxCredits > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-emerald-200 text-stone-800 text-xs font-semibold">
                  <Ticket className="w-3.5 h-3.5 text-amber-700" /> {boxCredits} Event Pass
                </span>
              )}
            </div>
          ) : user && freeTrialCredits !== null ? (
            <div
              className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                freeTrialCredits > 0
                  ? 'bg-stone-50 border-stone-200 text-stone-700'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <span>
                <strong>Free Trial Balance:</strong> {freeTrialCredits} of {FREE_TRIAL_LIMIT} lifetime card credits remaining ({FREE_VALIDITY_HOURS}-hour link validity).
              </span>
              {freeTrialCredits === 0 && (
                <span className="font-semibold text-rose-800">Trial complete — choose a plan below</span>
              )}
            </div>
          ) : null}

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-700 mt-0.5 flex-shrink-0" />
              <p className="text-rose-800 text-xs font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-emerald-700 mt-0.5 flex-shrink-0" />
              <p className="text-emerald-900 text-xs font-medium">{success}</p>
            </div>
          )}

          {latestPending && !success && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-amber-950">
                <p className="font-semibold">Pending verification</p>
                <p className="mt-0.5">
                  TrxID <span className="font-mono font-bold">{latestPending.trx_id}</span> (
                  {String(latestPending.method || '').toUpperCase()} · {BRAND.currency}
                  {latestPending.amount_bdt}) is waiting for admin confirmation.
                </p>
              </div>
            </div>
          )}

          {!alreadyPro && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {allTiers.map((plan) => {
                  const isFree = plan.id === 'free';
                  const selected = formData.plan === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`border rounded-xl p-4 flex flex-col justify-between transition ${
                        selected
                          ? 'border-stone-900 ring-1 ring-stone-900 bg-[#FAF7F2]'
                          : isFree
                            ? 'border-stone-200 bg-stone-50/70'
                            : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <h3 className="text-sm font-semibold text-stone-900">{plan.name}</h3>
                          {plan.badge && (
                            <span className="px-2 py-0.5 rounded bg-rose-800 text-white text-[10px] font-semibold">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <div className="mb-2">
                          <span className="serif-luxury text-2xl font-semibold text-stone-900">{plan.priceLabel}</span>
                          <span className="text-stone-500 text-[11px] ml-1">{plan.periodLabel}</span>
                        </div>
                        <p className="text-[11px] text-stone-600 mb-3 leading-relaxed">{plan.description}</p>
                        <ul className="space-y-1.5 mb-4 border-t border-stone-200/70 pt-3">
                          {plan.features.map((feature, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 text-[11px] text-stone-700">
                              <Check className="w-3.5 h-3.5 text-rose-800 mt-0.5 flex-shrink-0" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {isFree ? (
                        <div className="w-full py-2 rounded-lg bg-stone-200/70 text-stone-700 text-center font-semibold text-[11px]">
                          {user && freeTrialCredits !== null
                            ? `${freeTrialCredits}/${FREE_TRIAL_LIMIT} credits left`
                            : `${FREE_TRIAL_LIMIT} lifetime credits`}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, plan: plan.id }))}
                          className={`w-full py-2 rounded-lg font-semibold text-xs transition ${
                            selected
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                          }`}
                        >
                          {selected ? 'Selected' : 'Choose Plan'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Manual Payment Form: ONLY bKash & Nagad */}
              <div className="bg-[#FAF7F2] rounded-xl p-5 sm:p-6 border border-stone-200">
                <h3 className="serif-luxury text-lg font-semibold text-stone-900 mb-4">
                  Pay via bKash or Nagad ({selectedPlan.priceLabel} · {selectedPlan.name})
                </h3>

                {!user ? (
                  <div className="text-center py-6">
                    <p className="text-stone-600 text-sm mb-4">
                      Sign in first so we can link your payment and activate Pro on your account.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg transition text-xs"
                    >
                      Sign In / Create Account
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitPayment} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { value: 'bkash', label: 'bKash (Manual)', accent: 'text-pink-700' },
                        { value: 'nagad', label: 'Nagad (Manual)', accent: 'text-orange-700' },
                      ].map((m) => (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, method: m.value }))}
                          className={`border rounded-lg p-3 text-center transition flex items-center justify-center gap-2 ${
                            formData.method === m.value
                              ? 'border-stone-900 bg-white ring-1 ring-stone-900'
                              : 'border-stone-200 bg-white/60 hover:border-stone-400'
                          }`}
                        >
                          <Phone className={`w-4 h-4 ${m.accent}`} />
                          <span className="text-sm font-semibold text-stone-900">{m.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="bg-white border border-stone-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-sm text-stone-800">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-800 mb-0.5">
                          {formData.method === 'bkash' ? 'bKash Send Money / Payment' : 'Nagad Send Money / Payment'}
                        </p>
                        <p className="font-mono text-lg font-bold text-stone-900">{activePaymentNumber}</p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Send exactly <strong>{selectedPlan.priceLabel}</strong>, then enter your sender number and TrxID below.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center"
                      >
                        {copiedNum ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedNum ? 'Copied' : 'Copy Number'}
                      </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Your {formData.method === 'bkash' ? 'bKash' : 'Nagad'} Number
                        </label>
                        <input
                          type="text"
                          name="sender_number"
                          value={formData.sender_number}
                          onChange={handleInputChange}
                          placeholder="01XXXXXXXXX"
                          className="w-full px-3 py-2.5 border border-stone-300 rounded-lg bg-white text-sm focus:border-stone-900 outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Transaction ID (TrxID)
                        </label>
                        <input
                          type="text"
                          name="trx_id"
                          value={formData.trx_id}
                          onChange={handleInputChange}
                          placeholder="e.g. BL84K92P1X"
                          className="w-full px-3 py-2.5 border border-stone-300 rounded-lg bg-white text-sm font-mono focus:border-stone-900 outline-none"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 bg-rose-800 hover:bg-rose-900 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
                    >
                      {isSubmitting ? 'Submitting...' : `Submit ${formData.method === 'bkash' ? 'bKash' : 'Nagad'} TrxID (${selectedPlan.priceLabel})`}
                    </button>
                  </form>
                )}
              </div>
            </>
          )}

          {/* Promo / Gift Code Redemption */}
          <div className="p-4 sm:p-5 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-rose-800" />
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-700">Redeem Promo or Gift Code</h3>
            </div>
            <form onSubmit={handleRedeemCode} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. PRIYOPRO-AB12C)"
                className="flex-1 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-sm font-mono uppercase focus:outline-none focus:border-stone-900"
              />
              <button
                type="submit"
                disabled={redeeming || !promoCode.trim()}
                className="px-5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs transition disabled:opacity-50"
              >
                {redeeming ? 'Checking...' : 'Apply Code'}
              </button>
            </form>
            {promoStatus && (
              <p
                className={`text-xs font-medium ${
                  promoStatus.type === 'success' ? 'text-emerald-700' : 'text-rose-800'
                }`}
              >
                {promoStatus.text}
              </p>
            )}
          </div>

          {/* Billing History & Receipts */}
          {user && history.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5" /> Billing History &amp; Receipts
              </h3>
              <div className="space-y-2">
                {history.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-lg border border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-stone-900">
                          {getPlanMeta(req.plan)?.name || req.plan} · {BRAND.currency}
                          {req.amount_bdt}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            req.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="text-stone-500 mt-0.5">
                        {String(req.method || '').toUpperCase()} · TrxID{' '}
                        <span className="font-mono font-semibold text-stone-700">{req.trx_id}</span> ·{' '}
                        {new Date(req.created_at).toLocaleDateString()}
                      </p>
                      {req.admin_note && <p className="text-rose-800 mt-0.5">Note: {req.admin_note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadReceiptText(req)}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Receipt
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
