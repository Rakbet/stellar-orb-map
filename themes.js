/**
 * Stellar Orb Map — colour themes (v0.4.0).
 *
 * All colour styling options live in this dedicated file. It defines:
 *   1. THEME_SCHEMES / CSS_PALETTE_COLORS — the choices shown in the settings window;
 *   2. deriveThemeTokens() — a complete palette of accent shades and tinted window
 *      surfaces derived from one primary colour;
 *   3. resolveAppearance() / applyAppearanceToDocument() — turn a stored setting
 *      value into CSS custom properties on the document root.
 *
 * The CSS declarations that consume these tokens are grouped into blocks in
 * styles/stellar-orb-themes.css.
 */

export const DEFAULT_APPEARANCE = "scheme:aurora";

/** Built-in colour schemes. */
export const THEME_SCHEMES = Object.freeze([
  { id: "aurora", accent: "#73d8ff", label: "Аврора (голубая)" },
  { id: "amber", accent: "#ffc857", label: "Янтарь (золотая)" },
  { id: "emerald", accent: "#5ff2b5", label: "Изумруд (зелёная)" },
  { id: "amethyst", accent: "#c9a1ff", label: "Аметист (фиолетовая)" },
  { id: "crimson", accent: "#ff8fa8", label: "Кармин (розовая)" },
]);

/** A hand-picked slice of the standard CSS named colours. */
export const CSS_PALETTE_COLORS = Object.freeze([
  { name: "aqua", value: "#00ffff" },
  { name: "deepskyblue", value: "#00bfff" },
  { name: "dodgerblue", value: "#1e90ff" },
  { name: "royalblue", value: "#4169e1" },
  { name: "mediumpurple", value: "#9370db" },
  { name: "violet", value: "#ee82ee" },
  { name: "hotpink", value: "#ff69b4" },
  { name: "crimson", value: "#dc143c" },
  { name: "tomato", value: "#ff6347" },
  { name: "orange", value: "#ffa500" },
  { name: "gold", value: "#ffd700" },
  { name: "limegreen", value: "#32cd32" },
  { name: "springgreen", value: "#00ff7f" },
  { name: "turquoise", value: "#40e0d0" },
  { name: "white", value: "#ffffff" },
]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  let text = String(hex ?? "").trim().replace(/^#/, "");
  if (text.length === 3) text = text.split("").map((char) => char + char).join("");
  if (!/^[0-9a-f]{6}$/i.test(text)) return [115, 216, 255];
  return [parseInt(text.slice(0, 2), 16), parseInt(text.slice(2, 4), 16), parseInt(text.slice(4, 6), 16)];
}

function rgbToHsl(r, g, b) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: lightness };
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return { h: hue * 60, s: saturation, l: lightness };
}

function hueToRgb(p, q, t) {
  let value = t;
  if (value < 0) value += 1;
  if (value > 1) value -= 1;
  if (value < 1 / 6) return p + (q - p) * 6 * value;
  if (value < 1 / 2) return q;
  if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
  return p;
}

function hslToRgb(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s <= 0) {
    const gray = Math.round(l * 255);
    return [gray, gray, gray];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hueToRgb(p, q, hue + 1 / 3) * 255),
    Math.round(hueToRgb(p, q, hue) * 255),
    Math.round(hueToRgb(p, q, hue - 1 / 3) * 255),
  ];
}

function rgbToHex(r, g, b) {
  const part = (value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

function hslHex(h, s, l) {
  return rgbToHex(...hslToRgb(h, s, l));
}

/**
 * Build the full theme from one primary colour. The hue of the primary colour
 * tints every window surface (backgrounds, panels, inputs, headers); lightness
 * levels give the dark shades used by the large interface elements.
 */
export function deriveThemeTokens(accentHex) {
  const accentRgbArray = hexToRgb(accentHex);
  const accent = rgbToHex(...accentRgbArray);
  const hsl = rgbToHsl(...accentRgbArray);
  const h = hsl.h;
  const s = hsl.s;
  const l = hsl.l;

  // Large surfaces: same hue as the accent, restrained saturation, dark shades.
  const surfaceSat = clamp(s * 0.55, 0, 0.55);
  const surface = (lightness) => hslHex(h, surfaceSat, lightness);
  const bg0 = surface(0.042);
  const bg1 = surface(0.062);
  const bg2 = surface(0.085);
  const bg3 = surface(0.115);
  const bg4 = surface(0.155);
  const bg5 = surface(0.205);

  // Accent shades for highlights, selected controls and hover states.
  const accentStrong = hslHex(h, s, clamp(l + 0.12, 0.35, 0.93));
  const accentDeep = hslHex(h, s, clamp(l - 0.28, 0.18, 0.9));
  const accentMuted = hslHex(h, clamp(s * 0.55, 0, 0.6), clamp(l - 0.1, 0.25, 0.9));

  // Text colours tinted with the same hue so the whole window harmonises.
  const textStrong = hslHex(h, clamp(s * 0.32, 0, 0.35), 0.97);
  const text = hslHex(h, clamp(s * 0.3, 0, 0.33), 0.92);
  const textSoft = hslHex(h, clamp(s * 0.3, 0, 0.34), 0.8);
  const textMuted = hslHex(h, clamp(s * 0.3, 0, 0.34), 0.63);
  const textFaint = hslHex(h, clamp(s * 0.28, 0, 0.32), 0.47);

  const rgb = (hex) => hexToRgb(hex).join(", ");
  return {
    accent,
    accentRgb: rgb(accent),
    accentStrong,
    accentDeep,
    accentMuted,
    bg0,
    bg0Rgb: rgb(bg0),
    bg1,
    bg1Rgb: rgb(bg1),
    bg2,
    bg2Rgb: rgb(bg2),
    bg3,
    bg3Rgb: rgb(bg3),
    bg4,
    bg4Rgb: rgb(bg4),
    bg5,
    bg5Rgb: rgb(bg5),
    textStrong,
    text,
    textSoft,
    textMuted,
    textFaint,
  };
}

/**
 * Resolve a stored appearance value ("scheme:aurora" or "css:gold") into its
 * colours and derived tokens.
 */
export function resolveAppearance(value) {
  const raw = typeof value === "string" && value ? value : DEFAULT_APPEARANCE;
  let accent = null;
  let kind = "scheme";
  let id = "aurora";
  let label = THEME_SCHEMES[0].label;
  if (raw.startsWith("scheme:")) {
    id = raw.slice("scheme:".length);
    const scheme = THEME_SCHEMES.find((entry) => entry.id === id);
    if (scheme) {
      accent = scheme.accent;
      label = scheme.label;
    }
  } else if (raw.startsWith("css:")) {
    id = raw.slice("css:".length);
    const color = CSS_PALETTE_COLORS.find((entry) => entry.name === id);
    if (color) {
      accent = color.value;
      kind = "css";
      label = color.name;
    }
  }
  if (!accent) {
    kind = "scheme";
    id = "aurora";
    accent = THEME_SCHEMES[0].accent;
    label = THEME_SCHEMES[0].label;
  }
  const tokens = deriveThemeTokens(accent);
  return { key: `${kind}:${id}`, kind, id, accent: tokens.accent, accentRgb: tokens.accentRgb, label, tokens };
}

const TOKEN_STYLE_PROPERTIES = [
  ["accent", "--som-accent"],
  ["accentRgb", "--som-accent-rgb"],
  ["accentStrong", "--som-accent-strong"],
  ["accentDeep", "--som-accent-deep"],
  ["accentMuted", "--som-accent-muted"],
  ["bg0", "--som-bg-0"],
  ["bg0Rgb", "--som-bg-0-rgb"],
  ["bg1", "--som-bg-1"],
  ["bg1Rgb", "--som-bg-1-rgb"],
  ["bg2", "--som-bg-2"],
  ["bg2Rgb", "--som-bg-2-rgb"],
  ["bg3", "--som-bg-3"],
  ["bg3Rgb", "--som-bg-3-rgb"],
  ["bg4", "--som-bg-4"],
  ["bg4Rgb", "--som-bg-4-rgb"],
  ["bg5", "--som-bg-5"],
  ["bg5Rgb", "--som-bg-5-rgb"],
  ["textStrong", "--som-text-strong"],
  ["text", "--som-text"],
  ["textSoft", "--som-text-soft"],
  ["textMuted", "--som-text-muted"],
  ["textFaint", "--som-text-faint"],
];

/** Apply a stored appearance value as inherited CSS custom properties. */
export function applyAppearanceToDocument(value) {
  const resolved = resolveAppearance(value);
  const doc = globalThis.document;
  if (doc?.documentElement) {
    for (const [token, property] of TOKEN_STYLE_PROPERTIES) {
      doc.documentElement.style.setProperty(property, resolved.tokens[token]);
    }
    doc.documentElement.dataset.somAppearance = resolved.key;
    doc.documentElement.dataset.somHue = String(Math.round(rgbToHsl(...hexToRgb(resolved.accent)).h));
  }
  return resolved;
}
