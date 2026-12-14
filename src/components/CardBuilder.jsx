import React, { useRef, useState } from 'react';
import { ArrowLeft, Eye, Sparkles, Upload, Mic, Video, Loader2, Copy, Check, Square, Crown, Lock, AlertCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { createSurprisePage, uploadMediaFile, isSupabaseConfigured, MEDIA_LIMITS, checkRateLimit } from '../lib/supabase';
import { THEMES } from '../data/templates';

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

export default function CardBuilder({ template, user, isPro = false, onOpenUpgrade, onBack, onPreviewData }) {
  const [form, setForm] = useState(() => structuredClone(template.defaults));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shareSlug, setShareSlug] = useState('');
  const [copied, setCopied] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(null);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaPaths, setMediaPaths] = useState([]);
  const [expiryHours, setExpiryHours] = useState(isPro ? 720 : 72);
  const [customSlug, setCustomSlug] = useState('');
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);

  const maxFreePhotos = 3;
  const shareUrl = shareSlug ? `${window.location.origin}/?p=${shareSlug}` : '';

  const handlePhotoUpload = async (idx, file) => {
    if (!file) return;
    setErrorMsg('');
    if (!isPro && idx >= maxFreePhotos) {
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

  const handleVoiceUpload = async (file) => {
    if (!file) return;
    setErrorMsg('');
    if (!isPro) {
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

  const toggleRecording = async () => {
    setErrorMsg('');
    if (!isPro) {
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
    if (!isPro) {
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

  const handleCreatePage = async () => {
    setErrorMsg('');
    if (!isPro) {
      const limit = checkRateLimit();
      if (!limit.allowed) {
        setErrorMsg('Free limit reached: Maximum 3 cards per hour. Upgrade to Pro for unlimited cards!');
        onOpenUpgrade?.();
        return;
      }
    }
    setSaving(true);
    try {
      const effectiveHours = isPro ? expiryHours : 72;
      const effectiveSlug = isPro ? customSlug : '';
      const res = await createSurprisePage(template.id, form, mediaPaths, effectiveHours, effectiveSlug, isPro);
      setShareSlug(res.slug);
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

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to templates
      </button>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-rose-100 shadow-xl space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{template.emoji}</span>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Customize {template.title}</h1>
              <p className="text-xs text-slate-500">
                {isSupabaseConfigured
                  ? user
                    ? 'Signed in — your box will be saved to My Boxes.'
                    : 'Zero-signup mode — creates an instant shareable link.'
                  : 'Local Demo Mode — add .env Supabase keys for cloud short links.'}
              </p>
            </div>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1 transition"
            >
              <Crown className="w-3.5 h-3.5 text-amber-600" /> Unlock Pro
            </button>
          )}
        </div>

        {/* 1. Custom Headline & Names */}
        <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-700">1. Headline, Names &amp; PIN</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Main Title (e.g. Happy Birthday)</label>
              <input
                type="text"
                value={form.customTitle}
                onChange={(e) => setForm({ ...form, customTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={form.customSubtitle}
                onChange={(e) => setForm({ ...form, customSubtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Recipient Name</label>
              <input
                type="text"
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
              <input
                type="text"
                value={form.sender}
                onChange={(e) => setForm({ ...form, sender: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Secret PIN</label>
              <input
                type="text"
                maxLength={8}
                value={form.pin}
                onChange={(e) => setForm({ ...form, pin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tracking-widest bg-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Theme, Language & Date */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">2. Theme, Language &amp; Countdown</h2>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm({ ...form, theme: t.id })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r ${t.bg} ${
                  form.theme === t.id ? 'ring-2 ring-amber-400 ring-offset-2' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Card Language</label>
              <select
                value={form.lang}
                onChange={(e) => setForm({ ...form, lang: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Optional)</label>
              <input
                type="text"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="e.g. 21"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Date (Countdown)</label>
              <input
                type="date"
                value={form.bdayDate}
                onChange={(e) => setForm({ ...form, bdayDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">First Met / Anniversary Date</label>
              <input
                type="date"
                value={form.firstMetDate || ''}
                onChange={(e) => setForm({ ...form, firstMetDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              />
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Custom Link Name</span>
                {!isPro && (
                  <button type="button" onClick={onOpenUpgrade} className="text-amber-700 font-bold flex items-center gap-0.5">
                    <Lock className="w-3 h-3" /> Pro
                  </button>
                )}
              </label>
              <input
                type="text"
                value={customSlug}
                disabled={!isPro}
                onChange={(e) => setCustomSlug(e.target.value)}
                onClick={() => { if (!isPro) onOpenUpgrade?.(); }}
                placeholder={isPro ? 'e.g. happy-birthday-mim' : 'Pro feature — custom slug'}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* 3. 5 Reasons */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            3. Five Reasons Why They Are Special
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
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-rose-500"
                placeholder={`Reason ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* 4. Photos */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            4. Memory Photos ({isPro ? 'Up to 5 Polaroids' : '3 Free • 5 with Pro'})
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {form.photos.map((p, i) => {
              const locked = !isPro && i >= maxFreePhotos;
              return (
                <div
                  key={i}
                  className={`p-3 rounded-xl border flex flex-col gap-2 ${
                    locked ? 'border-amber-200 bg-amber-50/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      {p.url && <img src={p.url} alt="" className="w-10 h-10 rounded-lg object-cover border border-slate-300" />}
                      {locked ? (
                        <button
                          type="button"
                          onClick={onOpenUpgrade}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800"
                        >
                          <Lock className="w-3.5 h-3.5" /> Photo #{i + 1} (Pro)
                        </button>
                      ) : (
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingPhoto === i ? 'Uploading...' : p.url ? `Change Photo #${i + 1}` : `Upload Photo #${i + 1}`}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePhotoUpload(i, e.target.files[0])}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={p.caption}
                    disabled={locked}
                    onChange={(e) => {
                      const next = [...form.photos];
                      next[i].caption = e.target.value;
                      setForm({ ...form, photos: next });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white disabled:bg-slate-100"
                    placeholder="Polaroid caption..."
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Voice & Video */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800">5. Voice Message</label>
              {!isPro && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">PRO</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white ${
                  recording ? 'bg-red-600 animate-pulse' : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {recording ? 'Stop' : 'Record'}
              </button>
              {isPro ? (
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer hover:border-rose-300">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingVoice ? 'Uploading...' : form.voiceUrl ? 'Audio ✓' : 'Upload Audio'}
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleVoiceUpload(e.target.files[0])} />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-amber-200 text-amber-800 text-xs font-semibold"
                >
                  <Lock className="w-3.5 h-3.5" /> Unlock Audio
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800">6. Party Video (.mp4)</label>
              {!isPro && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">PRO</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isPro ? (
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer hover:border-rose-300">
                  <Video className="w-3.5 h-3.5 text-rose-600" />
                  {uploadingVideo ? 'Uploading...' : form.videoUrl ? 'Video Ready ✓' : 'Upload Video'}
                  <input type="file" accept="video/*" className="hidden" onChange={(e) => handleVideoUpload(e.target.files[0])} />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-amber-200 text-amber-800 text-xs font-semibold"
                >
                  <Lock className="w-3.5 h-3.5" /> Unlock Video
                </button>
              )}
              {form.videoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, videoUrl: '' })}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 6B. Our Song & Scratch-Off Gift */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Our Song (Spotify / YouTube URL)
            </label>
            <input
              type="url"
              value={form.songUrl || ''}
              onChange={(e) => setForm({ ...form, songUrl: e.target.value })}
              placeholder="https://open.spotify.com/track/..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Scratch-Off Secret Gift
            </label>
            <input
              type="text"
              value={form.scratchText || ''}
              onChange={(e) => setForm({ ...form, scratchText: e.target.value })}
              placeholder="e.g. Dinner date tonight!"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        {/* 7. Letter */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            7. Handwritten Letter
          </label>
          <textarea
            rows={4}
            value={form.letter}
            onChange={(e) => setForm({ ...form, letter: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-rose-500"
          />
        </div>

        {/* Auto-Expiry */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-amber-900">⏳ Link Validity</p>
            <p className="text-[11px] text-amber-800">
              {isPro ? 'Pro account: keep links active up to 365 days.' : 'Free account: links expire after 72 hours.'}
            </p>
          </div>
          <select
            value={isPro ? expiryHours : 72}
            disabled={!isPro}
            onChange={(e) => setExpiryHours(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-bold text-amber-950 disabled:opacity-75"
          >
            <option value={72}>72 Hours (Free)</option>
            {isPro && <option value={720}>30 Days (Pro)</option>}
            {isPro && <option value={8760}>365 Days (Pro)</option>}
          </select>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onPreviewData(template, form)}
            className="py-3 px-4 rounded-2xl border border-slate-200 hover:border-rose-300 font-bold text-sm text-slate-800 flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" /> Preview Live
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleCreatePage}
            className="py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-200 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Create My Page
          </button>
        </div>

        {/* Generated Share Link + QR */}
        {shareUrl && (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
            <h3 className="font-extrabold text-emerald-900 mb-1">🎉 Your PriyoBox is Ready!</h3>
            <p className="text-xs text-emerald-700 mb-3">
              Share this link with {form.recipient} (PIN: <span className="font-mono font-bold">{form.pin}</span>)
            </p>
            <div className="flex items-center gap-2 mb-4">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs text-slate-800"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="bg-white p-3 rounded-xl shadow-sm inline-block">
                <QRCodeSVG value={shareUrl} size={120} />
              </div>
              <div className="flex gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`I made a PriyoBox surprise for you! 🎁 Open it here (PIN: ${form.pin}): ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold"
                >
                  Share on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => onPreviewData(template, form)}
                  className="px-4 py-2 rounded-full bg-white border border-emerald-300 text-emerald-800 text-xs font-bold"
                >
                  Open Page
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}