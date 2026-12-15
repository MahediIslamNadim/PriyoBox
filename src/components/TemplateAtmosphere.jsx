import React, { useEffect, useRef } from 'react';

/* ============================================================================
 * 1. Artisanal Ornamental Frames (Mughal Arch, Boishakh Folk, Editorial, Celestial)
 * ============================================================================ */
export function OrnamentalFrame({ style = 'editorial_linen', lightMode = false }) {
  const strokeMain = lightMode ? 'rgba(136, 19, 55, 0.28)' : 'rgba(253, 230, 138, 0.34)';
  const strokeSoft = lightMode ? 'rgba(136, 19, 55, 0.14)' : 'rgba(253, 230, 138, 0.16)';

  if (style === 'royal_mughal') {
    return (
      <svg
        viewBox="0 0 410 745"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
        aria-hidden="true"
      >
        {/* Outer gold hairline */}
        <rect x="14" y="14" width="382" height="717" rx="22" fill="none" stroke={strokeMain} strokeWidth="1.2" />
        {/* Inner Mughal cusped arch */}
        <path
          d="M28 96 Q28 46 84 44 Q148 42 205 22 Q262 42 326 44 Q382 46 382 96 L382 695 Q382 718 358 718 L52 718 Q28 718 28 695 Z"
          fill="none"
          stroke={strokeMain}
          strokeWidth="1.4"
        />
        {/* Subtle inner filigree echo */}
        <path
          d="M36 102 Q36 56 88 53 Q150 50 205 32 Q260 50 322 53 Q374 56 374 102 L374 689 Q374 710 352 710 L58 710 Q36 710 36 689 Z"
          fill="none"
          stroke={strokeSoft}
          strokeWidth="0.9"
        />
        {/* Top crown finial */}
        <circle cx="205" cy="22" r="3.5" fill={strokeMain} />
        <circle cx="205" cy="14" r="2" fill={strokeMain} />
        {/* Bottom lotus diamond */}
        <polygon points="205,705 213,718 205,726 197,718" fill="none" stroke={strokeMain} strokeWidth="1.1" />
        {/* Corner rosettes */}
        {[
          [32, 700],
          [378, 700],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r="5" fill="none" stroke={strokeMain} strokeWidth="1" />
            <circle cx={cx} cy={cy} r="1.8" fill={strokeMain} />
          </g>
        ))}
      </svg>
    );
  }

  if (style === 'boishakh_folk') {
    return (
      <svg
        viewBox="0 0 410 745"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
        aria-hidden="true"
      >
        <rect x="14" y="14" width="382" height="717" rx="18" fill="none" stroke={strokeMain} strokeWidth="1.5" />
        <rect x="22" y="22" width="366" height="701" rx="12" fill="none" stroke={strokeSoft} strokeWidth="1" strokeDasharray="4 6" />
        {/* Traditional Bengali corner Alpona arcs */}
        <path d="M22 72 Q50 56 72 22" fill="none" stroke={strokeMain} strokeWidth="1.4" />
        <path d="M22 56 Q40 44 56 22" fill="none" stroke={strokeSoft} strokeWidth="1" />
        <path d="M388 72 Q360 56 338 22" fill="none" stroke={strokeMain} strokeWidth="1.4" />
        <path d="M388 56 Q370 44 354 22" fill="none" stroke={strokeSoft} strokeWidth="1" />
        <path d="M22 673 Q50 689 72 723" fill="none" stroke={strokeMain} strokeWidth="1.4" />
        <path d="M388 673 Q360 689 338 723" fill="none" stroke={strokeMain} strokeWidth="1.4" />
        {/* Rice-paste corner dots */}
        {[
          [32, 32],
          [378, 32],
          [32, 713],
          [378, 713],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="3" fill={strokeMain} />
        ))}
      </svg>
    );
  }

  if (style === 'celestial_gold') {
    return (
      <svg
        viewBox="0 0 410 745"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
        aria-hidden="true"
      >
        <rect x="16" y="16" width="378" height="713" rx="24" fill="none" stroke={strokeSoft} strokeWidth="1.1" />
        {/* Four-point celestial star corners */}
        {[
          [32, 34],
          [378, 34],
          [32, 711],
          [378, 711],
        ].map(([x, y], idx) => (
          <path
            key={idx}
            d={`M${x} ${y - 8} L${x + 2.2} ${y - 2.2} L${x + 8} ${y} L${x + 2.2} ${y + 2.2} L${x} ${y + 8} L${x - 2.2} ${y + 2.2} L${x - 8} ${y} L${x - 2.2} ${y - 2.2} Z`}
            fill={strokeMain}
          />
        ))}
        {/* Top subtle meridian arc */}
        <path d="M135 16 Q205 40 275 16" fill="none" stroke={strokeMain} strokeWidth="1" />
        <path d="M135 729 Q205 705 275 729" fill="none" stroke={strokeMain} strokeWidth="1" />
      </svg>
    );
  }

  // Default: Editorial Linen Fine-Art Double Hairline Frame
  return (
    <svg
      viewBox="0 0 410 745"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
      aria-hidden="true"
    >
      <rect x="15" y="15" width="380" height="715" rx="20" fill="none" stroke={strokeMain} strokeWidth="1" />
      <rect x="23" y="23" width="364" height="699" rx="14" fill="none" stroke={strokeSoft} strokeWidth="0.9" />
    </svg>
  );
}

/* ============================================================================
 * 2. Five Bespoke Ambient Canvas Atmospheres
 *    gold_dust | crescent_motes | marigold_petals | rose_petals | rain_mist
 * ============================================================================ */
export function AmbientAtmosphereCanvas({ atmosphere = 'gold_dust', lightMode = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let raf = null;
    const W = 420;
    const H = 780;

    const count = atmosphere === 'rain_mist' ? 46 : atmosphere === 'gold_dust' ? 48 : 28;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy:
        atmosphere === 'rain_mist'
          ? 3.2 + Math.random() * 2.6
          : atmosphere === 'crescent_motes'
            ? -(0.35 + Math.random() * 0.55)
            : 0.35 + Math.random() * 0.55,
      ph: Math.random() * Math.PI * 2,
      sp: 0.018 + Math.random() * 0.025,
      rot: Math.random() * Math.PI * 2,
      colorPick: Math.random(),
    }));

    const tick = () => {
      ctx.clearRect(0, 0, W, H);

      particles.forEach((p) => {
        p.ph += p.sp;

        if (atmosphere === 'rain_mist') {
          p.y += p.vy;
          p.x -= 0.4;
          if (p.y > H + 20) {
            p.y = -20;
            p.x = Math.random() * (W + 40);
          }
          ctx.strokeStyle = lightMode ? 'rgba(100, 116, 139, 0.2)' : 'rgba(226, 232, 240, 0.24)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 2, p.y - 14);
          ctx.stroke();
          return;
        }

        if (atmosphere === 'marigold_petals' || atmosphere === 'rose_petals') {
          p.y += p.vy;
          p.x += Math.sin(p.ph) * 0.48 + p.vx;
          p.rot += 0.014;
          if (p.y > H + 16) {
            p.y = -16;
            p.x = Math.random() * W;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (atmosphere === 'marigold_petals') {
            ctx.fillStyle =
              p.colorPick > 0.45
                ? lightMode
                  ? 'rgba(217, 119, 6, 0.28)'
                  : 'rgba(251, 191, 36, 0.42)'
                : lightMode
                  ? 'rgba(185, 28, 28, 0.22)'
                  : 'rgba(248, 113, 113, 0.36)';
          } else {
            ctx.fillStyle =
              p.colorPick > 0.5
                ? lightMode
                  ? 'rgba(190, 18, 60, 0.22)'
                  : 'rgba(253, 164, 175, 0.36)'
                : lightMode
                  ? 'rgba(159, 18, 57, 0.18)'
                  : 'rgba(254, 205, 211, 0.3)';
          }
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 2.1, p.r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        if (atmosphere === 'crescent_motes') {
          p.y += p.vy;
          p.x += Math.sin(p.ph) * 0.3;
          if (p.y < -12) {
            p.y = H + 12;
            p.x = Math.random() * W;
          }
          const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(p.ph));
          const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.r * 3.2);
          grad.addColorStop(0, lightMode ? `rgba(180, 83, 9, ${alpha * 0.4})` : `rgba(254, 240, 138, ${alpha})`);
          grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
          return;
        }

        // Default: fine gold_dust shimmer
        p.y += p.vy * 0.25;
        if (p.y > H + 10) p.y = -10;
        const al = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(p.ph));
        ctx.fillStyle = lightMode ? `rgba(159, 18, 57, ${al * 0.25})` : `rgba(253, 230, 138, ${al * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = requestAnimationFrame(tick);
    };

    tick();
    return () => raf && cancelAnimationFrame(raf);
  }, [atmosphere, lightMode]);

  return <canvas ref={ref} width={420} height={780} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

/* ============================================================================
 * 3. Bespoke Vector Monogram Crests (5 Selectable Luxury Crest Styles)
 *    wax_stamp | royal_laurel | mughal_medallion | floral_ring | minimal_editorial
 * ============================================================================ */
export function MonogramCrest({
  text = 'PB',
  style = 'wax_stamp',
  size = 'md',
  lightMode = false,
}) {
  const initials = String(text || 'PB').trim().slice(0, 5) || 'PB';
  const dim = size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';
  const txtSize = size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-base' : 'text-[11px]';
  const strokeGold = lightMode ? '#92400e' : '#fde68a';
  const strokeSoft = lightMode ? 'rgba(146,64,14,0.35)' : 'rgba(253,230,138,0.45)';
  const textCol = lightMode ? 'text-stone-900' : 'text-amber-100';

  if (style === 'royal_laurel') {
    return (
      <div className={`relative ${dim} inline-flex items-center justify-center select-none`}>
        <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill={lightMode ? 'rgba(250,247,242,0.85)' : 'rgba(28,25,23,0.45)'} stroke={strokeSoft} strokeWidth="1" />
          {/* Left laurel arc */}
          <path d="M35 66 C18 62 11 46 15 28 C18 19 25 13 33 11" fill="none" stroke={strokeGold} strokeWidth="1.4" strokeLinecap="round" />
          {[
            [18, 52, -35], [14, 42, -15], [15, 31, 10], [20, 21, 35], [27, 14, 55],
          ].map(([cx, cy, r], i) => (
            <ellipse key={`l-${i}`} cx={cx} cy={cy} rx="4.2" ry="1.8" transform={`rotate(${r} ${cx} ${cy})`} fill={strokeGold} opacity="0.88" />
          ))}
          {/* Right laurel arc */}
          <path d="M45 66 C62 62 69 46 65 28 C62 19 55 13 47 11" fill="none" stroke={strokeGold} strokeWidth="1.4" strokeLinecap="round" />
          {[
            [62, 52, 35], [66, 42, 15], [65, 31, -10], [60, 21, -35], [53, 14, -55],
          ].map(([cx, cy, r], i) => (
            <ellipse key={`r-${i}`} cx={cx} cy={cy} rx="4.2" ry="1.8" transform={`rotate(${r} ${cx} ${cy})`} fill={strokeGold} opacity="0.88" />
          ))}
          {/* Top crown dot */}
          <polygon points="40,6 42.5,11 40,14 37.5,11" fill={strokeGold} />
        </svg>
        <span className={`relative z-[1] serif-luxury font-bold tracking-wider ${txtSize} ${textCol}`}>
          {initials}
        </span>
      </div>
    );
  }

  if (style === 'mughal_medallion') {
    return (
      <div className={`relative ${dim} inline-flex items-center justify-center select-none`}>
        <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <rect
            x="17"
            y="17"
            width="46"
            height="46"
            rx="4"
            fill={lightMode ? 'rgba(136,19,55,0.08)' : 'rgba(6,78,59,0.55)'}
            stroke={strokeGold}
            strokeWidth="1.3"
          />
          <rect
            x="17"
            y="17"
            width="46"
            height="46"
            rx="4"
            transform="rotate(45 40 40)"
            fill={lightMode ? 'rgba(250,247,242,0.85)' : 'rgba(12,48,40,0.72)'}
            stroke={strokeGold}
            strokeWidth="1.3"
          />
          <circle cx="40" cy="40" r="21" fill="none" stroke={strokeSoft} strokeWidth="1" strokeDasharray="2 3" />
        </svg>
        <span className={`relative z-[1] serif-luxury font-bold tracking-wider ${txtSize} ${textCol}`}>
          {initials}
        </span>
      </div>
    );
  }

  if (style === 'floral_ring') {
    return (
      <div className={`relative ${dim} inline-flex items-center justify-center select-none`}>
        <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <circle cx="40" cy="40" r="28" fill={lightMode ? 'rgba(253,242,244,0.85)' : 'rgba(76,5,25,0.45)'} stroke={strokeGold} strokeWidth="1.2" />
          <circle cx="40" cy="40" r="24" fill="none" stroke={strokeSoft} strokeWidth="0.9" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 40 40)`}>
              <ellipse cx="40" cy="9" rx="2.6" ry="4.5" fill={strokeGold} opacity="0.85" />
            </g>
          ))}
        </svg>
        <span className={`relative z-[1] serif-luxury font-bold tracking-wider ${txtSize} ${textCol}`}>
          {initials}
        </span>
      </div>
    );
  }

  if (style === 'minimal_editorial') {
    return (
      <div className={`relative ${dim} inline-flex items-center justify-center select-none`}>
        <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <circle cx="40" cy="40" r="32" fill={lightMode ? '#FAF7F2' : 'rgba(24,24,27,0.72)'} stroke={strokeGold} strokeWidth="1.4" />
          <circle cx="40" cy="40" r="26" fill="none" stroke={strokeSoft} strokeWidth="0.9" />
          <circle cx="40" cy="8" r="2" fill={strokeGold} />
          <circle cx="40" cy="72" r="2" fill={strokeGold} />
        </svg>
        <span className={`relative z-[1] serif-luxury font-bold tracking-[0.14em] ${txtSize} ${textCol}`}>
          {initials}
        </span>
      </div>
    );
  }

  // Default: embossed metallic burgundy wax seal stamp
  return (
    <div
      className={`${dim} rounded-full bg-gradient-to-br from-rose-700 via-rose-900 to-[#4c0519] border-2 border-amber-300/80 shadow-xl inline-flex items-center justify-center ring-4 ring-rose-950/20 select-none`}
    >
      <div className="w-[78%] h-[78%] rounded-full border border-amber-200/45 flex items-center justify-center">
        <span className={`serif-luxury font-bold tracking-wider text-amber-100 px-1 truncate ${txtSize}`}>
          {initials}
        </span>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Envelope Interior Liner SVG Patterns (visible inside flap & pocket)
 *    jamdani_weave | mughal_botanical | alpona_lotus | starry_foil | minimal_stripe
 * ============================================================================ */
function EnvelopeLinerSvg({ liner = 'minimal_stripe', uid = 'liner' }) {
  const patId = `env-pat-${liner}-${uid}`;

  if (liner === 'jamdani_weave') {
    return (
      <svg viewBox="0 0 278 140" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={patId} width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#7c2d12" />
            <polygon points="12,2 22,12 12,22 2,12" fill="none" stroke="#fcd34d" strokeWidth="1" opacity="0.65" />
            <polygon points="12,7 17,12 12,17 7,12" fill="#f59e0b" opacity="0.4" />
            <circle cx="12" cy="12" r="1.4" fill="#fef3c7" />
          </pattern>
        </defs>
        <rect width="278" height="140" fill={`url(#${patId})`} />
      </svg>
    );
  }

  if (liner === 'mughal_botanical') {
    return (
      <svg viewBox="0 0 278 140" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={patId} width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill="#064e3b" />
            <path d="M16 2 Q24 10 30 16 Q24 22 16 30 Q8 22 2 16 Q8 10 16 2 Z" fill="none" stroke="#fde68a" strokeWidth="0.9" opacity="0.55" />
            <circle cx="16" cy="16" r="3" fill="none" stroke="#fde68a" strokeWidth="0.9" opacity="0.7" />
            <circle cx="16" cy="16" r="1.2" fill="#fef3c7" />
          </pattern>
        </defs>
        <rect width="278" height="140" fill={`url(#${patId})`} />
      </svg>
    );
  }

  if (liner === 'alpona_lotus') {
    return (
      <svg viewBox="0 0 278 140" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={patId} width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#881337" />
            <circle cx="14" cy="14" r="9" fill="none" stroke="#fffbeb" strokeWidth="0.9" opacity="0.5" />
            <path d="M14 5 Q18 10 14 14 Q10 10 14 5 Z" fill="#fef3c7" opacity="0.55" />
            <path d="M14 23 Q18 18 14 14 Q10 18 14 23 Z" fill="#fef3c7" opacity="0.55" />
            <path d="M5 14 Q10 10 14 14 Q10 18 5 14 Z" fill="#fde68a" opacity="0.45" />
            <path d="M23 14 Q18 10 14 14 Q18 18 23 14 Z" fill="#fde68a" opacity="0.45" />
          </pattern>
        </defs>
        <rect width="278" height="140" fill={`url(#${patId})`} />
      </svg>
    );
  }

  if (liner === 'starry_foil') {
    return (
      <svg viewBox="0 0 278 140" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={patId} width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" fill="#18181b" />
            <path d="M18 10 L19.4 16.6 L26 18 L19.4 19.4 L18 26 L16.6 19.4 L10 18 L16.6 16.6 Z" fill="#fde68a" opacity="0.72" />
            <circle cx="6" cy="6" r="1" fill="#fef3c7" opacity="0.55" />
            <circle cx="30" cy="30" r="0.9" fill="#fef3c7" opacity="0.45" />
          </pattern>
        </defs>
        <rect width="278" height="140" fill={`url(#${patId})`} />
      </svg>
    );
  }

  // Default: minimal French tailoring pinstripe liner
  return (
    <svg viewBox="0 0 278 140" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id={patId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill="#e7ddd0" />
          <line x1="0" y1="0" x2="0" y2="12" stroke="#b59d7c" strokeWidth="1.2" opacity="0.55" />
        </pattern>
      </defs>
      <rect width="278" height="140" fill={`url(#${patId})`} />
    </svg>
  );
}

/* ============================================================================
 * 5. Tactile 3D Wax-Sealed Linen Envelope with Printed Interior Liner
 * ============================================================================ */
export function SealedLinenEnvelope({
  recipient,
  sender,
  waxSealText,
  liner = 'minimal_stripe',
  crestStyle = 'wax_stamp',
  opening = false,
  onOpen,
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative w-[278px] h-[186px] focus:outline-none mb-5"
      style={{ perspective: '950px' }}
      aria-label="Break wax seal and open envelope"
    >
      {/* Envelope body with cotton rag grain */}
      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#FAF6EF] via-[#F5EFE4] to-[#EAE0D0] paper-cotton-grain border border-amber-200/70 shadow-2xl overflow-hidden">
        {/* Printed interior liner visible inside the top pocket when flap lifts */}
        <div
          className="absolute top-0 inset-x-0 h-[108px] pointer-events-none"
          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 96%)' }}
        >
          <EnvelopeLinerSvg liner={liner} uid="pocket" />
        </div>

        {/* Rising ivory stationery card peek when opening */}
        <div
          className={`absolute left-5 right-5 top-5 h-[112px] rounded-lg bg-[#FFFDF9] border border-stone-200 shadow-md flex flex-col items-center justify-center px-3 transition-transform duration-500 ${
            opening ? '-translate-y-7' : 'translate-y-4 opacity-0'
          }`}
        >
          <span className="text-[8px] uppercase tracking-[0.22em] text-rose-800 font-semibold">
            Private Keepsake
          </span>
          <span className="serif-luxury text-xs font-semibold text-stone-800 mt-1 truncate max-w-full">
            For {recipient || 'You'}
          </span>
        </div>

        {/* Subtle bottom-left and bottom-right linen pocket folds */}
        <svg viewBox="0 0 278 186" className="absolute inset-0 w-full h-full pointer-events-none z-[2]">
          <polygon points="0,186 139,96 278,186" fill="#EFE6D6" stroke="#DDD1BC" strokeWidth="1" />
          <polygon points="0,0 112,96 0,186" fill="#F4ECE0" stroke="#E5D9C5" strokeWidth="1" />
          <polygon points="278,0 166,96 278,186" fill="#F4ECE0" stroke="#E5D9C5" strokeWidth="1" />
        </svg>

        {/* Addressee inscription at bottom */}
        <div className="absolute bottom-3.5 inset-x-4 text-center z-[3]">
          <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500 font-semibold">
            Private Correspondence
          </p>
          <p className="serif-luxury text-sm font-semibold text-stone-800 truncate mt-0.5">
            For {recipient || 'You'}
          </p>
          {sender && (
            <p className="text-[10px] text-stone-500 truncate">From {sender}</p>
          )}
        </div>
      </div>

      {/* Animated Top Triangular Flap (3D rotateX with printed interior liner on back) */}
      <div
        className="absolute top-0 left-0 right-0 h-[106px] origin-top transition-transform duration-500 ease-out z-[4]"
        style={{
          transform: opening ? 'rotateX(168deg)' : 'rotateX(0deg)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Front exterior linen flap */}
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          <svg viewBox="0 0 278 106" className="w-full h-full drop-shadow-md">
            <polygon points="0,0 278,0 139,102" fill="#FBF8F3" stroke="#D9CBB4" strokeWidth="1.2" />
          </svg>
        </div>
        {/* Back interior printed liner face */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            transform: 'rotateX(180deg)',
            backfaceVisibility: 'hidden',
            clipPath: 'polygon(0 0, 100% 0, 50% 96%)',
          }}
        >
          <EnvelopeLinerSvg liner={liner} uid="flap" />
        </div>
      </div>

      {/* Embossed Crest / Wax Seal Monogram */}
      <div
        className={`absolute left-1/2 top-[92px] -translate-x-1/2 -translate-y-1/2 z-[5] transition-all duration-400 ${
          opening ? 'scale-125 opacity-0' : 'group-hover:scale-105'
        }`}
      >
        <MonogramCrest text={waxSealText || 'PB'} style={crestStyle || 'wax_stamp'} size="md" />
      </div>
    </button>
  );
}

/* ============================================================================
 * 4. Paper Finish Classes for the Handwritten Letter
 * ============================================================================ */
export const PAPER_FINISHES = [
  {
    id: 'ivory_cotton',
    label: 'Ivory Cotton',
    swatch: '#FAF7F2',
    cardClass: 'bg-[#FAF7F2] text-stone-900 border-stone-300',
    accentClass: 'text-rose-800',
  },
  {
    id: 'warm_parchment',
    label: 'Warm Parchment',
    swatch: '#F5EAD6',
    cardClass: 'bg-[#F5EAD6] text-amber-950 border-amber-300/80',
    accentClass: 'text-amber-900',
  },
  {
    id: 'blush_silk',
    label: 'Blush Silk',
    swatch: '#FDF2F4',
    cardClass: 'bg-[#FDF2F4] text-rose-950 border-rose-200',
    accentClass: 'text-rose-800',
  },
  {
    id: 'midnight_velvet',
    label: 'Midnight Velvet',
    swatch: '#18181B',
    cardClass: 'bg-[#18181B] text-amber-50 border-amber-300/40',
    accentClass: 'text-amber-300',
  },
];

export const FRAME_STYLES = [
  { id: 'editorial_linen', label: 'Editorial Linen' },
  { id: 'royal_mughal', label: 'Royal Mughal Arch' },
  { id: 'boishakh_folk', label: 'Boishakh Alpona Trim' },
  { id: 'celestial_gold', label: 'Celestial Gold Foil' },
];

export const ATMOSPHERE_STYLES = [
  { id: 'gold_dust', label: 'Champagne Gold Dust' },
  { id: 'crescent_motes', label: 'Warm Lantern Embers' },
  { id: 'marigold_petals', label: 'Marigold & Crimson Petals' },
  { id: 'rose_petals', label: 'Botanical Rose Petals' },
  { id: 'rain_mist', label: 'Quiet Silver Rain' },
];

export const ENVELOPE_LINERS = [
  { id: 'minimal_stripe', label: 'Tailored Pinstripe', swatch: '#d6c6b2' },
  { id: 'jamdani_weave', label: 'Dhaka Jamdani Weave', swatch: '#b45309' },
  { id: 'mughal_botanical', label: 'Mughal Emerald Lattice', swatch: '#065f46' },
  { id: 'alpona_lotus', label: 'Boishakh Alpona Lotus', swatch: '#9f1239' },
  { id: 'starry_foil', label: 'Midnight Gold Starlight', swatch: '#18181b' },
];

export const CREST_STYLES = [
  { id: 'wax_stamp', label: 'Burgundy Wax Seal' },
  { id: 'royal_laurel', label: 'Royal Laurel Wreath' },
  { id: 'mughal_medallion', label: 'Mughal Octagon Medallion' },
  { id: 'floral_ring', label: 'Botanical Floral Ring' },
  { id: 'minimal_editorial', label: 'Minimal Editorial Circle' },
];

export const FONT_PAIRINGS = [
  {
    id: 'heritage_serif',
    label: 'Heritage Serif',
    titleClass: 'serif-luxury',
    subtitleClass: 'serif-luxury italic',
    bodyClass: '',
  },
  {
    id: 'calligraphy',
    label: 'Handwritten Calligraphy',
    titleClass: 'handwritten',
    subtitleClass: 'serif-luxury italic',
    bodyClass: '',
  },
  {
    id: 'modern_editorial',
    label: 'Modern Editorial',
    titleClass: 'uppercase tracking-[0.14em] font-semibold',
    subtitleClass: 'tracking-wide',
    bodyClass: '',
  },
  {
    id: 'bangla_kabbo',
    label: 'Bangla Kabbo Serif',
    titleClass: 'font-bn-serif',
    subtitleClass: 'font-bn-sans',
    bodyClass: 'font-bn-sans',
  },
];

export function getFontPairing(fontPairingId, lang = 'en') {
  const found = FONT_PAIRINGS.find((f) => f.id === fontPairingId);
  if (found) return found;
  return lang === 'bn' ? FONT_PAIRINGS[3] : FONT_PAIRINGS[0];
}
