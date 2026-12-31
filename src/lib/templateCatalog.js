import {
  CATEGORIES,
  CENTERPIECE_TYPES,
  PHOTO_LAYOUTS,
  SIGNATURE_TEMPLATE_IDS,
  TEMPLATES,
  THEMES,
} from '../data/templates.js';

const VALID_TIERS = new Set(['free', 'signature']);
const URL_FIELDS = ['venueUrl', 'bgmUrl', 'songUrl', 'voiceUrl', 'videoUrl'];

function isSafeOptionalUrl(value) {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function collectDuplicateIds(items, label, errors) {
  const seen = new Set();
  for (const item of items) {
    const id = typeof item === 'string' ? item : item?.id;
    if (!id || typeof id !== 'string') {
      errors.push(`${label} contains an entry with a missing or non-string id`);
      continue;
    }
    if (seen.has(id)) {
      errors.push(`${label} contains duplicate id "${id}"`);
    }
    seen.add(id);
  }
  return seen;
}

/**
 * Validates referential integrity, unique IDs, required defaults, and safe URLs
 * across the PriyoBox template catalog.
 */
export function auditTemplateCatalog(catalog = {
  categories: CATEGORIES,
  themes: THEMES,
  centerpieceTypes: CENTERPIECE_TYPES,
  photoLayouts: PHOTO_LAYOUTS,
  signatureTemplateIds: SIGNATURE_TEMPLATE_IDS,
  templates: TEMPLATES,
}) {
  const errors = [];
  const {
    categories = [],
    themes = [],
    centerpieceTypes = [],
    photoLayouts = [],
    signatureTemplateIds = [],
    templates = [],
  } = catalog || {};

  const categoryIds = collectDuplicateIds(categories, 'CATEGORIES', errors);
  const themeIds = collectDuplicateIds(themes, 'THEMES', errors);
  const centerpieceIds = collectDuplicateIds(centerpieceTypes, 'CENTERPIECE_TYPES', errors);
  const photoLayoutIds = collectDuplicateIds(photoLayouts, 'PHOTO_LAYOUTS', errors);
  const signatureIdSet = collectDuplicateIds(signatureTemplateIds, 'SIGNATURE_TEMPLATE_IDS', errors);
  const templateIds = collectDuplicateIds(templates, 'TEMPLATES', errors);

  for (const tpl of templates) {
    const id = tpl?.id || '<unknown>';

    if (!tpl?.title || typeof tpl.title !== 'string' || !tpl.title.trim()) {
      errors.push(`Template "${id}" is missing a valid title`);
    }
    if (!tpl?.description || typeof tpl.description !== 'string' || !tpl.description.trim()) {
      errors.push(`Template "${id}" is missing a valid description`);
    }
    if (!tpl?.category || tpl.category === 'all' || !categoryIds.has(tpl.category)) {
      errors.push(`Template "${id}" has invalid category "${tpl?.category}"`);
    }
    if (!VALID_TIERS.has(tpl?.tier)) {
      errors.push(`Template "${id}" has invalid tier "${tpl?.tier}"`);
    }

    const inSignatureList = signatureIdSet.has(id);
    if (tpl?.tier === 'signature' && !inSignatureList) {
      errors.push(`Signature template "${id}" is missing from SIGNATURE_TEMPLATE_IDS`);
    }
    if (tpl?.tier !== 'signature' && inSignatureList) {
      errors.push(`Non-signature template "${id}" should not be listed in SIGNATURE_TEMPLATE_IDS`);
    }

    const defaults = tpl?.defaults;
    if (!defaults || typeof defaults !== 'object') {
      errors.push(`Template "${id}" is missing defaults object`);
      continue;
    }

    if (defaults.theme && !themeIds.has(defaults.theme)) {
      errors.push(`Template "${id}" references unknown theme "${defaults.theme}"`);
    }
    if (defaults.centerpiece && !centerpieceIds.has(defaults.centerpiece)) {
      errors.push(`Template "${id}" references unknown centerpiece "${defaults.centerpiece}"`);
    }
    if (defaults.photoLayout && !photoLayoutIds.has(defaults.photoLayout)) {
      errors.push(`Template "${id}" references unknown photoLayout "${defaults.photoLayout}"`);
    }
    if (typeof defaults.letter !== 'string' || !defaults.letter.trim()) {
      errors.push(`Template "${id}" is missing default letter copy`);
    }

    for (const field of URL_FIELDS) {
      if (!isSafeOptionalUrl(defaults[field])) {
        errors.push(`Template "${id}" has unsafe or malformed URL in defaults.${field}`);
      }
    }
  }

  for (const sigId of signatureIdSet) {
    if (!templateIds.has(sigId)) {
      errors.push(`SIGNATURE_TEMPLATE_IDS references unknown template "${sigId}"`);
    }
  }

  return {
    ok: errors.length === 0,
    checkedCount: templates.length,
    errors,
  };
}

/**
 * Looks up a single template by exact ID.
 */
export function getTemplateById(id, templates = TEMPLATES) {
  if (typeof id !== 'string' || !id.trim()) return null;
  const normalized = id.trim();
  return templates.find((tpl) => tpl.id === normalized) || null;
}

function scoreTemplate(tpl, tokens) {
  if (tokens.length === 0) return 1;

  const idLower = (tpl.id || '').toLowerCase();
  const titleLower = (tpl.title || '').toLowerCase();
  const categoryLower = (tpl.category || '').toLowerCase();
  const badgeLower = (tpl.badge || '').toLowerCase();
  const accentLower = (tpl.accentLine || '').toLowerCase();
  const descLower = (tpl.description || '').toLowerCase();
  const highlightsLower = Array.isArray(tpl.highlights)
    ? tpl.highlights.join(' ').toLowerCase()
    : '';
  const customTitleLower = (tpl.defaults?.customTitle || '').toLowerCase();
  const customSubtitleLower = (tpl.defaults?.customSubtitle || '').toLowerCase();

  let totalScore = 0;
  for (const token of tokens) {
    let tokenScore = 0;
    if (idLower === token || titleLower === token) tokenScore = 10;
    else if (titleLower.includes(token) || idLower.includes(token)) tokenScore = 6;
    else if (categoryLower === token || badgeLower.includes(token) || highlightsLower.includes(token)) tokenScore = 4;
    else if (customTitleLower.includes(token) || customSubtitleLower.includes(token) || accentLower.includes(token)) tokenScore = 3;
    else if (descLower.includes(token)) tokenScore = 2;

    if (tokenScore === 0) return 0;
    totalScore += tokenScore;
  }

  return totalScore;
}

/**
 * Searches and filters templates by keyword, category, tier, and language
 * with weighted relevance ranking.
 */
export function searchTemplates(query = '', options = {}, templates = TEMPLATES) {
  const {
    category = 'all',
    tier = 'all',
    lang = 'all',
    limit,
  } = options || {};

  const tokens = typeof query === 'string'
    ? query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    : [];

  const scored = [];
  for (let index = 0; index < templates.length; index += 1) {
    const tpl = templates[index];
    if (category && category !== 'all' && tpl.category !== category) continue;
    if (tier && tier !== 'all' && tpl.tier !== tier) continue;
    if (lang && lang !== 'all' && tpl.defaults?.lang !== lang) continue;

    const score = scoreTemplate(tpl, tokens);
    if (score > 0) {
      scored.push({ tpl, score, index });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  const results = scored.map((item) => item.tpl);
  if (typeof limit === 'number' && Number.isFinite(limit) && limit >= 0) {
    return results.slice(0, Math.floor(limit));
  }
  return results;
}

/**
 * Computes category, tier, theme, and language breakdown counts for the catalog.
 */
export function getCatalogSummary(templates = TEMPLATES) {
  const byCategory = {};
  const byTheme = {};
  const byLanguage = {};
  let signatureCount = 0;
  let freeCount = 0;

  for (const tpl of templates) {
    if (tpl.tier === 'signature') signatureCount += 1;
    else freeCount += 1;

    if (tpl.category) {
      byCategory[tpl.category] = (byCategory[tpl.category] || 0) + 1;
    }
    const theme = tpl.defaults?.theme;
    if (theme) {
      byTheme[theme] = (byTheme[theme] || 0) + 1;
    }
    const lang = tpl.defaults?.lang || 'en';
    byLanguage[lang] = (byLanguage[lang] || 0) + 1;
  }

  return {
    total: templates.length,
    signatureCount,
    freeCount,
    byCategory,
    byTheme,
    byLanguage,
  };
}
