import React, { useState } from 'react';
import { Eye, Sparkles, CheckCircle2, Heart } from 'lucide-react';
import { CATEGORIES, TEMPLATES } from '../data/templates';

export default function TemplateGallery({ totalPages, onPreviewTemplate, onCustomizeTemplate }) {
  const [selectedCat, setSelectedCat] = useState('all');

  const filtered =
    selectedCat === 'all'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === selectedCat);

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-4 pt-12 pb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold mb-5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {totalPages.toLocaleString()} pages made with love · No sign-up needed
        </div>
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 leading-tight mb-4">
          Make a tiny website <br className="hidden sm:inline" />
          <span className="text-rose-600 handwritten">for someone you love</span>
        </h1>
        <p className="text-slate-600 max-w-xl mx-auto text-sm sm:text-base mb-8">
          Pick a design, add your own words, photos, and voice note, and get a private link you can send on WhatsApp or Instagram in 2 minutes.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <a
            href="#templates"
            className="px-6 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-200 transition"
          >
            Pick a Template
          </a>
          <button
            type="button"
            onClick={() => onPreviewTemplate(TEMPLATES[0])}
            className="px-6 py-3 rounded-full bg-white border border-slate-200 hover:border-rose-300 text-slate-800 font-semibold text-sm shadow-sm transition"
          >
            👁️ Live Demo
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 font-medium">
          <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Free to make</span>
          <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> No sign-up</span>
          <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Ready in 2 minutes</span>
        </div>
      </section>

      {/* 3 Steps */}
      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '1', title: 'Pick a design', desc: 'Birthday, anniversary, sorry, or friendship — choose the vibe that fits.' },
            { step: '2', title: 'Add words & photos', desc: 'Customize text, upload up to 5 photos, or record a voice note.' },
            { step: '3', title: 'Send the link', desc: 'Get a short shareable link & QR code for WhatsApp or Instagram DM.' },
          ].map((item) => (
            <div key={item.step} className="bg-white rounded-2xl p-5 border border-rose-100 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 font-extrabold text-sm flex items-center justify-center mb-3">
                {item.step}
              </div>
              <h3 className="font-bold text-slate-900 mb-1">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Template Picker */}
      <section id="templates" className="max-w-6xl mx-auto px-4 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Choose a template</h2>
            <p className="text-xs sm:text-sm text-slate-500">Tap any design to preview or customize it for free.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCat === cat.id
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-300'
                }`}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white rounded-3xl border border-rose-100 overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col"
            >
              <div className={`h-44 bg-gradient-to-br ${tpl.gradient} p-5 flex flex-col justify-between text-white relative`}>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[11px] font-bold">
                    {tpl.badge}
                  </span>
                  <span className="text-3xl float-slow">{tpl.emoji}</span>
                </div>
                <div>
                  <h3 className="text-xl font-extrabold">{tpl.title}</h3>
                  <p className="text-xs text-white/80 capitalize">{tpl.category} template</p>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{tpl.description}</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onPreviewTemplate(tpl)}
                    className="py-2.5 px-3 rounded-xl border border-slate-200 hover:border-rose-300 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onCustomizeTemplate(tpl)}
                    className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Customize
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="max-w-5xl mx-auto px-4 pt-16 text-center text-xs text-slate-400">
        <p className="flex items-center justify-center gap-1">
          Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> on PriyoBox
        </p>
      </footer>
    </div>
  );
}
