/**
 * Stellar Orb Map — module settings (v0.8.2).
 *
 * This ES module has no external dependencies: it only imports the local
 * themes.js. It is the single place where module settings are declared and is
 * bundled into the module entry point by scripts/build.mjs. Colour themes and
 * the CSS custom properties they produce live separately in themes.js.
 *
 * Registered settings:
 *   • language            — "auto" or ru / en / es / pt / zh
 *   • appearance          — a colour scheme or a standard CSS palette colour
 *   • freeFlight          — allow direct flights between systems without routes
 *   • freeFlightRange     — maximum free-flight distance in parsecs
 *   • showInfoCard        — show/hide the astro-information card in the orb
 *   • focusOnSelection    — orbit/zoom around the selected system
 *   • generatorScript     — "auto" | "cyrillic" | "latin" for cluster names
 *   • sceneBackground     — default background image for "Create and bind scenes"
 *   • sceneBackgroundColor— default scene background colour (#rrggbb)
 *   • sceneGridOpacity    — default grid opacity (0…1)
 *   • scenePadding        — default scene padding (0…0.5)
 *   • sceneTokenVision    — default token vision (off)
 *   • sceneGlobalLight    — default global illumination (on)
 *
 * The six scene defaults are edited in the editor's "Настройки скопления" tab
 * (v0.8.2) next to the "Создать и привязать сцены" button; they remain world
 * settings so they are stored exactly like before. The settings window is
 * available from the editor toolbar button and from a menu entry in Foundry's
 * "Configure Settings" (game.settings.registerMenu).
 */

import { CSS_PALETTE_COLORS, THEME_SCHEMES, applyAppearanceToDocument, resolveAppearance } from "./themes.js";

export { CSS_PALETTE_COLORS, THEME_SCHEMES, applyAppearanceToDocument, resolveAppearance };

export const MODULE_ID = "stellar-orb-map";

export const MODULE_SETTING_KEYS = Object.freeze({
  language: "language",
  appearance: "appearance",
  freeFlight: "freeFlight",
  freeFlightRange: "freeFlightRange",
  showInfoCard: "showInfoCard",
  focusOnSelection: "focusOnSelection",
  generatorScript: "generatorScript",
  sceneBackground: "sceneBackground",
  sceneBackgroundColor: "sceneBackgroundColor",
  sceneGridOpacity: "sceneGridOpacity",
  scenePadding: "scenePadding",
  sceneTokenVision: "sceneTokenVision",
  sceneGlobalLight: "sceneGlobalLight",
});

/**
 * Defaults used by "Создать и привязать сцены". The background is stored as a
 * short module-relative path for readability in the settings field;
 * resolveSceneBackgroundPath() expands it to Foundry's module data path.
 */
export const DEFAULT_SCENE_DEFAULTS = Object.freeze({
  background: "resources/star_system_background.jpg",
  backgroundColor: "#0e0e20",
  gridOpacity: 0,
  padding: 0,
  tokenVision: false,
  globalLight: true,
});

/** The keys of the six world-scoped scene-default settings. */
export const SCENE_SETTING_KEYS = Object.freeze({
  background: MODULE_SETTING_KEYS.sceneBackground,
  backgroundColor: MODULE_SETTING_KEYS.sceneBackgroundColor,
  gridOpacity: MODULE_SETTING_KEYS.sceneGridOpacity,
  padding: MODULE_SETTING_KEYS.scenePadding,
  tokenVision: MODULE_SETTING_KEYS.sceneTokenVision,
  globalLight: MODULE_SETTING_KEYS.sceneGlobalLight,
});

export const SCENE_GRID_OPACITY_MIN = 0;
export const SCENE_GRID_OPACITY_MAX = 1;
export const SCENE_PADDING_MIN = 0;
export const SCENE_PADDING_MAX = 0.5;

export const DEFAULT_MODULE_SETTINGS = Object.freeze({
  language: "auto",
  appearance: "scheme:aurora",
  freeFlight: false,
  freeFlightRange: 10,
  showInfoCard: true,
  focusOnSelection: false,
  generatorScript: "auto",
  sceneDefaults: DEFAULT_SCENE_DEFAULTS,
});

export const FREE_FLIGHT_RANGE_MIN = 0.1;
export const FREE_FLIGHT_RANGE_MAX = 100000;

const LANGUAGES = Object.freeze(["auto", "ru", "en", "es", "pt", "zh"]);
export const GENERATOR_SCRIPTS = Object.freeze(["auto", "cyrillic", "latin"]);

let translate = (text) => String(text);
let settingsChangeHandler = null;

/** main.ts supplies the module's own translator (tr). */
export function setSettingsTranslator(fn) {
  translate = typeof fn === "function" ? fn : (text) => String(text);
}

function t(text, params) {
  try {
    return translate(text, params);
  } catch {
    return String(text);
  }
}

/** main.ts subscribes here to refresh the orb/editor when a setting changes. */
export function setSettingsChangeHandler(fn) {
  settingsChangeHandler = typeof fn === "function" ? fn : null;
}

function notifySettingChanged(key, value) {
  try {
    settingsChangeHandler?.(key, value);
  } catch (error) {
    console.warn(`[${MODULE_ID}] Не удалось применить настройку ${key}.`, error);
  }
}

function clampNumber(value, fallback, min, max) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function clampFreeFlightRange(value) {
  const fallback = DEFAULT_MODULE_SETTINGS.freeFlightRange;
  return clampNumber(value, fallback, FREE_FLIGHT_RANGE_MIN, FREE_FLIGHT_RANGE_MAX);
}

/** Clamp a number to the given range, using the fallback for non-numeric input. */
function clampSceneNumber(value, fallback, min, max) {
  const number = typeof value === "number" ? value : (typeof value === "string" && value.trim() !== "" ? Number(value) : NaN);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

/** Normalize the default scene background path shown in the settings field. */
export function normalizeSceneBackground(value) {
  if (typeof value !== "string") return DEFAULT_SCENE_DEFAULTS.background;
  const trimmed = value.trim().slice(0, 512);
  return trimmed || DEFAULT_SCENE_DEFAULTS.background;
}

/**
 * Turn the user-facing image path into a Foundry data path. FilePicker
 * returns full paths such as modules/<id>/... or worlds/<world>/...; those are
 * kept as-is. The short default resources/... is resolved inside this module.
 */
export function resolveSceneBackgroundPath(value) {
  const path = normalizeSceneBackground(value);
  if (/^(?:modules|worlds|systems|assets|data|https?:|data:|blob:|\/)/i.test(path)) return path;
  return `modules/${MODULE_ID}/${path.replace(/^\.?\//, "")}`;
}

/** Normalize a scene background colour to lowercase #rrggbb. */
export function normalizeSceneBackgroundColor(value) {
  if (typeof value !== "string") return DEFAULT_SCENE_DEFAULTS.backgroundColor;
  let color = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(color)) color = `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  return /^#[0-9a-f]{6}$/.test(color) ? color : DEFAULT_SCENE_DEFAULTS.backgroundColor;
}

/** Clamp the default grid opacity to 0…1 (0 means an invisible grid). */
export function normalizeSceneGridOpacity(value) {
  return clampSceneNumber(value, DEFAULT_SCENE_DEFAULTS.gridOpacity, SCENE_GRID_OPACITY_MIN, SCENE_GRID_OPACITY_MAX);
}

/** Clamp the default scene padding to 0…0.5. */
export function normalizeScenePadding(value) {
  return clampSceneNumber(value, DEFAULT_SCENE_DEFAULTS.padding, SCENE_PADDING_MIN, SCENE_PADDING_MAX);
}

/** Coerce a boolean-like setting value without treating the string "false" as true. */
function sceneBoolean(value, fallback) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === 1) return true;
  if (value === "false" || value === 0) return false;
  return fallback;
}

/** Coerce untrusted data into a complete set of scene defaults. */
export function normalizeSceneDefaults(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    background: normalizeSceneBackground(source.background ?? source.backgroundSrc ?? source.sceneBackground),
    backgroundColor: normalizeSceneBackgroundColor(source.backgroundColor ?? source.color ?? source.sceneBackgroundColor),
    gridOpacity: normalizeSceneGridOpacity(source.gridOpacity ?? source.gridAlpha ?? source.sceneGridOpacity),
    padding: normalizeScenePadding(source.padding ?? source.scenePadding),
    tokenVision: sceneBoolean(source.tokenVision ?? source.sceneTokenVision, DEFAULT_SCENE_DEFAULTS.tokenVision),
    globalLight: sceneBoolean(source.globalLight ?? source.sceneGlobalLight, DEFAULT_SCENE_DEFAULTS.globalLight),
  };
}

/** Read the world's six scene-default settings with safe built-in fallbacks. */
export function getSceneDefaults() {
  const g = globalThis.game;
  const read = (key, fallback) => {
    try {
      const value = g?.settings?.get?.(MODULE_ID, key);
      return value === undefined || value === null ? fallback : value;
    } catch {
      return fallback;
    }
  };
  return normalizeSceneDefaults({
    background: read(MODULE_SETTING_KEYS.sceneBackground, DEFAULT_SCENE_DEFAULTS.background),
    backgroundColor: read(MODULE_SETTING_KEYS.sceneBackgroundColor, DEFAULT_SCENE_DEFAULTS.backgroundColor),
    gridOpacity: read(MODULE_SETTING_KEYS.sceneGridOpacity, DEFAULT_SCENE_DEFAULTS.gridOpacity),
    padding: read(MODULE_SETTING_KEYS.scenePadding, DEFAULT_SCENE_DEFAULTS.padding),
    tokenVision: read(MODULE_SETTING_KEYS.sceneTokenVision, DEFAULT_SCENE_DEFAULTS.tokenVision),
    globalLight: read(MODULE_SETTING_KEYS.sceneGlobalLight, DEFAULT_SCENE_DEFAULTS.globalLight),
  });
}

/** Read all module settings with safe defaults (works before/without Foundry). */
export function getModuleSettings() {
  const g = globalThis.game;
  const read = (key, fallback) => {
    try {
      const value = g?.settings?.get?.(MODULE_ID, key);
      return value === undefined || value === null ? fallback : value;
    } catch {
      return fallback;
    }
  };
  const rawLanguage = String(read(MODULE_SETTING_KEYS.language, DEFAULT_MODULE_SETTINGS.language));
  const rawGeneratorScript = String(read(MODULE_SETTING_KEYS.generatorScript, DEFAULT_MODULE_SETTINGS.generatorScript));
  const appearance = resolveAppearance(read(MODULE_SETTING_KEYS.appearance, DEFAULT_MODULE_SETTINGS.appearance)).key;
  const sceneDefaults = getSceneDefaults();
  return {
    language: LANGUAGES.includes(rawLanguage) ? rawLanguage : "auto",
    appearance,
    freeFlight: Boolean(read(MODULE_SETTING_KEYS.freeFlight, DEFAULT_MODULE_SETTINGS.freeFlight)),
    freeFlightRange: clampFreeFlightRange(read(MODULE_SETTING_KEYS.freeFlightRange, DEFAULT_MODULE_SETTINGS.freeFlightRange)),
    showInfoCard: read(MODULE_SETTING_KEYS.showInfoCard, DEFAULT_MODULE_SETTINGS.showInfoCard) !== false,
    focusOnSelection: read(MODULE_SETTING_KEYS.focusOnSelection, DEFAULT_MODULE_SETTINGS.focusOnSelection) === true,
    generatorScript: GENERATOR_SCRIPTS.includes(rawGeneratorScript) ? rawGeneratorScript : "auto",
    sceneDefaults,
  };
}

function makeField(fields, name, fallback, options) {
  const Ctor = fields?.[name];
  if (typeof Ctor === "function") {
    try {
      return new Ctor(options);
    } catch {
      // Fall through to the plain constructor used by minimal test harnesses.
    }
  }
  return fallback;
}

/**
 * Register all module settings and the Foundry "Configure Settings" menu.
 * Must be called from the module's init hook. `trFn` is the module translator.
 */
export function registerModuleSettings(trFn) {
  if (typeof trFn === "function") setSettingsTranslator(trFn);
  const g = globalThis.game;
  const settings = g?.settings;
  if (!settings?.register) return;
  const fields = globalThis.foundry?.data?.fields ?? globalThis.foundry?.fields ?? {};
  const stringField = makeField(fields, "StringField", String);
  const booleanField = makeField(fields, "BooleanField", Boolean);
  const numberField = (options) => makeField(fields, "NumberField", Number, options);

  const definitions = [
    {
      key: MODULE_SETTING_KEYS.language,
      name: t("Язык интерфейса модуля"),
      hint: t("Язык карты и редактора. «Авто» следует языку Foundry."),
      scope: "client",
      config: false,
      type: stringField,
      default: DEFAULT_MODULE_SETTINGS.language,
    },
    {
      key: MODULE_SETTING_KEYS.appearance,
      name: t("Цветовое оформление"),
      hint: t("Цветовая схема или основной цвет из стандартной палитры CSS."),
      scope: "client",
      config: false,
      type: stringField,
      default: DEFAULT_MODULE_SETTINGS.appearance,
    },
    {
      key: MODULE_SETTING_KEYS.freeFlight,
      name: t("Свободный перелёт"),
      hint: t("Разрешить прямой перелёт между системами без трасс в пределах заданной дальности."),
      scope: "world",
      config: false,
      type: booleanField,
      default: DEFAULT_MODULE_SETTINGS.freeFlight,
    },
    {
      key: MODULE_SETTING_KEYS.freeFlightRange,
      name: t("Дальность свободного перелёта, пк"),
      hint: t("Максимальное расстояние прямого перелёта между системами в парсеках."),
      scope: "world",
      config: false,
      type: numberField({ nullable: false, min: FREE_FLIGHT_RANGE_MIN, max: FREE_FLIGHT_RANGE_MAX, step: 0.1 }),
      default: DEFAULT_MODULE_SETTINGS.freeFlightRange,
    },
    {
      key: MODULE_SETTING_KEYS.showInfoCard,
      name: t("Карточка информации системы"),
      hint: t("Показывать карточку астроинформации выбранной системы слева по центру экрана."),
      scope: "client",
      config: false,
      type: booleanField,
      default: DEFAULT_MODULE_SETTINGS.showInfoCard,
    },
    {
      key: MODULE_SETTING_KEYS.focusOnSelection,
      name: t("Фокус на выделении"),
      hint: t("Центром вращения и приближения становится выбранная система — в сфере и в редакторе."),
      scope: "client",
      config: false,
      type: booleanField,
      default: DEFAULT_MODULE_SETTINGS.focusOnSelection,
    },
    {
      key: MODULE_SETTING_KEYS.generatorScript,
      name: t("Письменность генерации скоплений"),
      hint: t("«Авто» использует латиницу для английского, испанского, португальского и китайского интерфейса и кириллицу для русского."),
      scope: "client",
      config: false,
      type: stringField,
      default: DEFAULT_MODULE_SETTINGS.generatorScript,
    },
    {
      key: MODULE_SETTING_KEYS.sceneBackground,
      name: t("Фоновое изображение"),
      hint: t("Изображение, назначаемое новым сценам при создании."),
      scope: "world",
      config: false,
      type: stringField,
      default: DEFAULT_SCENE_DEFAULTS.background,
    },
    {
      key: MODULE_SETTING_KEYS.sceneBackgroundColor,
      name: t("Цвет фона"),
      hint: t("Цвет фона новых сцен в формате #rrggbb."),
      scope: "world",
      config: false,
      type: stringField,
      default: DEFAULT_SCENE_DEFAULTS.backgroundColor,
    },
    {
      key: MODULE_SETTING_KEYS.sceneGridOpacity,
      name: t("Непрозрачность сетки"),
      hint: t("Непрозрачность сетки новых сцен: от 0 до 1."),
      scope: "world",
      config: false,
      type: numberField({ nullable: false, min: SCENE_GRID_OPACITY_MIN, max: SCENE_GRID_OPACITY_MAX, step: 0.01 }),
      default: DEFAULT_SCENE_DEFAULTS.gridOpacity,
    },
    {
      key: MODULE_SETTING_KEYS.scenePadding,
      name: t("Процент отступа"),
      hint: t("Отступ (padding) новых сцен: от 0 до 0,5."),
      scope: "world",
      config: false,
      type: numberField({ nullable: false, min: SCENE_PADDING_MIN, max: SCENE_PADDING_MAX, step: 0.01 }),
      default: DEFAULT_SCENE_DEFAULTS.padding,
    },
    {
      key: MODULE_SETTING_KEYS.sceneTokenVision,
      name: t("Зрение токенов"),
      hint: t("Включать зрение токенов у новых сцен."),
      scope: "world",
      config: false,
      type: booleanField,
      default: DEFAULT_SCENE_DEFAULTS.tokenVision,
    },
    {
      key: MODULE_SETTING_KEYS.sceneGlobalLight,
      name: t("Глобальное освещение"),
      hint: t("Включать глобальное освещение у новых сцен."),
      scope: "world",
      config: false,
      type: booleanField,
      default: DEFAULT_SCENE_DEFAULTS.globalLight,
    },
  ];

  for (const definition of definitions) {
    settings.register(MODULE_ID, definition.key, {
      name: definition.name,
      hint: definition.hint,
      scope: definition.scope,
      config: definition.config,
      type: definition.type,
      default: definition.default,
      onChange: (value) => notifySettingChanged(definition.key, value),
    });
  }

  if (typeof settings.registerMenu === "function") {
    settings.registerMenu(MODULE_ID, "settingsMenu", {
      name: t("Настройки звёздной сферы"),
      label: t("Открыть настройки"),
      hint: t("Язык, цветовое оформление, свободный перелёт, карточка информации и фокус на выделении."),
      icon: "fa-solid fa-sliders",
      type: SettingsApp,
      restricted: false,
    });
  }
}

/* ---------------------------------------------------------------------- */
/* Settings window                                                         */
/* ---------------------------------------------------------------------- */

let settingsAppInstance = null;

/**
 * ApplicationV2 window with all module options. It is opened by the gear
 * button in the map editor and by Foundry's settings menu entry.
 */
const ApplicationV2 = globalThis.foundry?.applications?.api?.ApplicationV2 ?? class {};

export class SettingsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "stellar-orb-map-settings",
    tag: "div",
    classes: ["stellar-orb-map", "som-settings-window"],
    window: {
      title: "Настройки звёздной сферы",
      icon: "fa-solid fa-sliders",
      resizable: false,
      minimizable: false,
    },
    position: {
      width: 580,
      height: 650,
    },
  };

  _renderHTML() {
    const current = getModuleSettings();
    const isGM = Boolean(globalThis.game?.user?.isGM);
    const root = document.createElement("div");
    root.className = "som-settings";

    const languageOptions = [
      ["auto", t("Авто (язык Foundry)")],
      ["ru", "Русский"],
      ["en", "English"],
      ["es", "Español"],
      ["pt", "Português"],
      ["zh", "中文"],
    ]
      .map(([value, label]) => `<option value="${value}"${current.language === value ? " selected" : ""}>${label}</option>`)
      .join("");

    const generatorScriptOptions = [
      ["auto", t("Авто (по языку)")],
      ["cyrillic", t("Кириллица")],
      ["latin", t("Латиница")],
    ]
      .map(([value, label]) => `<option value="${value}"${current.generatorScript === value ? " selected" : ""}>${label}</option>`)
      .join("");

    const schemeOptions = THEME_SCHEMES
      .map((scheme) => `<option value="scheme:${scheme.id}"${current.appearance === `scheme:${scheme.id}` ? " selected" : ""}>${t(scheme.label)}</option>`)
      .join("");
    const paletteOptions = CSS_PALETTE_COLORS
      .map((color) => `<option value="css:${color.name}"${current.appearance === `css:${color.name}` ? " selected" : ""}>${color.name}</option>`)
      .join("");
    const resolved = resolveAppearance(current.appearance);

    root.innerHTML = `
      <form class="som-settings-form" data-ref="form" novalidate>
        <header class="som-settings-hero">
          <h2 class="som-settings-heading">${t("Настройки звёздной сферы")}</h2>
          <p class="som-settings-lead">${t("Язык, цветовое оформление, свободный перелёт, карточка информации и фокус на выделении.")}</p>
        </header>
        <div class="som-settings-scroll">
          <section class="som-settings-section">
            <h3 class="som-settings-section-title">${t("Интерфейс и оформление")}</h3>
            <label class="som-setting-row">
              <span class="som-setting-copy">
                <strong>${t("Язык интерфейса модуля")}</strong>
                <small>${t("Язык карты и редактора. «Авто» следует языку Foundry.")}</small>
              </span>
              <select class="som-setting-select" data-setting="language" aria-label="${t("Язык интерфейса модуля")}">${languageOptions}</select>
            </label>
            <label class="som-setting-row">
              <span class="som-setting-copy">
                <strong>${t("Письменность генерации скоплений")}</strong>
                <small>${t("«Авто» использует латиницу для английского, испанского, португальского и китайского интерфейса и кириллицу для русского.")}</small>
              </span>
              <select class="som-setting-select" data-setting="generatorScript" aria-label="${t("Письменность генерации скоплений")}">${generatorScriptOptions}</select>
            </label>
            <label class="som-setting-row">
              <span class="som-setting-copy">
                <strong>${t("Цветовое оформление")}</strong>
                <small>${t("Цветовая схема или основной цвет из стандартной палитры CSS.")}</small>
              </span>
              <select class="som-setting-select" data-setting="appearance" aria-label="${t("Цветовое оформление")}">
                <optgroup label="${t("Цветовые схемы")}">${schemeOptions}</optgroup>
                <optgroup label="${t("Основной цвет (палитра CSS)")}">${paletteOptions}</optgroup>
              </select>
            </label>
            <div class="som-appearance-preview" data-ref="appearancePreview" aria-hidden="true">
              <span class="som-appearance-swatch" data-ref="appearanceSwatch"></span>
              <span class="som-appearance-caption">${t("Основной цвет")}: <strong data-ref="appearanceLabel"></strong></span>
            </div>
            <label class="som-setting-toggle-row">
              <span class="som-setting-copy">
                <strong>${t("Карточка информации системы")}</strong>
                <small>${t("Показывать карточку астроинформации выбранной системы слева по центру экрана.")}</small>
              </span>
              <input type="checkbox" class="som-setting-checkbox" data-setting="showInfoCard" role="switch"${current.showInfoCard ? " checked" : ""} aria-label="${t("Карточка информации системы")}">
            </label>
            <label class="som-setting-toggle-row">
              <span class="som-setting-copy">
                <strong>${t("Фокус на выделении")}</strong>
                <small>${t("Центром вращения и приближения становится выбранная система — в сфере и в редакторе.")}</small>
              </span>
              <input type="checkbox" class="som-setting-checkbox" data-setting="focusOnSelection" role="switch"${current.focusOnSelection ? " checked" : ""} aria-label="${t("Фокус на выделении")}">
            </label>
          </section>

          <section class="som-settings-section">
            <h3 class="som-settings-section-title">${t("Свободный перелёт")}</h3>
            <label class="som-setting-toggle-row">
              <span class="som-setting-copy">
                <strong>${t("Свободный перелёт")}</strong>
                <small>${t("Разрешить прямой перелёт между системами без трасс в пределах заданной дальности.")}</small>
              </span>
              <input type="checkbox" class="som-setting-checkbox" data-setting="freeFlight" role="switch"${current.freeFlight ? " checked" : ""} aria-label="${t("Свободный перелёт")}"${isGM ? "" : " disabled"}>
            </label>
            <label class="som-setting-row som-freeflight-range" data-ref="freeFlightRangeRow">
              <span class="som-setting-copy">
                <strong>${t("Дальность перелёта, пк")}</strong>
                <small>${t("Максимальное расстояние прямого перелёта между системами в парсеках.")}</small>
              </span>
              <input type="number" class="som-setting-number" data-setting="freeFlightRange" min="${FREE_FLIGHT_RANGE_MIN}" max="${FREE_FLIGHT_RANGE_MAX}" step="0.1" value="${current.freeFlightRange}" aria-label="${t("Дальность перелёта, пк")}"${isGM ? "" : " disabled"}>
            </label>
            <p class="som-settings-note">${t("Если между выбранными системами нет цепочки трасс, но расстояние между ними не больше дальности, карта строит прямой путь свободного перелёта.")}</p>
            ${isGM ? "" : `<p class="som-settings-note is-restricted">${t("Свободный перелёт может менять только ведущий.")}</p>`}
          </section>

          <div class="som-settings-error" data-ref="error" role="alert" hidden></div>
        </div>
        <footer class="som-settings-footer">
          <button type="button" class="som-settings-cancel" data-ref="cancel">${t("Отмена")}</button>
          <button type="submit" class="som-settings-save" data-ref="save">${t("Сохранить")}</button>
        </footer>
      </form>`;

    const swatch = root.querySelector('[data-ref="appearanceSwatch"]');
    const caption = root.querySelector('[data-ref="appearanceLabel"]');
    if (swatch) swatch.style.setProperty("--som-preview-color", resolved.accent);
    if (caption) caption.textContent = resolved.kind === "scheme" ? t(resolved.label) : resolved.label;
    return root;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  async _onRender() {
    const root = this.element?.querySelector?.(".som-settings");
    if (!root) return;
    try {
      const title = t("Настройки звёздной сферы");
      if (this.options?.window) this.options.window.title = title;
      const titleEl = this.element.querySelector(".window-title");
      if (titleEl) titleEl.textContent = title;
    } catch {
      // Title is cosmetic.
    }
    const isGM = Boolean(globalThis.game?.user?.isGM);
    const form = root.querySelector('[data-ref="form"]');
    const language = root.querySelector('[data-setting="language"]');
    const generatorScript = root.querySelector('[data-setting="generatorScript"]');
    const appearance = root.querySelector('[data-setting="appearance"]');
    const showInfoCard = root.querySelector('[data-setting="showInfoCard"]');
    const focusOnSelection = root.querySelector('[data-setting="focusOnSelection"]');
    const freeFlight = root.querySelector('[data-setting="freeFlight"]');
    const range = root.querySelector('[data-setting="freeFlightRange"]');
    const rangeRow = root.querySelector('[data-ref="freeFlightRangeRow"]');
    const errorBox = root.querySelector('[data-ref="error"]');
    const swatch = root.querySelector('[data-ref="appearanceSwatch"]');
    const caption = root.querySelector('[data-ref="appearanceLabel"]');

    const updateRangeVisibility = () => {
      const enabled = Boolean(freeFlight?.checked);
      if (rangeRow) rangeRow.hidden = !enabled;
      if (range) range.disabled = !enabled || !isGM;
    };
    const updatePreview = () => {
      const resolved = resolveAppearance(appearance?.value);
      if (swatch) swatch.style.setProperty("--som-preview-color", resolved.accent);
      if (caption) caption.textContent = resolved.kind === "scheme" ? t(resolved.label) : resolved.label;
    };
    freeFlight?.addEventListener("change", updateRangeVisibility);
    appearance?.addEventListener("change", updatePreview);
    updateRangeVisibility();
    updatePreview();

    root.querySelector('[data-ref="cancel"]')?.addEventListener("click", (event) => {
      event.preventDefault();
      void this.close();
    });

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.saveSettings({
        language, generatorScript, appearance, showInfoCard, focusOnSelection, freeFlight, range,
        errorBox, isGM,
      });
    });
    this.setupWindowControls();
  }

  /** Explicit inline-SVG title-bar buttons: detach window and close window. */
  setupWindowControls() {
    const header = this.element?.querySelector?.(":scope > .window-header");
    if (!header) return;
    header.querySelectorAll(":scope > .header-control, :scope > .som-window-control").forEach((control) => control.remove());
    const makeButton = (kind, label, svgMarkup) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `header-control som-window-control som-window-${kind}`;
      button.dataset.somControl = kind;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.innerHTML = svgMarkup;
      return button;
    };
    const iconSvg = (paths) =>
      `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const detached = Boolean(this.window?.windowId && this.window.windowId === this.id);
    const detachLabel = t(detached ? "Закрепить окно" : "Открепить окно");
    const detach = makeButton(
      "detach",
      detachLabel,
      iconSvg('<path d="M14 3h7v7"/><path d="M21 3l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>'),
    );
    detach.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const app = this;
      try {
        if (app.window?.windowId === app.id && typeof app.attachWindow === "function") {
          void app.attachWindow();
        } else if (typeof app.detachWindow === "function") {
          void app.detachWindow();
        }
      } catch (error) {
        console.error(`[${MODULE_ID}]`, error);
      }
    });
    const close = makeButton("close", t("Закрыть окно"), iconSvg('<path d="M6 6l12 12M18 6L6 18"/>'));
    close.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      void this.close({ animate: false });
    });
    header.append(detach, close);
  }

  _onClose() {
    // Nothing to dispose: the window owns only DOM controls.
  }

  async saveSettings(controls) {
    const {
      language, generatorScript, appearance, showInfoCard, focusOnSelection, freeFlight, range,
      errorBox, isGM,
    } = controls;
    const showError = (message) => {
      if (!errorBox) return;
      errorBox.textContent = message;
      errorBox.hidden = false;
    };
    if (errorBox) {
      errorBox.hidden = true;
      errorBox.textContent = "";
    }
    let rangeValue = FREE_FLIGHT_RANGE_MIN;
    if (isGM) {
      const rawRange = Number(String(range?.value ?? "").replace(",", "."));
      if (!Number.isFinite(rawRange) || rawRange <= 0) {
        showError(t("Дальность перелёта должна быть положительным числом."));
        range?.focus?.();
        return;
      }
      if (rawRange > FREE_FLIGHT_RANGE_MAX) {
        showError(t("Слишком большая дальность перелёта (максимум {max} пк).", { max: FREE_FLIGHT_RANGE_MAX }));
        return;
      }
      rangeValue = clampFreeFlightRange(rawRange);
    }

    const current = getModuleSettings();
    const g = globalThis.game;
    const updates = [];
    if (!language || language.value !== current.language) updates.push(["language", language?.value ?? current.language]);
    if (!generatorScript || generatorScript.value !== current.generatorScript) updates.push(["generatorScript", generatorScript?.value ?? current.generatorScript]);
    if (!appearance || appearance.value !== current.appearance) updates.push(["appearance", appearance?.value ?? current.appearance]);
    if (showInfoCard && showInfoCard.checked !== current.showInfoCard) updates.push(["showInfoCard", showInfoCard.checked]);
    if (focusOnSelection && focusOnSelection.checked !== current.focusOnSelection) updates.push(["focusOnSelection", focusOnSelection.checked]);
    if (isGM) {
      if (freeFlight && freeFlight.checked !== current.freeFlight) updates.push(["freeFlight", freeFlight.checked]);
      if (Math.abs(rangeValue - current.freeFlightRange) > 1e-9) updates.push(["freeFlightRange", rangeValue]);
    }

    try {
      for (const [key, value] of updates) {
        await g.settings.set(MODULE_ID, key, value);
      }
      globalThis.ui?.notifications?.info?.(t("Настройки сохранены."));
      await this.close();
    } catch (error) {
      console.error(`[${MODULE_ID}] Не удалось сохранить настройки.`, error);
      showError(t("Не удалось сохранить настройки: {error}", { error: error instanceof Error ? error.message : String(error) }));
    }
  }
}

/** Open (or focus) the module settings window. */
export function openModuleSettings() {
  if (settingsAppInstance?.rendered) {
    try {
      settingsAppInstance.bringToFront?.();
    } catch {
      // Ignore focus errors.
    }
    return settingsAppInstance;
  }
  const app = new SettingsApp();
  settingsAppInstance = app;
  void Promise.resolve(app.render({ force: true }))
    .then(() => {
      try {
        app.bringToFront?.();
      } catch {
        // Focus is cosmetic.
      }
    })
    .catch((error) => {
      console.error(`[${MODULE_ID}] Не удалось открыть настройки.`, error);
    });
  return app;
}
