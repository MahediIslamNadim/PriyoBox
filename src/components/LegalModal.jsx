import React from 'react';
import { X, ShieldCheck, FileText, RefreshCw, Mail, MessageCircle } from 'lucide-react';
import { BRAND } from '../config/brand';

const LEGAL_SECTIONS = {
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    updated: 'December 2026',
    paragraphs: [
      `${BRAND.name} respects your privacy and is built so recipients can open surprise gift boxes with zero sign-up required.`,
      `Information We Collect: When you create an account, we store your email address and subscription/credit status. When you create a box, we store the text, photos, audio, or video you explicitly upload so we can serve it to your chosen recipient.`,
      `PIN & Scheduled Lock Protection: Secret PINs and scheduled unlock timestamps are validated server-side so box content remains protected until unlocked.`,
      `Automatic Expiration & Deletion: Free Trial cards automatically expire after 12 hours and are periodically purged along with their uploaded media files. Event Pass and Pro cards stay active according to their chosen validity window (30 or 365 days), and you may delete any card you own at any time from "My Boxes".`,
      `No Selling of Data: We never sell, rent, or trade personal data or recipient media to third parties.`,
    ],
  },
  terms: {
    title: 'Terms of Service',
    icon: FileText,
    updated: 'December 2026',
    paragraphs: [
      `By creating or viewing a surprise box on ${BRAND.name}, you agree to use the service respectfully and lawfully.`,
      `Acceptable Content: You may not upload illegal, hateful, harassing, non-consensual intimate, or copyright-infringing media. Reported boxes that violate these guidelines may be suspended immediately by moderators.`,
      `Account & Usage Limits: Free accounts include 3 lifetime trial card credits, up to 3 uploaded photos per card, and 12-hour link validity. Event Pass (৳79 one-time), Pro Monthly (৳199), and Pro Yearly (৳499) unlock higher limits as shown on our Pricing page.`,
      `Service Availability: We strive for reliable uptime, though we recommend keeping local backups of sentimental photos, audio, and videos.`,
    ],
  },
  refund: {
    title: 'Refund & Manual Billing Policy',
    icon: RefreshCw,
    updated: 'December 2026',
    paragraphs: [
      `${BRAND.name} accepts manual payments via bKash and Nagad. After sending money and submitting your Transaction ID (TrxID), our admin team verifies and activates your Event Pass (৳79) or Pro Plan (৳199/mo or ৳499/yr)—typically within 15 minutes to 2 hours.`,
      `Duplicate or Mistaken Transfers: If you accidentally sent the wrong amount or submitted a duplicate transfer, contact us with your TrxID and sender number within 48 hours for a full manual refund or credit adjustment.`,
      `Digital Goods Refund Window: Unused Event Pass credits or Pro subscriptions with zero Pro cards published can be refunded within 24 hours of activation upon contacting support.`,
      `Invalid / Fake TrxID Submissions: Submitting fraudulent transaction IDs will result in rejection and potential account suspension.`,
    ],
  },
  contact: {
    title: 'Contact & Support',
    icon: Mail,
    updated: 'Support Hours: 10 AM – 10 PM (BST)',
    paragraphs: [
      `Need help verifying a bKash or Nagad TrxID, reporting an abusive link, or setting up a Gift Shop / Florist B2B Partner account? Reach out directly:`,
      `Email Support: ${BRAND.supportEmail}`,
      BRAND.supportWhatsApp
        ? `WhatsApp Support: ${BRAND.supportWhatsApp}`
        : `Include your account email and TrxID (for billing inquiries) or box link (for technical help) so we can assist you quickly.`,
    ],
  },
};

export default function LegalModal({ section = 'privacy', onChangeSection, onClose }) {
  const current = LEGAL_SECTIONS[section] || LEGAL_SECTIONS.privacy;
  const Icon = current.icon;

  return (
    <div className="fixed inset-0 bg-stone-950/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-[#FAF7F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 text-rose-800 flex items-center justify-center">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="serif-luxury text-lg font-semibold text-stone-900">{current.title}</h2>
              <p className="text-[11px] text-stone-500">Updated {current.updated}</p>
            </div>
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

        <div className="px-6 pt-3 pb-2.5 border-b border-stone-100 flex flex-wrap gap-1.5 bg-white">
          {Object.entries(LEGAL_SECTIONS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeSection?.(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                section === key
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:text-stone-900'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-sm text-stone-700 leading-relaxed">
          {current.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}

          {section === 'contact' && (
            <div className="pt-2 flex flex-wrap gap-2.5">
              <a
                href={`mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(`${BRAND.name} Support Request`)}`}
                className="px-4 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <Mail className="w-4 h-4" /> Email Support
              </a>
              {BRAND.supportWhatsApp && (
                <a
                  href={`https://wa.me/${BRAND.supportWhatsApp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Support
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
