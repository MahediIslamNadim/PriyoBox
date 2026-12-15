import { THEMES } from '../data/templates';
import { BRAND } from '../config/brand';

function wrapLines(ctx, text, maxWidth, maxLines = 10) {
  const words = String(text || '').replace(/\r/g, '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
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

async function loadImageSafe(url) {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const PAPER_PALETTES = {
  ivory_cotton: {
    sheet: '#FAF7F2',
    sheetBorder: 'rgba(28, 25, 23, 0.08)',
    title: '#1C1917',
    subtitle: '#57534E',
    body: '#292524',
    accent: '#9F1239',
    divider: '#D6D3D1',
    polaroidBg: '#FFFFFF',
    polaroidBorder: '#E7E5E4',
    polaroidCaption: '#44403C',
  },
  warm_parchment: {
    sheet: '#F5EAD6',
    sheetBorder: 'rgba(120, 53, 15, 0.22)',
    title: '#451A03',
    subtitle: '#78350F',
    body: '#451A03',
    accent: '#92400E',
    divider: '#D6B88D',
    polaroidBg: '#FFFDF8',
    polaroidBorder: '#E5D3B3',
    polaroidCaption: '#78350F',
  },
  blush_silk: {
    sheet: '#FDF2F4',
    sheetBorder: 'rgba(159, 18, 57, 0.16)',
    title: '#4C0519',
    subtitle: '#881337',
    body: '#4C0519',
    accent: '#9F1239',
    divider: '#F3D0D8',
    polaroidBg: '#FFFFFF',
    polaroidBorder: '#F3D0D8',
    polaroidCaption: '#881337',
  },
  midnight_velvet: {
    sheet: '#18181B',
    sheetBorder: 'rgba(253, 230, 138, 0.32)',
    title: '#FEF3C7',
    subtitle: '#D4D4D8',
    body: '#F4F4F5',
    accent: '#FCD34D',
    divider: 'rgba(253, 230, 138, 0.32)',
    polaroidBg: '#27272A',
    polaroidBorder: '#3F3F46',
    polaroidCaption: '#FDE68A',
  },
};

export async function downloadKeepsakeStoryPoster(data) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const theme = THEMES.find((t) => t.id === data.theme) || THEMES[0];
  const baseColor = theme.swatch || '#881337';
  const palette = PAPER_PALETTES[data.paperStyle] || PAPER_PALETTES.ivory_cotton;

  // Deep editorial backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, baseColor);
  bg.addColorStop(1, '#12080d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ornamental stationery border matching frameStyle
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 36);
  ctx.stroke();

  if (data.frameStyle === 'boishakh_folk') {
    ctx.save();
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 74, 74, W - 148, H - 148, 28);
    ctx.stroke();
    ctx.restore();
  } else if (data.frameStyle === 'royal_mughal') {
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 74);
    ctx.quadraticCurveTo(W / 2, 24, W - 220, 74);
    ctx.stroke();
  }

  // Inner tactile paper sheet matching paperStyle
  ctx.fillStyle = palette.sheet;
  drawRoundedRect(ctx, 92, 130, W - 184, H - 290, 28);
  ctx.fill();
  ctx.strokeStyle = palette.sheetBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Monogram Crest at top of sheet (matches chosen crestStyle)
  const monogram =
    (data.waxSeal && data.waxSeal.trim()) ||
    `${(data.sender || 'P').trim().charAt(0).toUpperCase()}&${(data.recipient || 'B').trim().charAt(0).toUpperCase()}`;
  const crestStyle = data.crestStyle || 'wax_stamp';

  ctx.save();
  if (crestStyle === 'mughal_medallion') {
    ctx.translate(W / 2, 130);
    ctx.fillStyle = '#064e3b';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.fillRect(-42, -42, 84, 84);
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0c3028';
    ctx.fillRect(-42, -42, 84, 84);
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.restore();
  } else if (crestStyle === 'royal_laurel' || crestStyle === 'minimal_editorial') {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(W / 2, 130, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 130, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W / 2, 130, 39, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (crestStyle === 'floral_ring') {
    ctx.fillStyle = '#4C0519';
    ctx.beginPath();
    ctx.arc(W / 2, 130, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(a) * 60, 130 + Math.sin(a) * 60, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#9F1239';
    ctx.beginPath();
    ctx.arc(W / 2, 130, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 130, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(monogram.slice(0, 5), W / 2, 132);
  ctx.textBaseline = 'alphabetic';

  // Header & Title
  ctx.fillStyle = palette.accent;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`FOR ${(data.recipient || 'SOMEONE SPECIAL').toUpperCase()}`, W / 2, 246);

  if (data.foilTitle && data.paperStyle === 'midnight_velvet') {
    const foilGrad = ctx.createLinearGradient(220, 290, 860, 340);
    foilGrad.addColorStop(0, '#FEF3C7');
    foilGrad.addColorStop(0.5, '#F5D07A');
    foilGrad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = foilGrad;
  } else {
    ctx.fillStyle = palette.title;
  }
  const titleFont =
    data.fontPairing === 'calligraphy' && data.lang !== 'bn'
      ? 'bold 72px "Dancing Script", Georgia, cursive'
      : data.fontPairing === 'modern_editorial' && data.lang !== 'bn'
        ? '600 50px "Plus Jakarta Sans", sans-serif'
        : 'bold 64px "Playfair Display", "Noto Serif Bengali", Georgia, serif';
  ctx.font = titleFont;
  const titleText =
    data.fontPairing === 'modern_editorial' && data.lang !== 'bn'
      ? (data.customTitle || 'A Private Note').toUpperCase()
      : data.customTitle || 'A Private Note';
  ctx.fillText(titleText.slice(0, 28), W / 2, 330);

  if (data.customSubtitle) {
    ctx.fillStyle = palette.subtitle;
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText(data.customSubtitle.slice(0, 46), W / 2, 386);
  }

  // Optional hero Polaroid photo
  const firstPhoto = (Array.isArray(data.photos) ? data.photos : []).find((p) => p?.url);
  const loadedImg = firstPhoto ? await loadImageSafe(firstPhoto.url) : null;

  let textStartY = 470;
  if (loadedImg) {
    const frameW = 680;
    const frameH = 560;
    const fx = (W - frameW) / 2;
    const fy = 435;

    ctx.fillStyle = palette.polaroidBg;
    ctx.shadowColor = 'rgba(28, 25, 23, 0.14)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, fx, fy, frameW, frameH + 74, 18);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = palette.polaroidBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cover-crop photo into frame
    const imgRatio = loadedImg.width / loadedImg.height;
    const boxRatio = (frameW - 44) / (frameH - 22);
    let sx = 0;
    let sy = 0;
    let sw = loadedImg.width;
    let sh = loadedImg.height;
    if (imgRatio > boxRatio) {
      sw = loadedImg.height * boxRatio;
      sx = (loadedImg.width - sw) / 2;
    } else {
      sh = loadedImg.width / boxRatio;
      sy = (loadedImg.height - sh) / 2;
    }
    ctx.save();
    drawRoundedRect(ctx, fx + 22, fy + 22, frameW - 44, frameH - 22, 10);
    ctx.clip();
    ctx.drawImage(loadedImg, sx, sy, sw, sh, fx + 22, fy + 22, frameW - 44, frameH - 22);
    ctx.restore();

    if (firstPhoto.caption) {
      ctx.fillStyle = palette.polaroidCaption;
      ctx.font = '600 28px "Dancing Script", "Noto Serif Bengali", Georgia, serif';
      ctx.fillText(firstPhoto.caption.slice(0, 38), W / 2, fy + frameH + 46);
    }

    textStartY = fy + frameH + 145;
  } else {
    // Divider line
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(340, 445);
    ctx.lineTo(740, 445);
    ctx.stroke();
    textStartY = 530;
  }

  // Letter excerpt
  ctx.fillStyle = palette.body;
  ctx.font = '32px "Playfair Display", "Noto Serif Bengali", Georgia, serif';
  const maxLines = loadedImg ? 8 : 16;
  const lines = wrapLines(ctx, data.letter || '', W - 280, maxLines);
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, textStartY + idx * 54);
  });

  // Sender signature
  ctx.fillStyle = palette.accent;
  ctx.font = 'italic 42px Georgia, serif';
  ctx.fillText(`— ${data.sender || 'With love'}`, W / 2, H - 235);

  // Subtle bottom branding (respects Pro Zero Watermark)
  if (!data.hideWatermark) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.partnerBrand ? `Presented by ${data.partnerBrand}` : `${BRAND.name} · ${BRAND.domain}`, W / 2, H - 94);
  }

  const pngUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = pngUrl;
  a.download = `${BRAND.name.toLowerCase()}-keepsake-${(data.recipient || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
}
