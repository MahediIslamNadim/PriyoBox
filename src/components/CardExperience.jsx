import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lock,
  Mail,
  MailOpen,
  Music,
  X,
  Check,
  Flag,
  Mic,
  RotateCcw,
  ArrowRight,
  Download,
} from 'lucide-react';
import { THEMES } from '../data/templates';
import { submitBoxReaction, submitPageReport } from '../lib/supabase';
import { BRAND } from '../config/brand';
import { startBgmLoop, stopBgmLoop, playUnlockChime, playPop, playShutter } from '../lib/melodies';
import { downloadKeepsakeStoryPoster } from '../lib/keepsakePoster';
import {
  EidLanternCenterpiece,
  BoishakhAlponaCenterpiece,
  GraduationCapCenterpiece,
  SorryMendCenterpiece,
  MemoryTimelineCenterpiece,
  WeddingRsvpCenterpiece,
  RingProposalCenterpiece,
  BabyAnnouncementCenterpiece,
  GiftVoucherCenterpiece,
  PostcardDistanceCenterpiece,
  AqiqahNamingCenterpiece,
  CassetteMixtapeCenterpiece,
} from './OccasionCenterpieces';
import {
  OrnamentalFrame,
  AmbientAtmosphereCanvas,
  SealedLinenEnvelope,
  MonogramCrest,
  PAPER_FINISHES,
  getFontPairing,
} from './TemplateAtmosphere';

function LuxuryCakeSvg({ lit, blown, cut }) {
  return (
    <svg viewBox="0 0 300 255" className="w-68 h-auto mb-3 drop-shadow-2xl max-w-[270px]">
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
      </defs>

      {lit && !blown && <ellipse cx="150" cy="60" rx="115" ry="70" fill="url(#candleAura)" />}
      <ellipse cx="150" cy="242" rx="115" ry="12" fill="#000000" opacity="0.45" />
      <ellipse cx="150" cy="238" rx="58" ry="8" fill="url(#standGold)" />
      <path d="M134 214 Q138 228 124 236 L176 236 Q162 228 166 214 Z" fill="url(#standGold)" />
      <ellipse cx="150" cy="212" rx="126" ry="15" fill="url(#porcelainPlate)" />
      <path d="M56 146 L56 196 A94 12 0 0 0 244 196 L244 146 Z" fill="url(#spongeBot)" />
      <path d="M56 168 A94 11 0 0 0 244 168 L244 176 A94 11 0 0 1 56 176 Z" fill="#be123c" opacity="0.85" />
      <path d="M56 163 A94 11 0 0 0 244 163 L244 168 A94 11 0 0 1 56 168 Z" fill="#fffbeb" opacity="0.95" />
      <ellipse cx="150" cy="146" rx="94" ry="12" fill="#fff5eb" />
      <path d="M84 92 L84 140 A66 9 0 0 0 216 140 L216 92 Z" fill="url(#spongeTop)" />
      <ellipse cx="150" cy="92" rx="66" ry="9" fill="#3a160c" />
      <path d="M84 92 A66 9 0 0 0 216 92 L216 106 Q210 124 204 108 Q197 129 190 109 Q181 122 174 107 Q165 134 157 108 Q148 125 140 109 Q130 132 122 108 Q113 121 106 107 Q97 127 91 106 Q86 116 84 104 Z" fill="url(#ganache)" />

      <g transform="translate(106,86)">
        <path d="M-8 -4 C-9 5, -3 11, 0 12 C3 11, 9 5, 8 -4 C5 -7, -5 -7, -8 -4 Z" fill="url(#berryGrad)" />
        <path d="M-6 -5 L0 -2 L6 -5 L3 -8 L0 -6 L-3 -8 Z" fill="#15803d" />
      </g>
      <g transform="translate(194,86)">
        <path d="M-8 -4 C-9 5, -3 11, 0 12 C3 11, 9 5, 8 -4 C5 -7, -5 -7, -8 -4 Z" fill="url(#berryGrad)" />
        <path d="M-6 -5 L0 -2 L6 -5 L3 -8 L0 -6 L-3 -8 Z" fill="#15803d" />
      </g>
      <circle cx="130" cy="89" r="5.5" fill="url(#truffleGold)" />
      <circle cx="170" cy="89" r="5.5" fill="url(#truffleGold)" />
      {cut && <path d="M150 92 L205 198 L244 180 L216 140 Z" fill="#2e0f07" opacity="0.42" />}

      <rect x="116" y="54" width="7" height="36" rx="3" fill="#fda4af" />
      <line x1="119.5" y1="54" x2="119.5" y2="49" stroke="#334155" strokeWidth="1.4" />
      <rect x="146.5" y="47" width="7" height="43" rx="3" fill="#fde047" />
      <line x1="150" y1="47" x2="150" y2="42" stroke="#334155" strokeWidth="1.4" />
      <rect x="177" y="54" width="7" height="36" rx="3" fill="#93c5fd" />
      <line x1="180.5" y1="54" x2="180.5" y2="49" stroke="#334155" strokeWidth="1.4" />

      {lit && !blown && (
        <>
          <g className="flame">
            <path d="M119.5 49 C113 38, 119.5 26, 119.5 26 C119.5 26, 126 38, 119.5 49 Z" fill="#f97316" />
            <path d="M119.5 47 C115.5 39, 119.5 31, 119.5 31 C119.5 31, 123.5 39, 119.5 47 Z" fill="#fde047" />
          </g>
          <g className="flame">
            <path d="M150 42 C143 30, 150 17, 150 17 C150 17, 157 30, 150 42 Z" fill="#f97316" />
            <path d="M150 40 C145.5 31, 150 22, 150 22 C150 22, 154.5 31, 150 40 Z" fill="#fde047" />
          </g>
          <g className="flame">
            <path d="M180.5 49 C174 38, 180.5 26, 180.5 26 C180.5 26, 187 38, 180.5 49 Z" fill="#f97316" />
            <path d="M180.5 47 C176.5 39, 180.5 31, 180.5 31 C180.5 31, 184.5 39, 180.5 47 Z" fill="#fde047" />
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

    const hearts = Array.from({ length: 320 }, () => {
      const t = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.56);
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return {
        x: 160 + hx * 6.5 * r,
        y: 122 + hy * 6.1 * r,
        size: 3.5 + Math.random() * 5.2,
        rot: (Math.random() - 0.5) * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        appearAt: 0.34 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
      };
    });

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

      ctx.fillStyle = 'rgba(190, 18, 60, 0.1)';
      ctx.beginPath();
      ctx.ellipse(160, 288, 92, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      const trunkP = Math.min(1, progress / 0.42);
      const grad = ctx.createLinearGradient(148, 290, 172, 150);
      grad.addColorStop(0, '#451a14');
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
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(159, 205);
        ctx.quadraticCurveTo(132, 180, 159 - 50 * brP, 140 - 12 * brP);
        ctx.moveTo(161, 195);
        ctx.quadraticCurveTo(188, 172, 161 + 52 * brP, 136 - 12 * brP);
        ctx.stroke();
      }

      hearts.forEach((h) => {
        if (progress >= h.appearAt) {
          const scale = Math.min(1, (progress - h.appearAt) / 0.12);
          const pulse = progress >= 1 ? 1 + Math.sin(tTime * 1.5 + h.phase) * 0.04 : 1;
          drawMiniHeart(h.x, h.y, h.size * scale * pulse, h.color, h.rot);
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    tick();
    return () => rafId && cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} width={320} height={300} className="max-w-full h-auto" />;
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
  } catch {
    // ignore invalid url
  }
  return '';
}

function ScratchOffGift({ text, isBn = false }) {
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
    const isSalami = /সালামি|salami|৳/i.test(text || '');
    const promptText = isSalami
      ? isBn
        ? 'আঙুল দিয়ে ঘষে সালামি দেখো'
        : 'Scratch to reveal your Salami'
      : isBn
        ? 'আঙুল দিয়ে ঘষে সারপ্রাইজ দেখো'
        : 'Scratch here to reveal';
    ctx.fillText(promptText, 140, 50);
  }, [text, isBn]);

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

function parseUnlockMs(unlockAt) {
  if (!unlockAt || typeof unlockAt !== 'string') return null;
  const ms = new Date(unlockAt).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function formatCountdownParts(diffMs) {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export default function CardExperience({
  data: initialCardData,
  lockedMeta = null,
  onUnlockWithPin = null,
  pageSlug = '',
  isRecipient = false,
  onCreateOwn,
  onExitPreview,
  previewReturnLabel = 'Back to Templates',
}) {
  const [unlockedData, setUnlockedData] = useState(initialCardData || null);
  const [unlockingPin, setUnlockingPin] = useState(false);

  useEffect(() => {
    setUnlockedData(initialCardData || null);
  }, [initialCardData]);

  const isServerLocked = Boolean(!unlockedData && lockedMeta && onUnlockWithPin);
  const data = unlockedData || {
    recipient: lockedMeta?.recipient || 'Someone Special',
    sender: '',
    theme: lockedMeta?.theme || 'crimson',
    lang: lockedMeta?.lang || 'en',
    frameStyle: lockedMeta?.frameStyle || 'editorial_linen',
    atmosphere: lockedMeta?.atmosphere || 'gold_dust',
    crestStyle: lockedMeta?.crestStyle || 'wax_stamp',
    waxSeal: lockedMeta?.waxSeal || '',
    unlockAt: lockedMeta?.unlockAt || '',
    hideWatermark: Boolean(lockedMeta?.hideWatermark),
    pin: '',
    photos: [],
    reasons: [],
    envelopes: [],
  };

  const expectedPinLength = isServerLocked
    ? Math.max(4, Number(lockedMeta?.pinLength || 4))
    : Math.max(4, (data.pin || '1234').length);

  const [stepIdx, setStepIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [candlesLit, setCandlesLit] = useState(false);
  const [candlesBlown, setCandlesBlown] = useState(false);
  const [cakeCut, setCakeCut] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [popped, setPopped] = useState([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef(0);

  const [voicePlaying, setVoicePlaying] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const audioRef = useRef(null);
  const bgmAudioRef = useRef(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [giftOpening, setGiftOpening] = useState(false);
  const [skipInkReveal, setSkipInkReveal] = useState(false);
  const [exportingPoster, setExportingPoster] = useState(false);
  const [daysDisplay, setDaysDisplay] = useState(0);
  const [tyOpen, setTyOpen] = useState(false);
  const [tyEmoji, setTyEmoji] = useState('🥰');
  const [tyMsg, setTyMsg] = useState('');
  const [tySaving, setTySaving] = useState(false);
  const [tySaved, setTySaved] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('harassment');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportDone, setReportDone] = useState(false);

  const unlockMs = parseUnlockMs(data.unlockAt);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [creatorBypassLock, setCreatorBypassLock] = useState(false);
  const wasLockedRef = useRef(Boolean(unlockMs && unlockMs > Date.now()));

  const envelopes = Array.isArray(data.envelopes)
    ? data.envelopes.filter((env) => env && (env.title?.trim() || env.message?.trim()))
    : [];
  const [activeEnvelopeIdx, setActiveEnvelopeIdx] = useState(null);
  const [openedEnvelopes, setOpenedEnvelopes] = useState({});

  const isScheduledLocked = Boolean(unlockMs && unlockMs > nowMs && !(creatorBypassLock && !isRecipient));
  const hasCustomBgm = Boolean(data.bgmUrl && String(data.bgmUrl).trim());
  const hideWatermark = Boolean(data.hideWatermark);
  const isBn = data.lang === 'bn';
  const headingFont = isBn ? 'font-bn-serif' : 'serif-luxury';
  const bodyFont = isBn ? 'font-bn-sans' : '';
  const centerpiece = data.centerpiece || 'cake';
  const melodyPreset = data.melody || 'birthday';
  const photoLayout = data.photoLayout || 'polaroid';
  const frameStyle = data.frameStyle || 'editorial_linen';
  const atmosphere = data.atmosphere || 'gold_dust';
  const paperFinish = PAPER_FINISHES.find((p) => p.id === data.paperStyle) || PAPER_FINISHES[0];
  const fontPair = getFontPairing(data.fontPairing, data.lang);
  const crestStyle = data.crestStyle || 'wax_stamp';
  const envelopeLiner = data.envelopeLiner || 'minimal_stripe';
  const foilTitle = Boolean(data.foilTitle);
  const inkReveal = Boolean(data.inkReveal) && !skipInkReveal;
  const coverTitleClass = isBn ? 'font-bn-serif' : fontPair.titleClass;
  const letterBodyClass = isBn
    ? 'font-bn-serif text-base leading-8'
    : fontPair.id === 'modern_editorial'
      ? 'text-sm leading-7 tracking-wide'
      : fontPair.id === 'heritage_serif'
        ? 'serif-luxury text-[15px] leading-7'
        : 'handwritten text-lg leading-7';
  const letterParagraphs = [
    isBn ? `প্রিয় ${data.recipient},` : `Dear ${data.recipient},`,
    ...String(data.letter || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
    `— ${data.sender}`,
  ];
  const waxSealText =
    (data.waxSeal && String(data.waxSeal).trim()) ||
    `${(data.sender || 'P').trim().charAt(0).toUpperCase()}&${(data.recipient || 'B').trim().charAt(0).toUpperCase()}`;

  const nonEmptyReasons = useMemo(
    () => (Array.isArray(data.reasons) ? data.reasons.map((r) => String(r || '').trim()).filter(Boolean) : []),
    [data.reasons]
  );

  useEffect(() => {
    setPopped(Array(nonEmptyReasons.length).fill(false));
  }, [nonEmptyReasons.length]);

  const photos = Array.isArray(data.photos) && data.photos.length > 0 ? data.photos : [{ caption: 'Memory', url: '' }];
  const themeObj = THEMES.find((t) => t.id === data.theme) || THEMES[0];
  const embedSongUrl = getEmbedUrl(data.songUrl);

  // Modular Step Sequence with Smart Auto-Skip for empty Voice/Video/Reasons
  const stepSequence = useMemo(() => {
    const sec = data.sections || {};
    const list = ['pin', 'cover'];
    if (sec.showEmblem !== false) list.push('emblem');
    if (sec.showCenterpiece !== false) list.push('centerpiece');
    if (sec.showReasons !== false && nonEmptyReasons.length > 0) list.push('reasons');
    if (sec.showPhotos !== false && photos.length > 0) list.push('photos');
    // Smart Auto-Skip: show audio step only if voice note or Spotify/YouTube link exists
    if (data.voiceUrl || embedSongUrl) list.push('voice');
    // Smart Auto-Skip: show video step only if a video was uploaded
    if (data.videoUrl) list.push('video');
    list.push('final');
    return list;
  }, [data.sections, nonEmptyReasons.length, photos.length, data.voiceUrl, embedSongUrl, data.videoUrl]);

  const currentStep = stepSequence[stepIdx] || 'pin';
  const isLightStep = currentStep === 'emblem';

  const goNextStep = () => setStepIdx((i) => Math.min(stepSequence.length - 1, i + 1));

  const daysTogether = data.firstMetDate
    ? Math.max(1, Math.floor((Date.now() - new Date(data.firstMetDate + 'T00:00:00').getTime()) / 86400000))
    : null;
  const balloonColors = ['#fb7185', '#fb923c', '#facc15', '#f472b6', '#fda4af'];

  useEffect(() => {
    if (!unlockMs || unlockMs <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= unlockMs) {
        clearInterval(timer);
        if (wasLockedRef.current) {
          wasLockedRef.current = false;
          confetti({ particleCount: 90, spread: 85, origin: { y: 0.6 } });
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [unlockMs]);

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
    } catch {
      alert('Mic permission denied. Tap Blow out candles instead.');
    }
  };

  const popBalloon = (idx) => {
    const next = [...popped];
    next[idx] = true;
    setPopped(next);
    playPop(muted);
    confetti({ particleCount: 28, spread: 50, origin: { y: 0.5 } });
  };

  const nextPhoto = () => setPhotoIdx((photoIdx + 1) % photos.length);
  const prevPhoto = () => setPhotoIdx((photoIdx - 1 + photos.length) % photos.length);

  const mutedRef = useRef(muted);
  const voicePlayingRef = useRef(voicePlaying);
  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { voicePlayingRef.current = voicePlaying || videoPlaying; }, [voicePlaying, videoPlaying]);

  useEffect(() => {
    if (hasCustomBgm) {
      stopBgmLoop();
      const bgmEl = bgmAudioRef.current;
      if (!bgmEl) return;
      bgmEl.muted = muted;
      bgmEl.volume = 0.45;
      if (stepIdx > 0 && !muted && !voicePlaying && !videoPlaying) {
        bgmEl.play().catch(() => {});
      } else {
        bgmEl.pause();
      }
      return;
    }

    if (stepIdx > 0) {
      startBgmLoop(() => mutedRef.current || voicePlayingRef.current, melodyPreset);
    } else {
      stopBgmLoop();
    }
    return () => stopBgmLoop();
  }, [hasCustomBgm, stepIdx > 0, muted, voicePlaying, videoPlaying, melodyPreset]);

  useEffect(() => {
    const bgmEl = bgmAudioRef.current;
    return () => {
      stopBgmLoop();
      if (bgmEl) bgmEl.pause();
    };
  }, []);

  useEffect(() => {
    if (currentStep !== 'cover' || !daysTogether) return;
    let frame = 0;
    const totalFrames = 30;
    const id = setInterval(() => {
      frame += 1;
      setDaysDisplay(Math.round((daysTogether * frame) / totalFrames));
      if (frame >= totalFrames) clearInterval(id);
    }, 24);
    return () => clearInterval(id);
  }, [currentStep, daysTogether]);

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

  const persistReaction = async () => {
    if (!pageSlug || tySaved || tySaving) return;
    setTySaving(true);
    try {
      const msgText = tyMsg.trim() || 'Thank you so much for this card!';
      const { error } = await submitBoxReaction(pageSlug, tyEmoji, msgText);
      if (!error) setTySaved(true);
    } finally {
      setTySaving(false);
    }
  };

  const handleViralCreateOwn = () => {
    if (onCreateOwn) {
      onCreateOwn();
    } else {
      window.location.href = window.location.origin;
    }
  };

  const unlockStep0 = (loadedCard = null) => {
    const targetBgm = loadedCard?.bgmUrl || data.bgmUrl;
    const targetMelody = loadedCard?.melody || melodyPreset;
    if (targetBgm && bgmAudioRef.current && !muted) {
      bgmAudioRef.current.volume = 0.45;
      bgmAudioRef.current.play().catch(() => {});
    } else if (!targetBgm) {
      playUnlockChime(muted, targetMelody);
    }
    setStepIdx(1);
  };

  const verifyPinAndUnlock = async (candidatePin) => {
    const trimmed = String(candidatePin || '').trim();
    if (!trimmed || unlockingPin) return;

    if (isServerLocked && onUnlockWithPin) {
      setUnlockingPin(true);
      setPinError(false);
      try {
        const res = await onUnlockWithPin(trimmed);
        if (res?.ok && res.data) {
          setUnlockedData(res.data);
          unlockStep0(res.data);
        } else {
          setPinError(true);
          setPinInput('');
          navigator.vibrate?.(120);
        }
      } catch {
        setPinError(true);
        navigator.vibrate?.(120);
      } finally {
        setUnlockingPin(false);
      }
      return;
    }

    if (trimmed === (data.pin || '1234')) {
      unlockStep0();
    } else {
      setPinError(true);
      navigator.vibrate?.(120);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!pageSlug || reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await submitPageReport(pageSlug, reportReason, reportDetails);
      setReportDone(true);
      setReportDetails('');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleExportStoryPoster = async () => {
    if (exportingPoster) return;
    setExportingPoster(true);
    try {
      await downloadKeepsakeStoryPoster(data);
    } finally {
      setExportingPoster(false);
    }
  };

  if (isScheduledLocked) {
    const parts = formatCountdownParts(unlockMs - nowMs);
    const unlockDateLabel = new Date(unlockMs).toLocaleString(isBn ? 'bn-BD' : undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center sm:p-4 bg-[#12080d] overflow-x-hidden">
        <div
          className={`w-full sm:max-w-[410px] min-h-[100dvh] sm:min-h-[745px] sm:rounded-[36px] bg-gradient-to-b ${themeObj.bg} text-white shadow-2xl sm:border sm:border-amber-200/20 p-6 flex flex-col justify-between text-center relative overflow-hidden ${bodyFont}`}
        >
          <AmbientAtmosphereCanvas atmosphere={atmosphere} lightMode={false} />
          <OrnamentalFrame style={frameStyle} lightMode={false} />
          <div className="relative z-10 flex items-center justify-start min-h-[28px]">
            {!isRecipient && onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-3 py-1 rounded-full bg-black/35 hover:bg-black/55 border border-white/20 text-[11px] font-semibold text-white/90 inline-flex items-center gap-1 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {previewReturnLabel}
              </button>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center relative z-10">
            <div className="fade-slide-up w-full max-w-xs bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-3xl p-6 shadow-2xl flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center mb-4">
                <Lock className="w-6 h-6 text-amber-300" />
              </div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
                {isBn ? 'শিডিউলড সারপ্রাইজ' : 'Scheduled Card'}
              </p>
              <h1 className={`${headingFont} text-2xl font-bold mb-1`}>
                {isBn ? `${data.recipient}-এর জন্য অপেক্ষা...` : `Sealed for ${data.recipient}`}
              </h1>
              <p className="text-xs text-white/75 mb-5 leading-relaxed">
                {isBn
                  ? 'সঠিক সময় হলেই এই কার্ডটি আপনা-আপনি খুলে যাবে।'
                  : 'This card will unlock automatically when the countdown reaches zero.'}
              </p>

              <div className="grid grid-cols-4 gap-2 w-full mb-5">
                {[
                  { label: isBn ? 'দিন' : 'Days', val: parts.days },
                  { label: isBn ? 'ঘণ্টা' : 'Hours', val: parts.hours },
                  { label: isBn ? 'মিনিট' : 'Min', val: parts.minutes },
                  { label: isBn ? 'সেকেন্ড' : 'Sec', val: parts.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl bg-black/35 border border-amber-200/20 py-2.5 px-1 flex flex-col items-center"
                  >
                    <span className="font-mono text-2xl font-bold text-amber-300 leading-none">
                      {unit.val}
                    </span>
                    <span className="text-[10px] text-white/65 mt-1">{unit.label}</span>
                  </div>
                ))}
              </div>

              <div className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-[11px] text-white/85">
                {isBn ? 'আনলক সময়:' : 'Unlocks'} <span className="font-semibold text-amber-200">{unlockDateLabel}</span>
              </div>

              {!isRecipient && (
                <button
                  type="button"
                  onClick={() => setCreatorBypassLock(true)}
                  className="mt-4 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white/90 transition"
                >
                  Preview Now (Creator Only)
                </button>
              )}
            </div>
          </div>

          {!hideWatermark ? (
            <p className="text-[11px] relative z-10 text-white/45">{BRAND.name}</p>
          ) : (
            <div className="h-4" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:p-4 bg-[#12080d] overflow-x-hidden">
      {hasCustomBgm && (
        <audio ref={bgmAudioRef} src={data.bgmUrl} loop playsInline preload="auto" className="hidden" />
      )}
      <div
        className={`w-full sm:max-w-[410px] min-h-[100dvh] sm:min-h-[745px] sm:rounded-[36px] ${
          isLightStep ? 'bg-[#FAF7F2] text-rose-950' : `bg-gradient-to-b ${themeObj.bg} text-white`
        } shadow-2xl sm:border sm:border-amber-200/20 p-6 flex flex-col justify-between text-center relative overflow-hidden ${bodyFont}`}
      >
        <AmbientAtmosphereCanvas atmosphere={atmosphere} lightMode={isLightStep} />
        <OrnamentalFrame style={frameStyle} lightMode={isLightStep} />

        {/* Dynamic Top Progress Bar & Audio Control */}
        {stepIdx > 0 ? (
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center justify-start gap-1.5 min-w-[28px]">
              {!isRecipient && onExitPreview && (
                <button
                  type="button"
                  onClick={onExitPreview}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-0.5 transition ${
                    isLightStep
                      ? 'bg-rose-200/80 hover:bg-rose-200 text-rose-950'
                      : 'bg-black/35 hover:bg-black/55 border border-white/15 text-white/90'
                  }`}
                  title={previewReturnLabel}
                >
                  <ChevronLeft className="w-3 h-3" /> Back
                </button>
              )}
              {hasCustomBgm && !muted && (
                <span
                  title="Custom BGM Playing"
                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    isLightStep ? 'bg-rose-200/70 text-rose-900' : 'bg-white/15 text-amber-300'
                  }`}
                >
                  <Music className="w-3 h-3 animate-pulse" />
                </span>
              )}
            </div>
            <div className="flex justify-center gap-1.5">
              {stepSequence.map((sId, idx) => (
                <button
                  key={sId}
                  type="button"
                  onClick={() => { if (stepIdx > 0 || idx === 0) setStepIdx(idx); }}
                  aria-label={`Step ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === stepIdx
                      ? 'w-5 bg-amber-300'
                      : isLightStep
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
                isLightStep ? 'bg-rose-200/70 text-rose-900' : 'bg-white/15 text-white'
              }`}
              title="Toggle Sound"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : (
          <div className="relative z-10 flex items-center justify-between min-h-[28px]">
            {!isRecipient && onExitPreview ? (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-3 py-1 rounded-full bg-black/35 hover:bg-black/55 border border-white/20 text-[11px] font-semibold text-white/90 inline-flex items-center gap-1 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {previewReturnLabel}
              </button>
            ) : (
              <div className="h-2" />
            )}
            {!isRecipient && !isServerLocked && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-300/20 border border-amber-200/35 text-[10px] font-semibold text-amber-200">
                Preview Mode
              </span>
            )}
          </div>
        )}

        {/* Step Content */}
        <div className="flex-1 flex flex-col items-center justify-center py-4 relative z-10">
          {currentStep === 'pin' && (
            <div className={`fade-slide-up w-full max-w-xs flex flex-col items-center bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-3xl p-5 shadow-2xl ${pinError ? 'pin-shake' : ''}`}>
              <div className="mb-3">
                <MonogramCrest text={waxSealText} style={crestStyle} size="lg" />
              </div>
              <h2 className={`${headingFont} text-2xl font-bold mb-1`}>
                {isBn ? 'একটি ব্যক্তিগত কার্ড' : 'A private card awaits'}
              </h2>
              <p className="text-[11px] text-white/80 mb-3">
                {isBn ? 'খোলার জন্য গোপন PIN দাও।' : 'Enter the secret PIN made just for you.'}
              </p>
              {!isRecipient && !isServerLocked && (
                <div className="mb-3 flex items-center justify-center gap-2 text-[11px] bg-black/30 border border-amber-200/30 rounded-full px-3 py-1">
                  <span className="text-amber-200/90">
                    Sample PIN: <strong className="font-mono text-amber-100">{data.pin || '1234'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => unlockStep0()}
                    className="text-white underline hover:text-amber-200 font-semibold"
                  >
                    Skip PIN
                  </button>
                </div>
              )}
              <div className="flex justify-center gap-3 mb-4">
                {Array.from({ length: expectedPinLength }).map((_, i) => (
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
              {unlockingPin && (
                <p className="text-[11px] text-amber-200 mb-2 animate-pulse">
                  {isBn ? 'PIN যাচাই করা হচ্ছে...' : 'Verifying PIN...'}
                </p>
              )}
              {pinError && (
                <p className="text-[11px] text-rose-200 mb-2">
                  {isBn ? 'ভুল PIN! আবার চেষ্টা করো।' : 'Wrong PIN. Try again.'}
                </p>
              )}
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[225px] mb-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={unlockingPin}
                    onClick={() => {
                      setPinError(false);
                      const next = (pinInput + d).slice(0, 8);
                      setPinInput(next);
                      if (!isServerLocked && next === (data.pin || '1234')) {
                        setTimeout(() => { verifyPinAndUnlock(next); }, 140);
                      } else if (isServerLocked && next.length === expectedPinLength) {
                        setTimeout(() => { verifyPinAndUnlock(next); }, 120);
                      }
                    }}
                    className="h-12 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 text-lg font-bold transition disabled:opacity-50"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={unlockingPin}
                  onClick={() => { setPinError(false); setPinInput((p) => p.slice(0, -1)); }}
                  className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 text-sm font-bold disabled:opacity-50"
                >
                  ⌫
                </button>
                <button
                  type="button"
                  disabled={unlockingPin}
                  onClick={() => {
                    setPinError(false);
                    const next = (pinInput + '0').slice(0, 8);
                    setPinInput(next);
                    if (!isServerLocked && next === (data.pin || '1234')) {
                      setTimeout(() => { verifyPinAndUnlock(next); }, 140);
                    } else if (isServerLocked && next.length === expectedPinLength) {
                      setTimeout(() => { verifyPinAndUnlock(next); }, 120);
                    }
                  }}
                  className="h-12 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 text-lg font-bold transition disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={unlockingPin}
                  onClick={() => verifyPinAndUnlock(pinInput)}
                  className="h-12 rounded-2xl bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm active:scale-95 shadow-lg disabled:opacity-50"
                >
                  ✓
                </button>
              </div>
              <input
                type="password"
                disabled={unlockingPin}
                value={pinInput}
                onChange={(e) => { setPinInput(e.target.value); setPinError(false); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') verifyPinAndUnlock(pinInput);
                }}
                placeholder={isBn ? 'অথবা টাইপ করো...' : 'Or type PIN...'}
                className="w-full text-center text-xs py-2 px-3 rounded-xl bg-black/30 border border-white/15 text-white/90 focus:outline-none"
              />
            </div>
          )}

          {currentStep === 'cover' && (
            <div onClick={goNextStep} className="fade-slide-up cursor-pointer py-12 px-2">
              {daysTogether && (
                <div className="inline-block mb-2 mr-1 px-3.5 py-1 rounded-full bg-rose-500/35 border border-rose-200/35 text-xs font-semibold">
                  {(daysDisplay || daysTogether).toLocaleString()} Days Together
                </div>
              )}
              {data.age && (
                <div className="inline-block mb-3 px-3.5 py-1 rounded-full bg-white/20 border border-white/25 text-xs font-semibold uppercase tracking-wider">
                  Turning {data.age}
                </div>
              )}
              {data.partnerBrand && (
                <p className="text-[10px] uppercase tracking-[0.24em] text-amber-200/85 font-semibold mb-3">
                  {data.partnerBrand}
                </p>
              )}
              <div className="mb-4 flex justify-center">
                <MonogramCrest text={waxSealText} style={crestStyle} size="md" />
              </div>
              <p className={`${isBn ? 'font-bn-serif text-lg' : 'handwritten text-2xl'} text-amber-200 mb-2`}>
                {isBn ? `${data.recipient}-এর জন্য` : `For ${data.recipient}`}
              </p>
              <h1
                className={`${coverTitleClass} ${
                  fontPair.id === 'modern_editorial' && !isBn ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl'
                } font-bold leading-tight mb-3 ${foilTitle ? 'foil-gold-text' : 'drop-shadow-xl'}`}
              >
                {data.customTitle || 'Happy Birthday'}
              </h1>
              <p className={`${isBn ? 'font-bn-sans text-base' : 'handwritten text-xl'} text-white/90 mb-14`}>
                {data.customSubtitle || 'a private card made for you'}
              </p>
              <p className="text-xs text-white/65 animate-pulse">
                {isBn ? 'আগে বাড়তে ট্যাপ করো' : 'tap anywhere to continue'}
              </p>
            </div>
          )}

          {currentStep === 'emblem' && (
            <div onClick={goNextStep} className="fade-slide-up cursor-pointer flex flex-col items-center">
              <HeartTreeCanvas />
              <p className={`${isBn ? 'font-bn-sans text-sm' : 'handwritten text-lg'} text-rose-800/80 mt-1`}>
                {isBn ? 'বিশেষ একটি মুহূর্ত' : 'made with care for you'}
              </p>
              <h2 className={`${headingFont} text-3xl font-bold text-rose-900 leading-tight mt-1`}>
                {data.customTitle || 'Happy Birthday'},<br />{data.recipient}
              </h2>
              <p className="mt-4 text-[11px] text-rose-700/70 animate-pulse">
                {isBn ? 'আগে বাড়তে ট্যাপ করো' : 'tap anywhere to continue'}
              </p>
            </div>
          )}

          {currentStep === 'centerpiece' && (
            <>
              {centerpiece === 'eid_lantern' && (
                <EidLanternCenterpiece data={data} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'boishakh_alpona' && (
                <BoishakhAlponaCenterpiece data={data} onContinue={goNextStep} />
              )}
              {centerpiece === 'graduation_cap' && (
                <GraduationCapCenterpiece data={data} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'sorry_mend' && (
                <SorryMendCenterpiece data={data} pageSlug={pageSlug} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'timeline' && (
                <MemoryTimelineCenterpiece data={data} onContinue={goNextStep} />
              )}
              {centerpiece === 'wedding_rsvp' && (
                <WeddingRsvpCenterpiece data={data} pageSlug={pageSlug} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'ring_proposal' && (
                <RingProposalCenterpiece data={data} pageSlug={pageSlug} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'baby_announcement' && (
                <BabyAnnouncementCenterpiece data={data} onContinue={goNextStep} />
              )}
              {centerpiece === 'gift_vouchers' && (
                <GiftVoucherCenterpiece data={data} pageSlug={pageSlug} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'postcard_distance' && (
                <PostcardDistanceCenterpiece data={data} onContinue={goNextStep} />
              )}
              {centerpiece === 'aqiqah_naming' && (
                <AqiqahNamingCenterpiece data={data} pageSlug={pageSlug} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'cassette_mixtape' && (
                <CassetteMixtapeCenterpiece data={data} muted={muted} onContinue={goNextStep} />
              )}
              {centerpiece === 'cake' && (
                <div className="fade-slide-up flex flex-col items-center">
                  <p className="handwritten text-xl text-amber-200 mb-1">First things first</p>
                  <h2 className={`${headingFont} text-xl font-bold mb-3`}>
                    {!candlesLit
                      ? 'Light the candles on top'
                      : !candlesBlown
                        ? 'Close your eyes & make a wish'
                        : 'Wish made. May it come true.'}
                  </h2>
                  <LuxuryCakeSvg lit={candlesLit} blown={candlesBlown} cut={cakeCut} />
                  {candlesLit && (
                    <p className="handwritten text-3xl font-bold text-amber-300 mb-4">
                      {data.customTitle || 'Happy Birthday'}, {data.recipient}!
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
                        Blow out candles
                      </button>
                      <button
                        type="button"
                        onClick={startMicBlow}
                        className="px-4 py-1.5 rounded-full bg-white/15 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        {micListening ? 'Blow into mic...' : 'Use Mic to Blow'}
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
                      Cut the Cake
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={goNextStep}
                      className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                    >
                      Continue
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {currentStep === 'reasons' && (
            <div className="fade-slide-up w-full">
              <h2 className={`${headingFont} text-2xl font-bold mb-1`}>
                {isBn ? 'বেলুনগুলো ফাটাও' : 'Pop the balloons'}
              </h2>
              <p className="text-xs text-white/80 mb-5">
                {isBn ? 'প্রতিটি বেলুনের ভেতরে একটি ছোট কথা' : 'Tap each balloon to reveal a note'}
              </p>
              <div className="flex justify-center gap-2.5 mb-5 min-h-[82px]">
                {nonEmptyReasons.map((_, i) =>
                  popped[i] ? (
                    <div key={i} className="w-12 h-14 flex items-center justify-center text-xs text-amber-200/70 font-mono">
                      0{i + 1}
                    </div>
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
                            <stop offset="28%" stopColor={balloonColors[i % balloonColors.length]} />
                            <stop offset="100%" stopColor="#881337" stopOpacity="0.9" />
                          </radialGradient>
                        </defs>
                        <path d="M30 4 C13 4, 5 18, 5 33 C5 48, 18 59, 30 62 C42 59, 55 48, 55 33 C55 18, 47 4, 30 4 Z" fill={`url(#bg${i})`} />
                        <ellipse cx="20" cy="20" rx="5" ry="9" fill="#ffffff" opacity="0.4" transform="rotate(-22 20 20)" />
                        <polygon points="26,62 34,62 30,67" fill={balloonColors[i % balloonColors.length]} />
                        <path d="M30 67 Q35 74 28 80 Q24 84 31 88" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" fill="none" />
                      </svg>
                    </button>
                  )
                )}
              </div>
              <div className="space-y-2 text-left mb-4">
                {nonEmptyReasons.map((reason, i) =>
                  popped[i] ? (
                    <div key={i} className="fade-slide-up rounded-xl bg-white/10 backdrop-blur-md border border-amber-200/20 px-3.5 py-2.5 text-xs">
                      <span className="text-amber-300 font-bold block text-[10px]">NOTE 0{i + 1}</span>
                      <span className="text-sm font-medium">{reason}</span>
                    </div>
                  ) : null
                )}
              </div>
              {popped.length > 0 && popped.every(Boolean) && (
                <button
                  type="button"
                  onClick={goNextStep}
                  className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
                >
                  {isBn ? 'পরের ধাপ' : 'Continue'}
                </button>
              )}
            </div>
          )}

          {currentStep === 'photos' && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              <h2 className={`${headingFont} text-2xl font-bold mb-1`}>
                {isBn ? 'প্রিয় কিছু স্মৃতি' : 'Moments worth keeping'}
              </h2>
              <p className="text-xs text-white/80 mb-4">
                {photoLayout === 'polaroid'
                  ? isBn ? 'সোয়াইপ বা ট্যাপ করে দেখো' : 'swipe or tap through, one by one'
                  : photoLayout === 'filmstrip'
                    ? '35mm contact strip · scroll sideways'
                    : 'Tap any frame to inspect'}
              </p>

              {/* Layout 1: Polaroid Swipe Stack */}
              {photoLayout === 'polaroid' && (
                <>
                  <div className="relative w-64 h-[300px] flex items-center justify-center mb-3 touch-none select-none">
                    {photos.length > 1 && (() => {
                      const nextIdx = (photoIdx + 1) % photos.length;
                      const nextPhotoObj = photos[nextIdx];
                      return (
                        <div
                          style={{ transform: `scale(${0.94 + Math.min(0.06, Math.abs(dragX) / 2200)}) rotate(${4 - Math.min(4, Math.abs(dragX) / 40)}deg)` }}
                          className="absolute bg-[#fffdf9] text-stone-900 p-3 pb-5 rounded-xl shadow-xl w-64 border border-stone-200 opacity-85 pointer-events-none transition-transform duration-150"
                        >
                          <div className="w-16 h-3.5 bg-amber-200/70 mx-auto -mt-5 mb-2 rounded-sm" />
                          {nextPhotoObj?.url ? (
                            <img src={nextPhotoObj.url} alt="Next" className="w-full h-56 object-cover rounded-md" />
                          ) : (
                            <div className="w-full h-56 rounded-md bg-gradient-to-br from-stone-100 to-rose-100 flex items-center justify-center text-xs uppercase tracking-widest text-rose-400 font-semibold">Photo</div>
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
                      className="relative z-10 bg-[#fffdf9] text-stone-900 p-3 pb-5 rounded-xl shadow-2xl w-64 cursor-grab active:cursor-grabbing border border-stone-200 touch-none select-none"
                    >
                      <div className="w-20 h-4 bg-amber-200/85 mx-auto -mt-5 mb-2 rounded-sm shadow-sm -rotate-2 border border-amber-300/50" />
                      <div className="relative w-full h-56 rounded-md overflow-hidden">
                        {photos[photoIdx]?.url ? (
                          <img src={photos[photoIdx].url} alt="Memory" className="w-full h-full object-cover pointer-events-none contrast-[1.04] saturate-[1.06]" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-stone-100 to-rose-100 flex items-center justify-center text-xs uppercase tracking-widest text-rose-400 font-semibold">
                            Photo
                          </div>
                        )}
                        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/25 via-transparent to-amber-50/10" />
                        <span className="absolute bottom-1.5 left-2 text-[9px] font-mono tracking-widest text-amber-200/85 drop-shadow">
                          {new Date().toLocaleDateString([], { month: 'short', year: '2-digit' }).toUpperCase()}
                        </span>
                        <span className="absolute bottom-1.5 right-2 text-[9px] font-mono tracking-widest text-amber-200/90 drop-shadow">
                          {photoIdx + 1}/{photos.length}
                        </span>
                        {photos[photoIdx]?.url && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxPhoto(photos[photoIdx]);
                            }}
                            className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-black/55 hover:bg-black/75 text-[9px] font-semibold text-white backdrop-blur-sm"
                          >
                            Zoom
                          </button>
                        )}
                      </div>
                      <p className="handwritten text-xl font-bold mt-2.5">{photos[photoIdx]?.caption}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-5">
                    <button type="button" onClick={prevPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                    <div className="flex gap-1.5 flex-wrap justify-center max-w-[180px]">
                      {photos.map((_, i) => (
                        <span key={i} className={`w-2 h-2 rounded-full ${i === photoIdx ? 'bg-amber-300' : 'bg-white/30'}`} />
                      ))}
                    </div>
                    <button type="button" onClick={nextPhoto} className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                </>
              )}

              {/* Layout 2: 35mm Filmstrip */}
              {photoLayout === 'filmstrip' && (
                <div className="w-full mb-5 bg-[#121110] border-y-4 border-stone-800 py-3 px-2 rounded-lg shadow-2xl overflow-x-auto">
                  <div className="flex gap-3 w-max px-1">
                    {photos.map((p, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightboxPhoto(p)}
                        className="w-44 flex-shrink-0 text-left bg-black p-2 rounded border border-stone-700 hover:border-amber-300/70 transition"
                      >
                        <div className="flex justify-between items-center text-[9px] font-mono text-amber-300/80 mb-1.5">
                          <span>0{i + 1}A</span>
                          <span>ISO 400</span>
                        </div>
                        {p.url ? (
                          <img src={p.url} alt={p.caption || ''} className="w-full h-40 object-cover rounded-sm" />
                        ) : (
                          <div className="w-full h-40 bg-stone-900 rounded-sm flex items-center justify-center text-[10px] font-mono text-stone-500">
                            FRAME 0{i + 1}
                          </div>
                        )}
                        <p className="text-[11px] text-stone-200 mt-1.5 truncate font-medium">{p.caption || `Frame ${i + 1}`}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Layout 3: Framed Gallery Grid */}
              {photoLayout === 'gallery' && (
                <div className="w-full grid grid-cols-2 gap-2.5 mb-5 max-h-[340px] overflow-y-auto pr-0.5">
                  {photos.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightboxPhoto(p)}
                      className="bg-[#FAF7F2] text-stone-900 p-2 rounded-lg border border-stone-300 text-left shadow-md hover:scale-[1.02] transition"
                    >
                      {p.url ? (
                        <img src={p.url} alt={p.caption || ''} className="w-full h-28 object-cover rounded-sm" />
                      ) : (
                        <div className="w-full h-28 bg-stone-200 rounded-sm flex items-center justify-center text-[10px] uppercase tracking-wider text-stone-500">
                          Photo {i + 1}
                        </div>
                      )}
                      <p className="text-[11px] font-medium text-stone-700 mt-1.5 truncate">{p.caption || `Memory ${i + 1}`}</p>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={goNextStep}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                {isBn ? 'পরের ধাপ' : 'Continue'}
              </button>
            </div>
          )}

          {currentStep === 'voice' && (
            <div className="fade-slide-up w-full">
              <p className="handwritten text-xl text-amber-200">Something just for you to hear...</p>
              <h2 className={`${headingFont} text-2xl font-bold mb-5`}>because some feelings sound better</h2>
              {data.voiceUrl && (
                <div className="bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-2xl p-5 mb-6 shadow-xl">
                  <audio ref={audioRef} src={data.voiceUrl} onEnded={() => setVoicePlaying(false)} className="hidden" />
                  <div className="flex items-center justify-between text-xs font-semibold mb-3">
                    <span>A voice note for you</span>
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
                    className="w-12 h-12 rounded-full bg-rose-700 hover:bg-rose-600 text-white flex items-center justify-center mx-auto shadow-lg"
                  >
                    {voicePlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                </div>
              )}
              {embedSongUrl && (
                <div className="mb-5 rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                  <iframe
                    src={embedSongUrl}
                    width="100%"
                    height="80"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    title="Dedicated Track"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  setVoicePlaying(false);
                  goNextStep();
                }}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                Continue
              </button>
            </div>
          )}

          {currentStep === 'video' && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              <h2 className={`${headingFont} text-2xl font-bold mb-1`}>A video note for you</h2>
              <p className="text-xs text-white/80 mb-4">tap play to watch</p>
              <div className="relative rounded-2xl bg-black/65 border-2 border-amber-200/45 p-2.5 mb-5 shadow-2xl w-full max-w-[295px]">
                <video
                  src={data.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                  onEnded={() => setVideoPlaying(false)}
                  className="w-full rounded-xl max-h-[300px] bg-black"
                />
              </div>
              <button
                type="button"
                onClick={() => { setVideoPlaying(false); goNextStep(); }}
                className="px-7 py-2.5 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 font-bold text-sm shadow-lg"
              >
                Open Final Letter
              </button>
            </div>
          )}

          {currentStep === 'final' && (
            <div className="fade-slide-up w-full flex flex-col items-center">
              {!giftOpened ? (
                <div className="flex flex-col items-center">
                  <p className="text-xs uppercase tracking-[0.2em] text-amber-200 font-semibold mb-1">
                    {data.customTitle || (isBn ? 'বিশেষ চিঠি' : 'A Special Letter')}
                  </p>
                  <h2 className={`${headingFont} text-4xl font-bold mb-3`}>{data.recipient}</h2>
                  <p className={`${isBn ? 'font-bn-sans text-base' : 'handwritten text-xl'} text-white/90 mb-7 max-w-xs`}>
                    {isBn
                      ? `${data.recipient}, তোমার জন্য লেখা চিঠিটি নিচে দেওয়া হলো।`
                      : `For you, ${data.recipient}. Tap below to break the seal.`}
                  </p>
                  <SealedLinenEnvelope
                    recipient={data.recipient}
                    sender={data.sender}
                    waxSealText={waxSealText}
                    liner={envelopeLiner}
                    crestStyle={crestStyle}
                    opening={giftOpening}
                    onOpen={() => {
                      if (giftOpening) return;
                      setGiftOpening(true);
                      playPop(muted);
                      confetti({ particleCount: 95, spread: 90, origin: { y: 0.55 }, colors: ['#fbbf24', '#fb7185', '#ffffff'] });
                      setTimeout(() => { setGiftOpening(false); setGiftOpened(true); }, 560);
                    }}
                  />
                  <p className="text-xs text-white/85">
                    {isBn ? 'ট্যাপ করে সিল খোলো' : 'Tap the wax seal to open'}
                  </p>
                  <p className={`${isBn ? 'font-bn-serif text-sm' : 'handwritten text-base'} text-white/70 mt-1`}>
                    — {data.sender}
                  </p>
                </div>
              ) : (
                <div className="w-full">
                  <div className={`relative rounded-2xl p-5 pt-7 text-left max-h-[360px] overflow-y-auto border-2 shadow-2xl mb-4 paper-cotton-grain ${paperFinish.cardClass}`}>
                    <div className="flex justify-center -mt-3 mb-2">
                      <MonogramCrest
                        text={waxSealText}
                        style={crestStyle}
                        size="sm"
                        lightMode={paperFinish.id !== 'midnight_velvet' && crestStyle !== 'wax_stamp'}
                      />
                    </div>
                    <p className={`text-center font-semibold text-[10px] uppercase mb-3 tracking-[0.2em] ${paperFinish.accentClass}`}>
                      For {data.recipient}
                    </p>
                    <div className={`${letterBodyClass} space-y-3`}>
                      {letterParagraphs.map((para, idx) => (
                        <p
                          key={idx}
                          className={`whitespace-pre-line ${inkReveal ? 'ink-reveal opacity-0' : ''} ${
                            idx === letterParagraphs.length - 1 ? `text-right ${paperFinish.accentClass}` : ''
                          }`}
                          style={inkReveal ? { animationDelay: `${idx * 0.5}s` } : undefined}
                        >
                          {para}
                        </p>
                      ))}
                    </div>
                    {inkReveal && (
                      <div className="mt-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSkipInkReveal(true)}
                          className={`text-[10px] underline opacity-65 hover:opacity-100 ${paperFinish.accentClass}`}
                        >
                          Show full letter
                        </button>
                      </div>
                    )}
                  </div>

                  {data.scratchText && <ScratchOffGift text={data.scratchText} isBn={isBn} />}

                  {envelopes.length > 0 && (
                    <div className="mb-4 text-left bg-white/10 backdrop-blur-md border border-amber-200/25 rounded-2xl p-3.5">
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-amber-200 mb-2 text-center">
                        {isBn ? 'বিশেষ খামগুলো খুলে দেখো' : 'Open When Envelopes'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {envelopes.map((env, idx) => {
                          const isOpened = Boolean(openedEnvelopes[idx]);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                playPop(muted);
                                setOpenedEnvelopes((prev) => ({ ...prev, [idx]: true }));
                                setActiveEnvelopeIdx(idx);
                                confetti({ particleCount: 25, spread: 50, origin: { y: 0.65 } });
                              }}
                              className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2 ${
                                isOpened
                                  ? 'bg-white/20 border-amber-300/60'
                                  : 'bg-black/25 border-white/15 hover:bg-white/15'
                              }`}
                            >
                              {isOpened ? (
                                <MailOpen className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
                              ) : (
                                <Mail className="w-4 h-4 text-rose-300 flex-shrink-0 mt-0.5" />
                              )}
                              <span className="text-[11px] font-semibold leading-snug line-clamp-2 text-white/95">
                                {env.title || `Envelope ${idx + 1}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStepIdx(1)}
                      className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Replay
                    </button>
                    <button
                      type="button"
                      disabled={exportingPoster}
                      onClick={handleExportStoryPoster}
                      className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {exportingPoster ? 'Saving...' : 'Save Story Poster'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setTySaved(false); setTyOpen(true); }}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Heart className="w-3.5 h-3.5 fill-slate-950" /> Send Thank You
                    </button>
                  </div>

                  {!hideWatermark && (
                    <div className="mt-4 pt-3 border-t border-white/15">
                      <button
                        type="button"
                        onClick={handleViralCreateOwn}
                        className="w-full py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        Create your own {BRAND.name} <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-center justify-center gap-3">
          {!hideWatermark ? (
            <p className={`text-[11px] ${isLightStep ? 'text-rose-700/70' : 'text-white/45'}`}>
              {data.partnerBrand
                ? `Presented by ${data.partnerBrand}`
                : `For ${data.recipient} · ${BRAND.name}`}
            </p>
          ) : data.partnerBrand ? (
            <p className={`text-[11px] ${isLightStep ? 'text-rose-700/70' : 'text-white/55'}`}>
              Presented by {data.partnerBrand}
            </p>
          ) : (
            <div className="h-3" />
          )}
          {isRecipient && pageSlug && (
            <button
              type="button"
              onClick={() => { setReportDone(false); setReportOpen(true); }}
              className={`text-[10px] inline-flex items-center gap-0.5 opacity-50 hover:opacity-100 transition ${
                isLightStep ? 'text-rose-700' : 'text-white/60'
              }`}
              title="Report inappropriate content"
            >
              <Flag className="w-2.5 h-2.5" /> Report
            </button>
          )}
        </div>

        {/* Lightbox for Filmstrip / Framed Gallery */}
        {lightboxPhoto && (
          <div
            onClick={() => setLightboxPhoto(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF7F2] text-stone-900 p-3 pb-4 rounded-xl max-w-xs w-full shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-stone-900 text-white flex items-center justify-center"
                aria-label="Close photo"
              >
                <X className="w-4 h-4" />
              </button>
              {lightboxPhoto.url ? (
                <img src={lightboxPhoto.url} alt={lightboxPhoto.caption || ''} className="w-full max-h-[65vh] object-contain rounded" />
              ) : (
                <div className="w-full h-56 bg-stone-200 rounded flex items-center justify-center text-xs text-stone-500">
                  No photo uploaded
                </div>
              )}
              {lightboxPhoto.caption && (
                <p className={`${isBn ? 'font-bn-serif text-sm' : 'handwritten text-xl'} text-center mt-2.5 text-stone-800`}>
                  {lightboxPhoto.caption}
                </p>
              )}
              <p className="text-center font-mono text-[9px] tracking-[0.2em] text-rose-800/70 mt-1.5 uppercase">
                {data.sender ? `From ${data.sender}` : 'Keepsake'} · {new Date().getFullYear()}
              </p>
            </div>
          </div>
        )}

        {/* Active Open When Envelope Modal */}
        {activeEnvelopeIdx !== null && envelopes[activeEnvelopeIdx] && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#fffcf8] text-rose-950 border-4 border-amber-300/80 rounded-3xl p-6 w-full max-w-xs text-left shadow-2xl relative fade-slide-up">
              <button
                type="button"
                onClick={() => setActiveEnvelopeIdx(null)}
                className="absolute top-3 right-3 w-7 h-7 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-800 flex items-center justify-center"
                aria-label="Close envelope"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-rose-700 mb-1">
                Open When
              </p>
              <h3 className={`${headingFont} text-lg font-bold text-rose-950 mb-3 pr-6`}>
                {envelopes[activeEnvelopeIdx].title || `Secret Note ${activeEnvelopeIdx + 1}`}
              </h3>
              <div className={`${isBn ? 'font-bn-serif text-base leading-7' : 'handwritten text-lg leading-7'} whitespace-pre-line text-rose-900 max-h-64 overflow-y-auto pr-1`}>
                {envelopes[activeEnvelopeIdx].message}
              </div>
              <p className="text-right handwritten text-base text-rose-700 mt-4">— {data.sender}</p>
            </div>
          </div>
        )}

        {/* Report Abuse Modal */}
        {reportOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-stone-900 border border-white/15 rounded-2xl p-5 w-full max-w-xs text-left text-white shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-rose-400" /> Report This Page
                </h3>
                <button type="button" onClick={() => setReportOpen(false)} className="p-1 text-white/60 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {reportDone ? (
                <div className="text-center py-4 space-y-3">
                  <p className="text-xs text-emerald-300 font-semibold">
                    Thank you. Our moderation team has received your report.
                  </p>
                  <button type="button" onClick={() => setReportOpen(false)} className="px-4 py-2 rounded-xl bg-white/15 text-xs font-semibold">
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReport} className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-white/70 mb-1">Reason</label>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                    >
                      <option value="harassment">Harassment or abuse</option>
                      <option value="inappropriate">Inappropriate / NSFW content</option>
                      <option value="spam">Spam or scam</option>
                      <option value="copyright">Copyright violation</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/70 mb-1">Details (optional)</label>
                    <textarea
                      rows={3}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Briefly describe the issue..."
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="w-full py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-xs font-semibold disabled:opacity-50"
                  >
                    {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Thank-You Modal */}
        {tyOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-rose-950 border border-amber-200/25 rounded-3xl p-6 w-full max-w-xs text-center text-white shadow-2xl">
              <h3 className={`${headingFont} text-xl font-bold mb-1`}>Send a Thank You</h3>
              <p className="text-xs text-white/75 mb-4">
                {pageSlug
                  ? `Your reply will also be saved to ${data.sender}'s inbox.`
                  : `Send or copy a reply for ${data.sender}.`}
              </p>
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
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white mb-3"
              />
              {tySaved && (
                <p className="text-[11px] text-emerald-300 font-semibold mb-3 flex items-center justify-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved to {data.sender}&apos;s inbox.
                </p>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setTyOpen(false)} className="flex-1 py-2 rounded-xl bg-white/15 text-xs font-semibold">
                  Close
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${tyEmoji} "${tyMsg || 'Thank you so much for this card!'}" — ${data.recipient}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => { persistReaction(); }}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold text-center"
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  disabled={tySaving}
                  onClick={async () => {
                    const txt = `${tyEmoji} "${tyMsg || 'Thank you so much for this card!'}" — ${data.recipient}`;
                    await persistReaction();
                    navigator.clipboard?.writeText(txt);
                    confetti({ particleCount: 50, spread: 70 });
                    setTimeout(() => setTyOpen(false), 600);
                  }}
                  className="flex-1 py-2 rounded-xl bg-amber-300 text-slate-950 text-xs font-semibold disabled:opacity-60"
                >
                  {tySaving ? 'Saving...' : 'Copy Reply'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
