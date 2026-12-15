import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Upload,
  Mic,
  Video,
  Loader2,
  Copy,
  Check,
  Square,
  Crown,
  Lock,
  AlertCircle,
  Music,
  Clock,
  Mail,
  Plus,
  Trash2,
  Download,
  EyeOff,
  Ticket,
  RotateCcw,
  Save,
  Store,
  Printer,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  createSurprisePage,
  updateSurprisePage,
  uploadMediaFile,
  isSupabaseConfigured,
  MEDIA_LIMITS,
  checkGuestTrialCredits,
} from '../lib/supabase';
import { THEMES, CENTERPIECE_TYPES, PHOTO_LAYOUTS, isSignatureTemplate } from '../data/templates';
import { MELODY_PRESETS } from '../lib/melodies';
import { BRAND, FREE_TRIAL_LIMIT, FREE_VALIDITY_HOURS, getShareUrl } from '../config/brand';
import {
  OrnamentalFrame,
  AmbientAtmosphereCanvas,
  SealedLinenEnvelope,
  MonogramCrest,
  PAPER_FINISHES,
  FRAME_STYLES,
  ATMOSPHERE_STYLES,
  ENVELOPE_LINERS,
  CREST_STYLES,
  FONT_PAIRINGS,
  getFontPairing,
} from './TemplateAtmosphere';

async function compressImage(file, maxDim = 1400) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            resolve(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.82
        );
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function isoToLocalDatetimeInput(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getDraftKey(templateId) {
  return `priyobox_draft_v3_${templateId}`;
}

function loadDraft(templateId) {
  try {
    const raw = localStorage.getItem(getDraftKey(templateId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function buildInitialForm(template, initialData, savedDraft = null) {
  const base = structuredClone(template.defaults);
  const source = initialData ? structuredClone(initialData) : savedDraft ? structuredClone(savedDraft) : null;
  const merged = source ? { ...base, ...source } : base;
  return {
    ...merged,
    photos: Array.isArray(merged.photos) && merged.photos.length > 0 ? merged.photos : base.photos,
    reasons: Array.isArray(merged.reasons) && merged.reasons.length > 0 ? merged.reasons : base.reasons,
    centerpiece: merged.centerpiece || base.centerpiece || 'cake',
    melody: merged.melody || base.melody || 'birthday',
    photoLayout: merged.photoLayout || base.photoLayout || 'polaroid',
    frameStyle: merged.frameStyle || base.frameStyle || 'editorial_linen',
    atmosphere: merged.atmosphere || base.atmosphere || 'gold_dust',
    paperStyle: merged.paperStyle || base.paperStyle || 'ivory_cotton',
    envelopeLiner: merged.envelopeLiner || base.envelopeLiner || 'minimal_stripe',
    crestStyle: merged.crestStyle || base.crestStyle || 'wax_stamp',
    fontPairing: merged.fontPairing || base.fontPairing || (merged.lang === 'bn' ? 'bangla_kabbo' : 'heritage_serif'),
    foilTitle: merged.foilTitle ?? base.foilTitle ?? false,
    inkReveal: merged.inkReveal ?? base.inkReveal ?? false,
    waxSeal: typeof merged.waxSeal === 'string' ? merged.waxSeal : base.waxSeal || '',
    sections: {
      showEmblem: merged.sections?.showEmblem ?? base.sections?.showEmblem ?? true,
      showCenterpiece: merged.sections?.showCenterpiece ?? base.sections?.showCenterpiece ?? true,
      showReasons: merged.sections?.showReasons ?? base.sections?.showReasons ?? true,
      showPhotos: merged.sections?.showPhotos ?? base.sections?.showPhotos ?? true,
    },
    salamiAmount: typeof merged.salamiAmount === 'string' ? merged.salamiAmount : base.salamiAmount || '',
    salamiNote: typeof merged.salamiNote === 'string' ? merged.salamiNote : base.salamiNote || '',
    degreeTitle: typeof merged.degreeTitle === 'string' ? merged.degreeTitle : base.degreeTitle || '',
    venueUrl: typeof merged.venueUrl === 'string' ? merged.venueUrl : base.venueUrl || '',
    babyStats: merged.babyStats || base.babyStats || { name: '', birthDate: '', birthTime: '', weight: '', city: '' },
    dressCodeColors: Array.isArray(merged.dressCodeColors) ? merged.dressCodeColors : base.dressCodeColors || [],
    vouchers: Array.isArray(merged.vouchers) ? merged.vouchers : base.vouchers || [],
    postcard: merged.postcard || base.postcard || { fromCity: 'Dhaka, BD', toCity: 'London, UK', distance: '8,005 km apart', dateLabel: 'PAR AVION · VIA AIRMAIL' },
    aqiqah: merged.aqiqah || base.aqiqah || { babyName: '', arabicName: '', meaning: '', parents: '', dateTime: '', venue: '' },
    mixtape: merged.mixtape || base.mixtape || { tapeTitle: 'Late Night Drives · Vol. 01', sideLabel: 'SIDE A · C-90', tracks: [] },
    timeline: Array.isArray(merged.timeline) ? merged.timeline : base.timeline || [],
    weddingEvents: Array.isArray(merged.weddingEvents) ? merged.weddingEvents : base.weddingEvents || [],
    unlockAt: typeof merged.unlockAt === 'string' ? merged.unlockAt : '',
    bgmUrl: typeof merged.bgmUrl === 'string' ? merged.bgmUrl : '',
    hideWatermark: Boolean(merged.hideWatermark),
    partnerBrand: typeof merged.partnerBrand === 'string' ? merged.partnerBrand : '',
    envelopes: Array.isArray(merged.envelopes) ? merged.envelopes : [],
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderGiftTagToCanvas(ctx, qrImg, form, shareUrl, canUsePro, offsetX = 0, offsetY = 0, scale = 1) {
  const W = 840;
  const H = 1180;
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#fff5f7');
  bgGrad.addColorStop(0.5, '#fffdf9');
  bgGrad.addColorStop(1, '#fef3c7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Decorative punch hole
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, 62, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner double border
  ctx.strokeStyle = '#be123c';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 52, 52, W - 104, H - 104, 26);
  ctx.stroke();

  // Top ribbon accent pill
  const pillGrad = ctx.createLinearGradient(W / 2 - 175, 112, W / 2 + 175, 162);
  pillGrad.addColorStop(0, '#e11d48');
  pillGrad.addColorStop(1, '#9f1239');
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, W / 2 - 190, 112, 380, 50, 25);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const topLabel = canUsePro && form.partnerBrand
    ? `PRESENTED BY ${form.partnerBrand.toUpperCase()}`.slice(0, 32)
    : 'A SPECIAL SURPRISE FOR YOU';
  ctx.fillText(topLabel, W / 2, 144);

  // Main Title & Recipient
  ctx.fillStyle = '#881337';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText((form.customTitle || 'A Special Gift').slice(0, 26), W / 2, 238);

  ctx.fillStyle = '#1e293b';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`To: ${form.recipient || 'Someone Special'}`, W / 2, 294);

  // QR frame box
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(136, 19, 55, 0.14)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, W / 2 - 205, 340, 410, 410, 30);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#fecdd3';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.drawImage(qrImg, W / 2 - 165, 380, 330, 330);

  ctx.fillStyle = '#475569';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Scan with your phone camera to open', W / 2, 804);

  // Secret PIN pill
  ctx.fillStyle = '#fef3c7';
  drawRoundedRect(ctx, W / 2 - 180, 836, 360, 68, 18);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`SECRET PIN: ${form.pin || '1234'}`, W / 2, 880);

  if (canUsePro && form.unlockAt) {
    const dt = new Date(form.unlockAt);
    if (!Number.isNaN(dt.getTime())) {
      ctx.fillStyle = '#9f1239';
      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Unlocks: ${dt.toLocaleString()}`, W / 2, 946);
    }
  }

  ctx.fillStyle = '#9f1239';
  ctx.font = 'italic 36px Georgia, serif';
  ctx.fillText(`With love, ${form.sender || 'Me'}`, W / 2, 1020);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  const footerLine = canUsePro && form.hideWatermark
    ? shareUrl.replace(/^https?:\/\//, '')
    : `${BRAND.name} • ${shareUrl.replace(/^https?:\/\//, '')}`;
  ctx.fillText(footerLine.slice(0, 62), W / 2, 1090);

  ctx.restore();
}

export default function CardBuilder({
  template,
  initialData = null,
  editingPage = null,
  user,
  isPro = false,
  boxCredits = 0,
  freeTrialCredits = null,
  onOpenUpgrade,
  onBoxSaved,
  onBack,
  onPreviewData,
}) {
  const isEditing = Boolean(editingPage?.id);
  const canUsePro = isPro || boxCredits > 0 || Boolean(editingPage?.is_premium);
  const usingEventPass = !isPro && !isEditing && boxCredits > 0;
  const isSignature = isSignatureTemplate(template);
  const needsSignatureUnlock = !isEditing && isSignature && !canUsePro;
  const [signatureGateOpen, setSignatureGateOpen] = useState(false);
  const [previewEnvelopeOpen, setPreviewEnvelopeOpen] = useState(false);

  const [guestTrialTick, setGuestTrialTick] = useState(0);
  const guestTrial = checkGuestTrialCredits();
  void guestTrialTick;
  const remainingFreeCredits =
    user && freeTrialCredits !== null ? freeTrialCredits : guestTrial.remaining;
  const isFreeOutOfCredits = !isEditing && !canUsePro && remainingFreeCredits <= 0;

  const [draftRestored, setDraftRestored] = useState(false);
  const [form, setForm] = useState(() => {
    if (editingPage?.data) return buildInitialForm(template, editingPage.data);
    if (initialData) return buildInitialForm(template, initialData);
    const saved = loadDraft(template.id);
    return buildInitialForm(template, null, saved);
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [shareSlug, setShareSlug] = useState(editingPage?.slug || '');
  const [copied, setCopied] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(null);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [uploadingBgm, setUploadingBgm] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaPaths, setMediaPaths] = useState([]);
  const [expiryHours, setExpiryHours] = useState(canUsePro ? 720 : FREE_VALIDITY_HOURS);
  const [customSlug, setCustomSlug] = useState(editingPage?.slug || '');
  const [downloadingTag, setDownloadingTag] = useState(false);
  const [liveTab, setLiveTab] = useState('cover'); // cover | envelope | letter
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);
  const qrContainerRef = useRef(null);

  useEffect(() => {
    if (editingPage?.data) {
      setForm(buildInitialForm(template, editingPage.data));
      setShareSlug(editingPage.slug || '');
      setCustomSlug(editingPage.slug || '');
      setDraftRestored(false);
    } else if (initialData) {
      setForm(buildInitialForm(template, initialData));
      setShareSlug('');
      setCustomSlug('');
      setDraftRestored(false);
    } else {
      const saved = loadDraft(template.id);
      setForm(buildInitialForm(template, null, saved));
      setDraftRestored(Boolean(saved));
      setShareSlug('');
      setCustomSlug('');
    }
    setErrorMsg('');
    setSavedNotice('');
  }, [template, initialData, editingPage]);

  // Auto-save draft to localStorage while creating a new card
  useEffect(() => {
    if (isEditing || initialData) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(getDraftKey(template.id), JSON.stringify(form));
      } catch {
        // ignore storage quota errors
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [form, template.id, isEditing, initialData]);

  const handleResetDraft = () => {
    try {
      localStorage.removeItem(getDraftKey(template.id));
    } catch {
      // ignore
    }
    setForm(buildInitialForm(template, null, null));
    setDraftRestored(false);
  };

  const maxFreePhotos = MEDIA_LIMITS.maxFreePhotos;
  const maxProPhotos = MEDIA_LIMITS.maxProPhotos;
  const shareUrl = getShareUrl(shareSlug);

  const handlePhotoUpload = async (idx, file) => {
    if (!file) return;
    setErrorMsg('');
    if (!canUsePro && idx >= maxFreePhotos) {
      onOpenUpgrade?.();
      return;
    }
    setUploadingPhoto(idx);
    try {
      const compressed = await compressImage(file);
      if (compressed.size > MEDIA_LIMITS.maxPhotoBytes) {
        setErrorMsg('Photo too large (max 10 MB).');
        return;
      }
      const { url, path } = await uploadMediaFile(compressed, 'photos');
      if (path) setMediaPaths((m) => [...m, path]);
      setForm((prev) => {
        const next = structuredClone(prev);
        next.photos[idx].url = url;
        return next;
      });
    } catch (err) {
      setErrorMsg('Photo upload failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleAddPhotoSlot = () => {
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    if (form.photos.length >= maxProPhotos) return;
    setForm((prev) => ({
      ...prev,
      photos: [...prev.photos, { caption: `Memory ${prev.photos.length + 1}`, url: '' }],
    }));
  };

  const handleRemovePhotoSlot = (idx) => {
    if (form.photos.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== idx),
    }));
  };

  const handleVoiceUpload = async (file) => {
    if (!file) return;
    setErrorMsg('');
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    setUploadingVoice(true);
    try {
      if (file.size > MEDIA_LIMITS.maxVoiceBytes) {
        setErrorMsg('Audio too large (max 10 MB).');
        return;
      }
      const { url, path } = await uploadMediaFile(file, 'voices');
      if (path) setMediaPaths((m) => [...m, path]);
      setForm((prev) => ({ ...prev, voiceUrl: url }));
    } catch (err) {
      setErrorMsg('Audio upload failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setUploadingVoice(false);
    }
  };

  const handleBgmUpload = async (file) => {
    if (!file) return;
    setErrorMsg('');
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    if (file.size > MEDIA_LIMITS.maxBgmBytes) {
      setErrorMsg('BGM file too large (max 15 MB).');
      return;
    }
    setUploadingBgm(true);
    try {
      const { url, path } = await uploadMediaFile(file, 'bgm');
      if (path) setMediaPaths((m) => [...m, path]);
      setForm((prev) => ({ ...prev, bgmUrl: url }));
    } catch (err) {
      setErrorMsg('BGM upload failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setUploadingBgm(false);
    }
  };

  const toggleRecording = async () => {
    setErrorMsg('');
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    if (recording && mediaRecRef.current) {
      mediaRecRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], 'voice-note.webm', { type: 'audio/webm' });
        await handleVoiceUpload(file);
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecording(true);
      setTimeout(() => {
        if (mr.state === 'recording') {
          mr.stop();
          setRecording(false);
        }
      }, 90000);
    } catch {
      setErrorMsg('Microphone access denied. Please upload an audio file instead.');
    }
  };

  const handleVideoUpload = async (file) => {
    if (!file) return;
    setErrorMsg('');
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    if (file.size > MEDIA_LIMITS.maxVideoBytes) {
      setErrorMsg('Video too large! Maximum allowed size is 70 MB.');
      return;
    }
    setUploadingVideo(true);
    try {
      const { url, path } = await uploadMediaFile(file, 'videos');
      if (path) setMediaPaths((m) => [...m, path]);
      setForm((prev) => ({ ...prev, videoUrl: url }));
    } catch (err) {
      setErrorMsg('Video upload failed: ' + (err?.message || 'Unknown error'));
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddEnvelope = (presetTitle = '') => {
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    if ((form.envelopes || []).length >= 8) return;
    setForm((prev) => ({
      ...prev,
      envelopes: [
        ...(prev.envelopes || []),
        { title: presetTitle || 'Open when you miss me', message: '' },
      ],
    }));
  };

  const handleUpdateEnvelope = (idx, field, value) => {
    setForm((prev) => {
      const next = [...(prev.envelopes || [])];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, envelopes: next };
    });
  };

  const handleRemoveEnvelope = (idx) => {
    setForm((prev) => ({
      ...prev,
      envelopes: (prev.envelopes || []).filter((_, i) => i !== idx),
    }));
  };

  const setTonightMidnight = () => {
    if (!canUsePro) {
      onOpenUpgrade?.();
      return;
    }
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    setForm((prev) => ({ ...prev, unlockAt: d.toISOString() }));
  };

  const handleSaveOrCreate = async (publishAsFreeFallback = false) => {
    setErrorMsg('');
    setSavedNotice('');

    if (isEditing) {
      setSaving(true);
      try {
        const { error } = await updateSurprisePage(
          editingPage.id,
          form,
          mediaPaths,
          editingPage.media_paths || [],
          canUsePro
        );
        if (error) throw new Error(error);
        setShareSlug(editingPage.slug);
        setSavedNotice('Changes saved! Your existing link is updated live.');
        onBoxSaved?.();
      } catch (err) {
        setErrorMsg('Error updating box: ' + (err?.message || 'Please try again.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    // Signature Edition Gate: let Free users customize freely, prompt unlock at publish
    if (needsSignatureUnlock && !publishAsFreeFallback) {
      setSignatureGateOpen(true);
      return;
    }

    if (!canUsePro) {
      if (remainingFreeCredits <= 0) {
        setErrorMsg(
          `All ${FREE_TRIAL_LIMIT} lifetime free trial credits have been used. Purchase an Event Pass (৳79) or upgrade to Pro (৳199/mo).`
        );
        onOpenUpgrade?.();
        return;
      }
    }
    setSignatureGateOpen(false);
    setSaving(true);
    try {
      const effectiveHours = canUsePro ? (usingEventPass ? 8760 : expiryHours) : FREE_VALIDITY_HOURS;
      const effectiveSlug = canUsePro ? customSlug : '';
      const publishTemplateId = publishAsFreeFallback ? 'full-custom' : template.id;
      const publishForm = publishAsFreeFallback
        ? { ...form, foilTitle: false, envelopeLiner: 'minimal_stripe', crestStyle: 'wax_stamp' }
        : form;
      const res = await createSurprisePage(publishTemplateId, publishForm, mediaPaths, effectiveHours, effectiveSlug, canUsePro);
      setShareSlug(res.slug);
      setGuestTrialTick((t) => t + 1);
      try {
        localStorage.removeItem(getDraftKey(template.id));
      } catch {
        // ignore
      }
      setDraftRestored(false);
      onBoxSaved?.();
    } catch (err) {
      if (err?.code === '23505') {
        setErrorMsg('This custom link name is already taken. Please choose another.');
      } else {
        setErrorMsg('Error creating page: ' + (err?.message || 'Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateQrTagPng = async (fourUpSheet = false) => {
    if (!shareUrl || !qrContainerRef.current) return;
    const svgEl = qrContainerRef.current.querySelector('svg');
    if (!svgEl) return;

    setDownloadingTag(true);
    try {
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const qrImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = svgUrl;
      });

      const canvas = document.createElement('canvas');
      if (fourUpSheet) {
        // A4 printable 2x2 sheet (4 cut-ready gift tags for gift shops / florists)
        canvas.width = 1760;
        canvas.height = 2480;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const positions = [
          [30, 40],
          [890, 40],
          [30, 1260],
          [890, 1260],
        ];
        positions.forEach(([ox, oy]) => {
          renderGiftTagToCanvas(ctx, qrImg, form, shareUrl, canUsePro, ox, oy, 1);
        });

        // Subtle dashed cut guides
        ctx.strokeStyle = '#cbd5e1';
        ctx.setLineDash([12, 12]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(880, 0);
        ctx.lineTo(880, 2480);
        ctx.moveTo(0, 1240);
        ctx.lineTo(1760, 1240);
        ctx.stroke();
      } else {
        canvas.width = 840;
        canvas.height = 1180;
        const ctx = canvas.getContext('2d');
        renderGiftTagToCanvas(ctx, qrImg, form, shareUrl, canUsePro, 0, 0, 1);
      }

      URL.revokeObjectURL(svgUrl);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = fourUpSheet
        ? `${BRAND.name.toLowerCase()}-4up-sheet-${shareSlug || 'card'}.png`
        : `${BRAND.name.toLowerCase()}-gift-tag-${shareSlug || 'card'}.png`;
      link.href = pngUrl;
      link.click();
    } catch (err) {
      setErrorMsg('Could not generate Gift Tag PNG: ' + (err?.message || 'Try again'));
    } finally {
      setDownloadingTag(false);
    }
  };

  const photoSlotsCount = form.photos.length;
  const previewTheme = THEMES.find((t) => t.id === form.theme) || THEMES[0];
  const previewPaper = PAPER_FINISHES.find((p) => p.id === form.paperStyle) || PAPER_FINISHES[0];
  const previewFont = getFontPairing(form.fontPairing, form.lang);
  const previewIsBn = form.lang === 'bn';
  const previewSeal =
    (form.waxSeal && form.waxSeal.trim()) ||
    `${(form.sender || 'P').trim().charAt(0).toUpperCase()}&${(form.recipient || 'B').trim().charAt(0).toUpperCase()}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 mb-5 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to templates
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-7 items-start">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-7">
        <div className="flex items-start justify-between gap-3 flex-wrap pb-5 border-b border-stone-200">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-800 mb-1">
              {isEditing ? 'Editing Live Card' : 'Card Studio'}
            </p>
            <h1 className="serif-luxury text-2xl sm:text-3xl font-semibold text-stone-900">
              {isEditing ? `Edit ${template.title}` : template.title}
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              {isEditing
                ? `Updating /b/${editingPage.slug}. Changes apply immediately.`
                : isSupabaseConfigured
                  ? user
                    ? 'Signed in. Drafts auto-save locally and publish to My Boxes.'
                    : 'No sign-up needed. Creates a private share link right away.'
                  : 'Local preview mode. Configure Supabase keys for cloud links.'}
            </p>
          </div>
          {!canUsePro && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Crown className="w-3.5 h-3.5" /> Unlock Pro (৳79+)
            </button>
          )}
        </div>

        {/* Status Banners */}
        {isEditing && (
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 text-xs flex items-center gap-2">
            <Save className="w-4 h-4 flex-shrink-0 text-stone-500" />
            <span>
              Editing <span className="font-mono font-semibold text-stone-900">/b/{editingPage.slug}</span>. Your existing link and QR tag remain unchanged.
            </span>
          </div>
        )}

        {usingEventPass && (
          <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-950 text-xs flex items-center gap-2">
            <Ticket className="w-4 h-4 flex-shrink-0 text-amber-700" />
            <span>
              <strong>{boxCredits} Event Pass credit{boxCredits > 1 ? 's' : ''} available.</strong> All Pro tools are unlocked for this card (1 credit used on publish, active 365 days).
            </span>
          </div>
        )}

        {needsSignatureUnlock && (
          <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-amber-300/90 text-stone-800 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 max-w-lg">
              <Crown className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Signature Edition Studio:</strong> Customize and preview every detail freely. Publishing this Signature template requires an <strong>Event Pass (৳79)</strong> or <strong>Pro</strong> plan—or you can switch to a Free Standard Edition at publish time.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="px-3 py-1.5 rounded-md bg-stone-900 hover:bg-stone-800 text-amber-200 font-semibold text-xs flex-shrink-0 transition"
            >
              Unlock (৳79)
            </button>
          </div>
        )}

        {!isEditing && !canUsePro && (
          <div
            className={`p-3.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
              isFreeOutOfCredits
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-stone-50 border-stone-200 text-stone-700'
            }`}
          >
            <span>
              {isFreeOutOfCredits ? (
                <>
                  <strong>Free Trial complete ({FREE_TRIAL_LIMIT}/{FREE_TRIAL_LIMIT} used).</strong> Get an Event Pass (৳79) or Pro (৳199/mo) to publish more cards.
                </>
              ) : (
                <>
                  <strong>Free Trial:</strong> {remainingFreeCredits} of {FREE_TRIAL_LIMIT} lifetime card credits remaining · Links stay active for {FREE_VALIDITY_HOURS} hours.
                </>
              )}
            </span>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                isFreeOutOfCredits
                  ? 'bg-rose-800 hover:bg-rose-900 text-white'
                  : 'bg-white border border-stone-300 text-stone-800 hover:bg-stone-100'
              }`}
            >
              {isFreeOutOfCredits ? 'Get Event Pass (৳79)' : 'Upgrade (৳79+)'}
            </button>
          </div>
        )}

        {initialData && !isEditing && (
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 text-xs flex items-center gap-2">
            <Copy className="w-4 h-4 flex-shrink-0 text-stone-500" />
            <span>Duplicated from a previous card. Edit any details below to generate a new link.</span>
          </div>
        )}

        {draftRestored && !isEditing && !initialData && (
          <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 text-xs flex items-center justify-between gap-2">
            <span>Previous draft restored automatically.</span>
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-stone-300 text-stone-800 font-semibold hover:bg-stone-100"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        )}

        {/* 1. Headline, Names & PIN */}
        <section className="space-y-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            01 · Headline, Names &amp; PIN
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Main Title</label>
              <input
                type="text"
                value={form.customTitle}
                onChange={(e) => setForm({ ...form, customTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={form.customSubtitle}
                onChange={(e) => setForm({ ...form, customSubtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Recipient Name</label>
              <input
                type="text"
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Your Name</label>
              <input
                type="text"
                value={form.sender}
                onChange={(e) => setForm({ ...form, sender: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Secret PIN</label>
              <input
                type="text"
                maxLength={8}
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono tracking-widest bg-white focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>
        </section>

        {/* 2. Theme, Language & Dates */}
        <section className="pt-5 border-t border-stone-200 space-y-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            02 · Theme, Language &amp; Dates
          </h2>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => {
              const active = form.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setForm({ ...form, theme: t.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition ${
                    active
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/40 flex-shrink-0"
                    style={{ backgroundColor: t.swatch || '#881337' }}
                  />
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Language</label>
              <select
                value={form.lang}
                onChange={(e) => setForm({ ...form, lang: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Age (Optional)</label>
              <input
                type="text"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="e.g. 21"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Occasion Date</label>
              <input
                type="date"
                value={form.bdayDate}
                onChange={(e) => setForm({ ...form, bdayDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">First Met / Anniversary Date</label>
              <input
                type="date"
                value={form.firstMetDate || ''}
                onChange={(e) => setForm({ ...form, firstMetDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              />
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-stone-700 mb-1">
                <span>Custom Link Slug</span>
                {!canUsePro && (
                  <button type="button" onClick={onOpenUpgrade} className="text-rose-800 font-semibold inline-flex items-center gap-0.5 text-[11px]">
                    <Lock className="w-3 h-3" /> Pro
                  </button>
                )}
              </label>
              <input
                type="text"
                value={customSlug}
                disabled={!canUsePro || isEditing}
                onChange={(e) => setCustomSlug(e.target.value)}
                onClick={() => { if (!canUsePro) onOpenUpgrade?.(); }}
                placeholder={isEditing ? 'Locked while editing' : canUsePro ? 'e.g. happy-birthday-mim' : 'Pro feature'}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white disabled:bg-stone-100 disabled:text-stone-400"
              />
            </div>
          </div>

          {/* Centerpiece, Melody, Photo Layout & Wax Seal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-100">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Interactive Centerpiece</label>
              <select
                value={form.centerpiece || 'cake'}
                onChange={(e) => setForm({ ...form, centerpiece: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {CENTERPIECE_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Built-in Melody</label>
              <select
                value={form.melody || 'birthday'}
                onChange={(e) => setForm({ ...form, melody: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {MELODY_PRESETS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Photo Layout Style</label>
              <select
                value={form.photoLayout || 'polaroid'}
                onChange={(e) => setForm({ ...form, photoLayout: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {PHOTO_LAYOUTS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Wax Seal Monogram (max 5 chars)</label>
              <input
                type="text"
                maxLength={5}
                value={form.waxSeal || ''}
                onChange={(e) => setForm({ ...form, waxSeal: e.target.value })}
                placeholder="e.g. R&M, EID, ১৪৩৩"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Ornamental Frame</label>
              <select
                value={form.frameStyle || 'editorial_linen'}
                onChange={(e) => setForm({ ...form, frameStyle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {FRAME_STYLES.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Ambient Atmosphere</label>
              <select
                value={form.atmosphere || 'gold_dust'}
                onChange={(e) => setForm({ ...form, atmosphere: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {ATMOSPHERE_STYLES.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Monogram Crest Style</label>
              <select
                value={form.crestStyle || 'wax_stamp'}
                onChange={(e) => setForm({ ...form, crestStyle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {CREST_STYLES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Typography Suite</label>
              <select
                value={form.fontPairing || 'heritage_serif'}
                onChange={(e) => setForm({ ...form, fontPairing: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white"
              >
                {FONT_PAIRINGS.map((fp) => (
                  <option key={fp.id} value={fp.id}>{fp.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Envelope Interior Liner & Tactile Finishes */}
          <div className="pt-2 border-t border-stone-100 space-y-3">
            <div>
              <p className="text-xs font-medium text-stone-700 mb-2">3D Envelope Interior Liner</p>
              <div className="flex flex-wrap gap-2">
                {ENVELOPE_LINERS.map((el) => {
                  const active = (form.envelopeLiner || 'minimal_stripe') === el.id;
                  return (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, envelopeLiner: el.id });
                        setLiveTab('envelope');
                        setPreviewEnvelopeOpen(true);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition ${
                        active
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 flex-shrink-0"
                        style={{ backgroundColor: el.swatch }}
                      />
                      {el.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, foilTitle: !prev.foilTitle }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  form.foilTitle
                    ? 'bg-stone-900 border-stone-900 text-amber-200'
                    : 'bg-white border-stone-300 text-stone-600 hover:text-stone-900'
                }`}
              >
                {form.foilTitle ? '✓ ' : '+ '}Gold Foil Letterpress Title
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, inkReveal: !prev.inkReveal }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  form.inkReveal
                    ? 'bg-stone-900 border-stone-900 text-white'
                    : 'bg-white border-stone-300 text-stone-600 hover:text-stone-900'
                }`}
              >
                {form.inkReveal ? '✓ ' : '+ '}Ink-Reveal Letter Animation
              </button>
            </div>
          </div>

          {/* Letter Paper Finish */}
          <div className="pt-2 border-t border-stone-100">
            <p className="text-xs font-medium text-stone-700 mb-2">Letter Paper Finish</p>
            <div className="flex flex-wrap gap-2">
              {PAPER_FINISHES.map((pf) => {
                const active = (form.paperStyle || 'ivory_cotton') === pf.id;
                return (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => setForm({ ...form, paperStyle: pf.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-stone-400/50 flex-shrink-0"
                      style={{ backgroundColor: pf.swatch }}
                    />
                    {pf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modular Step Toggles */}
          <div className="pt-2 border-t border-stone-100">
            <p className="text-xs font-medium text-stone-700 mb-2">
              Included Steps <span className="text-[11px] text-stone-400 font-normal">(empty voice/video steps auto-skip)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'showEmblem', label: 'Heart Tree Intro' },
                { key: 'showCenterpiece', label: 'Interactive Centerpiece' },
                { key: 'showReasons', label: '5 Notes / Balloons' },
                { key: 'showPhotos', label: 'Photo Gallery' },
              ].map((sec) => {
                const enabled = form.sections?.[sec.key] !== false;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        sections: { ...(prev.sections || {}), [sec.key]: !enabled },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      enabled
                        ? 'bg-stone-900 border-stone-900 text-white'
                        : 'bg-white border-stone-300 text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {enabled ? '✓ ' : '+ '}{sec.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dynamic Occasion-Specific Editor */}
        {form.centerpiece === 'cassette_mixtape' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                Vintage Cassette Mixtape &amp; Liner Notes (Up to 5 Tracks)
              </h2>
              {(form.mixtape?.tracks || []).length < 5 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      mixtape: {
                        ...(prev.mixtape || {}),
                        tracks: [
                          ...(prev.mixtape?.tracks || []),
                          { title: '', artist: '', note: '' },
                        ],
                      },
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Track
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Cassette Label Title</label>
                <input
                  type="text"
                  value={form.mixtape?.tapeTitle || ''}
                  onChange={(e) =>
                    setForm({ ...form, mixtape: { ...(form.mixtape || {}), tapeTitle: e.target.value } })
                  }
                  placeholder="e.g. Late Night Drives · Vol. 01"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Side / Bias Stamp</label>
                <input
                  type="text"
                  value={form.mixtape?.sideLabel || ''}
                  onChange={(e) =>
                    setForm({ ...form, mixtape: { ...(form.mixtape || {}), sideLabel: e.target.value } })
                  }
                  placeholder="SIDE A · C-90"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm font-mono bg-white"
                />
              </div>
            </div>
            <div className="space-y-2.5">
              {(form.mixtape?.tracks || []).map((tr, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tr.title || ''}
                      onChange={(e) => {
                        const next = [...(form.mixtape?.tracks || [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, mixtape: { ...(form.mixtape || {}), tracks: next } });
                      }}
                      placeholder={`Track 0${idx + 1} title`}
                      className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-medium bg-white"
                    />
                    <input
                      type="text"
                      value={tr.artist || ''}
                      onChange={(e) => {
                        const next = [...(form.mixtape?.tracks || [])];
                        next[idx] = { ...next[idx], artist: e.target.value };
                        setForm({ ...form, mixtape: { ...(form.mixtape || {}), tracks: next } });
                      }}
                      placeholder="Artist"
                      className="w-36 px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          mixtape: {
                            ...(prev.mixtape || {}),
                            tracks: (prev.mixtape?.tracks || []).filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="p-1.5 text-stone-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tr.note || ''}
                    onChange={(e) => {
                      const next = [...(form.mixtape?.tracks || [])];
                      next[idx] = { ...next[idx], note: e.target.value };
                      setForm({ ...form, mixtape: { ...(form.mixtape || {}), tracks: next } });
                    }}
                    placeholder="Why this song reminds me of you..."
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {form.centerpiece === 'aqiqah_naming' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              Aqiqah &amp; Naming Ceremony Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Baby&apos;s Full Name</label>
                <input
                  type="text"
                  value={form.aqiqah?.babyName || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), babyName: e.target.value } })}
                  placeholder="e.g. Ayaan Karim"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Arabic Script Name (Optional)</label>
                <input
                  type="text"
                  dir="rtl"
                  value={form.aqiqah?.arabicName || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), arabicName: e.target.value } })}
                  placeholder="أيان كريم"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-stone-700 mb-1">Meaning of the Name (English / বাংলা)</label>
                <input
                  type="text"
                  value={form.aqiqah?.meaning || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), meaning: e.target.value } })}
                  placeholder="e.g. Gift of Allah · আল্লাহর অনুগ্রহ"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Parents / Hosted By</label>
                <input
                  type="text"
                  value={form.aqiqah?.parents || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), parents: e.target.value } })}
                  placeholder="e.g. Amina & Rafiq Karim"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Ceremony Date &amp; Time</label>
                <input
                  type="text"
                  value={form.aqiqah?.dateTime || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), dateTime: e.target.value } })}
                  placeholder="e.g. Friday, Dec 25 · 1:30 PM"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Venue Address</label>
                <input
                  type="text"
                  value={form.aqiqah?.venue || ''}
                  onChange={(e) => setForm({ ...form, aqiqah: { ...(form.aqiqah || {}), venue: e.target.value } })}
                  placeholder="e.g. Gulshan Banquet Hall, Dhaka"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Google Maps Venue Link</label>
                <input
                  type="url"
                  value={form.venueUrl || ''}
                  onChange={(e) => setForm({ ...form, venueUrl: e.target.value })}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
            </div>
          </section>
        )}

        {form.centerpiece === 'baby_announcement' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              New Baby Birth Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Baby Name</label>
                <input
                  type="text"
                  value={form.babyStats?.name || ''}
                  onChange={(e) => setForm({ ...form, babyStats: { ...(form.babyStats || {}), name: e.target.value } })}
                  placeholder="e.g. Ayaan Karim"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Birth Date</label>
                <input
                  type="text"
                  value={form.babyStats?.birthDate || ''}
                  onChange={(e) => setForm({ ...form, babyStats: { ...(form.babyStats || {}), birthDate: e.target.value } })}
                  placeholder="e.g. December 15, 2026"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Time of Arrival</label>
                <input
                  type="text"
                  value={form.babyStats?.birthTime || ''}
                  onChange={(e) => setForm({ ...form, babyStats: { ...(form.babyStats || {}), birthTime: e.target.value } })}
                  placeholder="e.g. 6:42 AM"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Weight</label>
                  <input
                    type="text"
                    value={form.babyStats?.weight || ''}
                    onChange={(e) => setForm({ ...form, babyStats: { ...(form.babyStats || {}), weight: e.target.value } })}
                    placeholder="3.2 kg"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.babyStats?.city || ''}
                    onChange={(e) => setForm({ ...form, babyStats: { ...(form.babyStats || {}), city: e.target.value } })}
                    placeholder="Dhaka"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {form.centerpiece === 'eid_lantern' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              Eid Salami Envelope Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Salami Amount</label>
                <input
                  type="text"
                  value={form.salamiAmount || ''}
                  onChange={(e) => setForm({ ...form, salamiAmount: e.target.value })}
                  placeholder="e.g. ৳৫০০"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Claim Instruction</label>
                <input
                  type="text"
                  value={form.salamiNote || ''}
                  onChange={(e) => setForm({ ...form, salamiNote: e.target.value })}
                  placeholder="e.g. বিকাশ বা নগদ নম্বর পাঠাও"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
            </div>
          </section>
        )}

        {form.centerpiece === 'graduation_cap' && (
          <section className="pt-5 border-t border-stone-200 space-y-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              Graduation Certificate Details
            </h2>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Degree / Honour Subtitle</label>
              <input
                type="text"
                value={form.degreeTitle || ''}
                onChange={(e) => setForm({ ...form, degreeTitle: e.target.value })}
                placeholder="e.g. B.Sc. in Computer Science · Class of 2026"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              />
            </div>
          </section>
        )}

        {form.centerpiece === 'timeline' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                Memory Milestone Timeline
              </h2>
              {(form.timeline || []).length < 5 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      timeline: [...(prev.timeline || []), { date: '', title: '', note: '' }],
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Milestone
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {(form.timeline || []).map((m, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={m.date}
                      onChange={(e) => {
                        const next = [...form.timeline];
                        next[idx] = { ...next[idx], date: e.target.value };
                        setForm({ ...form, timeline: next });
                      }}
                      placeholder="Date / Year"
                      className="w-28 px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => {
                        const next = [...form.timeline];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, timeline: next });
                      }}
                      placeholder="Milestone title"
                      className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-medium bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          timeline: prev.timeline.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 text-stone-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={m.note}
                    onChange={(e) => {
                      const next = [...form.timeline];
                      next[idx] = { ...next[idx], note: e.target.value };
                      setForm({ ...form, timeline: next });
                    }}
                    placeholder="Short memory note..."
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {form.centerpiece === 'wedding_rsvp' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                Wedding Schedule &amp; Venue Map
              </h2>
              {(form.weddingEvents || []).length < 5 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      weddingEvents: [...(prev.weddingEvents || []), { title: '', dateTime: '', venue: '' }],
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Event
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Google Maps Venue Link</label>
              <input
                type="url"
                value={form.venueUrl || ''}
                onChange={(e) => setForm({ ...form, venueUrl: e.target.value })}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs bg-white"
              />
            </div>
            <div className="space-y-2.5">
              {(form.weddingEvents || []).map((ev, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ev.title}
                      onChange={(e) => {
                        const next = [...form.weddingEvents];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, weddingEvents: next });
                      }}
                      placeholder="Event (e.g. Gaye Holud)"
                      className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-medium bg-white"
                    />
                    <input
                      type="text"
                      value={ev.dateTime}
                      onChange={(e) => {
                        const next = [...form.weddingEvents];
                        next[idx] = { ...next[idx], dateTime: e.target.value };
                        setForm({ ...form, weddingEvents: next });
                      }}
                      placeholder="Dec 24 · 7:00 PM"
                      className="w-36 px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          weddingEvents: prev.weddingEvents.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 text-stone-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ev.venue}
                    onChange={(e) => {
                      const next = [...form.weddingEvents];
                      next[idx] = { ...next[idx], venue: e.target.value };
                      setForm({ ...form, weddingEvents: next });
                    }}
                    placeholder="Venue address"
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                  />
                </div>
              ))}
            </div>

            {/* Dress Code Palette Editor */}
            <div className="pt-2 border-t border-stone-100 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-stone-700">Guest Dress Code Palette (Optional)</p>
                {(form.dressCodeColors || []).length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        dressCodeColors: [...(prev.dressCodeColors || []), { name: 'Gold', hex: '#c89b3c' }],
                      }))
                    }
                    className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-[11px] font-semibold text-stone-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Color
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(form.dressCodeColors || []).map((c, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200">
                    <input
                      type="color"
                      value={c.hex || '#c89b3c'}
                      onChange={(e) => {
                        const next = [...form.dressCodeColors];
                        next[idx] = { ...next[idx], hex: e.target.value };
                        setForm({ ...form, dressCodeColors: next });
                      }}
                      className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={c.name || ''}
                      onChange={(e) => {
                        const next = [...form.dressCodeColors];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setForm({ ...form, dressCodeColors: next });
                      }}
                      placeholder="Color label (e.g. Emerald)"
                      className="flex-1 px-2 py-1 rounded border border-stone-300 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          dressCodeColors: prev.dressCodeColors.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1 text-stone-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {form.centerpiece === 'gift_vouchers' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                Redeemable Gift Vouchers (Up to 3)
              </h2>
              {(form.vouchers || []).length < 3 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      vouchers: [
                        ...(prev.vouchers || []),
                        { title: '', subtitle: '', value: `PASS 0${(prev.vouchers || []).length + 1}` },
                      ],
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Voucher
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {(form.vouchers || []).map((v, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={v.value || ''}
                      onChange={(e) => {
                        const next = [...form.vouchers];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setForm({ ...form, vouchers: next });
                      }}
                      placeholder="PASS 01"
                      className="w-24 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-mono bg-white"
                    />
                    <input
                      type="text"
                      value={v.title || ''}
                      onChange={(e) => {
                        const next = [...form.vouchers];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, vouchers: next });
                      }}
                      placeholder="Voucher title (e.g. Rooftop Dinner)"
                      className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-medium bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          vouchers: prev.vouchers.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1.5 text-stone-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={v.subtitle || ''}
                    onChange={(e) => {
                      const next = [...form.vouchers];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setForm({ ...form, vouchers: next });
                    }}
                    placeholder="Details (e.g. Valid any evening, completely on me)"
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {form.centerpiece === 'postcard_distance' && (
          <section className="pt-5 border-t border-stone-200 space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              Probashi Airmail Route &amp; Distance Stamp
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Origin City</label>
                <input
                  type="text"
                  value={form.postcard?.fromCity || ''}
                  onChange={(e) => setForm({ ...form, postcard: { ...(form.postcard || {}), fromCity: e.target.value } })}
                  placeholder="e.g. Dhaka, BD"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Destination City</label>
                <input
                  type="text"
                  value={form.postcard?.toCity || ''}
                  onChange={(e) => setForm({ ...form, postcard: { ...(form.postcard || {}), toCity: e.target.value } })}
                  placeholder="e.g. London, UK"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Distance Stamp</label>
                <input
                  type="text"
                  value={form.postcard?.distance || ''}
                  onChange={(e) => setForm({ ...form, postcard: { ...(form.postcard || {}), distance: e.target.value } })}
                  placeholder="e.g. 8,005 km apart"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Postmark Header</label>
                <input
                  type="text"
                  value={form.postcard?.dateLabel || ''}
                  onChange={(e) => setForm({ ...form, postcard: { ...(form.postcard || {}), dateLabel: e.target.value } })}
                  placeholder="PAR AVION · VIA AIRMAIL"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
                />
              </div>
            </div>
          </section>
        )}

        {/* 3. Five Reasons */}
        <section className="pt-5 border-t border-stone-200 space-y-2.5">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            03 · Five Personal Notes (Inside Balloons)
          </label>
          <div className="space-y-2">
            {form.reasons.map((r, i) => (
              <input
                key={i}
                type="text"
                value={r}
                onChange={(e) => {
                  const next = [...form.reasons];
                  next[i] = e.target.value;
                  setForm({ ...form, reasons: next });
                }}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
                placeholder={`Note ${i + 1}`}
              />
            ))}
          </div>
        </section>

        {/* 4. Photos (Free 3 • Pro 10) */}
        <section className="pt-5 border-t border-stone-200 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              04 · Polaroid Photos ({canUsePro ? `${photoSlotsCount}/${maxProPhotos} Pro` : `3 Free · ${maxProPhotos} Pro`})
            </label>
            {photoSlotsCount < maxProPhotos && (
              <button
                type="button"
                onClick={handleAddPhotoSlot}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  canUsePro
                    ? 'bg-white hover:bg-stone-50 text-stone-800 border-stone-300'
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                }`}
              >
                {canUsePro ? <Plus className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                Add Photo ({photoSlotsCount}/{maxProPhotos})
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {form.photos.map((p, i) => {
              const locked = !canUsePro && i >= maxFreePhotos;
              return (
                <div
                  key={i}
                  className={`p-3 rounded-lg border flex flex-col gap-2 ${
                    locked ? 'border-stone-200 bg-stone-50/70' : 'border-stone-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.url && <img src={p.url} alt="" className="w-10 h-10 rounded object-cover border border-stone-200 flex-shrink-0" />}
                      {locked ? (
                        <button
                          type="button"
                          onClick={onOpenUpgrade}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900"
                        >
                          <Lock className="w-3.5 h-3.5" /> Photo {i + 1} (Pro)
                        </button>
                      ) : (
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 cursor-pointer truncate">
                          <Upload className="w-3.5 h-3.5 flex-shrink-0" />
                          {uploadingPhoto === i ? 'Uploading...' : p.url ? `Replace #${i + 1}` : `Upload Photo #${i + 1}`}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePhotoUpload(i, e.target.files[0])}
                          />
                        </label>
                      )}
                    </div>
                    {canUsePro && form.photos.length > 1 && i >= 5 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePhotoSlot(i)}
                        className="p-1 text-stone-400 hover:text-rose-700 rounded"
                        title="Remove slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={p.caption}
                    disabled={locked}
                    onChange={(e) => {
                      const next = [...form.photos];
                      next[i] = { ...next[i], caption: e.target.value };
                      setForm({ ...form, photos: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-stone-200 text-xs bg-white disabled:bg-stone-100"
                    placeholder="Caption..."
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Voice & Video */}
        <section className="pt-5 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-stone-800">Voice Note</label>
              {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold">PRO</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white ${
                  recording ? 'bg-red-700' : 'bg-stone-900 hover:bg-stone-800'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {recording ? 'Stop' : 'Record'}
              </button>
              {canUsePro ? (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-semibold cursor-pointer hover:border-stone-500">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingVoice ? 'Uploading...' : form.voiceUrl ? 'Audio added' : 'Upload audio'}
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleVoiceUpload(e.target.files[0])} />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-stone-600 text-xs font-semibold"
                >
                  <Lock className="w-3.5 h-3.5" /> Unlock
                </button>
              )}
              {form.voiceUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, voiceUrl: '' })}
                  className="text-xs text-rose-800 hover:underline self-center"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-stone-800">Video Clip (.mp4)</label>
              {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold">PRO</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canUsePro ? (
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-semibold cursor-pointer hover:border-stone-500">
                  <Video className="w-3.5 h-3.5 text-rose-800" />
                  {uploadingVideo ? 'Uploading...' : form.videoUrl ? 'Video attached' : 'Upload video'}
                  <input type="file" accept="video/mp4,video/webm" className="hidden" onChange={(e) => handleVideoUpload(e.target.files[0])} />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-stone-600 text-xs font-semibold"
                >
                  <Lock className="w-3.5 h-3.5" /> Unlock
                </button>
              )}
              {form.videoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, videoUrl: '' })}
                  className="text-xs text-rose-800 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Pro Studio Controls */}
        <section className="p-5 rounded-xl bg-[#FAF7F2] border border-stone-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-700 flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-700" /> Pro Studio Options
            </h2>
            {!canUsePro && (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="text-xs font-semibold text-rose-800 hover:underline"
              >
                Unlock from ৳79
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Custom MP3 BGM */}
            <div className="p-3.5 rounded-lg bg-white border border-stone-200">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-rose-800" /> Background Music (.mp3)
                </label>
                {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-semibold">PRO</span>}
              </div>
              <p className="text-[11px] text-stone-500 mb-2.5">
                Replaces the default melody with your own MP3 track.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {canUsePro ? (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingBgm ? 'Uploading...' : form.bgmUrl ? 'Track attached' : 'Upload .mp3'}
                    <input
                      type="file"
                      accept=".mp3,audio/mpeg,audio/*"
                      className="hidden"
                      onChange={(e) => handleBgmUpload(e.target.files[0])}
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenUpgrade}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold"
                  >
                    <Lock className="w-3.5 h-3.5" /> Unlock
                  </button>
                )}
                {form.bgmUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, bgmUrl: '' })}
                    className="text-xs text-rose-800 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {/* Scheduled Unlock */}
            <div className="p-3.5 rounded-lg bg-white border border-stone-200">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-800" /> Scheduled Unlock
                </label>
                {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-semibold">PRO</span>}
              </div>
              <p className="text-[11px] text-stone-500 mb-2">
                Card stays sealed behind a live countdown until this time.
              </p>
              {canUsePro ? (
                <div className="space-y-2">
                  <input
                    type="datetime-local"
                    value={isoToLocalDatetimeInput(form.unlockAt)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, unlockAt: val ? new Date(val).toISOString() : '' });
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={setTonightMidnight}
                      className="text-[11px] px-2.5 py-1 rounded bg-stone-100 text-stone-700 font-semibold hover:bg-stone-200"
                    >
                      Tonight 12:00 AM
                    </button>
                    {form.unlockAt && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, unlockAt: '' })}
                        className="text-[11px] text-rose-800 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold"
                >
                  <Lock className="w-3.5 h-3.5" /> Unlock
                </button>
              )}
            </div>
          </div>

          {/* Open When Envelopes */}
          <div className="p-3.5 rounded-lg bg-white border border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-rose-800" /> Open When Envelopes
                  {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-semibold">PRO</span>}
                </label>
                <p className="text-[11px] text-stone-500">
                  Add sealed mini letters the recipient can tap open after the main letter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAddEnvelope()}
                disabled={canUsePro && (form.envelopes || []).length >= 8}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  canUsePro
                    ? 'bg-stone-900 hover:bg-stone-800 text-white disabled:opacity-50'
                    : 'bg-stone-50 border border-stone-200 text-stone-700'
                }`}
              >
                {canUsePro ? <Plus className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                Add Envelope
              </button>
            </div>

            {canUsePro && (form.envelopes || []).length === 0 && (
              <div className="flex flex-wrap gap-1.5">
                {['Open when you miss me', 'Open on a hard day', 'Open when you need a laugh'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddEnvelope(preset)}
                    className="text-[11px] px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            )}

            {canUsePro && (form.envelopes || []).length > 0 && (
              <div className="space-y-2.5">
                {form.envelopes.map((env, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={env.title}
                        onChange={(e) => handleUpdateEnvelope(idx, 'title', e.target.value)}
                        placeholder={`Envelope ${idx + 1} label`}
                        className="flex-1 px-2.5 py-1.5 rounded border border-stone-300 text-xs font-semibold bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveEnvelope(idx)}
                        className="p-1.5 text-stone-400 hover:text-rose-700 rounded"
                        title="Remove envelope"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={env.message}
                      onChange={(e) => handleUpdateEnvelope(idx, 'message', e.target.value)}
                      placeholder="Write the note inside this envelope..."
                      className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Partner Brand & Zero Watermark */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-white border border-stone-200">
              <label className="text-xs font-semibold text-stone-800 flex items-center gap-1.5 mb-1">
                <Store className="w-3.5 h-3.5 text-rose-800" /> Gift Shop Brand (Optional)
                {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-semibold">PRO</span>}
              </label>
              <input
                type="text"
                disabled={!canUsePro}
                value={form.partnerBrand || ''}
                onClick={() => { if (!canUsePro) onOpenUpgrade?.(); }}
                onChange={(e) => setForm({ ...form, partnerBrand: e.target.value })}
                placeholder="e.g. Bloom Florist Dhaka"
                className="w-full px-2.5 py-1.5 rounded border border-stone-300 text-xs bg-white disabled:bg-stone-100 mt-1"
              />
              <p className="text-[10px] text-stone-400 mt-1">Printed on the top header of exported QR tags.</p>
            </div>

            <div className="p-3.5 rounded-lg bg-white border border-stone-200 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5 text-rose-800" /> Remove Watermark
                  {!canUsePro && <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-semibold">PRO</span>}
                </p>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Hide {BRAND.name} branding on the recipient view.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(canUsePro && form.hideWatermark)}
                onClick={() => {
                  if (!canUsePro) {
                    onOpenUpgrade?.();
                    return;
                  }
                  setForm((prev) => ({ ...prev, hideWatermark: !prev.hideWatermark }));
                }}
                className={`relative w-11 h-6 rounded-full transition flex-shrink-0 ${
                  canUsePro && form.hideWatermark ? 'bg-stone-900' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transform transition ${
                    canUsePro && form.hideWatermark ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Song & Scratch-Off Note */}
        <section className="pt-5 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 mb-1.5">
              Spotify / YouTube Track URL
            </label>
            <input
              type="url"
              value={form.songUrl || ''}
              onChange={(e) => setForm({ ...form, songUrl: e.target.value })}
              placeholder="https://open.spotify.com/track/..."
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 mb-1.5">
              Scratch-Off Reveal Note / Salami
            </label>
            <input
              type="text"
              value={form.scratchText || ''}
              onChange={(e) => setForm({ ...form, scratchText: e.target.value })}
              placeholder="e.g. Dinner tonight or Eid Salami ৳500"
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
            />
          </div>
        </section>

        {/* Handwritten Letter */}
        <section className="pt-5 border-t border-stone-200">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 mb-2">
            05 · Personal Letter
          </label>
          <textarea
            rows={5}
            value={form.letter}
            onChange={(e) => setForm({ ...form, letter: e.target.value })}
            className="w-full px-3 py-2.5 rounded-lg border border-stone-300 text-sm leading-relaxed focus:outline-none focus:border-stone-900"
          />
        </section>

        {/* Link Validity */}
        {!isEditing && (
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-stone-900">Link Validity</p>
              <p className="text-[11px] text-stone-500">
                {usingEventPass
                  ? 'Event Pass keeps this link live for 365 days.'
                  : canUsePro
                    ? 'Pro links stay active for 30 or 365 days.'
                    : `Free Trial links expire automatically after ${FREE_VALIDITY_HOURS} hours.`}
              </p>
            </div>
            <select
              value={usingEventPass ? 8760 : canUsePro ? expiryHours : FREE_VALIDITY_HOURS}
              disabled={!canUsePro || usingEventPass}
              onChange={(e) => setExpiryHours(Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 disabled:opacity-75"
            >
              <option value={FREE_VALIDITY_HOURS}>{FREE_VALIDITY_HOURS} Hours (Free Trial)</option>
              {canUsePro && <option value={720}>30 Days (Pro)</option>}
              {canUsePro && <option value={8760}>365 Days (Pro / Event Pass)</option>}
            </select>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {savedNotice && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 flex-shrink-0 text-emerald-700" />
            <span>{savedNotice}</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => onPreviewData(template, form, shareSlug)}
            className="py-3 px-4 rounded-lg border border-stone-300 hover:border-stone-500 font-semibold text-sm text-stone-800 flex items-center justify-center gap-2 transition"
          >
            <Eye className="w-4 h-4" /> Preview Card
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => (isFreeOutOfCredits ? onOpenUpgrade?.() : handleSaveOrCreate(false))}
            className="py-3 px-4 rounded-lg bg-rose-800 hover:bg-rose-900 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? <Save className="w-4 h-4" /> : needsSignatureUnlock ? <Crown className="w-4 h-4 text-amber-200" /> : null}
            {isEditing
              ? 'Save Changes'
              : isFreeOutOfCredits
                ? 'Unlock Event Pass (৳79) to Publish'
                : needsSignatureUnlock
                  ? 'Unlock Signature Edition (৳79)'
                  : usingEventPass
                    ? 'Publish with Event Pass'
                    : 'Publish Card'}
          </button>
        </div>

        {/* Inline Signature Edition Publish Conversion Gate */}
        {signatureGateOpen && needsSignatureUnlock && (
          <div className="p-5 rounded-xl bg-[#FAF7F2] border-2 border-stone-900 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-800">
                  Signature Edition Ready
                </p>
                <h3 className="serif-luxury text-xl font-semibold text-stone-900 mt-0.5">
                  Unlock &ldquo;{template.title}&rdquo; for ৳79
                </h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  An Event Pass (৳79 one-time via bKash or Nagad) publishes this Signature Edition for <strong>365 days</strong> with up to 10 photos, gold foil letterpress, printed envelope liner, custom MP3, and printable QR tag.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignatureGateOpen(false)}
                className="text-xs text-stone-500 hover:text-stone-900 font-semibold"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSignatureGateOpen(false);
                  onOpenUpgrade?.();
                }}
                className="flex-1 min-w-[200px] py-2.5 px-4 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
              >
                <Crown className="w-3.5 h-3.5" /> Get Event Pass (৳79) / Pro
              </button>
              {remainingFreeCredits > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveOrCreate(true)}
                  className="py-2.5 px-4 rounded-lg bg-white border border-stone-300 hover:border-stone-500 text-stone-700 text-xs font-semibold transition"
                >
                  Publish as Free Standard (12h) instead
                </button>
              )}
            </div>
          </div>
        )}

        {/* Share Link & Printable QR Tag */}
        {shareUrl && (
          <div className="p-5 rounded-xl bg-[#FAF7F2] border border-stone-200 text-center space-y-4">
            <div>
              <h3 className="serif-luxury text-xl font-semibold text-stone-900">Your card is ready</h3>
              <p className="text-xs text-stone-600 mt-1">
                Share with {form.recipient} · Secret PIN: <span className="font-mono font-bold text-stone-900">{form.pin}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 rounded-lg bg-white border border-stone-300 text-xs text-stone-800 font-mono"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div ref={qrContainerRef} className="bg-white p-3 rounded-lg border border-stone-200 inline-block">
                <QRCodeSVG value={shareUrl} size={140} includeMargin />
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`I made a private card for you on ${BRAND.name}. Open it here (PIN: ${form.pin}): ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
                >
                  Share on WhatsApp
                </a>
                <button
                  type="button"
                  disabled={downloadingTag}
                  onClick={() => generateQrTagPng(false)}
                  className="px-4 py-2 rounded-lg bg-rose-800 hover:bg-rose-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingTag ? 'Generating...' : 'Download QR Gift Tag'}
                </button>
                {canUsePro && (
                  <button
                    type="button"
                    disabled={downloadingTag}
                    onClick={() => generateQrTagPng(true)}
                    className="px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    4-Up A4 Sheet
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onPreviewData(template, form, shareSlug)}
                  className="px-4 py-2 rounded-lg bg-white border border-stone-300 text-stone-800 hover:border-stone-500 text-xs font-semibold"
                >
                  Open Card
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Live Interactive Studio Preview (Desktop Split-Screen) */}
      <aside className="hidden lg:block sticky top-20 space-y-3">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
              Live Card Preview
            </p>
            <div className="flex gap-1 bg-stone-100 p-0.5 rounded-lg">
              {[
                { id: 'cover', label: 'Cover' },
                { id: 'envelope', label: 'Seal' },
                { id: 'letter', label: 'Letter' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLiveTab(tab.id)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                    liveTab === tab.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Phone Mockup Frame */}
          <div
            className={`relative w-full h-[540px] rounded-[28px] bg-gradient-to-b ${previewTheme.bg} text-white overflow-hidden shadow-xl border border-stone-900/20 p-5 flex flex-col justify-between text-center ${
              previewIsBn ? 'font-bn-sans' : ''
            }`}
          >
            <AmbientAtmosphereCanvas atmosphere={form.atmosphere || 'gold_dust'} lightMode={false} />
            <OrnamentalFrame style={form.frameStyle || 'editorial_linen'} lightMode={false} />

            <div className="relative z-10 text-[10px] uppercase tracking-[0.18em] text-amber-200/80 font-semibold pt-2">
              {CENTERPIECE_TYPES.find((c) => c.id === form.centerpiece)?.label?.split('&')[0]?.trim() || 'Keepsake'}
            </div>

            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-2">
              {liveTab === 'cover' && (
                <div className="space-y-2.5 fade-slide-up">
                  {form.partnerBrand && (
                    <p className="text-[9px] uppercase tracking-[0.22em] text-amber-200/80 font-semibold">
                      {form.partnerBrand}
                    </p>
                  )}
                  <div className="flex justify-center pb-1">
                    <MonogramCrest text={previewSeal} style={form.crestStyle || 'wax_stamp'} size="md" />
                  </div>
                  <p className={`${previewIsBn ? 'font-bn-serif text-sm' : 'handwritten text-xl'} text-amber-200`}>
                    {previewIsBn ? `${form.recipient}-এর জন্য` : `For ${form.recipient || 'Someone Special'}`}
                  </p>
                  <h3
                    className={`${previewIsBn ? 'font-bn-serif' : previewFont.titleClass} ${
                      previewFont.id === 'modern_editorial' && !previewIsBn ? 'text-xl' : 'text-3xl'
                    } font-bold leading-tight ${form.foilTitle ? 'foil-gold-text' : ''}`}
                  >
                    {form.customTitle || 'Untitled Card'}
                  </h3>
                  <p className="text-xs text-white/80 leading-relaxed max-w-[230px] mx-auto">
                    {form.customSubtitle}
                  </p>
                </div>
              )}

              {liveTab === 'envelope' && (
                <div className="scale-[0.86] origin-center fade-slide-up flex flex-col items-center">
                  <SealedLinenEnvelope
                    recipient={form.recipient}
                    sender={form.sender}
                    waxSealText={previewSeal}
                    liner={form.envelopeLiner || 'minimal_stripe'}
                    crestStyle={form.crestStyle || 'wax_stamp'}
                    opening={previewEnvelopeOpen}
                    onOpen={() => setPreviewEnvelopeOpen((o) => !o)}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewEnvelopeOpen((o) => !o)}
                    className="text-[11px] text-amber-200/90 hover:text-white underline -mt-1"
                  >
                    {previewEnvelopeOpen ? 'Close envelope flap' : 'Peek inside envelope liner'}
                  </button>
                </div>
              )}

              {liveTab === 'letter' && (
                <div
                  className={`w-full rounded-xl p-4 text-left max-h-[370px] overflow-y-auto border shadow-xl fade-slide-up paper-cotton-grain ${previewPaper.cardClass}`}
                >
                  <div className="flex justify-center mb-1.5">
                    <MonogramCrest
                      text={previewSeal}
                      style={form.crestStyle || 'wax_stamp'}
                      size="sm"
                      lightMode={previewPaper.id !== 'midnight_velvet' && (form.crestStyle || 'wax_stamp') !== 'wax_stamp'}
                    />
                  </div>
                  <p className={`text-center font-semibold text-[10px] mb-2 tracking-wide ${previewPaper.accentClass}`}>
                    For {form.recipient || 'You'}
                  </p>
                  <p
                    className={`${
                      previewIsBn
                        ? 'font-bn-serif text-xs leading-6'
                        : previewFont.id === 'modern_editorial'
                          ? 'text-xs leading-6'
                          : previewFont.id === 'heritage_serif'
                            ? 'serif-luxury text-xs leading-6'
                            : 'handwritten text-base leading-6'
                    } whitespace-pre-line`}
                  >
                    {form.letter}
                  </p>
                  <p className={`text-right text-xs font-medium mt-3 ${previewPaper.accentClass}`}>
                    — {form.sender || 'Me'}
                  </p>
                </div>
              )}
            </div>

            <div className="relative z-10 text-[10px] text-white/50 pb-1">
              {canUsePro && form.hideWatermark
                ? form.partnerBrand || ''
                : form.partnerBrand
                  ? `Presented by ${form.partnerBrand}`
                  : `${BRAND.name} · PIN ${form.pin || '1234'}`}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPreviewData(template, form, shareSlug)}
            className="w-full py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            <Eye className="w-3.5 h-3.5" /> Open Full Interactive Preview
          </button>
        </div>
      </aside>
      </div>
    </div>
  );
}
