import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, MapPin, Download, RotateCcw, Calendar, Send, CalendarPlus, Ticket, Plane, Play, Pause, RefreshCw } from 'lucide-react';
import { playPop } from '../lib/melodies';
import { submitBoxReaction } from '../lib/supabase';

function downloadCertificatePng(data) {
  const W = 1200;
  const H = 850;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, W - 100, H - 100);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#92400e';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CERTIFICATE OF PRIDE & ACHIEVEMENT', W / 2, 150);

  ctx.fillStyle = '#1e1b4b';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('Congratulations, Graduate', W / 2, 240);

  ctx.fillStyle = '#57534e';
  ctx.font = '24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Proudly presented to', W / 2, 315);

  ctx.fillStyle = '#9f1239';
  ctx.font = 'bold 68px Georgia, serif';
  ctx.fillText((data.recipient || 'Graduate').slice(0, 28), W / 2, 405);

  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 440);
  ctx.lineTo(880, 440);
  ctx.stroke();

  ctx.fillStyle = '#292524';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText((data.degreeTitle || 'Class of 2026 · Academic Excellence').slice(0, 54), W / 2, 505);

  ctx.fillStyle = '#57534e';
  ctx.font = '20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('In recognition of years of dedication, late nights, and perseverance.', W / 2, 565);

  // Gold seal
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(W / 2, 685, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W / 2, 685, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('2026', W / 2, 692);

  // Signature line
  ctx.fillStyle = '#1c1917';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText(data.sender || 'With Pride', 280, 710);
  ctx.fillStyle = '#78716c';
  ctx.font = '15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HONOURED BY', 280, 742);

  ctx.fillStyle = '#1c1917';
  ctx.font = '22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(new Date().toLocaleDateString(), 920, 710);
  ctx.fillStyle = '#78716c';
  ctx.font = '15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DATE', 920, 742);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `graduation-certificate-${(data.recipient || 'graduate').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

/* 1. EID CRESCENT LANTERN & TEAR-TO-OPEN DIGITAL SALAMI */
export function EidLanternCenterpiece({ data, muted, onContinue }) {
  const [lit, setLit] = useState(false);
  const [salamiOpened, setSalamiOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const isBn = data.lang === 'bn';
  const amount = data.salamiAmount || '৳৫০০';
  const note = data.salamiNote || (isBn ? 'বিকাশ বা নগদ নম্বর পাঠিয়ে সালামি বুঝে নাও' : 'Send your bKash or Nagad number to claim');

  const handleOpenSalami = () => {
    setSalamiOpened(true);
    playPop(muted);
    confetti({ particleCount: 95, spread: 85, origin: { y: 0.6 }, colors: ['#fde047', '#10b981', '#ffffff', '#f59e0b'] });
  };

  return (
    <div className={`fade-slide-up w-full flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        {isBn ? 'ঈদের বিশেষ উপহার' : 'Eid Mubarak'}
      </p>
      <h2 className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-2xl font-bold mb-3`}>
        {!lit
          ? isBn ? 'ঈদের লণ্ঠন জ্বালাও' : 'Light the Eid Lantern'
          : !salamiOpened
            ? isBn ? 'তোমার ঈদ সালামি খাম খোলো' : 'Open Your Digital Salami'
            : isBn ? 'ঈদ মোবারক!' : 'Eid Mubarak!'}
      </h2>

      {/* Brass Lantern & Crescent SVG */}
      <button
        type="button"
        onClick={() => {
          if (!lit) {
            setLit(true);
            playPop(muted);
          }
        }}
        className="mb-4 focus:outline-none group"
        aria-label="Light Eid Lantern"
      >
        <svg viewBox="0 0 220 200" className="w-48 h-44 drop-shadow-2xl">
          <defs>
            <radialGradient id="lanternGlow" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="brassGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {lit && <circle cx="110" cy="112" r="88" fill="url(#lanternGlow)" />}
          {/* Crescent moon top-right */}
          <path d="M174 28 A18 18 0 1 0 192 54 A14 14 0 1 1 174 28 Z" fill="#fde68a" opacity={lit ? '1' : '0.45'} />
          <circle cx="52" cy="40" r="2" fill="#fef3c7" opacity="0.7" />
          <circle cx="38" cy="76" r="1.5" fill="#fef3c7" opacity="0.5" />
          {/* Chain */}
          <line x1="110" y1="8" x2="110" y2="34" stroke="url(#brassGold)" strokeWidth="3" />
          <circle cx="110" cy="34" r="6" fill="none" stroke="url(#brassGold)" strokeWidth="3" />
          {/* Dome */}
          <path d="M80 64 Q110 34 140 64 Z" fill="url(#brassGold)" />
          <rect x="74" y="64" width="72" height="8" rx="3" fill="#b45309" />
          {/* Lantern glass body */}
          <polygon points="80,72 140,72 132,152 88,152" fill={lit ? '#fef3c7' : '#0f2922'} stroke="url(#brassGold)" strokeWidth="4" />
          {/* Lattice */}
          <path d="M110 72 L110 152 M84 112 L136 112" stroke="#b45309" strokeWidth="2" opacity="0.7" />
          {lit && (
            <path d="M110 132 C102 118 110 100 110 100 C110 100 118 118 110 132 Z" fill="#f97316" className="flame" />
          )}
          {/* Base */}
          <rect x="78" y="152" width="64" height="10" rx="4" fill="url(#brassGold)" />
          <path d="M88 162 L132 162 L122 174 L98 174 Z" fill="#92400e" />
        </svg>
      </button>

      {!lit ? (
        <button
          type="button"
          onClick={() => { setLit(true); playPop(muted); }}
          className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
        >
          {isBn ? 'লণ্ঠন জ্বালাও' : 'Light Lantern'}
        </button>
      ) : !salamiOpened ? (
        <button
          type="button"
          onClick={handleOpenSalami}
          className="w-full max-w-[280px] p-4 rounded-2xl bg-gradient-to-r from-amber-500/30 via-amber-400/25 to-emerald-500/25 border-2 border-dashed border-amber-300/80 hover:bg-amber-400/30 transition text-center space-y-1 shadow-xl"
        >
          <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-bold">
            {isBn ? 'ডিজিটাল সালামি খাম' : 'Digital Salami Envelope'}
          </p>
          <p className="text-sm font-bold text-white">
            {isBn ? 'ট্যাপ করে খাম খোলো' : 'Tap to tear open salami'}
          </p>
        </button>
      ) : (
        <div className="w-full max-w-[290px] space-y-3 fade-slide-up">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] text-emerald-950 border-2 border-amber-400 shadow-2xl">
            <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-700 font-bold">
              {isBn ? 'ঈদ সালামি ভাউচার' : 'EID SALAMI VOUCHER'}
            </p>
            <p className="serif-luxury text-4xl font-bold text-emerald-900 my-1">{amount}</p>
            <p className="text-xs text-stone-600">{note}</p>
            <div className="flex gap-2 justify-center mt-3">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Eid Mubarak ${data.sender}! I opened my ${amount} Eid Salami card!`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold"
              >
                {isBn ? 'WhatsApp-এ দাবি করো' : 'Claim on WhatsApp'}
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`Eid Mubarak ${data.sender}! Claiming my ${amount} Eid Salami!`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="px-3 py-1.5 rounded-lg bg-stone-200 text-stone-800 text-[11px] font-semibold"
              >
                {copied ? 'Copied' : isBn ? 'কপি করো' : 'Copy'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
          >
            {isBn ? 'পরের ধাপে যাও' : 'Continue'}
          </button>
        </div>
      )}
    </div>
  );
}

/* 2. ANIMATED BANGLA ALPONA CANVAS (POHELA BOISHAKH) */
export function BoishakhAlponaCenterpiece({ data, onContinue }) {
  const canvasRef = useRef(null);
  const [drawSeed, setDrawSeed] = useState(0);
  const isBn = data.lang === 'bn';

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let progress = 0;
    let raf = null;

    const tick = () => {
      progress = Math.min(1, progress + 0.012);
      ctx.clearRect(0, 0, 280, 280);
      const cx = 140;
      const cy = 140;

      // Deep terracotta ground disc
      ctx.fillStyle = 'rgba(127, 29, 29, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, 128, 0, Math.PI * 2);
      ctx.fill();

      // Outer white Alpona ring
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 118, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress * 1.4));
      ctx.stroke();

      // 16 outer lotus petals
      const petalCount = 16;
      const shownPetals = Math.floor(progress * petalCount * 1.3);
      for (let i = 0; i < Math.min(petalCount, shownPetals); i += 1) {
        const angle = (i / petalCount) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.strokeStyle = i % 2 === 0 ? '#fffbeb' : '#fde68a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.quadraticCurveTo(16, -94, 0, -112);
        ctx.quadraticCurveTo(-16, -94, 0, -68);
        ctx.stroke();

        // Traditional rice-paste dot at tip
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, -122, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Inner scalloped lotus ring
      if (progress > 0.35) {
        const innerP = Math.min(1, (progress - 0.35) / 0.45);
        const innerCount = 8;
        for (let i = 0; i < innerCount; i += 1) {
          const angle = (i / innerCount) * Math.PI * 2 + Math.PI / 8;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          ctx.fillStyle = `rgba(254, 243, 199, ${0.85 * innerP})`;
          ctx.beginPath();
          ctx.moveTo(0, -28);
          ctx.quadraticCurveTo(14 * innerP, -48 * innerP, 0, -64 * innerP);
          ctx.quadraticCurveTo(-14 * innerP, -48 * innerP, 0, -28);
          ctx.fill();
          ctx.restore();
        }
      }

      // Vermilion center sun + Bangla year
      if (progress > 0.65) {
        const alpha = Math.min(1, (progress - 0.65) / 0.35);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#fffbeb';
        ctx.font = 'bold 16px "Noto Serif Bengali", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.waxSeal || '১৪৩৩', cx, cy + 1);
        ctx.globalAlpha = 1;
      }

      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    tick();
    return () => raf && cancelAnimationFrame(raf);
  }, [drawSeed, data.waxSeal]);

  return (
    <div className={`fade-slide-up w-full flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[11px] uppercase tracking-[0.18em] text-amber-200 font-semibold mb-1">
        {isBn ? 'পহেলা বৈশাখ · আলপনা' : 'Pohela Boishakh'}
      </p>
      <h2 className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-2xl font-bold mb-3`}>
        {isBn ? 'শুভ বাংলা নববর্ষ' : 'Happy Bangla New Year'}
      </h2>

      <canvas ref={canvasRef} width={280} height={280} className="mb-3 max-w-full" />

      <p className="text-xs text-white/80 max-w-xs mb-4 leading-relaxed">
        {isBn
          ? 'মুছে যাক গ্লানি, ঘুচে যাক জরা — নতুন বছরের প্রথম প্রভাতে লাল-সাদা আলপনার শুভেচ্ছা।'
          : 'Traditional crimson and rice-paste Alpona drawn for a bright new year.'}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawSeed((s) => s + 1)}
          className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {isBn ? 'আবার আঁকো' : 'Redraw'}
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
        >
          {isBn ? 'পরের ধাপ' : 'Continue'}
        </button>
      </div>
    </div>
  );
}

/* 3. GRADUATION CAP TOSS & DOWNLOADABLE CERTIFICATE OF PRIDE */
export function GraduationCapCenterpiece({ data, muted, onContinue }) {
  const [tossed, setTossed] = useState(false);

  const handleToss = () => {
    setTossed(true);
    playPop(muted);
    confetti({ particleCount: 100, spread: 90, origin: { y: 0.6 }, colors: ['#fde047', '#818cf8', '#ffffff', '#f59e0b'] });
  };

  return (
    <div className="fade-slide-up w-full flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        Graduation Milestone
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-3">
        {!tossed ? 'Tap to Toss the Cap' : 'Congratulations, Graduate'}
      </h2>

      {/* Mortarboard Cap SVG */}
      <button
        type="button"
        onClick={handleToss}
        className="mb-4 focus:outline-none"
        aria-label="Toss graduation cap"
      >
        <svg
          viewBox="0 0 220 150"
          className={`w-48 h-32 transition-all duration-700 ${
            tossed ? '-translate-y-6 -rotate-12 scale-105' : 'float-slow'
          }`}
        >
          <polygon points="110,20 202,58 110,96 18,58" fill="#1e1b4b" stroke="#fde68a" strokeWidth="3" />
          <path d="M58 76 L58 112 Q110 134 162 112 L162 76 L110 96 Z" fill="#312e81" stroke="#fde68a" strokeWidth="2" />
          <circle cx="110" cy="58" r="5" fill="#fde047" />
          <path d="M110 58 Q158 64 176 96" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <rect x="171" y="96" width="10" height="24" rx="4" fill="#fde047" />
        </svg>
      </button>

      {!tossed ? (
        <button
          type="button"
          onClick={handleToss}
          className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
        >
          Toss Cap
        </button>
      ) : (
        <div className="w-full max-w-[300px] space-y-3 fade-slide-up">
          <div className="p-4 rounded-xl bg-[#FAF7F2] text-stone-900 border-2 border-amber-400 shadow-2xl text-center">
            <p className="text-[9px] uppercase tracking-[0.2em] text-amber-800 font-bold">
              Certificate of Pride
            </p>
            <p className="serif-luxury text-2xl font-bold text-indigo-950 mt-1">{data.recipient}</p>
            <p className="text-[11px] text-stone-600 mt-1">
              {data.degreeTitle || 'Class of 2026 · Academic Excellence'}
            </p>
            <p className="text-[10px] text-stone-500 mt-2 border-t border-stone-200 pt-2">
              Honoured by {data.sender}
            </p>
            <button
              type="button"
              onClick={() => downloadCertificatePng(data)}
              className="mt-3 px-3.5 py-1.5 rounded-lg bg-indigo-950 hover:bg-indigo-900 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download Certificate (PNG)
            </button>
          </div>
          <button
            type="button"
            onClick={onContinue}
            className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

/* 4. HEARTFELT SORRY: PROMISE CHECKLIST & INTERACTIVE FORGIVENESS PROMPT */
export function SorryMendCenterpiece({ data, pageSlug, muted, onContinue }) {
  const [replySent, setReplySent] = useState('');
  const [sending, setSending] = useState(false);
  const promises = (Array.isArray(data.reasons) ? data.reasons : []).filter(Boolean).slice(0, 4);

  const handleDecision = async (choice) => {
    if (sending) return;
    setSending(true);
    playPop(muted);
    if (choice === 'Forgiven') {
      confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
    }
    try {
      if (pageSlug) {
        const emoji = choice === 'Forgiven' ? '🤍' : '💬';
        await submitBoxReaction(
          pageSlug,
          emoji,
          `Apology Response: ${choice} — ${data.recipient}`
        );
      }
      setReplySent(choice);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fade-slide-up w-full max-w-[310px] flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        No Excuses
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-3">My Honest Promises</h2>

      <div className="w-full space-y-2 mb-4 text-left">
        {promises.map((item, idx) => (
          <div
            key={idx}
            className="p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-start gap-2.5 text-xs text-white/90"
          >
            <span className="w-4 h-4 rounded-full bg-amber-300/20 border border-amber-300/60 text-amber-200 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-2.5 h-2.5" />
            </span>
            <span>{item}</span>
          </div>
        ))}
      </div>

      {!replySent ? (
        <div className="w-full space-y-2">
          <p className="text-[11px] text-white/75 mb-1">Let {data.sender} know how you feel:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={() => handleDecision('Forgiven')}
              className="py-2.5 px-3 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs transition"
            >
              Forgiven
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => handleDecision('Let’s talk in person')}
              className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition"
            >
              Let&apos;s Talk First
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full space-y-3 fade-slide-up">
          <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-xs text-emerald-100">
            Response recorded: <strong>{replySent}</strong>
            {pageSlug ? ` (sent to ${data.sender}’s inbox)` : ''}
          </div>
          <button
            type="button"
            onClick={onContinue}
            className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

/* 5. MEMORY MILESTONE TIMELINE (ANNIVERSARY, PARENTS, FAREWELL) */
export function MemoryTimelineCenterpiece({ data, onContinue }) {
  const isBn = data.lang === 'bn';
  const items = Array.isArray(data.timeline) && data.timeline.length > 0
    ? data.timeline.filter((t) => t && (t.title || t.note))
    : [
        { date: 'Chapter 1', title: 'Where it began', note: 'A moment that stayed with us.' },
        { date: 'Chapter 2', title: 'Every mile since', note: 'Quiet days and loud laughter.' },
        { date: 'Today', title: 'Still grateful', note: `Celebrating you, ${data.recipient}.` },
      ];

  return (
    <div className={`fade-slide-up w-full max-w-[310px] flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        {isBn ? 'আমাদের স্মৃতির রেখা' : 'Our Timeline'}
      </p>
      <h2 className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-2xl font-bold mb-4`}>
        {isBn ? 'কিছু প্রিয় অধ্যায়' : 'Chapters Worth Keeping'}
      </h2>

      <div className="w-full text-left relative pl-5 space-y-3 mb-5 max-h-[320px] overflow-y-auto pr-1">
        <div className="absolute left-2 top-2 bottom-2 w-px bg-amber-300/40" />
        {items.map((m, idx) => (
          <div key={idx} className="relative bg-white/10 border border-white/15 rounded-xl p-3">
            <span className="absolute -left-[17px] top-4 w-2.5 h-2.5 rounded-full bg-amber-300 ring-4 ring-black/25" />
            {m.date && (
              <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-200 block">
                {m.date}
              </span>
            )}
            <p className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-sm font-bold text-white mt-0.5`}>
              {m.title}
            </p>
            {m.note && <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">{m.note}</p>}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
      >
        {isBn ? 'পরের ধাপ' : 'Continue'}
      </button>
    </div>
  );
}

function downloadWeddingIcs(data, events) {
  const cleanDate = (data.bdayDate || '').replace(/-/g, '');
  const fallbackDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const startDay = /^\d{8}$/.test(cleanDate) ? cleanDate : fallbackDate;
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const summary = `${data.customTitle || 'Wedding Celebration'} — ${data.sender || ''}`.trim();
  const primaryVenue = (events?.[0]?.venue || 'Venue details in invitation').replace(/[\r\n,]+/g, ' ');
  const scheduleDesc = (events || [])
    .map((ev) => `${ev.title} (${ev.dateTime || ''}) at ${ev.venue || ''}`)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PriyoBox//Digital Stationery//EN',
    'BEGIN:VEVENT',
    `UID:priyobox-${Date.now()}@priyobox.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${startDay}`,
    `SUMMARY:${summary.replace(/[\r\n]+/g, ' ')}`,
    `LOCATION:${primaryVenue}`,
    `DESCRIPTION:${scheduleDesc || 'Save the date via PriyoBox'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(data.sender || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-save-the-date.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* 6. BIYE / WEDDING SCHEDULE, DRESS CODE, .ICS CALENDAR, VENUE MAP & LIVE RSVP */
export function WeddingRsvpCenterpiece({ data, pageSlug, muted, onContinue }) {
  const isBn = data.lang === 'bn';
  const events = Array.isArray(data.weddingEvents) && data.weddingEvents.length > 0
    ? data.weddingEvents.filter((e) => e && e.title)
    : [{ title: 'Wedding Reception', dateTime: data.bdayDate || 'Upcoming', venue: 'Dhaka' }];

  const dressColors = Array.isArray(data.dressCodeColors)
    ? data.dressCodeColors.filter((c) => c && c.hex)
    : [];

  const [guestName, setGuestName] = useState('');
  const [attending, setAttending] = useState('Attending');
  const [guestCount, setGuestCount] = useState('2');
  const [rsvpNote, setRsvpNote] = useState('');
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(null);

  useEffect(() => {
    if (!data.bdayDate) {
      setCountdown(null);
      return undefined;
    }
    const targetMs = new Date(`${data.bdayDate}T16:00:00`).getTime();
    if (!Number.isFinite(targetMs)) return undefined;
    const update = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setCountdown(null);
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      setCountdown({ days, hours, mins });
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [data.bdayDate]);

  const handleRsvp = async (e) => {
    e.preventDefault();
    if (!guestName.trim() || submitting) return;
    setSubmitting(true);
    playPop(muted);
    try {
      if (pageSlug) {
        const msg = `RSVP: ${attending} (${attending === 'Attending' ? `${guestCount} guest${guestCount === '1' ? '' : 's'}` : '0 guests'}) — ${guestName.trim()}${rsvpNote.trim() ? ` · "${rsvpNote.trim()}"` : ''}`;
        await submitBoxReaction(pageSlug, attending === 'Attending' ? '💐' : '💌', msg);
      }
      setRsvpSaved(true);
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`fade-slide-up w-full max-w-[326px] flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1.5">
        {isBn ? 'অনুষ্ঠানসূচি ও RSVP' : 'Wedding Schedule & RSVP'}
      </p>

      {countdown && (
        <div className="grid grid-cols-3 gap-2 w-full mb-3">
          {[
            { val: countdown.days, lbl: isBn ? 'দিন' : 'Days' },
            { val: countdown.hours, lbl: isBn ? 'ঘণ্টা' : 'Hours' },
            { val: countdown.mins, lbl: isBn ? 'মিনিট' : 'Mins' },
          ].map((unit) => (
            <div
              key={unit.lbl}
              className="py-1.5 px-2 rounded-lg bg-black/30 border border-amber-200/25 text-center"
            >
              <p className="serif-luxury text-lg font-bold text-amber-200 leading-none">{unit.val}</p>
              <p className="text-[9px] uppercase tracking-wider text-white/65 mt-0.5">{unit.lbl}</p>
            </div>
          ))}
        </div>
      )}

      {dressColors.length > 0 && (
        <div className="w-full mb-3 px-3 py-2 rounded-xl bg-black/25 border border-amber-200/20 flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-wider text-amber-200/90 font-semibold flex-shrink-0">
            {isBn ? 'পোশাকের রঙ' : 'Dress Palette'}
          </span>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {dressColors.slice(0, 4).map((c, idx) => (
              <span key={idx} className="inline-flex items-center gap-1 text-[10px] text-white/85">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white/50 shadow-sm flex-shrink-0"
                  style={{ backgroundColor: c.hex }}
                />
                <span>{c.name}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="w-full space-y-2 mb-3 text-left max-h-[150px] overflow-y-auto pr-1">
        {events.map((ev, idx) => (
          <div key={idx} className="p-2.5 rounded-xl bg-white/10 border border-amber-200/20">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-xs text-amber-200">{ev.title}</p>
              <span className="text-[10px] text-white/80 font-medium">{ev.dateTime}</span>
            </div>
            {ev.venue && <p className="text-[11px] text-white/75 mt-0.5">{ev.venue}</p>}
          </div>
        ))}
      </div>

      <div className={`w-full grid ${data.venueUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-2 mb-3`}>
        {data.venueUrl && (
          <a
            href={data.venueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
            {isBn ? 'ভেন্যু ম্যাপ' : 'Venue Map'}
          </a>
        )}
        <button
          type="button"
          onClick={() => downloadWeddingIcs(data, events)}
          className="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
        >
          <CalendarPlus className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
          {isBn ? 'ক্যালেন্ডারে সেভ (.ics)' : 'Add to Calendar'}
        </button>
      </div>

      {/* Guest RSVP Box */}
      <div className="w-full p-3.5 rounded-xl bg-black/30 border border-amber-200/25 text-left mb-3">
        {rsvpSaved ? (
          <div className="text-center py-2 space-y-1">
            <p className="text-xs font-bold text-emerald-300">
              {isBn ? 'আপনার RSVP সফলভাবে জমা হয়েছে!' : 'Your RSVP has been received.'}
            </p>
            <p className="text-[11px] text-white/70">
              {guestName} · {attending}
            </p>
          </div>
        ) : (
          <form onSubmit={handleRsvp} className="space-y-2">
            <p className="text-[10px] uppercase tracking-wider font-bold text-amber-200">
              {isBn ? 'উপস্থিতি নিশ্চিত করুন (RSVP)' : 'Confirm Your Attendance'}
            </p>
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={isBn ? 'আপনার নাম' : 'Your full name'}
              className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/20 text-xs text-white placeholder:text-white/45 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={attending}
                onChange={(e) => setAttending(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-xs text-white"
              >
                <option value="Attending">Attending</option>
                <option value="Unable to attend">Unable to attend</option>
              </select>
              <select
                value={guestCount}
                disabled={attending !== 'Attending'}
                onChange={(e) => setGuestCount(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-xs text-white disabled:opacity-50"
              >
                {['1', '2', '3', '4', '5+'].map((n) => (
                  <option key={n} value={n}>{n} Guest{n === '1' ? '' : 's'}</option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={rsvpNote}
              onChange={(e) => setRsvpNote(e.target.value)}
              placeholder={isBn ? 'দোয়া বা শুভেচ্ছা (ঐচ্ছিক)' : 'Short wish (optional)'}
              className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/20 text-xs text-white placeholder:text-white/45 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Sending...' : isBn ? 'RSVP পাঠান' : 'Send RSVP'}
            </button>
          </form>
        )}
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold text-xs"
      >
        {isBn ? 'কার্ড ও ছবি দেখো' : 'Continue to Photos & Card'}
      </button>
    </div>
  );
}

/* 7. VELVET RING BOX & PROPOSAL INTERACTIVE PROMPT */
export function RingProposalCenterpiece({ data, pageSlug, muted, onContinue }) {
  const [boxOpen, setBoxOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [sending, setSending] = useState(false);

  const handleOpenBox = () => {
    setBoxOpen(true);
    playPop(muted);
    confetti({ particleCount: 80, spread: 75, origin: { y: 0.58 }, colors: ['#fde047', '#ffffff', '#fb7185'] });
  };

  const handleAnswer = async (val) => {
    if (sending) return;
    setSending(true);
    playPop(muted);
    if (val === 'Yes, Always') {
      confetti({ particleCount: 120, spread: 100, origin: { y: 0.55 } });
    }
    try {
      if (pageSlug) {
        await submitBoxReaction(pageSlug, '💍', `Proposal Reply: ${val} — ${data.recipient}`);
      }
      setAnswer(val);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fade-slide-up w-full max-w-[300px] flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        A Question From {data.sender}
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-4">
        {!boxOpen ? 'Tap to Open the Velvet Box' : `Will You Be Mine, ${data.recipient}?`}
      </h2>

      <button
        type="button"
        onClick={() => !boxOpen && handleOpenBox()}
        className="mb-4 focus:outline-none"
        aria-label="Open velvet ring box"
      >
        <svg viewBox="0 0 220 190" className="w-48 h-40 drop-shadow-2xl">
          <defs>
            <linearGradient id="velvet" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#881337" />
              <stop offset="100%" stopColor="#3b0716" />
            </linearGradient>
            <linearGradient id="ringBand" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          {/* Open lid */}
          <g transform={boxOpen ? 'translate(0,-34) rotate(-8 110 95)' : 'translate(0,0)'} style={{ transition: 'transform 500ms ease' }}>
            <rect x="40" y="54" width="140" height="44" rx="12" fill="url(#velvet)" stroke="#fde68a" strokeWidth="2" />
            {boxOpen && <rect x="52" y="62" width="116" height="28" rx="6" fill="#fffbeb" opacity="0.16" />}
          </g>
          {/* Diamond Ring inside when opened */}
          {boxOpen && (
            <g className="fade-slide-up">
              <circle cx="110" cy="84" r="34" fill="#fde047" opacity="0.16" />
              <circle cx="110" cy="100" r="19" fill="none" stroke="url(#ringBand)" strokeWidth="5.5" />
              <polygon points="110,60 124,74 110,85 96,74" fill="#f8fafc" stroke="#bae6fd" strokeWidth="1.5" />
              <line x1="96" y1="74" x2="124" y2="74" stroke="#7dd3fc" strokeWidth="1.2" />
            </g>
          )}
          {/* Velvet base */}
          <rect x="38" y="98" width="144" height="58" rx="12" fill="url(#velvet)" stroke="#fde68a" strokeWidth="2" />
          <rect x="98" y="96" width="24" height="7" rx="3" fill="#fde047" />
        </svg>
      </button>

      {!boxOpen ? (
        <button
          type="button"
          onClick={handleOpenBox}
          className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
        >
          Open Velvet Box
        </button>
      ) : !answer ? (
        <div className="grid grid-cols-2 gap-2.5 w-full fade-slide-up">
          <button
            type="button"
            disabled={sending}
            onClick={() => handleAnswer('Yes, Always')}
            className="py-2.5 px-3 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs transition"
          >
            Yes, Always
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => handleAnswer('Tell me in person')}
            className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 transition"
          >
            Tell Me In Person
          </button>
        </div>
      ) : (
        <div className="w-full space-y-3 fade-slide-up">
          <div className="p-3 rounded-xl bg-amber-300/20 border border-amber-200/50 text-xs text-amber-100">
            Answer saved: <strong>{answer}</strong>
          </div>
          <button
            type="button"
            onClick={onContinue}
            className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
          >
            Read My Letter
          </button>
        </div>
      )}
    </div>
  );
}

/* 8. NEW BABY BIRTH ANNOUNCEMENT & DOWNLOADABLE KEEPSAKE CARD */
function downloadBabyKeepsakePng(data) {
  const stats = data.babyStats || {};
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 4;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9a3412';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BIRTH ANNOUNCEMENT', W / 2, 190);

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText((stats.name || 'Welcome Little One').slice(0, 26), W / 2, 310);

  ctx.fillStyle = '#57534e';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText(`Born to ${data.sender || 'Our Family'}`, W / 2, 378);

  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(240, 445);
  ctx.lineTo(840, 445);
  ctx.stroke();

  const rows = [
    { label: 'DATE OF BIRTH', value: stats.birthDate || '—' },
    { label: 'TIME OF ARRIVAL', value: stats.birthTime || '—' },
    { label: 'BIRTH WEIGHT', value: stats.weight || '—' },
    { label: 'CITY', value: stats.city || '—' },
  ];

  rows.forEach((row, idx) => {
    const col = idx % 2;
    const r = Math.floor(idx / 2);
    const cx = col === 0 ? 330 : 750;
    const cy = 580 + r * 200;
    ctx.fillStyle = '#78716c';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(row.label, cx, cy);
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(String(row.value).slice(0, 22), cx, cy + 52);
  });

  ctx.fillStyle = '#57534e';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Keep our growing family in your prayers.', W / 2, 1120);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `birth-announcement-${(stats.name || 'baby').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

export function BabyAnnouncementCenterpiece({ data, onContinue }) {
  const stats = data.babyStats || {};
  return (
    <div className="fade-slide-up w-full max-w-[310px] flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        Birth Announcement
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-4">
        {stats.name || 'Welcome Little One'}
      </h2>

      <div className="w-full p-5 rounded-2xl bg-[#FAF7F2] text-stone-900 border-2 border-amber-300/80 shadow-2xl mb-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-amber-900 font-semibold mb-3">
          Born to {data.sender || 'Our Family'}
        </p>
        <div className="grid grid-cols-2 gap-3 text-left border-t border-b border-stone-200 py-3.5">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-stone-500 font-semibold">Date</p>
            <p className="serif-luxury text-sm font-bold text-stone-900 mt-0.5">{stats.birthDate || 'Today'}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-stone-500 font-semibold">Time</p>
            <p className="serif-luxury text-sm font-bold text-stone-900 mt-0.5">{stats.birthTime || '—'}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-stone-500 font-semibold">Weight</p>
            <p className="serif-luxury text-sm font-bold text-stone-900 mt-0.5">{stats.weight || '—'}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-stone-500 font-semibold">City</p>
            <p className="serif-luxury text-sm font-bold text-stone-900 mt-0.5">{stats.city || '—'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadBabyKeepsakePng(data)}
          className="mt-3.5 w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Save Keepsake Card (PNG)
        </button>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
      >
        Continue
      </button>
    </div>
  );
}

/* 9. INTERACTIVE REDEEMABLE GIFT VOUCHERS & TICKET PNG EXPORT */
function downloadVoucherTicketPng(voucher, data, redeemedDate) {
  const W = 1080;
  const H = 560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#881337';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = '#d6c6b2';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Perforated vertical tear line on right
  ctx.save();
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = '#a8a29e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(790, 42);
  ctx.lineTo(790, H - 42);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9f1239';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${(data.partnerBrand || 'PRIVATE EXPERIENCE VOUCHER').toUpperCase()} · ${voucher.value || 'PASS'}`,
    84,
    126
  );

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText((voucher.title || 'Gift Experience').slice(0, 32), 84, 212);

  ctx.fillStyle = '#57534e';
  ctx.font = '24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((voucher.subtitle || 'Redeemable whenever you choose.').slice(0, 56), 84, 272);

  ctx.fillStyle = '#78716c';
  ctx.font = '18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`ISSUED TO: ${(data.recipient || 'GUEST').toUpperCase()}`, 84, 396);
  ctx.fillText(`PRESENTED BY: ${(data.sender || 'WITH LOVE').toUpperCase()}`, 84, 434);

  // Right stub status stamp
  ctx.textAlign = 'center';
  ctx.fillStyle = redeemedDate ? '#9f1239' : '#1c1917';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(redeemedDate ? 'REDEEMED' : 'VALID PASS', 922, 260);
  ctx.fillStyle = '#57534e';
  ctx.font = '16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(redeemedDate || 'NO EXPIRY', 922, 304);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `voucher-${(voucher.title || 'pass').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

export function GiftVoucherCenterpiece({ data, pageSlug, muted, onContinue }) {
  const vouchers = Array.isArray(data.vouchers) && data.vouchers.length > 0
    ? data.vouchers.filter((v) => v && v.title).slice(0, 3)
    : [
        { title: 'Dinner On Me', subtitle: 'Your favourite restaurant, anytime', value: 'PASS 01' },
      ];
  const [claimedMap, setClaimedMap] = useState({});

  const handleClaim = async (idx, voucher) => {
    if (claimedMap[idx]) return;
    const stampedDate = new Date().toLocaleDateString();
    setClaimedMap((prev) => ({ ...prev, [idx]: stampedDate }));
    playPop(muted);
    confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 }, colors: ['#fde68a', '#fb7185', '#ffffff'] });
    if (pageSlug) {
      await submitBoxReaction(
        pageSlug,
        '🎟️',
        `Voucher Claimed: "${voucher.title}" by ${data.recipient || 'Recipient'}`
      );
    }
  };

  return (
    <div className="fade-slide-up w-full max-w-[326px] flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        {data.partnerBrand ? `${data.partnerBrand} · Privileges` : 'Redeemable Passes'}
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-3">
        Tap a Voucher to Claim
      </h2>

      <div className="w-full space-y-2.5 mb-4 max-h-[340px] overflow-y-auto pr-1 text-left">
        {vouchers.map((v, idx) => {
          const stamped = claimedMap[idx];
          return (
            <div
              key={idx}
              className="relative rounded-xl bg-[#FAF7F2] paper-cotton-grain text-stone-900 border border-amber-300/80 shadow-xl p-3.5 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-rose-800 inline-flex items-center gap-1">
                  <Ticket className="w-3 h-3" /> {v.value || `PASS 0${idx + 1}`}
                </span>
                {stamped && (
                  <span className="px-2 py-0.5 rounded border border-rose-800/70 text-[9px] font-bold uppercase tracking-wider text-rose-800 -rotate-3">
                    REDEEMED · {stamped}
                  </span>
                )}
              </div>
              <p className="serif-luxury text-base font-bold text-stone-900 leading-snug">{v.title}</p>
              {v.subtitle && <p className="text-[11px] text-stone-600 mt-0.5">{v.subtitle}</p>}

              <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-dashed border-stone-300">
                {!stamped ? (
                  <button
                    type="button"
                    onClick={() => handleClaim(idx, v)}
                    className="flex-1 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-100 text-[11px] font-semibold transition"
                  >
                    Claim Voucher
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => downloadVoucherTicketPng(v, data, stamped)}
                    className="flex-1 py-1.5 rounded-lg bg-rose-800 hover:bg-rose-900 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Download className="w-3 h-3" /> Save Ticket PNG
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
      >
        Continue
      </button>
    </div>
  );
}

/* 10. PROBASHI / LONG-DISTANCE AIRMAIL POSTCARD & STAMP PNG */
function downloadPostcardPng(data) {
  const pc = data.postcard || {};
  const W = 1200;
  const H = 760;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F5EAD6';
  ctx.fillRect(0, 0, W, H);

  // Vintage Par Avion red & navy border stripes
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? '#9f1239' : '#1e3a8a';
    ctx.fillRect(x, 0, 38, 16);
    ctx.fillRect(x, H - 16, 38, 16);
  }

  ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Center divider
  ctx.beginPath();
  ctx.moveTo(W / 2, 110);
  ctx.lineTo(W / 2, H - 90);
  ctx.stroke();

  // Left: Airmail Route & Distance
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((pc.dateLabel || 'PAR AVION · VIA AIRMAIL').toUpperCase(), 88, 128);

  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText((pc.fromCity || 'Dhaka').slice(0, 18), 88, 250);
  ctx.fillStyle = '#9f1239';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('to', 88, 305);
  ctx.fillStyle = '#451a03';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText((pc.toCity || 'London').slice(0, 18), 88, 376);

  ctx.fillStyle = '#92400e';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(pc.distance || 'Miles apart, close at heart', 88, 456);

  // Right: Postage stamp & addressee
  ctx.strokeStyle = '#9f1239';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W - 220, 84, 130, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9f1239';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(data.waxSeal || 'AIR', W - 155, 166);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#78350f';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ADDRESSED TO', W / 2 + 64, 340);
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText((data.recipient || 'Loved One').slice(0, 22), W / 2 + 64, 400);

  ctx.fillStyle = '#78350f';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SENT WITH LOVE FROM', W / 2 + 64, 496);
  ctx.fillStyle = '#1c1917';
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillText((data.sender || 'Home').slice(0, 26), W / 2 + 64, 548);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `airmail-postcard-${(data.recipient || 'keepsake').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

export function PostcardDistanceCenterpiece({ data, onContinue }) {
  const pc = data.postcard || {
    fromCity: 'Dhaka, BD',
    toCity: 'London, UK',
    distance: '8,005 km apart',
    dateLabel: 'PAR AVION · VIA AIRMAIL',
  };

  return (
    <div className="fade-slide-up w-full max-w-[322px] flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
        Long-Distance Dispatch
      </p>
      <h2 className="serif-luxury text-2xl font-bold mb-4">
        Across The Miles
      </h2>

      {/* Tactile Vintage Airmail Postcard */}
      <div className="w-full rounded-xl bg-[#F5EAD6] paper-cotton-grain text-stone-900 border-2 border-amber-200/80 shadow-2xl overflow-hidden mb-4">
        <div
          className="h-2.5 w-full"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, #9f1239 0 12px, #f5ead6 12px 18px, #1e3a8a 18px 30px, #f5ead6 30px 36px)',
          }}
        />
        <div className="p-4 text-left">
          <div className="flex items-start justify-between gap-2 mb-3">
            <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-blue-900">
              {pc.dateLabel || 'PAR AVION · VIA AIRMAIL'}
            </span>
            <span className="px-2 py-1 border border-dashed border-rose-800/70 rounded text-[10px] font-serif font-bold text-rose-900">
              {data.waxSeal || 'AIR'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 py-3 border-y border-amber-900/15">
            <div>
              <p className="text-[9px] uppercase tracking-wider text-amber-900/70 font-semibold">Origin</p>
              <p className="serif-luxury text-base font-bold text-stone-900">{pc.fromCity || 'Dhaka'}</p>
            </div>
            <div className="flex flex-col items-center px-2">
              <Plane className="w-4 h-4 text-rose-800" />
              <span className="text-[9px] text-stone-500 mt-0.5 whitespace-nowrap">{pc.distance || 'Miles apart'}</span>
            </div>
            <div className="text-right">
              <p className="text-[9px] uppercase tracking-wider text-amber-900/70 font-semibold">Destination</p>
              <p className="serif-luxury text-base font-bold text-stone-900">{pc.toCity || 'Abroad'}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-3 text-[11px] text-stone-700">
            <span>For <strong>{data.recipient}</strong></span>
            <span className="italic text-stone-500">From {data.sender}</span>
          </div>

          <button
            type="button"
            onClick={() => downloadPostcardPng(data)}
            className="mt-3.5 w-full py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Save Airmail Postcard (PNG)
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
      >
        Read Letter From Home
      </button>
    </div>
  );
}

/* 11. AQIQAH & NAMING CEREMONY SUITE (NAME REVEAL, CERTIFICATE PNG, .ICS & LIVE RSVP) */
function downloadAqiqahCertificatePng(data) {
  const aq = data.aqiqah || {};
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep emerald outer matte
  ctx.fillStyle = '#06372d';
  ctx.fillRect(0, 0, W, H);

  // Warm parchment inner stationery card
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(46, 46, W - 92, H - 92);

  // Double emerald & antique gold borders
  ctx.strokeStyle = '#065f46';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 2;
  ctx.strokeRect(86, 86, W - 172, H - 172);

  // Mughal top arch line
  ctx.strokeStyle = '#c89b3c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(220, 170);
  ctx.quadraticCurveTo(W / 2, 102, W - 220, 170);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#065f46';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BISMILLAHIR RAHMANIR RAHIM', W / 2, 224);

  ctx.fillStyle = '#92400e';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('AQIQAH & NAMING CEREMONY', W / 2, 276);

  if (aq.arabicName) {
    ctx.fillStyle = '#064e3b';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(String(aq.arabicName).slice(0, 28), W / 2, 405);
  }

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 74px "Playfair Display", "Noto Serif Bengali", Georgia, serif';
  ctx.fillText((aq.babyName || 'Our Blessing').slice(0, 26), W / 2, aq.arabicName ? 505 : 460);

  if (aq.meaning) {
    ctx.fillStyle = '#78350f';
    ctx.font = 'italic 30px "Playfair Display", "Noto Serif Bengali", Georgia, serif';
    ctx.fillText(`"${String(aq.meaning).slice(0, 52)}"`, W / 2, aq.arabicName ? 574 : 532);
  }

  // Ornamental divider
  ctx.strokeStyle = '#d6c6b2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, 645);
  ctx.lineTo(820, 645);
  ctx.stroke();

  ctx.fillStyle = '#57534e';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BLESSED CHILD OF', W / 2, 720);
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText((aq.parents || data.sender || 'Our Family').slice(0, 34), W / 2, 778);

  if (aq.dateTime) {
    ctx.fillStyle = '#065f46';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(String(aq.dateTime).slice(0, 48), W / 2, 890);
  }
  if (aq.venue) {
    ctx.fillStyle = '#44403c';
    ctx.font = '24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(String(aq.venue).slice(0, 56), W / 2, 938);
  }

  // Dua closing
  ctx.fillStyle = '#78350f';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Barakallahu laka fil mawhubi laka — May Allah bless this child.', W / 2, 1140);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `aqiqah-naming-${(aq.babyName || 'baby').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

function downloadAqiqahIcs(data, aq) {
  const cleanDate = (data.bdayDate || '').replace(/-/g, '');
  const fallbackDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const startDay = /^\d{8}$/.test(cleanDate) ? cleanDate : fallbackDate;
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const summary = `Aqiqah & Naming Ceremony — ${aq.babyName || data.sender || 'Family'}`;
  const venue = (aq.venue || 'Venue details inside invitation').replace(/[\r\n,]+/g, ' ');
  const desc = `Aqiqah & Naming Ceremony for ${aq.babyName || 'our baby'} (${aq.meaning || ''}). Hosted by ${aq.parents || data.sender || 'Family'}. ${aq.dateTime || ''}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PriyoBox//Aqiqah Invitation//EN',
    'BEGIN:VEVENT',
    `UID:priyobox-aqiqah-${Date.now()}@priyobox.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${startDay}`,
    `SUMMARY:${summary.replace(/[\r\n]+/g, ' ')}`,
    `LOCATION:${venue}`,
    `DESCRIPTION:${desc.replace(/[\r\n]+/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `aqiqah-${(aq.babyName || 'ceremony').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function AqiqahNamingCenterpiece({ data, pageSlug, muted, onContinue }) {
  const isBn = data.lang === 'bn';
  const aq = data.aqiqah || {
    babyName: 'Ayaan Karim',
    arabicName: 'أيان كريم',
    meaning: 'Gift of Allah · আল্লাহর অনুগ্রহ',
    parents: data.sender || 'Our Family',
    dateTime: data.bdayDate || 'Upcoming',
    venue: 'Dhaka',
  };

  const [revealed, setRevealed] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [attending, setAttending] = useState('Attending');
  const [guestCount, setGuestCount] = useState('2');
  const [duaNote, setDuaNote] = useState('');
  const [rsvpSaved, setRsvpSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleReveal = () => {
    setRevealed(true);
    playPop(muted);
    confetti({
      particleCount: 70,
      spread: 80,
      origin: { y: 0.58 },
      colors: ['#fde68a', '#10b981', '#ffffff', '#d97706'],
    });
  };

  const handleRsvp = async (e) => {
    e.preventDefault();
    if (!guestName.trim() || submitting) return;
    setSubmitting(true);
    playPop(muted);
    try {
      if (pageSlug) {
        const msg = `RSVP: ${attending} (${attending === 'Attending' ? `${guestCount} guest${guestCount === '1' ? '' : 's'}` : '0 guests'}) — ${guestName.trim()}${duaNote.trim() ? ` · "${duaNote.trim()}"` : ''}`;
        await submitBoxReaction(pageSlug, attending === 'Attending' ? '🤲' : '💌', msg);
      }
      setRsvpSaved(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`fade-slide-up w-full max-w-[326px] flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[10px] uppercase tracking-[0.22em] text-amber-200 font-semibold mb-1">
        {isBn ? 'বিসমিল্লাহির রাহমানির রাহিম' : 'Bismillahir Rahmanir Rahim'}
      </p>
      <h2 className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-xl font-bold mb-3`}>
        {!revealed
          ? isBn ? 'আমাদের সোনামণির নাম জানুন' : 'Tap to Reveal Baby’s Name'
          : isBn ? 'আকীকা ও নামকরণ দাওয়াত' : 'Aqiqah & Naming Ceremony'}
      </h2>

      {!revealed ? (
        <button
          type="button"
          onClick={handleReveal}
          className="w-full p-6 rounded-2xl bg-black/30 hover:bg-black/40 border-2 border-amber-300/60 shadow-2xl transition flex flex-col items-center space-y-3 mb-4"
        >
          <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
            <circle cx="50" cy="50" r="44" fill="rgba(6, 78, 59, 0.65)" stroke="#fde68a" strokeWidth="1.8" />
            <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(253, 230, 138, 0.45)" strokeWidth="1" strokeDasharray="3 4" />
            <path d="M56 32 A18 18 0 1 0 70 60 A14 14 0 1 1 56 32 Z" fill="#fde68a" />
            <circle cx="62" cy="40" r="2.2" fill="#fef3c7" />
          </svg>
          <p className="serif-luxury text-lg font-semibold text-amber-100">
            {isBn ? 'নামের পর্দা উন্মোচন করুন' : 'Unveil the Name & Meaning'}
          </p>
          <p className="text-[11px] text-white/70">
            {isBn ? `আয়োজনে: ${aq.parents || data.sender}` : `Hosted by ${aq.parents || data.sender}`}
          </p>
        </button>
      ) : (
        <div className="w-full space-y-3 fade-slide-up">
          {/* Name & Meaning Heirloom Card */}
          <div className="w-full p-4 rounded-2xl bg-[#FAF7F2] paper-cotton-grain text-stone-900 border-2 border-amber-300/80 shadow-2xl text-center">
            {aq.arabicName && (
              <p className="text-2xl font-serif font-bold text-emerald-900 mb-0.5" dir="rtl">
                {aq.arabicName}
              </p>
            )}
            <p className={`${isBn ? 'font-bn-serif' : 'serif-luxury'} text-2xl font-bold text-stone-900 leading-tight`}>
              {aq.babyName || 'Our Blessing'}
            </p>
            {aq.meaning && (
              <p className="text-xs italic text-amber-900 font-medium mt-1 border-b border-stone-200 pb-2.5">
                &ldquo;{aq.meaning}&rdquo;
              </p>
            )}
            <div className="pt-2.5 text-left space-y-1 text-[11px] text-stone-700">
              {aq.dateTime && (
                <p className="flex items-start gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-800 flex-shrink-0 mt-0.5" />
                  <span className="font-semibold text-stone-900">{aq.dateTime}</span>
                </p>
              )}
              {aq.venue && (
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-800 flex-shrink-0 mt-0.5" />
                  <span>{aq.venue}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => downloadAqiqahCertificatePng(data)}
              className="mt-3 w-full py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-amber-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              {isBn ? 'নামকরণ কার্ড সেভ করুন (PNG)' : 'Save Naming Card (PNG)'}
            </button>
          </div>

          {/* Map & .ics Calendar */}
          <div className={`w-full grid ${data.venueUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
            {data.venueUrl && (
              <a
                href={data.venueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                {isBn ? 'ভেন্যু ম্যাপ' : 'Venue Map'}
              </a>
            )}
            <button
              type="button"
              onClick={() => downloadAqiqahIcs(data, aq)}
              className="py-2 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
              {isBn ? 'ক্যালেন্ডারে সেভ' : 'Add to Calendar'}
            </button>
          </div>

          {/* Live Guest RSVP & Dua Form */}
          <div className="w-full p-3.5 rounded-xl bg-black/30 border border-amber-200/25 text-left">
            {rsvpSaved ? (
              <div className="text-center py-1.5 space-y-1">
                <p className="text-xs font-bold text-emerald-300">
                  {isBn ? 'জাযাকাল্লাহু খাইরান! আপনার RSVP জমা হয়েছে।' : 'JazakAllahu Khairan! Your RSVP is saved.'}
                </p>
                <p className="text-[11px] text-white/70">
                  {guestName} · {attending}
                </p>
              </div>
            ) : (
              <form onSubmit={handleRsvp} className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider font-bold text-amber-200">
                  {isBn ? 'উপস্থিতি নিশ্চিত করুন ও দোয়া পাঠান' : 'Confirm Attendance & Send Dua'}
                </p>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={isBn ? 'আপনার নাম' : 'Your full name'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/20 text-xs text-white placeholder:text-white/45 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={attending}
                    onChange={(e) => setAttending(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-xs text-white"
                  >
                    <option value="Attending">Attending</option>
                    <option value="Unable to attend">Unable to attend</option>
                  </select>
                  <select
                    value={guestCount}
                    disabled={attending !== 'Attending'}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-900 border border-white/20 text-xs text-white disabled:opacity-50"
                  >
                    {['1', '2', '3', '4', '5+'].map((n) => (
                      <option key={n} value={n}>{n} Guest{n === '1' ? '' : 's'}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={duaNote}
                  onChange={(e) => setDuaNote(e.target.value)}
                  placeholder={isBn ? 'শিশুর জন্য দোয়া (ঐচ্ছিক)' : 'Short dua for the baby (optional)'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/20 text-xs text-white placeholder:text-white/45 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Sending...' : isBn ? 'RSVP ও দোয়া পাঠান' : 'Send RSVP & Dua'}
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="px-7 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold text-xs"
          >
            {isBn ? 'ছবি ও দাওয়াতনামা দেখুন' : 'Continue to Photos & Invitation'}
          </button>
        </div>
      )}
    </div>
  );
}

/* 12. VINTAGE CASSETTE MIXTAPE LOVE CARD (SPINNING REELS, SIDE A/B & J-CARD PNG) */
function downloadMixtapeJCardPng(data, mixtape) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Charcoal studio backdrop
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, W, H);

  // Cream J-Card paper stock
  ctx.fillStyle = '#F5EAD6';
  ctx.fillRect(54, 54, W - 108, H - 108);

  // Classic 1990s retro crimson + amber + espresso horizontal cassette stripes
  ctx.fillStyle = '#9f1239';
  ctx.fillRect(54, 54, W - 108, 22);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(54, 76, W - 108, 16);
  ctx.fillStyle = '#292524';
  ctx.fillRect(54, 92, W - 108, 10);

  ctx.strokeStyle = 'rgba(28, 25, 23, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(80, 126, W - 160, H - 206);

  // Header metadata
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9f1239';
  ctx.font = 'bold 20px monospace';
  ctx.fillText((mixtape.sideLabel || 'SIDE A · C-90 HIGH BIAS').toUpperCase(), W / 2, 184);

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 58px "Dancing Script", Georgia, cursive';
  ctx.fillText((mixtape.tapeTitle || data.customTitle || 'Our Mixtape').slice(0, 32), W / 2, 266);

  ctx.fillStyle = '#57534e';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `RECORDED FOR ${(data.recipient || 'YOU').toUpperCase()} · BY ${(data.sender || 'ME').toUpperCase()}`,
    W / 2,
    318
  );

  // Minimalist cassette graphic emblem
  const cx = W / 2;
  const cy = 468;
  ctx.fillStyle = '#27272a';
  ctx.fillRect(cx - 210, cy - 110, 420, 220);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 210, cy - 110, 420, 220);

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(cx - 180, cy - 82, 360, 118);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(cx - 115, cy - 42, 230, 52);

  // Left & Right tape spools
  [cx - 64, cx + 64].forEach((rx) => {
    ctx.fillStyle = '#FAF7F2';
    ctx.beginPath();
    ctx.arc(rx, cy - 16, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(rx, cy - 16, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Tracklist liner notes
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9f1239';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('TRACKLIST & LINER NOTES', 120, 650);

  ctx.strokeStyle = '#d6c6b2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 668);
  ctx.lineTo(W - 120, 668);
  ctx.stroke();

  const tracks = Array.isArray(mixtape.tracks) ? mixtape.tracks.slice(0, 5) : [];
  tracks.forEach((t, idx) => {
    const y = 724 + idx * 108;
    ctx.fillStyle = '#9f1239';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`0${idx + 1}`, 120, y);

    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 28px Georgia, serif';
    const titleLine = `${t.title || `Track ${idx + 1}`}${t.artist ? ` — ${t.artist}` : ''}`;
    ctx.fillText(titleLine.slice(0, 46), 174, y);

    if (t.note) {
      ctx.fillStyle = '#57534e';
      ctx.font = 'italic 22px Georgia, serif';
      ctx.fillText(`"${String(t.note).slice(0, 64)}"`, 174, y + 36);
    }
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#78716c';
  ctx.font = '600 18px monospace';
  ctx.fillText('ANALOG KEEPSAKE EDITION · HANDLE WITH CARE', W / 2, H - 104);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `mixtape-jcard-${(data.recipient || 'keepsake').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}

export function CassetteMixtapeCenterpiece({ data, muted, onContinue }) {
  const isBn = data.lang === 'bn';
  const mixtape = data.mixtape || {
    tapeTitle: data.customTitle || 'Late Night Drives · Vol. 01',
    sideLabel: 'SIDE A · C-90',
    tracks: [
      { title: 'Favourite Song', artist: 'Our Playlist', note: 'Always brings back this exact memory.' },
    ],
  };
  const tracks = Array.isArray(mixtape.tracks) && mixtape.tracks.length > 0
    ? mixtape.tracks.filter((t) => t && (t.title || t.note)).slice(0, 5)
    : [{ title: 'Track 01', artist: '', note: 'Dedicated to you.' }];

  const [playing, setPlaying] = useState(true);
  const [sideB, setSideB] = useState(false);
  const [activeTrack, setActiveTrack] = useState(0);

  const currentTrack = tracks[activeTrack] || tracks[0];

  const handleTogglePlay = () => {
    setPlaying((p) => !p);
    playPop(muted);
  };

  const handleFlipSide = () => {
    setSideB((s) => !s);
    playPop(muted);
  };

  return (
    <div className={`fade-slide-up w-full max-w-[328px] flex flex-col items-center ${isBn ? 'font-bn-sans' : ''}`}>
      <p className="text-[10px] uppercase tracking-[0.22em] text-amber-200 font-semibold mb-1">
        {sideB ? 'SIDE B · DEDICATION' : mixtape.sideLabel || 'SIDE A · C-90'}
      </p>
      <h2 className={`${isBn ? 'font-bn-serif' : 'handwritten'} text-3xl font-bold mb-3 text-amber-100`}>
        {mixtape.tapeTitle || 'Our Mixtape'}
      </h2>

      {/* Tactile 1990s Analog Cassette Shell SVG */}
      <div className="w-full mb-3.5 drop-shadow-2xl">
        <svg viewBox="0 0 320 200" className="w-full h-auto" role="img" aria-label="Vintage cassette tape">
          {/* Outer brushed charcoal shell */}
          <rect x="6" y="6" width="308" height="188" rx="16" fill="#27272a" stroke="#52525b" strokeWidth="2.5" />
          <rect x="14" y="14" width="292" height="172" rx="11" fill="#1f1f23" stroke="#3f3f46" strokeWidth="1" />

          {/* Four corner screws */}
          {[
            [22, 22], [298, 22], [22, 178], [298, 178],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r="4.5" fill="#18181b" stroke="#71717a" strokeWidth="1" />
              <line x1={cx - 2.5} y1={cy - 1} x2={cx + 2.5} y2={cy + 1} stroke="#a1a1aa" strokeWidth="0.9" />
            </g>
          ))}

          {/* Cream vintage paper label */}
          <rect x="26" y="24" width="268" height="114" rx="8" fill="#F5EAD6" stroke="#d6c6b2" strokeWidth="1" />
          {/* Retro analog stripe band */}
          <rect x="26" y="24" width="268" height="10" rx="4" fill="#9f1239" />
          <rect x="26" y="34" width="268" height="7" fill="#d97706" />

          {/* Handwritten label inscription */}
          <text
            x="40"
            y="57"
            fill="#9f1239"
            fontSize="9"
            fontWeight="700"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            {sideB ? 'SIDE B' : 'SIDE A'}
          </text>
          <text
            x="280"
            y="57"
            textAnchor="end"
            fill="#57534e"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="monospace"
          >
            C-90 · CrO2
          </text>
          <text
            x="160"
            y="62"
            textAnchor="middle"
            fill="#1c1917"
            fontSize="13.5"
            fontWeight="700"
            fontFamily="Georgia, serif"
          >
            {(sideB ? `For ${data.recipient || 'You'} — ${data.sender || 'Me'}` : mixtape.tapeTitle || 'Our Mixtape').slice(0, 26)}
          </text>

          {/* Smoked glass magnetic tape window */}
          <rect x="64" y="72" width="192" height="54" rx="27" fill="#18181b" stroke="#a8a29e" strokeWidth="1.5" />
          {/* Visible magnetic tape ribbon bridge */}
          <rect x="116" y="88" width="88" height="22" rx="4" fill="#09090b" stroke="#3f3f46" strokeWidth="1" />
          <line x1="126" y1="99" x2="194" y2="99" stroke="#d97706" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7" />

          {/* Left Spool */}
          <g className={playing ? 'spin-reel' : ''}>
            <circle cx="102" cy="99" r="20" fill="#292524" stroke="#78716c" strokeWidth="1.2" />
            <circle cx="102" cy="99" r="13" fill="#FAF7F2" />
            <circle cx="102" cy="99" r="5" fill="#18181b" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1="102"
                y1="88"
                x2="102"
                y2="93"
                stroke="#18181b"
                strokeWidth="2"
                transform={`rotate(${deg} 102 99)`}
              />
            ))}
          </g>

          {/* Right Spool */}
          <g className={playing ? 'spin-reel' : ''}>
            <circle cx="218" cy="99" r="20" fill="#292524" stroke="#78716c" strokeWidth="1.2" />
            <circle cx="218" cy="99" r="13" fill="#FAF7F2" />
            <circle cx="218" cy="99" r="5" fill="#18181b" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1="218"
                y1="88"
                x2="218"
                y2="93"
                stroke="#18181b"
                strokeWidth="2"
                transform={`rotate(${deg} 218 99)`}
              />
            ))}
          </g>

          {/* Bottom magnetic head trapezoid */}
          <polygon points="74,186 92,150 228,150 246,186" fill="#18181b" stroke="#52525b" strokeWidth="1.5" />
          <circle cx="114" cy="170" r="5" fill="#09090b" stroke="#71717a" strokeWidth="1" />
          <circle cx="206" cy="170" r="5" fill="#09090b" stroke="#71717a" strokeWidth="1" />
          <rect x="148" y="164" width="24" height="12" rx="2" fill="#27272a" stroke="#52525b" strokeWidth="1" />
        </svg>
      </div>

      {/* Transport Deck Controls */}
      <div className="w-full grid grid-cols-3 gap-2 mb-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="py-2 px-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-stone-950 font-bold text-[11px] inline-flex items-center justify-center gap-1 transition"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          onClick={handleFlipSide}
          className="py-2 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold text-[11px] inline-flex items-center justify-center gap-1 transition"
        >
          <RefreshCw className="w-3 h-3 text-amber-300" /> Flip Side
        </button>
        <button
          type="button"
          onClick={() => downloadMixtapeJCardPng(data, mixtape)}
          className="py-2 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold text-[11px] inline-flex items-center justify-center gap-1 transition"
        >
          <Download className="w-3 h-3 text-amber-300" /> J-Card
        </button>
      </div>

      {/* Interactive Tracklist & Liner Notes */}
      <div className="w-full space-y-1.5 mb-4 text-left max-h-[175px] overflow-y-auto pr-1">
        {tracks.map((tr, idx) => {
          const isCurrent = idx === activeTrack;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setActiveTrack(idx);
                setPlaying(true);
                playPop(muted);
              }}
              className={`w-full text-left p-2.5 rounded-xl border transition ${
                isCurrent
                  ? 'bg-[#FAF7F2] text-stone-900 border-amber-300 shadow-md'
                  : 'bg-white/10 text-white/90 border-white/15 hover:bg-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-[10px] font-bold ${isCurrent ? 'text-rose-800' : 'text-amber-200'}`}>
                  {isCurrent && playing ? '▶ NOW' : `0${idx + 1}`}
                </span>
                <p className="flex-1 text-xs font-bold truncate">
                  {tr.title || `Track ${idx + 1}`}
                  {tr.artist && (
                    <span className={`font-normal ${isCurrent ? 'text-stone-500' : 'text-white/65'}`}>
                      {' '}· {tr.artist}
                    </span>
                  )}
                </p>
              </div>
              {tr.note && (
                <p className={`text-[11px] italic mt-1 leading-snug ${isCurrent ? 'text-stone-700' : 'text-white/75'}`}>
                  &ldquo;{tr.note}&rdquo;
                </p>
              )}
            </button>
          );
        })}
      </div>

      {currentTrack && (
        <p className="text-[10px] font-mono text-amber-200/75 mb-3 truncate max-w-full">
          {playing ? 'PLAYING:' : 'PAUSED:'} {currentTrack.title}
        </p>
      )}

      <button
        type="button"
        onClick={onContinue}
        className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
      >
        {isBn ? 'পরের ধাপে যাও' : 'Continue'}
      </button>
    </div>
  );
}
