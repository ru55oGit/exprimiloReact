import type { SupportedLanguage } from "../../i18n/translations";

// Definiciones cortas de cada palabra jugable, escritas a mano (2026-12-29).
// Se cargan aparte según el idioma, recién al entrar al juego, para no
// sumar ~40 KB a la carga inicial de la home.
export type Definitions = Record<string, string>;

const loaders: Record<SupportedLanguage, () => Promise<{ default: Definitions }>> = {
  es: () => import("./es.json"),
  en: () => import("./en.json"),
  pt: () => import("./pt.json"),
};

export function loadDefinitions(lang: SupportedLanguage): Promise<Definitions> {
  return (loaders[lang] ?? loaders.es)().then((m) => m.default);
}
