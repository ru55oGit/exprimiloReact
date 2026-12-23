import data from "../data/emojiAnagrams.json";
import { SupportedLanguage } from "../i18n/translations";

// Fuente: análisis "Emojis para anagramas" (artifact en claude.ai). Por
// idioma, cada fila es un emoji con su nombre (`w`), cuántas palabras
// comunes salen de sus letras (`nc`) y hasta 14 ejemplos (`ex`). Para
// nc <= 14 los ejemplos son la lista completa, por eso el nivel N es
// "emojis que forman exactamente N palabras" y los niveles van de 1 a 14.
// Ojo: las listas traen algo de ruido (nombres propios, siglas) y conviene
// curarlas antes de lanzar.

export interface EmojiPuzzle {
  emoji: string;
  name: string;
  words: string[];
}

export interface Level {
  number: number;
  puzzles: EmojiPuzzle[];
}

interface RawRow {
  e: string;
  w: string;
  nc: number;
  ex: string[];
}

export const MAX_LEVEL = 14;

const cache: Partial<Record<SupportedLanguage, Level[]>> = {};

export function getLevels(lang: SupportedLanguage): Level[] {
  const cached = cache[lang];
  if (cached) return cached;
  const key = lang === "en" || lang === "pt" ? lang : "es";
  const rows = (data.langs as Record<string, { rows: RawRow[] }>)[key].rows;
  const levels: Level[] = [];
  for (let n = 1; n <= MAX_LEVEL; n++) {
    const puzzles = rows
      .filter((r) => r.nc === n && r.ex.length === n)
      .map((r) => ({ emoji: r.e, name: r.w, words: r.ex }));
    if (puzzles.length) levels.push({ number: n, puzzles });
  }
  cache[lang] = levels;
  return levels;
}

// Progreso: cuántos emojis de cada nivel ya resolvió el jugador.
export const LAST_PLAYED_LEVEL_KEY = "exprimilo_last_played_level";
export const LAST_PLAYED_AT_KEY = "exprimilo_last_played_at";

function progressKey(lang: SupportedLanguage, level: number) {
  return `exprimilo_progress_${lang}_${level}`;
}

export function getSolvedCount(lang: SupportedLanguage, level: number): number {
  const raw = Number.parseInt(localStorage.getItem(progressKey(lang, level)) ?? "0", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

export function setSolvedCount(lang: SupportedLanguage, level: number, count: number) {
  localStorage.setItem(progressKey(lang, level), String(count));
  window.dispatchEvent(new CustomEvent("exprimilo:progress-updated"));
}
