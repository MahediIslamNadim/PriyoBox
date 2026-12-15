import React, { useState } from 'react';
import {
  Eye,
  ArrowRight,
  Check,
  ChevronDown,
  Store,
  Lock,
  Search,
  QrCode,
  SlidersHorizontal,
  Crown,
} from 'lucide-react';
import { CATEGORIES, TEMPLATES } from '../data/templates';
import { BRAND, PLANS } from '../config/brand';
import {
  OrnamentalFrame,
  MonogramCrest,
  FRAME_STYLES,
  PAPER_FINISHES,
  ENVELOPE_LINERS,
  getFontPairing,
} from './TemplateAtmosphere';

const FAQS = [
  {
    q: 'Does the recipient need an app or an account?',
    a: 'No. They open the private link or scan your printed QR tag in any phone browser, enter the PIN you set, and view the card directly.',
  },
  {
    q: 'How does the Free Trial Credit System work?',
    a: 'Every Free account includes 3 lifetime trial card credits, with each free link staying active for 12 hours and supporting up to 3 photos. For 1-year keepsake links, up to 10 photos, custom MP3 audio, scheduled unlock, and unlimited cards, choose an Event Pass (৳79) or Pro plan.',
  },
  {
    q: 'How does manual bKash or Nagad payment work?',
    a: 'Choose Event Pass (৳79 one-time), Pro Monthly (৳199), or Pro Yearly (৳499), send the exact amount to our bKash or Nagad number, and submit your sender number and TrxID. Once verified by our team, your plan or Event Pass activates and a receipt appears in your billing history.',
  },
  {
    q: 'Are letters, photos, and PINs kept private?',
    a: 'Yes. PIN codes and scheduled unlock times are checked on the server before card content is returned, so nobody can read your letter early.',
  },
  {
    q: 'Can I edit a card after sharing the link?',
    a: 'Yes. Sign in before publishing, then open My Boxes and select Edit. Your updates go live immediately on the same link and printed QR code.',
  },
  {
    q: 'How do florists and gift shops use PriyoBox?',
    a: 'Pro accounts can add a shop name header to printed QR gift tags and export 4-Up A4 sheets ready to cut and tie onto bouquets, cakes, or gift hampers.',
  },
];

export default function TemplateGallery({
  totalPages,
  onPreviewTemplate,
  onCustomizeTemplate,
  onOpenUpgrade,
  onOpenLegal,
}) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [selectedTier, setSelectedTier] = useState('all'); // all | signature | free
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const categoryLabels = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
  const frameLabels = Object.fromEntries(FRAME_STYLES.map((f) => [f.id, f.label]));
  const paperMap = Object.fromEntries(PAPER_FINISHES.map((p) => [p.id, p]));
  const linerLabels = Object.fromEntries(ENVELOPE_LINERS.map((l) => [l.id, l.label]));

  const signatureCount = TEMPLATES.filter((t) => t.tier === 'signature').length;
  const freeCount = TEMPLATES.length - signatureCount;

  const filtered = TEMPLATES.filter((t) => {
    const matchCat = selectedCat === 'all' || t.category === selectedCat;
    const matchTier =
      selectedTier === 'all' ||
      (selectedTier === 'signature' ? t.tier === 'signature' : t.tier !== 'signature');
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.accentLine || '').toLowerCase().includes(q) ||
      (t.defaults?.customTitle || '').toLowerCase().includes(q) ||
      (t.highlights || []).some((h) => h.toLowerCase().includes(q));
    return matchCat && matchTier && matchSearch;
  });

  const pricingCards = [PLANS.free, PLANS.event_pass, PLANS.pro_monthly, PLANS.pro_yearly];

  return (
    <div className="pb-16">
      {/* Editorial Hero */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 pb-12 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-800 mb-4">
          {totalPages > 0
            ? `${totalPages.toLocaleString()} cards sent · No recipient account needed`
            : 'Private Digital Stationery · Zero Recipient Sign-Up'}
        </p>

        <h1 className="serif-luxury text-4xl sm:text-6xl font-semibold tracking-tight text-stone-900 leading-[1.12] max-w-3xl mx-auto mb-5">
          Personal digital gift cards, sealed with a PIN.
        </h1>

        <p className="text-stone-600 max-w-xl mx-auto text-sm sm:text-base leading-relaxed mb-8">
          Compose a personal letter framed in Mughal arches, Bangla Alpona, or fine cotton linen—sealed inside a 3D wax-stamped envelope with a secret PIN and printable QR tag.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-9">
          <a
            href="#templates"
            className="px-6 py-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm inline-flex items-center gap-2 transition"
          >
            Browse Templates <ArrowRight className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => onPreviewTemplate(TEMPLATES[0])}
            className="px-6 py-3 rounded-lg bg-white border border-stone-300 hover:border-stone-400 text-stone-800 font-semibold text-sm inline-flex items-center gap-2 transition"
          >
            <Eye className="w-4 h-4 text-stone-500" /> View Sample
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-stone-400" /> Server-verified PIN lock
          </span>
          <span className="inline-flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5 text-stone-400" /> Printable QR gift tags
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-stone-400" /> bKash &amp; Nagad supported
          </span>
        </div>
      </section>

      {/* Quiet Editorial Process Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 border-y border-stone-200/90 divide-y md:divide-y-0 md:divide-x divide-stone-200/90 bg-white/60">
          {[
            {
              num: '01',
              title: 'Select an edition',
              desc: 'Birthday, Eid Salami, Pohela Boishakh, Graduation, Anniversary, or a quiet apology.',
            },
            {
              num: '02',
              title: 'Compose and seal',
              desc: 'Add your letter, up to 10 photos, custom MP3 audio, Open When envelopes, and a secret PIN.',
            },
            {
              num: '03',
              title: 'Send or print the tag',
              desc: 'Share a clean /b/ link on WhatsApp, or export a print-ready QR gift tag for a physical gift.',
            },
          ].map((item) => (
            <div key={item.num} className="p-6">
              <span className="font-mono text-xs text-rose-800 font-semibold">{item.num}</span>
              <h3 className="serif-luxury text-lg font-semibold text-stone-900 mt-1 mb-1.5">{item.title}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Template Catalog */}
      <section id="templates" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500 mb-1">
              Collection
            </p>
            <h2 className="serif-luxury text-2xl sm:text-3xl font-semibold text-stone-900">
              Choose a template
            </h2>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Eid, Birthday, Sorry..."
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-500"
            />
          </div>
        </div>

        {/* Edition Tier Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-200/70">
            {[
              { id: 'all', label: `All Editions (${TEMPLATES.length})` },
              { id: 'signature', label: `Signature Editions (${signatureCount})` },
              { id: 'free', label: `Free Standard (${freeCount})` },
            ].map((tier) => {
              const active = selectedTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTier(tier.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {tier.id === 'signature' && <Crown className="w-3 h-3 text-amber-400" />}
                  {tier.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-stone-500">
            All Signature Editions are free to preview &amp; customize — unlock at publish from ৳79.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-7 pb-3 border-b border-stone-200/80">
          {CATEGORIES.map((cat) => {
            const count =
              cat.id === 'all'
                ? TEMPLATES.length
                : TEMPLATES.filter((t) => t.category === cat.id).length;
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-transparent text-stone-600 hover:bg-stone-200/60 hover:text-stone-900'
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-[10px] ${active ? 'text-stone-300' : 'text-stone-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-xl border border-stone-200 text-stone-500 text-sm">
            No templates found for &ldquo;{searchTerm}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((tpl) => {
              const paperInfo = paperMap[tpl.defaults?.paperStyle] || PAPER_FINISHES[0];
              const frameLabel = frameLabels[tpl.defaults?.frameStyle] || 'Editorial Linen';
              const linerLabel = linerLabels[tpl.defaults?.envelopeLiner] || 'Tailored Pinstripe';
              const isBn = tpl.defaults?.lang === 'bn';
              const isSig = tpl.tier === 'signature';
              const fontPair = getFontPairing(tpl.defaults?.fontPairing, tpl.defaults?.lang);
              const monogram =
                (tpl.defaults?.waxSeal && tpl.defaults.waxSeal.trim()) ||
                (tpl.defaults?.sender ? tpl.defaults.sender.trim().slice(0, 2).toUpperCase() : 'PB');

              return (
                <article
                  key={tpl.id}
                  className={`bg-white rounded-xl border overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:shadow-md transition flex flex-col ${
                    isSig ? 'border-stone-300/90 hover:border-stone-400' : 'border-stone-200/90 hover:border-stone-300'
                  }`}
                >
                  {/* Miniature Tactile Stationery Cover Preview */}
                  <div className={`relative overflow-hidden p-5 bg-gradient-to-br ${tpl.gradient} text-white`}>
                    <OrnamentalFrame style={tpl.defaults?.frameStyle || 'editorial_linen'} />
                    <div className="relative z-[2] p-3.5 min-h-[184px] flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-amber-200/90 font-semibold">
                          {categoryLabels[tpl.category] || tpl.category}
                        </span>
                        {isSig ? (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-stone-950/75 border border-amber-300/50 text-amber-200 font-semibold">
                            <Crown className="w-2.5 h-2.5" /> Signature
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-black/25 border border-white/15 text-white/95 font-medium">
                            Free
                          </span>
                        )}
                      </div>

                      <div className="py-3 pr-2">
                        <p
                          className={`${
                            isBn ? 'font-bn-serif' : fontPair.titleClass
                          } ${
                            fontPair.id === 'modern_editorial' && !isBn ? 'text-lg' : 'text-2xl'
                          } font-semibold leading-tight ${
                            tpl.defaults?.foilTitle ? 'foil-gold-text' : 'text-white'
                          }`}
                        >
                          {tpl.defaults.customTitle}
                        </p>
                        <p className="text-[11px] text-white/75 mt-1 truncate">
                          For {tpl.defaults.recipient}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
                        <p className="text-[10px] text-white/65 truncate">{tpl.accentLine}</p>
                        <div className="scale-[0.72] origin-right -my-2 flex-shrink-0">
                          <MonogramCrest
                            text={monogram}
                            style={tpl.defaults?.crestStyle || 'wax_stamp'}
                            size="sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-stone-900 text-base">{tpl.title}</h3>
                        <span className="text-[10px] font-medium text-stone-500 flex-shrink-0">
                          {isSig ? '৳79 / Pro' : 'Free Trial'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed mb-3">{tpl.description}</p>

                      {Array.isArray(tpl.highlights) && tpl.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {tpl.highlights.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-stone-200 text-[10px] font-medium text-stone-700"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-[10px] text-stone-500 mb-4 pb-3 border-b border-stone-100">
                        <span
                          className="w-3 h-3 rounded-full border border-stone-300 flex-shrink-0"
                          style={{ backgroundColor: paperInfo.swatch }}
                          title={`Letter Paper: ${paperInfo.label}`}
                        />
                        <span className="truncate">
                          {frameLabel} · {linerLabel}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewTemplate(tpl)}
                        className="py-2 px-3 rounded-lg border border-stone-200 hover:border-stone-400 text-stone-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => onCustomizeTemplate(tpl)}
                        className={`py-2 px-3 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition ${
                          isSig
                            ? 'bg-stone-900 hover:bg-stone-800 text-amber-100'
                            : 'bg-rose-800 hover:bg-rose-900 text-white'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 pt-20">
        <div className="max-w-xl mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-800 mb-1">
            Pricing
          </p>
          <h2 className="serif-luxury text-2xl sm:text-3xl font-semibold text-stone-900">
            Simple plans, manual bKash &amp; Nagad verification
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1.5">
            Try up to 3 free cards (12-hour links), unlock an Event Pass for ৳79, or go unlimited with Pro.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pricingCards.map((plan) => {
            const highlight = plan.id === 'event_pass';
            return (
              <div
                key={plan.id}
                className={`rounded-xl p-5 flex flex-col justify-between bg-white border transition ${
                  highlight
                    ? 'border-stone-900 ring-1 ring-stone-900 shadow-sm'
                    : 'border-stone-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-stone-900 text-sm">{plan.name}</h3>
                    {plan.badge && (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          highlight ? 'bg-rose-800 text-white' : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <div className="mb-2">
                    <span className="serif-luxury text-3xl font-semibold text-stone-900">{plan.priceLabel}</span>
                    <span className="text-xs text-stone-500 ml-1">{plan.periodLabel}</span>
                  </div>
                  <p className="text-xs text-stone-600 mb-4 leading-relaxed">{plan.description}</p>
                  <ul className="space-y-2 mb-5 border-t border-stone-100 pt-4">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-stone-700">
                        <Check className="w-3.5 h-3.5 text-rose-800 mt-0.5 flex-shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.id === 'free' ? (
                  <button
                    type="button"
                    onClick={() =>
                      onCustomizeTemplate(TEMPLATES.find((t) => t.tier !== 'signature') || TEMPLATES[0])
                    }
                    className="w-full py-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs transition"
                  >
                    Start Free
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenUpgrade}
                    className={`w-full py-2.5 rounded-lg font-semibold text-xs transition ${
                      highlight
                        ? 'bg-stone-900 hover:bg-stone-800 text-white'
                        : 'bg-white border border-stone-300 hover:border-stone-900 text-stone-900'
                    }`}
                  >
                    Select {plan.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Gift Shop & Florist Partner Band */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14">
        <div className="rounded-xl bg-stone-900 text-stone-100 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-amber-200 font-semibold">
              <Store className="w-3.5 h-3.5" /> Florists, Bakeries &amp; Gift Shops
            </span>
            <h3 className="serif-luxury text-xl sm:text-2xl font-semibold text-white">
              Print custom-branded QR gift tags for physical orders
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Add your shop name to the header of every QR card and download 4-Up A4 print sheets with cut lines for bouquets, cakes, and gift boxes.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="px-5 py-2.5 rounded-lg bg-white hover:bg-stone-100 text-stone-900 font-semibold text-xs transition flex-shrink-0 inline-flex items-center gap-1.5"
          >
            View Pro Plans <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-16">
        <h2 className="serif-luxury text-2xl font-semibold text-stone-900 mb-6">Common questions</h2>
        <div className="divide-y divide-stone-200 border-y border-stone-200 bg-white rounded-xl overflow-hidden">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-medium text-sm text-stone-900 hover:bg-stone-50 transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 flex-shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Minimal Editorial Footer */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 mt-14 border-t border-stone-200">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <span className="serif-luxury font-semibold text-stone-900 text-sm">{BRAND.name}</span>
            <span>·</span>
            <span>Private digital gift stationery</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button type="button" onClick={() => onOpenLegal?.('privacy')} className="hover:text-stone-900 transition">
              Privacy
            </button>
            <button type="button" onClick={() => onOpenLegal?.('terms')} className="hover:text-stone-900 transition">
              Terms
            </button>
            <button type="button" onClick={() => onOpenLegal?.('refund')} className="hover:text-stone-900 transition">
              Refund Policy
            </button>
            <button type="button" onClick={() => onOpenLegal?.('contact')} className="hover:text-stone-900 transition">
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
