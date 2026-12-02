// Small, framework-free helpers. Covered by tests/domain.test.js.

export function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Preferences are optional when browser storage is disabled. */ }
}

export function normalizeConfig(value) {
  const candidate = value && typeof value === 'object' ? value : {};
  return {
    niche: [0, 1, 2].includes(candidate.niche) ? candidate.niche : 0,
    format: [0, 1].includes(candidate.format) ? candidate.format : 0,
    features: Array.isArray(candidate.features)
      ? [...new Set(candidate.features.filter(index => [0, 1, 2, 3].includes(index)))]
      : [2],
  };
}

export function initialConfig() {
  return normalizeConfig(readStorage('wc10-config', null));
}

// Calculator config <-> compact URL token, e.g. "1.1.0-2" (niche.format.features).
export function encodeConfig(config) {
  return `${config.niche}.${config.format}.${config.features.join('-')}`;
}

export function decodeConfig(token) {
  const match = /^(\d)\.(\d)\.([\d-]*)$/.exec(String(token || ''));
  if (!match) return null;
  return normalizeConfig({
    niche: Number(match[1]),
    format: Number(match[2]),
    features: match[3] ? match[3].split('-').map(Number) : [],
  });
}

export function estimateScope(config) {
  const weights = [1, 2, 0.5, 1];
  const complexity = config.features.reduce((sum, index) => sum + weights[index], 0);
  const minimum = Math.ceil((config.format ? 4 : 1) + complexity);
  return {
    pages: config.format
      ? `${5 + config.features.length}–${8 + config.features.length * 2}`
      : '1–3',
    minimum,
    maximum: minimum + (config.format ? 3 : 1),
  };
}

export function describeConfig(config, c) {
  const scope = estimateScope(config);
  const features = config.features.length ? config.features.map(i => c.featureNames[i]).join(', ') : c.base;
  return `${c.niche}: ${c.nicheNames[config.niche]}; ${c.format}: ${c.formatNames[config.format]}; ${features}; ${c.estimated}: ${scope.minimum}–${scope.maximum} ${c.weeks}`;
}
