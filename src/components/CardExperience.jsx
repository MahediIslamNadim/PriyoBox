import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Volume2, VolumeX, Play, Pause, ChevronLeft, ChevronRight, Heart, Shield } from 'lucide-react';
import { THEMES } from '../data/templates';
import { validatePremiumCode, checkPremiumStatus } from '../lib/supabase';

function playSynthTone(freq, dur = 0.25, vol = 0.09, delay = 0) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!window.__tpAudioCtx) window.__tpAudioCtx = new AC();
    const ctx = window.__tpAudioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (e) {}
}

function playBirthdayChime(muted) {
  if (muted) return;
  const notes = [
    [261.63, 0.24, 0], [261.63, 0.24, 0.26], [293.66, 0.42, 0.52],
    [261.63, 0.42, 0.98], [349.23, 0.42, 1.44], [329.63, 0.7, 1.9],
  ];
  notes.forEach(([f, d, t]) => playSynthTone(f, d, 0.08, t));
}

function playPop(muted) {
  if (muted) return;
  playSynthTone(540, 0.09, 0.14, 0);
}

// Continuous gentle Music-Box / Romantic Piano Background Music Loop
let __bgmTimer = null;
const BGM_MELODY = [
  [261.63, 0.42], [261.63, 0.32], [293.66, 0.65], [261.63, 0.65], [349.23, 0.65], [329.63, 1.1],
  [261.63, 0.42], [261.63, 0.32], [293.66, 0.65], [261.63, 0.65], [392.00, 0.65], [349.23, 1.1],
  [261.63, 0.42], [261.63, 0.32], [523.25, 0.65], [440.00, 0.65], [349.23, 0.65], [329.63, 0.65], [293.66, 1.0],
  [466.16, 0.42], [466.16, 0.32], [440.00, 0.65], [349.23, 0.65], [392.00, 0.65], [349.23, 1.3],
];

function startBgmLoop(isMutedFn) {
  stopBgmLoop();
  let idx = 0;
  const playNext = () => {
    if (!isMutedFn()) {
      const [freq, dur] = BGM_MELODY[idx % BGM_MELODY.length];
      playSynthTone(freq, dur * 1.15, 0.055, 0);
      playSynthTone(freq * 0.5, dur * 1.25, 0.025, 0);
      idx += 1;
      __bgmTimer = setTimeout(playNext, dur * 820);
    } else {
      __bgmTimer = setTimeout(playNext, 500);
    }
  };
  playNext();
}

function stopBgmLoop() {
  if (__bgmTimer) {
    clearTimeout(__bgmTimer);
    __bgmTimer = null;
  }
}

function playShutter(muted) {
  if (muted) return;
  playSynthTone(920, 0.035, 0.06, 0);
  playSynthTone(640, 0.04, 0.05, 0.03);
}

function AmbientStarlightCanvas({ lightMode = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let raf = null;
    const stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * 420,
      y: Math.random() * 780,
      r: 0.7 + Math.random() * 1.8,
      ph: Math.random() * Math.PI * 2,
      sp: 0.02 + Math.random() * 0.03,
    }));
    let shoot = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 };
    const tick = () => {
      ctx.clearRect(0, 0, 420, 780);
      stars.forEach((st) => {
        st.ph += st.sp;
        const al = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(st.ph));
        ctx.fillStyle = lightMode ? `rgba(225, 29, 72, ${al * 0.35})` : `rgba(254, 240, 138, ${al})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!shoot.active && Math.random() < 0.012) {
        shoot = { active: true, x: Math.random() * 260, y: Math.random() * 220, vx: 4.5, vy: 2.6, life: 1 };
      }
      if (shoot.active) {
        ctx.strokeStyle = lightMode ? `rgba(244, 63, 94, ${shoot.life * 0.5})` : `rgba(253, 224, 71, ${shoot.life * 0.85})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(shoot.x, shoot.y);
        ctx.lineTo(shoot.x - shoot.vx * 6, shoot.y - shoot.vy * 6);
        ctx.stroke();
        shoot.x += shoot.vx;
        shoot.y += shoot.vy;
        shoot.life -= 0.035;
        if (shoot.life <= 0) shoot.active = false;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => raf && cancelAnimationFrame(raf);
  }, [lightMode]);
  return <canvas ref={ref} width={420} height={780} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

function GiftBoxSvg({ className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 120 120" className={`${className} drop-shadow-2xl`}>
      <defs>
        <linearGradient id="boxRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff4d6d" />
          <stop offset="100%" stopColor="#9f1239" />
        </linearGradient>
        <linearGradient id="ribbonGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <rect x="22" y="48" width="76" height="58" rx="10" fill="url(#boxRed)" />
      <rect x="53" y="48" width="14" height="58" fill="url(#ribbonGold)" />
      <rect x="16" y="34" width="88" height="18" rx="6" fill="#fb7185" />
      <rect x="53" y="34" width="14" height="18" fill="url(#ribbonGold)" />
      <path d="M60 34 C44 10, 24 22, 40 34 Z" fill="url(#ribbonGold)" />
      <path d="M60 34 C76 10, 96 22, 80 34 Z" fill="url(#ribbonGold)" />
      <circle cx="60" cy="33" r="6" fill="#fef9c3" />
    </svg>
  );
}

function LuxuryCakeSvg({ lit, blown, cut }) {
  return (
    <svg viewBox="0 0 300 255" className="w-72 h-auto mb-3 drop-shadow-2xl">
      <defs>
        <radialGradient id="candleAura" cx="50%" cy="22%" r="48%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#fb923c" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="standGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="25%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="75%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="porcelainPlate" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="22%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f8fafc" />
          <stop offset="85%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="spongeBot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d6b89c" />
          <stop offset="22%" stopColor="#fff5eb" />
          <stop offset="58%" stopColor="#fce7d2" />
          <stop offset="88%" stopColor="#e7c9ae" />
          <stop offset="100%" stopColor="#b89476" />
        </linearGradient>
        <linearGradient id="spongeTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e2c6b0" />
          <stop offset="25%" stopColor="#fff8f1" />
          <stop offset="60%" stopColor="#fdece0" />
          <stop offset="90%" stopColor="#e6c8b2" />
          <stop offset="100%" stopColor="#bc9a80" />
        </linearGradient>
        <linearGradient id="ganache" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4a1c10" />
          <stop offset="40%" stopColor="#2e0f07" />
          <stop offset="100%" stopColor="#1a0703" />
        </linearGradient>
        <radialGradient id="berryGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="45%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <radialGradient id="truffleGold" cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>

      {lit && !blown && <ellipse cx="150" cy="60" rx="115" ry="70" fill="url(#candleAura)" />}
      <ellipse cx="150" cy="242" rx="115" ry="12" fill="#000000" opacity="0.45" />

      <ellipse cx="150" cy="238" rx="58" ry="8" fill="url(#standGold)" />
      <path d="M134 214 Q138 228 124 236 L176 236 Q162 228 166 214 Z" fill="url(#standGold)" />
      <ellipse cx="150" cy="212" rx="126" ry="15" fill="url(#porcelainPlate)" filter="url(#softShadow)" />
      <ellipse cx="150" cy="210" rx="116" ry="11" fill="#ffffff" opacity="0.6" />
      <ellipse cx="150" cy="208" rx="100" ry="9" fill="#000000" opacity="0.18" />

      <path d="M56 146 L56 196 A94 12 0 0 0 244 196 L244 146 Z" fill="url(#spongeBot)" />
      <path d="M56 168 A94 11 0 0 0 244 168 L244 176 A94 11 0 0 1 56 176 Z" fill="#be123c" opacity="0.85" />
      <path d="M56 163 A94 11 0 0 0 244 163 L244 168 A94 11 0 0 1 56 168 Z" fill="#fffbeb" opacity="0.95" />
      <ellipse cx="150" cy="146" rx="94" ry="12" fill="#fff5eb" />
      <g fill="#fffbeb" opacity="0.95">
        <circle cx="62" cy="199" r="5" /><circle cx="75" cy="202" r="5" /><circle cx="89" cy="204" r="5" />
        <circle cx="104" cy="206" r="5" /><circle cx="119" cy="207" r="5" /><circle cx="134" cy="208" r="5" />
        <circle cx="150" cy="208" r="5" /><circle cx="166" cy="208" r="5" /><circle cx="181" cy="207" r="5" />
        <circle cx="196" cy="206" r="5" /><circle cx="211" cy="204" r="5" /><circle cx="225" cy="202" r="5" />
        <circle cx="238" cy="199" r="5" />
      </g>

      <ellipse cx="150" cy="144" rx="70" ry="10" fill="#000000" opacity="0.16" />
      <path d="M84 92 L84 140 A66 9 0 0 0 216 140 L216 92 Z" fill="url(#spongeTop)" />
      <ellipse cx="150" cy="92" rx="66" ry="9" fill="#3a160c" />

      <path d="M84 92 A66 9 0 0 0 216 92 L216 106 Q210 124 204 108 Q197 129 190 109 Q181 122 174 107 Q165 134 157 108 Q148 125 140 109 Q130 132 122 108 Q113 121 106 107 Q97 127 91 106 Q86 116 84 104 Z" fill="url(#ganache)" />
      <path d="M104 97 Q105 106 104 114" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.28" fill="none" />
      <path d="M156 99 Q157 112 156 124" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.32" fill="none" />
      <path d="M190 98 Q191 109 190 119" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.26" fill="none" />

      <polygon points="108,178 114,175 117,181 110,183" fill="#fbbf24" opacity="0.85" />
      <polygon points="186,182 192,179 195,185 188,187" fill="#fde047" opacity="0.85" />
      <polygon points="146,122 151,119 153,125 147,127" fill="#fbbf24" opacity="0.9" />

      <g transform="translate(106,86)">
        <path d="M-8 -4 C-9 5, -3 11, 0 12 C3 11, 9 5, 8 -4 C5 -7, -5 -7, -8 -4 Z" fill="url(#berryGrad)" />
        <ellipse cx="-2.5" cy="-1" rx="2" ry="3.5" fill="#ffffff" opacity="0.28" transform="rotate(-20 -2.5 -1)" />
        <path d="M-6 -5 L0 -2 L6 -5 L3 -8 L0 -6 L-3 -8 Z" fill="#15803d" />
      </g>
      <g transform="translate(194,86)">
        <path d="M-8 -4 C-9 5, -3 11, 0 12 C3 11, 9 5, 8 -4 C5 -7, -5 -7, -8 -4 Z" fill="url(#berryGrad)" />
        <ellipse cx="-2.5" cy="-1" rx="2" ry="3.5" fill="#ffffff" opacity="0.28" transform="rotate(-20 -2.5 -1)" />
        <path d="M-6 -5 L0 -2 L6 -5 L3 -8 L0 -6 L-3 -8 Z" fill="#15803d" />
      </g>
      <circle cx="130" cy="89" r="5.5" fill="url(#truffleGold)" />
      <circle cx="170" cy="89" r="5.5" fill="url(#truffleGold)" />
      <circle cx="94" cy="91" r="5" fill="#fffbeb" />
      <circle cx="150" cy="94" r="5.5" fill="#fffbeb" />
      <circle cx="206" cy="91" r="5" fill="#fffbeb" />

      <path d="M58 154 A92 10 0 0 0 242 154" stroke="#e7c9ae" strokeWidth="1" fill="none" opacity="0.55" />
      <path d="M58 184 A92 10 0 0 0 242 184" stroke="#e7c9ae" strokeWidth="1" fill="none" opacity="0.55" />
      <path d="M86 118 A64 8 0 0 0 214 118" stroke="#e2c6b0" strokeWidth="0.9" fill="none" opacity="0.5" />
      <circle cx="80" cy="148" r="4.5" fill="#1e3a8a" />
      <circle cx="78.5" cy="146.5" r="1.4" fill="#93c5fd" opacity="0.7" />
      <circle cx="220" cy="148" r="4.5" fill="#1e3a8a" />
      <circle cx="218.5" cy="146.5" r="1.4" fill="#93c5fd" opacity="0.7" />
      <circle cx="150" cy="153" r="3" fill="#fde047" />
      <circle cx="118" cy="152" r="2.2" fill="#fffbeb" />
      <circle cx="182" cy="152" r="2.2" fill="#fffbeb" />
      {lit && !blown && <ellipse cx="150" cy="212" rx="82" ry="6" fill="#fde047" opacity="0.16" />}
      {cut && <path d="M150 92 L205 198 L244 180 L216 140 Z" fill="#2e0f07" opacity="0.42" />}

      <rect x="116" y="54" width="7" height="36" rx="3" fill="#fda4af" />
      <path d="M116 62 L123 58 M116 70 L123 66 M116 78 L123 74 M116 86 L123 82" stroke="#ffffff" strokeWidth="1.4" opacity="0.7" />
      <line x1="119.5" y1="54" x2="119.5" y2="49" stroke="#334155" strokeWidth="1.4" />
      <rect x="146.5" y="47" width="7" height="43" rx="3" fill="#fde047" />
      <path d="M146.5 56 L153.5 52 M146.5 64 L153.5 60 M146.5 72 L153.5 68 M146.5 80 L153.5 76" stroke="#ffffff" strokeWidth="1.4" opacity="0.75" />
      <line x1="150" y1="47" x2="150" y2="42" stroke="#334155" strokeWidth="1.4" />
      <rect x="177" y="54" width="7" height="36" rx="3" fill="#93c5fd" />
      <path d="M177 62 L184 58 M177 70 L184 66 M177 78 L184 74 M177 86 L184 82" stroke="#ffffff" strokeWidth="1.4" opacity="0.7" />
      <line x1="180.5" y1="54" x2="180.5" y2="49" stroke="#334155" strokeWidth="1.4" />

      {lit && !blown && (
        <>
          <g className="flame">
            <circle cx="119.5" cy="40" r="12" fill="#fbbf24" opacity="0.22" />
            <path d="M119.5 49 C113 38, 119.5 26, 119.5 26 C119.5 26, 126 38, 119.5 49 Z" fill="#f97316" />
            <path d="M119.5 47 C115.5 39, 119.5 31, 119.5 31 C119.5 31, 123.5 39, 119.5 47 Z" fill="#fde047" />
            <circle cx="119.5" cy="44" r="2.2" fill="#ffffff" />
          </g>
          <g className="flame">
            <circle cx="150" cy="33" r="14" fill="#fbbf24" opacity="0.26" />
            <path d="M150 42 C143 30, 150 17, 150 17 C150 17, 157 30, 150 42 Z" fill="#f97316" />
            <path d="M150 40 C145.5 31, 150 22, 150 22 C150 22, 154.5 31, 150 40 Z" fill="#fde047" />
            <circle cx="150" cy="37" r="2.5" fill="#ffffff" />
          </g>
          <g className="flame">
            <circle cx="180.5" cy="40" r="12" fill="#fbbf24" opacity="0.22" />
            <path d="M180.5 49 C174 38, 180.5 26, 180.5 26 C180.5 26, 187 38, 180.5 49 Z" fill="#f97316" />
            <path d="M180.5 47 C176.5 39, 180.5 31, 180.5 31 C180.5 31, 184.5 39, 180.5 47 Z" fill="#fde047" />
            <circle cx="180.5" cy="44" r="2.2" fill="#ffffff" />
          </g>
        </>
      )}
      {blown && (
        <g opacity="0.55" fill="none" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round">
          <path d="M119.5 48 Q115 39 121 30 Q125 22 118 14" />
          <path d="M150 41 Q155 31 148 22 Q144 14 152 6" />
          <path d="M180.5 48 Q185 39 179 30 Q175 22 182 14" />
        </g>
      )}
    </svg>
  );
}

function HeartTreeCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let progress = 0;
    let tTime = 0;
    let rafId = null;
    const colors = ['#be123c', '#e11d48', '#fb7185', '#f43f5e', '#fda4af', '#fb923c', '#fde047', '#f472b6'];

    const hearts = Array.from({ length: 360 }, () => {
      const t = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.56);
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return {
        x: 160 + hx * 6.6 * r,
        y: 122 + hy * 6.2 * r,
        size: 3.6 + Math.random() * 5.6,
        rot: (Math.random() - 0.5) * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        appearAt: 0.34 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const fallen = Array.from({ length: 18 }, () => ({
      x: 75 + Math.random() * 170,
      y: 282 + Math.random() * 12,
      size: 3 + Math.random() * 3.5,
      rot: (Math.random() - 0.5) * 1.4,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const petals = Array.from({ length: 8 }, () => ({
      x: 100 + Math.random() * 120,
      y: 90 + Math.random() * 60,
      vy: 0.45 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.4,
      size: 3.5 + Math.random() * 2.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      phase: Math.random() * Math.PI * 2,
    }));

    const drawMiniHeart = (x, y, s, color, rot = 0, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.32);
      ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.5, -s * 1.12, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.5, -s * 1.12, s, -s * 0.4, 0, s * 0.32);
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      tTime += 0.03;
      ctx.clearRect(0, 0, 320, 300);
      progress = Math.min(1, progress + 0.015);

      if (progress > 0.35) {
        const aura = ctx.createRadialGradient(160, 120, 10, 160, 120, 115);
        aura.addColorStop(0, 'rgba(251, 113, 133, 0.22)');
        aura.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(160, 120, 115, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(190, 18, 60, 0.12)';
      ctx.beginPath();
      ctx.ellipse(160, 288, 95, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const trunkP = Math.min(1, progress / 0.42);
      const grad = ctx.createLinearGradient(148, 290, 172, 150);
      grad.addColorStop(0, '#451a14');
      grad.addColorStop(0.5, '#6b2f24');
      grad.addColorStop(1, '#8c4334');
      ctx.strokeStyle = grad;
      ctx.fillStyle = grad;
      ctx.lineCap = 'round';

      const topY = 288 - 138 * trunkP;
      ctx.beginPath();
      ctx.moveTo(146, 290);
      ctx.quadraticCurveTo(156, 230, 156, topY);
      ctx.lineTo(164, topY);
      ctx.quadraticCurveTo(164, 230, 174, 290);
      ctx.closePath();
      ctx.fill();

      if (trunkP > 0.45) {
        const brP = Math.min(1, (trunkP - 0.45) / 0.55);
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(159, 205);
        ctx.quadraticCurveTo(132, 180, 159 - 52 * brP, 140 - 12 * brP);
        ctx.moveTo(161, 195);
        ctx.quadraticCurveTo(188, 172, 161 + 54 * brP, 136 - 12 * brP);
        ctx.stroke();

        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(159, 172);
        ctx.quadraticCurveTo(145, 150, 159 - 26 * brP, 122);
        ctx.moveTo(161, 168);
        ctx.quadraticCurveTo(175, 148, 161 + 26 * brP, 120);
        ctx.stroke();
      }

      if (progress > 0.65) {
        fallen.forEach((f) => drawMiniHeart(f.x, f.y, f.size, f.color, f.rot, 0.75));
      }

      hearts.forEach((h) => {
        if (progress >= h.appearAt) {
          const scale = Math.min(1, (progress - h.appearAt) / 0.12);
          const pulse = progress >= 1 ? 1 + Math.sin(tTime * 1.5 + h.phase) * 0.04 : 1;
          drawMiniHeart(h.x, h.y, h.size * scale * pulse, h.color, h.rot);
        }
      });

      if (progress >= 0.85) {
        petals.forEach((pt) => {
          pt.y += pt.vy;
          pt.x += pt.vx + Math.sin(tTime + pt.phase) * 0.3;
          if (pt.y > 286) {
            pt.y = 85 + Math.random() * 45;
            pt.x = 100 + Math.random() * 120;
          }
          drawMiniHeart(pt.x, pt.y, pt.size, pt.color, Math.sin(tTime + pt.phase) * 0.5, 0.8);
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => rafId && cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} width={320} height={300} className="max-w-full h-auto" />;
}

function KittenPartyCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let t = 0;
    let rafId = null;

    const draw = () => {
      t += 0.04;
      ctx.clearRect(0, 0, 260, 280);
      ctx.fillStyle = '#f5e6d3'; ctx.fillRect(0, 0, 260, 168);
      ctx.fillStyle = '#8b4513'; ctx.fillRect(0, 168, 260, 112);

      ctx.fillStyle = '#3b1c0e'; ctx.fillRect(92, 65, 76, 103);
      const doorSwing = Math.min(1, t / 1.5);
      ctx.fillStyle = '#a0522d'; ctx.fillRect(92, 65, 76 * (1 - doorSwing * 0.75), 103);

      const kittens = [
        { x: 55, y: 198, color: '#1f2937', phase: 0 },
        { x: 105, y: 208, color: '#fb923c', phase: 1.2 },
        { x: 155, y: 208, color: '#cbd5e1', phase: 2.1 },
        { x: 205, y: 198, color: '#fde047', phase: 0.7 },
      ];

      kittens.forEach((k, idx) => {
        const bounce = Math.abs(Math.sin(t * 3 + k.phase)) * 8;
        const kx = k.x;
        const ky = k.y - bounce;
        ctx.fillStyle = k.color;
        ctx.beginPath(); ctx.ellipse(kx, ky + 16, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(kx, ky - 6, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(kx - 12, ky - 14); ctx.lineTo(kx - 15, ky - 26); ctx.lineTo(kx - 4, ky - 18);
        ctx.moveTo(kx + 12, ky - 14); ctx.lineTo(kx + 15, ky - 26); ctx.lineTo(kx + 4, ky - 18);
        ctx.fill();

        ctx.fillStyle = idx % 2 === 0 ? '#f43f5e' : '#38bdf8';
        ctx.beginPath(); ctx.moveTo(kx - 7, ky - 18); ctx.lineTo(kx, ky - 34); ctx.lineTo(kx + 7, ky - 18); ctx.fill();

        ctx.fillStyle = k.color === '#1f2937' ? '#fff' : '#111';
        ctx.beginPath();
        ctx.arc(kx - 4, ky - 7, 2, 0, Math.PI * 2);
        ctx.arc(kx + 4, ky - 7, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fb7185'; ctx.fillRect(kx - 5, ky + 6, 10, 8);
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(kx, ky + 3, 2.5, 0, Math.PI * 2); ctx.fill();
      });

      ctx.fillStyle = '#e11d48';
      ctx.font = '18px sans-serif';
      ctx.fillText('🎵', 35 + Math.sin(t) * 6, 60 - ((t * 8) % 25));
      ctx.fillText('🎶', 205 + Math.cos(t) * 6, 70 - ((t * 10) % 25));

      rafId = requestAnimationFrame(draw);
    };
    draw();
    return () => rafId && cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} width={260} height={280} className="rounded-xl bg-[#2a150f]" />;
}

function getEmbedUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    if (rawUrl.includes('open.spotify.com/track/')) {
      const id = rawUrl.split('open.spotify.com/track/')[1].split('?')[0];
      return `https://open.spotify.com/embed/track/${id}?utm_source=generator`;
    }
    if (rawUrl.includes('youtube.com/watch?v=')) {
      const id = new URL(rawUrl).searchParams.get('v');
      return `https://www.youtube.com/embed/${id}`;
    }
    if (rawUrl.includes('youtu.be/')) {
      const id = rawUrl.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
  } catch (e) {}
  return '';
}

function ScratchOffGift({ text }) {
  const canvasRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 280, 90);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.5, '#fbbf24');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 280, 90);
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✨ Scratch here with your finger ✨', 140, 50);
  }, []);

  const scratch = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 280;
    const y = ((clientY - rect.top) / rect.height) * 90;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    if (!revealed) {
      setRevealed(true);
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
    }
  };

  return (
    <div className="mt-3 mb-4 relative w-[280px] h-[90px] mx-auto rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-white/15 flex items-center justify-center p-3 shadow-lg">
      <p className="text-xs font-bold text-amber-200 leading-snug select-none">{text}</p>
      <canvas
        ref={canvasRef}
        width={280}
        height={90}
        onPointerMove={(e) => { if (e.buttons === 1 || e.pointerType === 'touch') scratch(e.clientX, e.clientY); }}
        onPointerDown={(e) => scratch(e.clientX, e.clientY)}
        className="absolute inset-0 w-full h-full cursor-pointer touch-none"
      />
    </div>
  );
}

export default function CardExperience({ data, isRecipient = false, onCreateOwn }) {
  const [step, setStep] = useState(0);
  const [muted, setMuted] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [candlesLit, setCandlesLit] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState(false);
  const [cakeCut, setCakeCut] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [popped, setPopped] = useState([false, false, false, false, false]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef(0);

  const [voicePlaying, setVoicePlaying] = useState(false);
  const audioRef = useRef(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [giftOpening, setGiftOpening] = useState(false);
  const [daysDisplay, setDaysDisplay] = useState(0);
  const [tyOpen, setTyOpen] = useState(false);
  const [tyEmoji, setTyEmoji] = useState('🥰');
  const [tyMsg, setTyMsg] = useState('');

  const [isPremium, setIsPremium] = useState(false);
  const [loadingPremium, setLoadingPremium] = useState(true);
  const [enteredCode, setEnteredCode] = useState('');
  const [codeError, setCodeError] = useState(false);

  const themeObj = THEMES.find((t) => t.id === data.theme) || THEMES[0];
  const embedSongUrl = getEmbedUrl(data.songUrl);
  const daysTogether = data.firstMetDate
    ? Math.max(1, Math.floor((Date.now() - new Date(data.firstMetDate + 'T00:00:00').getTime()) / 86400000))
    : null;
  const isBn = data.lang === 'bn';
  const balloonColors = ['#fb7185', '#fb923c', '#facc15', '#f472b6', '#fda4af'];

  const blowCandles = () => {
    setCandlesBlown(true);
    setMicListening(false);
    playPop(muted);
    confetti({ particleCount: 85, spread: 80, origin: { y: 0.6 } });
  };

  const startMicBlow = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicListening(true);
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const arr = new Uint8Array(analyser.frequencyBinCount);
      const check = () => {
        analyser.getByteFrequencyData(arr);
        const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
        if (avg > 52) {
          stream.getTracks().forEach((t) => t.stop());
          blowCandles();
          return;
        }
        requestAnimationFrame(check);
      };
      check();
    } catch (e) {
      alert('Mic permission denied — tap Blow it out button!');
    }
  };

  const popBalloon = (idx) => {
    const next = [...popped];
    next[idx] = true;
    setPopped(next);
    playPop(muted);
    confetti({ particleCount: 28, spread: 50, origin: { y: 0.5 } });
  };

  const nextPhoto = () => setPhotoIdx((photoIdx + 1) % data.photos.length);
  const prevPhoto = () => setPhotoIdx((photoIdx - 1 + data.photos.length) % data.photos.length);

  const mutedRef = useRef(muted);
  const voicePlayingRef = useRef(voicePlaying);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { voicePlayingRef.current = voicePlaying; }, [voicePlaying]);

  useEffect(() => {
    if (step > 0) {
      startBgmLoop(() => mutedRef.current || voicePlayingRef.current);
    } else {
      stopBgmLoop();
    }
    return () => stopBgmLoop();
  }, [step > 0]);

  useEffect(() => {
    if (step !== 1 || !daysTogether) return;
    let frame = 0;
    const totalFrames = 32;
    const id = setInterval(() => {
      frame += 1;
      setDaysDisplay(Math.round((daysTogether * frame) / totalFrames));
      if (frame >= totalFrames) clearInterval(id);
    }, 24);
    return () => clearInterval(id);
  }, [step, daysTogether]);

  useEffect(() => {
    let cancelled = false;
    const checkPremium = async () => {
      try {
        const premiumStatus = await checkPremiumStatus();
        if (!cancelled) setIsPremium(premiumStatus);
      } catch (e) {
        console.error('Error checking premium status:', e);
        if (!cancelled) setIsPremium(false);
      } finally {
        if (!cancelled) setLoadingPremium(false);
      }
    };
    checkPremium();
    return () => { cancelled = true; };
  }, []);

  const toggleVoice = () => {
    if (!audioRef.current) return;
    if (voicePlaying) {
      audioRef.current.pause();
      setVoicePlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setVoicePlaying(true);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:p-4 bg-gradient-to-br from-[#1f0510] via-[#12030a] to-black overflow-x-hidden">
      <div
        className={`w-full sm:max-w-[410px] min-h-[100dvh] sm:min-h-[745px] sm:rounded-[40px] ${
          step === 2 ? 'bg-[#fdf2f0] text-rose-950' : `bg-gradient-to-b ${themeObj.bg} text-white`
        } shadow-2xl sm:border sm:border-amber-200/20 p-6 flex flex-col justify-between text-center relative overflow-hidden`}
      >
        <AmbientStarlightCanvas lightMode={step === 2} />
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 14 }).map((_, idx) => (
            <div
              key={`fh-${idx}`}
              className="floating-heart"
              style={{
                left: `${(idx * 13 + 5) % 92}%`,
                bottom: `-${15 + (idx % 4) * 14}px`,
                fontSize: `${12 + (idx % 4) * 6}px`,
                color: step === 2 ? 'rgba(225, 29, 72, 0.24)' : 'rgba(253, 164, 175, 0.34)',
                animationDuration: `${7 + (idx % 5) * 2.2}s`,
                animationDelay: `${idx * 0.55}s`,
              }}
            >
              ♥
            </div>
          ))}
        </div>

        {step !== 2 && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 14 }).map((_, idx) => (
              <div
                key={idx}
                className="bokeh-particle"
                style={{
                  width: `${10 + (idx % 4) * 7}px`,
                  height: `${10 + (idx % 4) * 7}px`,
                  left: `${(idx * 17) % 95}%`,
                  bottom: `-${10 + (idx % 3) * 15}px`,
                  animationDuration: `${8 + (idx % 5) * 2}s`,
                  animationDelay: `${idx * 0.6}s`,
                }}
              />
            ))}
          </div>
        )}

        {step > 0 ? (
          <div className="flex items-center justify-between relative z-10">
            <div className="w-7" />
            <div className="flex justify-center gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { if (step > 0 || i === 0) setStep(i); }}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step
                      ? 'w-5 bg-amber-300'
                      : step === 2
                        ? 'w-1.5 bg-rose-300'
                        : 'w-1.5 bg-white/30'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className={`w-7 h-7 rounded-full flex items-center justify-center ${
                step === 2 ? 'bg-rose-200/70 text-rose-900' : 'bg-white/15 text-white'
              }`}
              title="Toggle Sound"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : <div className="h-2" />}

        <div className="flex-1 flex flex-col items-center justify-center py-4 relative z-10">
          {step === 0 && (
            <div className={`fade-slide-up w-full max-w-xs flex flex-col items-center bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-3xl p-5 shadow-2xl ${pinError ? 'pin-shake' : ''}`}>
              <div className="float-slow mb-3">
                <GiftBoxSvg className="w-16 h-16" />
              </div>
              <h2 className="serif-luxury text-2xl font-bold mb-1">
                {isBn ? 'একটি সারপ্রাইজ অপেক্ষা করছে' : 'A surprise is waiting'}
              </h2>
              <p className="text-[11px] text-white/80 mb-4">
                {isBn ? 'তোমার জন্য বানানো গোপন PIN দাও।' : 'Enter the secret PIN made just for you.'}
              </p>
              <div className="flex justify-center gap-3 mb-4">
                {Array.from({ length: Math.max(4, (data.pin || '1234').length) }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                      i < pinInput.length
                        ? 'bg-amber-300 scale-110 shadow-[0_0_10px_rgba(253,224,71,0.8)]'
                        : 'bg-white/20 border border-white/30'
                    }`}
                  />
                ))}
              </div>
              {pinError && (
                <p className="text-[11px] text-rose-200 mb-2">
                  {isBn ? 'ভুল PIN! আবার চেষ্টা করো।' : 'Wrong PIN! Try again.'}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[225px] mb-3">
                {['1','2','3','4','5','6','7','8','9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setPinError(false);
                      const next = (pinInput + d).slice(0, 8);
                      setPinInput(next);
                      if (next === (data.pin || '1234')) {
                        setTimeout(() => { playBirthdayChime(muted); setStep(1); }, 140);
                      }
                    }}
                    className="h-12 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 text-lg font-bold transition"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setPinError(false); setPinInput((p) => p.slice(0, -1)); }}
                  className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-sm font-bold"
                >
                  ⌫
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinError(false);
                    const next = (pinInput + '0').slice(0, 8);
                    setPinInput(next);
                    if (next === (data.pin || '1234')) {
                      setTimeout(() => { playBirthdayChime(muted); setStep(1); }, 140);
                    }
                  }}
                  className="h-12 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 text-lg font-bold transition"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pinInput.trim() === (data.pin || '1234')) {
                      playBirthdayChime(muted);
                      setStep(1);
                    } else {
                      setPinError(true);
                      navigator.vibrate?.(120);
                    }
                  }}
                  className="h-12 rounded-2xl bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm active:scale-95 shadow-lg"
                >
                  ✓
                </button>
              </div>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => { setPinInput(e.target.value); setPinError(false); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (pinInput.trim() === (data.pin || '1234')) { playBirthdayChime(muted); setStep(1); }
                    else { setPinError(true); navigator.vibrate?.(120); }
                  }
                }}
                placeholder={isBn ? 'অথবা টাইপ করো...' : 'Or type PIN...'}
                className="w-full text-center text-xs py-2 px-3 rounded-xl bg-black/30 border border-white/15 text-white/90 focus:outline-none"
              />
            </div>
          )}

          {step === 1 && (
            <div onClick={() => setStep(2)} className="fade-slide-up cursor-pointer py-12">
              {daysTogether && (
                <div className="inline-block mb-2 mr-1 px-3.5 py-1 rounded-full bg-rose-500/35 border border-rose-200/35 text-xs font-bold">
                  💕 {(daysDisplay || daysTogether).toLocaleString()} Days Together
                </div>
              )}
              {data.age && (
                <div className="inline-block mb-3 px-3.5 py-1 rounded-full bg-white/20 border border-white/25 text-xs font-bold uppercase tracking-wider">
                  ✨ Turning {data.age} ✨
                </div>
              )}
              <p className="handwritten text-2xl text-amber-200 mb-2">make a wish...</p>
              <h1 className="serif-luxury text-5xl font-bold leading-tight mb-3 drop-shadow-xl">
                {data.customTitle || 'Happy Birthday'}
              </h1>
              <p className="handwritten text-xl text-white/90 mb-14">{data.customSubtitle || 'to the most special girl ✨'}</p>
              <p className="text-xs text-white/65 animate-pulse">tap anywhere to continue</p>
            </div>
          )}

          {step === 0 && !isPremium && !loadingPremium && (
            <div className="fade-slide-up text-center py-12">
              <h2 className="serif-luxury text-2xl font-bold mb-2">Premium Experience</h2>
              <p className="text-white/60 text-sm mb-4">This birthday surprise is a premium experience.</p>
              <p className="text-amber-300 font-medium">Purchase a premium code for 200tk to unlock the full experience.</p>
              <div className="flex justify-center gap-3">
                <input
                  type="text"
                  placeholder="Enter premium code"
                  value={enteredCode}
                  onChange={(e) => { setEnteredCode(e.target.value); setCodeError(false); }}
                  className="px-4 py-2 rounded-xl bg-black/30 border border-white/15 text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!enteredCode.trim()) return;
                    setCodeError(false);
                    const premiumStatus = await validatePremiumCode(enteredCode);
                    if (premiumStatus) {
                      setIsPremium(true);
                      setLoadingPremium(false);
                      setStep(1);
                    } else {
                      setCodeError(true);
                      setTimeout(() => setCodeError(false), 3000);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-amber-300 text-slate-950 font-bold text-sm"
                >
                  Validate
                </button>
              </div>
              {codeError && (
                <p className="text-red-400 text-sm mt-2">Invalid or expired premium code</p>
              )}
            </div>
          )}

          {step === 0 && isPremium && (
            <div onClick={() => setStep(2)} className="fade-slide-up cursor-pointer py-12">
              {daysTogether && (
                <div className="inline-block mb-2 mr-1 px-3.5 py-1 rounded-full bg-rose-500/35 border border-rose-200/35 text-xs font-bold">
                  💕 {(daysDisplay || daysTogether).toLocaleString()} Days Together
                </div>
              )}
              {data.age && (
                <div className="inline-block mb-3 px-3.5 py-1 rounded-full bg-white/20 border border-white/25 text-xs font-bold uppercase tracking-wider">
                  ✨ Turning {data.age} ✨
                </div>
              )}
              <p className="handwritten text-2xl text-amber-200 mb-2">make a wish...</p>
              <h1 className="serif-luxury text-5xl font-bold leading-tight mb-3 drop-shadow-xl">
                {data.customTitle || 'Happy Birthday'}
              </h1>
              <p className="handwritten text-xl text-white/90 mb-14">{data.customSubtitle || 'to the most special girl ✨'}</p>
              <p className="text-xs text-white/65 animate-pulse">tap anywhere to continue</p>
            </div>
          )}

          {step === 0 && loadingPremium && (
            <div className="fade-slide-up text-center py-12">
              <p className="text-white/60">Loading premium status...</p>
            </div>
          )}

          {step === 0 && isPremium && (
            <div onClick={() => setStep(2)} className="fade-slide-up cursor-pointer py-12">
              {daysTogether && (
                <div className="inline-block mb-2 mr-1 px-3.5 py-1 rounded-full bg-rose-500/35 border border-rose-200/35 text-xs font-bold">
                  💕 {(daysDisplay || daysTogether).toLocaleString()} Days Together
                </div>
              )}
              {data.age && (
                <div className="inline-block mb-3 px-3.5 py-1 rounded-full bg-white/20 border border-white/25 text-xs font-bold uppercase tracking-wider">
                  ✨ Turning {data.age} ✨
                </div>
              )}
              <p className="handwritten text-2xl text-amber-200 mb-2">make a wish...</p>
              <h1 className="serif-luxury text-5xl font-bold leading-tight mb-3 drop-shadow-xl">
                {data.customTitle || 'Happy Birthday'}
              </h1>
              <p className="handwritten text-xl text-white/90 mb-14">{data.customSubtitle || 'to the most special girl ✨'}</p>
              <p className="text-xs text-white/65 animate-pulse">tap anywhere to continue</p>
            </div>
          )}

          {step === 0 && loadingPremium && (
            <div className="fade-slide-up text-center py-12">
              <p className="text-white/60">Loading premium status...</p>
            </div>
          )}

          {step === 2 && (
            <div onClick={() => setStep(3)} className="fade-slide-up cursor-pointer flex flex-col items-center">
              {isPremium || step < 3 ? (
                <HeartTreeCanvas />
              ) : (
                <div className="h-64 bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-2xl p-8 text-center">
                  <div className="text-amber-300 text-4xl mb-2">🎨</div>
                  <p className="text-amber-300">Premium Feature</p>
                  <p className="text-white/60 text-sm">Heart Tree animation is a premium feature. Purchase a 200tk premium code to unlock.</p>
                </div>
              )}
              {isPremium || step < 3 ? (
                <>
                  <p className="handwritten text-lg text-rose-700/80 mt-1">it's officially your day</p>
                  <h2 className="serif-luxury text-3xl font-bold text-rose-600 leading-tight mt-1">
                    {data.customTitle || 'Happy Birthday'},<br />{data.recipient}
                  </h2>
                  <p className="handwritten text-base text-rose-700/80 mt-2">and just like that, it's your day ✨</p>
                  <p className="mt-4 text-[11px] text-rose-500/75 animate-pulse">tap anywhere to continue</p>
                </>
              ) : (
                <p className="text-sm text-amber-300 mt-2">Premium feature: Heart tree animation</p>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="fade-slide-up flex flex-col items-center">
              <p className="handwritten text-xl text-amber-200 mb-1">First things first 🎂</p>
              <h2 className="serif-luxury text-xl font-bold mb-3">
                {!candlesLit
                  ? 'Pop a candle on top 🕯️'
                  : !candlesBlown
                    ? 'Close your eyes & make a wish ✨'
                    : 'Wish made! May it come true 🤍'}
              </h2>
              <LuxuryCakeSvg lit={candlesLit} blown={candlesBlown} cut={cakeCut} />
              {candlesLit && (
                <p className="handwritten text-3xl font-bold text-amber-300 mb-4">
                  Happy Birthday, {data.recipient}!
                </p>
              )}
              {!candlesLit ? (
                <button
                  type="button"
                  onClick={() => setCandlesLit(true)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Light the candles
                </button>
              ) : !candlesBlown ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={blowCandles}
                    className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                  >
                    Blow it out 💨
                  </button>
                  <button
                    type="button"
                    onClick={startMicBlow}
                    className="px-4 py-1.5 rounded-full bg-white/15 text-xs font-medium"
                  >
                    {micListening ? '🌬️ Blow into mic...' : '🎙️ Use Mic to Blow'}
                  </button>
                </div>
              ) : !cakeCut ? (
                <button
                  type="button"
                  onClick={() => {
                    setCakeCut(true);
                    playPop(muted);
                    confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 }, colors: ['#fde047', '#fb7185', '#ffffff'] });
                  }}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-rose-400 via-pink-500 to-amber-400 text-white font-bold text-sm shadow-lg"
                >
                  🔪 Cut the Cake 🍰
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Keep going ✨
                </button>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="fade-slide-up w-full">
              <h2 className="serif-luxury text-2xl font-bold mb-1">Pop the balloons 🎈</h2>
              <p className="text-xs text-white/80 mb-5">Five little balloons, five big reasons you're loved ✨</p>
              <div className="flex justify-center gap-2.5 mb-5 min-h-[82px]">
                {popped.map((isPop, i) =>
                  isPop ? (
                    <div key={i} className="w-12 h-14 flex items-center justify-center text-lg opacity-50">💥</div>
                  ) : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => popBalloon(i)}
                      className="float-slow flex flex-col items-center hover:scale-110 transition"
                      style={{ animationDelay: `${i * 0.25}s` }}
                    >
                      <svg viewBox="0 0 60 88" className="w-12 h-16 drop-shadow-xl">
                        <defs>
                          <radialGradient id={`bg${i}`} cx="32%" cy="28%" r="72%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                            <stop offset="28%" stopColor={balloonColors[i]} />
                            <stop offset="100%" stopColor="#881337" stopOpacity="0.9" />
                          </radialGradient>
                        </defs>
                        <path d="M30 4 C13 4, 5 18, 5 33 C5 48, 18 59, 30 62 C42 59, 55 48, 55 33 C55 18, 47 4, 30 4 Z" fill={`url(#bg${i})`} />
                        <ellipse cx="20" cy="20" rx="5" ry="9" fill="#ffffff" opacity="0.45" transform="rotate(-22 20 20)" />
                        <polygon points="26,62 34,62 30,67" fill={balloonColors[i]} />
                        <path d="M30 67 Q35 74 28 80 Q24 84 31 88" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" fill="none" />
                        <text x="30" y="37" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#4c0519" opacity="0.75">◡‿◡</text>
                      </svg>
                    </button>
                  )
                )}
              </div>
              <div className="space-y-2 text-left mb-4">
                {popped.map((isPop, i) =>
                  isPop ? (
                    <div key={i} className="fade-slide-up rounded-xl bg-white/10 backdrop-blur-md border border-amber-200/20 px-3.5 py-2.5 text-xs">
                      <span className="text-amber-300 font-bold block text-[10px]">REASON NO. {i + 1} 🤍</span>
                      <span className="text-sm font-medium">{data.reasons[i]}</span>
                    </div>
                  ) : null
                )}
              </div>
              {popped.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Keep going
                </button>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="fade-slide-up flex flex-col items-center">
              <h2 className="serif-luxury text-2xl font-bold mb-1">Little moments, big memories 📸</h2>
              <p className="text-xs text-white/80 mb-5">swipe or tap through, one by one ♡</p>
              <div className="relative w-64 h-[300px] flex items-center justify-center mb-3 touch-none select-none">
                {data.photos.length > 1 && (() => {
                  const nextIdx = (photoIdx + 1) % data.photos.length;
                  const nextPhotoObj = data.photos[nextIdx];
                  return (
                    <div
                      style={{ transform: `scale(${0.94 + Math.min(0.06, Math.abs(dragX) / 2200)}) rotate(${4 - Math.min(4, Math.abs(dragX) / 40)}deg)` }}
                      className="absolute bg-[#fffdf9] text-rose-950 p-3 pb-5 rounded-xl shadow-xl w-64 border border-rose-100 opacity-85 pointer-events-none transition-transform duration-150"
                    >
                      <div className="w-16 h-3.5 bg-amber-200/70 mx-auto -mt-5 mb-2 rounded-sm" />
                      {nextPhotoObj?.url ? (
                        <img src={nextPhotoObj.url} alt="Next" className="w-full h-56 object-cover rounded-md" />
                      ) : (
                        <div className="w-full h-56 rounded-md bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-5xl">✨</div>
                      )}
                      <p className="handwritten text-xl font-bold mt-2.5 truncate">{nextPhotoObj?.caption}</p>
                    </div>
                  );
                })()}
                <div
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    setIsDragging(true);
                    dragStartRef.current = e.clientX;
                  }}
                  onPointerMove={(e) => { if (isDragging) setDragX(e.clientX - dragStartRef.current); }}
                  onPointerUp={() => {
                    if (!isDragging) return;
                    setIsDragging(false);
                    if (dragX > 45) { playShutter(muted); prevPhoto(); }
                    else if (dragX < -45 || Math.abs(dragX) < 8) { playShutter(muted); nextPhoto(); }
                    setDragX(0);
                  }}
                  onPointerCancel={() => { setIsDragging(false); setDragX(0); }}
                  style={{
                    transform: `translateX(${dragX}px) rotate(${dragX * 0.07 - 1}deg)`,
                    opacity: Math.max(0.35, 1 - Math.abs(dragX) / 280),
                    transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 220ms ease',
                  }}
                  className="relative z-10 bg-[#fffdf9] text-rose-950 p-3 pb-5 rounded-xl shadow-2xl w-64 cursor-grab active:cursor-grabbing border border-rose-100 touch-none select-none"
                >
                  <div className="w-20 h-4 bg-amber-200/85 mx-auto -mt-5 mb-2 rounded-sm shadow-sm -rotate-2 border border-amber-300/50" />
                  <div className="relative w-full h-56 rounded-md overflow-hidden">
                    {data.photos[photoIdx]?.url ? (
                      <img src={data.photos[photoIdx].url} alt="Memory" className="w-full h-full object-cover pointer-events-none contrast-[1.04] saturate-[1.08]" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-rose-200 to-pink-300 flex items-center justify-center text-5xl">
                        🌸
                      </div>
                    )}
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/25 via-transparent to-amber-50/10" />
                    <span className="absolute bottom-1.5 right-2 text-[9px] font-mono tracking-widest text-amber-200/90 drop-shadow">11•12•26</span>
                  </div>
                  <p className="handwritten text-xl font-bold mt-2.5">{data.photos[photoIdx]?.caption}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 mb-5">
                <button type="button" onClick={prevPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                <div className="flex gap-1.5">
                  {data.photos.map((_, i) => (
                    <span key={i} className={`w-2 h-2 rounded-full ${i === photoIdx ? 'bg-amber-300' : 'bg-white/30'}`} />
                  ))}
                </div>
                <button type="button" onClick={nextPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
              </div>
              {isPremium || step < 6 ? (
                <button
                  type="button"
                  onClick={() => setStep(6)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Keep going
                </button>
              ) : (
                <div className="mt-3 px-7 py-2.5 rounded-full bg-white/10 border border-amber-200/20 text-sm text-amber-300">
                  Premium Feature
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="fade-slide-up w-full">
              <p className="handwritten text-xl text-amber-200">Something just for you to hear...</p>
              <h2 className="serif-luxury text-2xl font-bold mb-5">because some feelings sound better ❤️</h2>
              {data.voiceUrl ? (
                <div className="bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-2xl p-5 mb-6 shadow-xl">
                  <audio ref={audioRef} src={data.voiceUrl} onEnded={() => setVoicePlaying(false)} className="hidden" />
                  <div className="flex items-center justify-between text-xs font-semibold mb-3">
                    <span>🎙️ A voice just for you</span>
                    <Heart className="w-4 h-4 text-rose-300 fill-rose-300" />
                  </div>
                  <div className="flex items-center justify-center gap-1 h-10 mb-4">
                    {Array.from({ length: 24 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`w-1 rounded-full bg-rose-300 transition-all ${voicePlaying ? 'wave-active' : ''}`}
                        style={{
                          height: `${12 + (idx % 5) * 6}px`,
                          animationDelay: `${idx * 0.06}s`,
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className="w-12 h-12 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center mx-auto shadow-lg"
                  >
                    {voicePlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-white/80 mb-6 bg-white/10 border border-white/15 p-4 rounded-2xl">
                  (No voice note uploaded — tap continue for your party surprise!)
                </p>
              )}
              {embedSongUrl && (
                <div className="mb-5 rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                  <iframe
                    src={embedSongUrl}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title="Our Song"
                  />
                </div>
              )}
              {isPremium || step < 7 ? (
                <button
                  type="button"
                  onClick={() => { if (audioRef.current) audioRef.current.pause(); setVoicePlaying(false); setStep(7); }}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Continue
                </button>
              ) : (
                <div className="mt-3 px-7 py-2.5 rounded-full bg-white/10 border border-amber-200/20 text-sm text-amber-300">
                  Premium Feature
                </div>
              )}
            </div>
          )}

          {step === 7 && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              <h2 className="serif-luxury text-2xl font-bold mb-1">A tiny birthday party for you ✨</h2>
              <p className="text-xs text-white/80 mb-4">enjoy</p>
              {data.videoUrl ? (
                <div className="relative rounded-2xl bg-black/65 border-2 border-amber-200/45 p-2.5 mb-5 shadow-2xl w-full max-w-[295px]">
                  <div className="flex justify-between px-2 mb-1.5">
                    {Array.from({ length: 7 }).map((_, bi) => (
                      <span key={bi} className={`w-2.5 h-2.5 rounded-full animate-pulse ${bi % 2 === 0 ? 'bg-amber-300 shadow-[0_0_8px_#fde047]' : 'bg-rose-400 shadow-[0_0_8px_#fb7185]'}`} style={{ animationDelay: `${bi * 0.18}s` }} />
                    ))}
                  </div>
                  <video src={data.videoUrl} controls autoPlay playsInline onPlay={() => { voicePlayingRef.current = true; }} onPause={() => { voicePlayingRef.current = false; }} onEnded={() => { voicePlayingRef.current = false; }} className="w-full rounded-xl max-h-[300px] bg-black" />
                </div>
              ) : (
                <div className="rounded-2xl bg-black/40 border-2 border-amber-200/25 p-2 mb-5 shadow-2xl">
                  <KittenPartyCanvas />
                </div>
              )}
              {isPremium || step < 8 ? (
                <button
                  type="button"
                  onClick={() => setStep(8)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Open Final Gift 🎁
                </button>
              ) : (
                <div className="mt-3 px-7 py-2.5 rounded-full bg-white/10 border border-amber-200/20 text-sm text-amber-300">
                  Premium Feature
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="fade-slide-up flex flex-col items-center">
              <p className="handwritten text-xl text-amber-200 mb-1">First things first 🎂</p>
              <h2 className="serif-luxury text-xl font-bold mb-3">
                {!candlesLit
                  ? 'Pop a candle on top 🕯️'
                  : !candlesBlown
                    ? 'Close your eyes & make a wish ✨'
                    : 'Wish made! May it come true 🤍'}
              </h2>
              <LuxuryCakeSvg lit={candlesLit} blown={candlesBlown} cut={cakeCut} />
              {candlesLit && (
                <p className="handwritten text-3xl font-bold text-amber-300 mb-4">
                  Happy Birthday, {data.recipient}!
                </p>
              )}
              {!candlesLit ? (
                <button
                  type="button"
                  onClick={() => setCandlesLit(true)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Light the candles
                </button>
              ) : !candlesBlown ? (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={blowCandles}
                    className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                  >
                    Blow it out 💨
                  </button>
                  <button
                    type="button"
                    onClick={startMicBlow}
                    className="px-4 py-1.5 rounded-full bg-white/15 text-xs font-medium"
                  >
                    {micListening ? '🌬️ Blow into mic...' : '🎙️ Use Mic to Blow'}
                  </button>
                </div>
              ) : !cakeCut ? (
                <button
                  type="button"
                  onClick={() => {
                    setCakeCut(true);
                    playPop(muted);
                    confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 }, colors: ['#fde047', '#fb7185', '#ffffff'] });
                  }}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-rose-400 via-pink-500 to-amber-400 text-white font-bold text-sm shadow-lg"
                >
                  🔪 Cut the Cake 🍰
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Keep going ✨
                </button>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="fade-slide-up w-full">
              <h2 className="serif-luxury text-2xl font-bold mb-1">Pop the balloons 🎈</h2>
              <p className="text-xs text-white/80 mb-5">Five little balloons, five big reasons you're loved ✨</p>
              <div className="flex justify-center gap-2.5 mb-5 min-h-[82px]">
                {popped.map((isPop, i) =>
                  isPop ? (
                    <div key={i} className="w-12 h-14 flex items-center justify-center text-lg opacity-50">💥</div>
                  ) : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => popBalloon(i)}
                      className="float-slow flex flex-col items-center hover:scale-110 transition"
                      style={{ animationDelay: `${i * 0.25}s` }}
                    >
                      <svg viewBox="0 0 60 88" className="w-12 h-16 drop-shadow-xl">
                        <defs>
                          <radialGradient id={`bg${i}`} cx="32%" cy="28%" r="72%">
                            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                            <stop offset="28%" stopColor={balloonColors[i]} />
                            <stop offset="100%" stopColor="#881337" stopOpacity="0.9" />
                          </radialGradient>
                        </defs>
                        <path d="M30 4 C13 4, 5 18, 5 33 C5 48, 18 59, 30 62 C42 59, 55 48, 55 33 C55 18, 47 4, 30 4 Z" fill={`url(#bg${i})`} />
                        <ellipse cx="20" cy="20" rx="5" ry="9" fill="#ffffff" opacity="0.45" transform="rotate(-22 20 20)" />
                        <polygon points="26,62 34,62 30,67" fill={balloonColors[i]} />
                        <path d="M30 67 Q35 74 28 80 Q24 84 31 88" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" fill="none" />
                        <text x="30" y="37" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#4c0519" opacity="0.75">◡‿◡</text>
                      </svg>
                    </button>
                  )
                )}
              </div>
              <div className="space-y-2 text-left mb-4">
                {popped.map((isPop, i) =>
                  isPop ? (
                    <div key={i} className="fade-slide-up rounded-xl bg-white/10 backdrop-blur-md border border-amber-200/20 px-3.5 py-2.5 text-xs">
                      <span className="text-amber-300 font-bold block text-[10px]">REASON NO. {i + 1} 🤍</span>
                      <span className="text-sm font-medium">{data.reasons[i]}</span>
                    </div>
                  ) : null
                )}
              </div>
              {popped.every(Boolean) && (
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  Keep going
                </button>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="fade-slide-up flex flex-col items-center">
              <h2 className="serif-luxury text-2xl font-bold mb-1">Little moments, big memories 📸</h2>
              <p className="text-xs text-white/80 mb-5">swipe or tap through, one by one ♡</p>
              <div className="relative w-64 h-[300px] flex items-center justify-center mb-3 touch-none select-none">
                {data.photos.length > 1 && (() => {
                  const nextIdx = (photoIdx + 1) % data.photos.length;
                  const nextPhotoObj = data.photos[nextIdx];
                  return (
                    <div
                      style={{ transform: `scale(${0.94 + Math.min(0.06, Math.abs(dragX) / 2200)}) rotate(${4 - Math.min(4, Math.abs(dragX) / 40)}deg)` }}
                      className="absolute bg-[#fffdf9] text-rose-950 p-3 pb-5 rounded-xl shadow-xl w-64 border border-rose-100 opacity-85 pointer-events-none transition-transform duration-150"
                    >
                      <div className="w-16 h-3.5 bg-amber-200/70 mx-auto -mt-5 mb-2 rounded-sm" />
                      {nextPhotoObj?.url ? (
                        <img src={nextPhotoObj.url} alt="Next" className="w-full h-56 object-cover rounded-md" />
                      ) : (
                        <div className="w-full h-56 rounded-md bg-gradient-to-br from-pink-200 to-rose-300 flex items-center justify-center text-5xl">✨</div>
                      )}
                      <p className="handwritten text-xl font-bold mt-2.5 truncate">{nextPhotoObj?.caption}</p>
                    </div>
                  );
                })()}
                <div
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    setIsDragging(true);
                    dragStartRef.current = e.clientX;
                  }}
                  onPointerMove={(e) => { if (isDragging) setDragX(e.clientX - dragStartRef.current); }}
                  onPointerUp={() => {
                    if (!isDragging) return;
                    setIsDragging(false);
                    if (dragX > 45) { playShutter(muted); prevPhoto(); }
                    else if (dragX < -45 || Math.abs(dragX) < 8) { playShutter(muted); nextPhoto(); }
                    setDragX(0);
                  }}
                  onPointerCancel={() => { setIsDragging(false); setDragX(0); }}
                  style={{
                    transform: `translateX(${dragX}px) rotate(${dragX * 0.07 - 1}deg)`,
                    opacity: Math.max(0.35, 1 - Math.abs(dragX) / 280),
                    transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 220ms ease',
                  }}
                  className="relative z-10 bg-[#fffdf9] text-rose-950 p-3 pb-5 rounded-xl shadow-2xl w-64 cursor-grab active:cursor-grabbing border border-rose-100 touch-none select-none"
                >
                  <div className="w-20 h-4 bg-amber-200/85 mx-auto -mt-5 mb-2 rounded-sm shadow-sm -rotate-2 border border-amber-300/50" />
                  <div className="relative w-full h-56 rounded-md overflow-hidden">
                    {data.photos[photoIdx]?.url ? (
                      <img src={data.photos[photoIdx].url} alt="Memory" className="w-full h-full object-cover pointer-events-none contrast-[1.04] saturate-[1.08]" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-rose-200 to-pink-300 flex items-center justify-center text-5xl">
                        🌸
                      </div>
                    )}
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/25 via-transparent to-amber-50/10" />
                    <span className="absolute bottom-1.5 right-2 text-[9px] font-mono tracking-widest text-amber-200/90 drop-shadow">11•12•26</span>
                  </div>
                  <p className="handwritten text-xl font-bold mt-2.5">{data.photos[photoIdx]?.caption}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 mb-5">
                <button type="button" onClick={prevPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                <div className="flex gap-1.5">
                  {data.photos.map((_, i) => (
                    <span key={i} className={`w-2 h-2 rounded-full ${i === photoIdx ? 'bg-amber-300' : 'bg-white/30'}`} />
                  ))}
                </div>
                <button type="button" onClick={nextPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
              </div>
              <button
                type="button"
                onClick={() => setStep(6)}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                Keep going
              </button>
            </div>
          )}

          {step === 6 && (
            <div className="fade-slide-up w-full">
              <p className="handwritten text-xl text-amber-200">Something just for you to hear...</p>
              <h2 className="serif-luxury text-2xl font-bold mb-5">because some feelings sound better ❤️</h2>
              {data.voiceUrl ? (
                <div className="bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-2xl p-5 mb-6 shadow-xl">
                  <audio ref={audioRef} src={data.voiceUrl} onEnded={() => setVoicePlaying(false)} className="hidden" />
                  <div className="flex items-center justify-between text-xs font-semibold mb-3">
                    <span>🎙️ A voice just for you</span>
                    <Heart className="w-4 h-4 text-rose-300 fill-rose-300" />
                  </div>
                  <div className="flex items-center justify-center gap-1 h-10 mb-4">
                    {Array.from({ length: 24 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`w-1 rounded-full bg-rose-300 transition-all ${voicePlaying ? 'wave-active' : ''}`}
                        style={{
                          height: `${12 + (idx % 5) * 6}px`,
                          animationDelay: `${idx * 0.06}s`,
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className="w-12 h-12 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center mx-auto shadow-lg"
                  >
                    {voicePlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-white/80 mb-6 bg-white/10 border border-white/15 p-4 rounded-2xl">
                  (No voice note uploaded — tap continue for your party surprise!)
                </p>
              )}
              {embedSongUrl && (
                <div className="mb-5 rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                  <iframe
                    src={embedSongUrl}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title="Our Song"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => { if (audioRef.current) audioRef.current.pause(); setVoicePlaying(false); setStep(7); }}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                Continue
              </button>
            </div>
          )}

          {step === 7 && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              <h2 className="serif-luxury text-2xl font-bold mb-1">A tiny birthday party for you ✨</h2>
              <p className="text-xs text-white/80 mb-4">enjoy</p>
              {data.videoUrl ? (
                <div className="relative rounded-2xl bg-black/65 border-2 border-amber-200/45 p-2.5 mb-5 shadow-2xl w-full max-w-[295px]">
                  <div className="flex justify-between px-2 mb-1.5">
                    {Array.from({ length: 7 }).map((_, bi) => (
                      <span key={bi} className={`w-2.5 h-2.5 rounded-full animate-pulse ${bi % 2 === 0 ? 'bg-amber-300 shadow-[0_0_8px_#fde047]' : 'bg-rose-400 shadow-[0_0_8px_#fb7185]'}`} style={{ animationDelay: `${bi * 0.18}s` }} />
                    ))}
                  </div>
                  <video src={data.videoUrl} controls autoPlay playsInline onPlay={() => { voicePlayingRef.current = true; }} onPause={() => { voicePlayingRef.current = false; }} onEnded={() => { voicePlayingRef.current = false; }} className="w-full rounded-xl max-h-[300px] bg-black" />
                </div>
              ) : (
                <div className="rounded-2xl bg-black/40 border-2 border-amber-200/25 p-2 mb-5 shadow-2xl">
                  <KittenPartyCanvas />
                </div>
              )}
              <button
                type="button"
                onClick={() => setStep(8)}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                Open Final Gift 🎁
              </button>
            </div>
          )}

          {step === 8 && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              {!giftOpened ? (
                <div className="flex flex-col items-center">
                  <p className="text-xs uppercase tracking-[0.2em] text-amber-200 font-bold mb-1">Happy Birthday</p>
                  <h2 className="serif-luxury text-4xl font-bold mb-3">{data.recipient}!</h2>
                  <p className="handwritten text-xl text-white/90 mb-8 max-w-xs">
                    Happy birthday to you, {data.recipient}! 🎂 Here, this is your gift. 🎁
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (giftOpening) return;
                      setGiftOpening(true);
                      playPop(muted);
                      confetti({ particleCount: 110, spread: 100, origin: { y: 0.55 }, colors: ['#fbbf24', '#fb7185', '#ffffff', '#f43f5e'] });
                      setTimeout(() => confetti({ particleCount: 70, angle: 60, spread: 65, origin: { x: 0.1, y: 0.6 }, colors: ['#fde047', '#fb7185'] }), 260);
                      setTimeout(() => confetti({ particleCount: 70, angle: 120, spread: 65, origin: { x: 0.9, y: 0.6 }, colors: ['#fde047', '#fb7185'] }), 420);
                      setTimeout(() => { setGiftOpening(false); setGiftOpened(true); }, 550);
                    }}
                    className={`${giftOpening ? 'lid-lift' : 'float-slow'} mb-5`}
                  >
                    <GiftBoxSvg className="w-32 h-32" />
                  </button>
                  <p className="text-xs text-white/85">Tap the gift to open it 💌</p>
                  <p className="handwritten text-base text-white/70 mt-1">— with love, {data.sender}</p>
                </div>
              ) : (
                <div className="w-full">
                  <div className="relative rounded-2xl lined-paper p-5 pt-7 text-left max-h-[385px] overflow-y-auto border-4 border-rose-200/90 shadow-2xl mb-4">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 to-rose-800 border-2 border-amber-300/70 shadow-lg flex items-center justify-center text-white text-xs mx-auto -mt-3 mb-2">❤️</div>
                    <p className="text-center font-bold text-rose-600 text-xs mb-2 tracking-wide">♡ for {data.recipient} ♡</p>
                    <div className="handwritten text-lg leading-7 whitespace-pre-line">
                      Dear {data.recipient},{'\n\n'}
                      {data.letter}
                      {'\n\n'}— {data.sender}
                    </div>
                  </div>
                  {data.scratchText && <ScratchOffGift text={data.scratchText} />}
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" onClick={() => setStep(1)} className="px-4 py-2 rounded-full bg-white/15 text-xs font-semibold">
                      ↺ Watch again
                    </button>
                    <button type="button" onClick={() => setTyOpen(true)} className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 text-xs font-bold">
                      ❤️ Send Thank You
                    </button>
                    {!isRecipient && onCreateOwn && (
                      <button type="button" onClick={onCreateOwn} className="px-4 py-2 rounded-full bg-white/15 text-xs font-semibold">
                        ✨ Create Yours
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className={`text-[11px] relative z-10 ${step === 2 ? 'text-rose-400' : 'text-white/45'}`}>
          Made with ❤️ for {data.recipient}
        </p>

        {tyOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-rose-950 border border-amber-200/25 rounded-3xl p-6 w-full max-w-xs text-center text-white shadow-2xl">
              <h3 className="serif-luxury text-xl font-bold mb-1">Send a Thank You ❤️</h3>
              <p className="text-xs text-white/75 mb-4">Copy a sweet reply for {data.sender}</p>
              <div className="flex justify-center gap-2 mb-3">
                {['🥰', '😭', '❤️', '🥳'].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setTyEmoji(em)}
                    className={`text-2xl p-2 rounded-xl ${tyEmoji === em ? 'bg-white/20 ring-2 ring-amber-400' : 'bg-white/10'}`}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={tyMsg}
                onChange={(e) => setTyMsg(e.target.value)}
                placeholder="Write a sweet reply..."
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white mb-4"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setTyOpen(false)} className="flex-1 py-2 rounded-xl bg-white/15 text-xs font-semibold">
                  Close
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${tyEmoji} "${tyMsg || 'Thank you so much for this lovely surprise!'}" — ${data.recipient}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold text-center"
                >
                  WhatsApp 💬
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const txt = `${tyEmoji} "${tyMsg || 'Thank you so much for this lovely surprise!'}" — ${data.recipient}`;
                    navigator.clipboard?.writeText(txt);
                    setTyOpen(false);
                    confetti({ particleCount: 50, spread: 70 });
                  }}
                  className="flex-1 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  Copy 💌
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}