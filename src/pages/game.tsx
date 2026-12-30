import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import BackspaceRoundedIcon from "@mui/icons-material/BackspaceRounded";
import ShuffleRoundedIcon from "@mui/icons-material/ShuffleRounded";
import OndemandVideoRoundedIcon from "@mui/icons-material/OndemandVideoRounded";
import Layout from "../components/Layout";
import VirtualKeyboard from "../components/VirtualKeyboard";
import HowToPlayCollapse from "../components/HowToPlayCollapse";
import RewardedAdModal from "../ads/RewardedAdModal";
import { useRewardedAd } from "../ads/useRewardedAd";
import { loadDefinitions, type Definitions } from "../data/definitions";
import { useLanguage } from "../i18n/LanguageContext";
import {
  EmojiPuzzle,
  getLevels,
  getSolvedCount,
  LAST_PLAYED_AT_KEY,
  LAST_PLAYED_LEVEL_KEY,
  setSolvedCount,
} from "../levels/levels";
import { normalizeText } from "../utils/textNormalization";
import { track } from "../lib/analytics";

// Cada emoji se juega en dos fases:
// 1. "guess": adivinar el nombre, al estilo ahorcado — igual que
//    imaginaloReact (teclado virtual, 3 vidas, bloqueo de 5 minutos al
//    quedarse sin vidas, anuncio rewarded para recuperarlas).
// 2. "words": con las letras del nombre (fichas que se tocan) formar las N
//    palabras escondidas, donde N es el número de nivel. Acá no hay vidas:
//    errar una palabra solo avisa.

const ACCENT = "#e74c3c";
const NAVY = "#1f254d";
const MAX_LIVES = 3;
const FAIL_TIMER_SECONDS = 5 * 60;
const SOUND_KEY = "exprimilo_sound_enabled";

// Timestamp absoluto (no una cuenta regresiva en memoria) para que el
// bloqueo de "sin vidas" sobreviva a un reload o a pasar a otro emoji —
// mismo criterio que imaginaloReact/emojinaloReact.
const FAIL_LOCKOUT_KEY = "exprimilo_fail_lockout_until";

function getStoredLockoutRemaining(): number {
  const raw = localStorage.getItem(FAIL_LOCKOUT_KEY);
  if (!raw) return 0;
  const remainingMs = Number(raw) - Date.now();
  if (remainingMs <= 0) {
    localStorage.removeItem(FAIL_LOCKOUT_KEY);
    return 0;
  }
  return Math.ceil(remainingMs / 1000);
}

const formatFailTimer = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const isGuessableChar = (char: string): boolean => /[\p{L}\p{N}]/u.test(char);

// Fichas de la fase 2: sin tildes, pero la Ñ queda como letra propia
// (normalizeText la protege). "Araña" no puede formar "rana": el
// análisis original plegaba la Ñ a N y se limpiaron esos casos de
// emojiAnagrams.json (2026-12-29).
function foldLetter(char: string): string {
  return normalizeText(char);
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function playTone(kind: "success" | "error") {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === "error") {
      osc.type = "square";
      osc.frequency.setValueAtTime(280, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.25);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523, ctx.currentTime);
      osc.frequency.setValueAtTime(784, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(1047, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // audio no soportado
  }
}

const modalBoxSx = {
  position: "absolute" as const,
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  backgroundColor: "#fff",
  borderRadius: 3,
  p: 3,
  textAlign: "center" as const,
  minWidth: 280,
  maxWidth: 340,
  boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
};

const outlineButtonSx = {
  color: "#fff",
  border: "2px solid rgba(255,255,255,0.6)",
  borderRadius: 999,
  px: 2,
  textTransform: "none",
  fontWeight: 700,
};

export default function Game() {
  const location = useLocation();
  const { currentLanguage } = useLanguage();
  const levels = useMemo(() => getLevels(currentLanguage), [currentLanguage]);

  const state = (location.state as { level?: number; index?: number } | null) ?? {};
  const level = levels.find((l) => l.number === state.level) ?? levels[0];
  const solved = getSolvedCount(currentLanguage, level.number);
  const index = Math.min(
    Math.max(state.index ?? (solved < level.puzzles.length ? solved : 0), 0),
    level.puzzles.length - 1,
  );
  const nextLevelNumber = levels.find((l) => l.number > level.number)?.number;

  useEffect(() => {
    localStorage.setItem(LAST_PLAYED_AT_KEY, new Date().toISOString());
    localStorage.setItem(LAST_PLAYED_LEVEL_KEY, String(level.number));
  }, [level.number]);

  // La key fuerza a remontar la ronda al pasar de emoji (misma ruta, otro
  // state) o al cambiar de idioma.
  return (
    <Round
      key={`${currentLanguage}-${level.number}-${index}`}
      puzzle={level.puzzles[index]}
      levelNumber={level.number}
      index={index}
      total={level.puzzles.length}
      nextLevelNumber={nextLevelNumber}
    />
  );
}

interface RoundProps {
  puzzle: EmojiPuzzle;
  levelNumber: number;
  index: number;
  total: number;
  nextLevelNumber?: number;
}

function Round({ puzzle, levelNumber, index, total, nextLevelNumber }: RoundProps) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useLanguage();
  const startedAtRef = useRef(Date.now());

  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem(SOUND_KEY) !== "false");
  const sound = useCallback(
    (kind: "success" | "error") => {
      if (soundEnabled) playTone(kind);
    },
    [soundEnabled],
  );

  const [phase, setPhase] = useState<"guess" | "words">("guess");

  // ---------- Fase 1: adivinar el nombre ----------
  const answerChars = useMemo(() => [...puzzle.name], [puzzle.name]);
  const [revealed, setRevealed] = useState<boolean[]>(() => answerChars.map((c) => !isGuessableChar(c)));
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [wrongLetters, setWrongLetters] = useState<string[]>([]);
  const [eliminatedLetters, setEliminatedLetters] = useState<string[]>([]);
  const [lives, setLives] = useState(() => (getStoredLockoutRemaining() > 0 ? 0 : MAX_LIVES));
  const [showFailModal, setShowFailModal] = useState(() => getStoredLockoutRemaining() > 0);
  const [failTimerSeconds, setFailTimerSeconds] = useState(() => getStoredLockoutRemaining());
  const [keyboardOpen, setKeyboardOpen] = useState(true);

  useEffect(() => {
    if (!showFailModal) return;
    const id = setInterval(() => setFailTimerSeconds(getStoredLockoutRemaining()), 1000);
    return () => clearInterval(id);
  }, [showFailModal]);

  const restoreLives = useCallback(() => {
    localStorage.removeItem(FAIL_LOCKOUT_KEY);
    setRevealed(answerChars.map((c) => !isGuessableChar(c)));
    setGuessedLetters([]);
    setWrongLetters([]);
    setLives(MAX_LIVES);
    setShowFailModal(false);
  }, [answerChars]);

  const rewardedAd = useRewardedAd("exprimilo-rewarded-life", "exprimilo", currentLanguage, restoreLives);

  // Ver un anuncio elimina hasta 3 letras que no están en el nombre (mismo
  // premio que en imaginaloReact). Ñ solo en es, que la tiene como tecla.
  const eliminatableLetters = useCallback(() => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ" + (currentLanguage === "es" ? "Ñ" : "");
    const inAnswer = new Set(answerChars.map((c) => normalizeText(c).charAt(0)));
    return [...alphabet].filter(
      (l) => !inAnswer.has(l) && !guessedLetters.includes(l) && !eliminatedLetters.includes(l),
    );
  }, [answerChars, currentLanguage, eliminatedLetters, guessedLetters]);

  const grantEliminateLetters = useCallback(() => {
    setEliminatedLetters((prev) => [...prev, ...shuffled(eliminatableLetters()).slice(0, 3)]);
  }, [eliminatableLetters]);

  const eliminateLettersAd = useRewardedAd(
    "exprimilo-rewarded-eliminate-letters",
    "exprimilo",
    currentLanguage,
    grantEliminateLetters,
    "eliminate_letters",
  );

  const handleGuess = useCallback(
    (key: string) => {
      if (phase !== "guess" || showFailModal || revealed.every(Boolean)) return;
      const letter = normalizeText(key).trim().charAt(0);
      if (!letter || !isGuessableChar(letter) || guessedLetters.includes(letter) || eliminatedLetters.includes(letter)) return;

      let hit = false;
      const next = [...revealed];
      answerChars.forEach((char, i) => {
        if (isGuessableChar(char) && normalizeText(char).charAt(0) === letter) {
          next[i] = true;
          hit = true;
        }
      });
      setGuessedLetters((prev) => [...prev, letter]);
      setRevealed(next);

      if (hit) {
        sound("success");
        if (next.every(Boolean)) {
          // Pausa corta para que se vea el nombre completo antes de pasar
          // a formar palabras.
          setTimeout(() => setPhase("words"), 800);
        }
        return;
      }

      sound("error");
      setWrongLetters((prev) => [...prev, letter]);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        localStorage.setItem(FAIL_LOCKOUT_KEY, String(Date.now() + FAIL_TIMER_SECONDS * 1000));
        setFailTimerSeconds(FAIL_TIMER_SECONDS);
        setShowFailModal(true);
        const durationSec = Math.round((Date.now() - startedAtRef.current) / 1000);
        track("game_over", { level: levelNumber, duration_sec: durationSec, reason: "no_lives" });
      }
    },
    [answerChars, eliminatedLetters, guessedLetters, levelNumber, lives, phase, revealed, showFailModal, sound],
  );

  // ---------- Fase 2: formar palabras ----------
  const tiles = useMemo(() => answerChars.filter(isGuessableChar).map(foldLetter), [answerChars]);
  const [tileOrder, setTileOrder] = useState<number[]>(() => shuffled(tiles.map((_, i) => i)));
  const [selected, setSelected] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showLevelDone, setShowLevelDone] = useState(false);

  // Huecos a completar: más cortas primero, como en los juegos de
  // anagramas clásicos.
  const targetWords = useMemo(
    () => [...new Set(puzzle.words)].sort((a, b) => a.length - b.length || a.localeCompare(b)),
    [puzzle.words],
  );
  const currentWord = selected.map((i) => tiles[i]).join("");

  // Pista con anuncio: muestra la definición de la próxima palabra sin
  // adivinar (en el orden de los huecos: más cortas primero). Queda
  // visible hasta que se adivina esa palabra.
  const [definitions, setDefinitions] = useState<Definitions | null>(null);
  const [hintedWords, setHintedWords] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    loadDefinitions(currentLanguage).then((defs) => alive && setDefinitions(defs)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [currentLanguage]);
  const nextHintWord = targetWords.find((w) => !found.includes(w) && !hintedWords.includes(w) && definitions?.[w]);
  const grantDefinition = useCallback(() => {
    if (nextHintWord) setHintedWords((prev) => [...prev, nextHintWord]);
  }, [nextHintWord]);
  const definitionAd = useRewardedAd(
    "exprimilo-rewarded-definition",
    "exprimilo",
    currentLanguage,
    grantDefinition,
    "definition",
  );
  const visibleHints = hintedWords.filter((w) => !found.includes(w) && definitions?.[w]);

  const pickTile = useCallback((tileIndex: number) => {
    setFeedback(null);
    setSelected((prev) => (prev.includes(tileIndex) ? prev : [...prev, tileIndex]));
  }, []);

  const deleteLast = useCallback(() => {
    setFeedback(null);
    setSelected((prev) => prev.slice(0, -1));
  }, []);

  const submitWord = useCallback(() => {
    if (!currentWord || showSuccess) return;
    const word = currentWord.toLowerCase();
    if (found.includes(word)) {
      setFeedback({ text: t.alreadyFound, ok: false });
      setShakeKey((k) => k + 1);
      sound("error");
    } else if (targetWords.includes(word)) {
      const nextFound = [...found, word];
      setFound(nextFound);
      setFeedback({ text: word.toUpperCase(), ok: true });
      sound("success");
      if (nextFound.length === targetWords.length) {
        const durationSec = Math.round((Date.now() - startedAtRef.current) / 1000);
        track("level_complete", { level: levelNumber, item: index + 1, duration_sec: durationSec });
        setShowSuccess(true);
      }
    } else {
      setFeedback({ text: t.notAWord, ok: false });
      setShakeKey((k) => k + 1);
      sound("error");
    }
    setSelected([]);
  }, [currentWord, found, index, levelNumber, showSuccess, sound, t.alreadyFound, t.notAWord, targetWords]);

  // Al completar el emoji: guardar progreso y pasar al siguiente (o
  // mostrar el cierre del nivel si era el último).
  useEffect(() => {
    if (!showSuccess) return;
    const id = setTimeout(() => {
      if (getSolvedCount(currentLanguage, levelNumber) < index + 1) {
        setSolvedCount(currentLanguage, levelNumber, index + 1);
      }
      if (index + 1 < total) {
        navigate("/game", { state: { level: levelNumber, index: index + 1 }, replace: true });
      } else {
        setShowSuccess(false);
        setShowLevelDone(true);
      }
    }, 1200);
    return () => clearTimeout(id);
  }, [currentLanguage, index, levelNumber, navigate, showSuccess, total]);

  // Teclado físico: en la fase 1 adivina letras; en la 2 toca la primera
  // ficha libre con esa letra, Backspace borra y Enter envía.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (phase === "guess") {
        if (event.key.length === 1) handleGuess(event.key);
        return;
      }
      if (showSuccess || showLevelDone) return;
      if (event.key === "Backspace") {
        event.preventDefault();
        deleteLast();
      } else if (event.key === "Enter") {
        submitWord();
      } else if (event.key.length === 1) {
        const letter = foldLetter(event.key);
        const free = tileOrder.find((i) => tiles[i] === letter && !selected.includes(i));
        if (free !== undefined) pickTile(free);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteLast, handleGuess, phase, pickTile, selected, showLevelDone, showSuccess, submitWord, tileOrder, tiles]);

  const tileSize = tiles.length > 9 ? { xs: 34, md: 44 } : { xs: 42, md: 52 };

  return (
    <Layout
      showFooter={false}
      headerTitle={t.emojiCounter(index + 1, total)}
      headerRight={
        <Box sx={{ userSelect: "none" }}>
          {t.levelShort}
          <br />
          {levelNumber}
        </Box>
      }
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          px: 1,
          pb: phase === "guess" ? { xs: 30, md: 4 } : 4,
        }}
      >
        {phase === "guess" && (
          <Box sx={{ width: "100%", maxWidth: 560, display: "flex", justifyContent: "flex-end", alignItems: "center", mb: 1.5 }}>
            <Typography sx={{ color: "#fff", fontSize: 32, lineHeight: 1 }}>{"🤍".repeat(lives)}</Typography>
          </Box>
        )}

        {/* El emoji, en el mismo marco que las imágenes de imaginaloReact */}
        <Box
          sx={{
            width: "80%",
            maxWidth: 400,
            borderRadius: 1,
            backgroundColor: "#fff",
            border: `4px solid ${NAVY}`,
            minHeight: phase === "guess" ? { xs: 240, md: 340 } : { xs: 130, md: 170 },
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "min-height 0.3s ease",
            mt: phase === "words" ? 1.5 : 0,
          }}
        >
          <Box sx={{ fontSize: phase === "guess" ? { xs: 150, md: 200 } : { xs: 84, md: 110 }, lineHeight: 1 }} aria-hidden>
            {puzzle.emoji}
          </Box>
        </Box>

        {phase === "guess" ? (
          <>
            <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: 20, mt: 2 }}>{t.heroHint}</Typography>
            <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 0.5, maxWidth: 560 }}>
              {answerChars.map((char, i) =>
                isGuessableChar(char) ? (
                  <Paper
                    key={i}
                    elevation={3}
                    onClick={() => setKeyboardOpen(true)}
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 1,
                      border: `2px solid ${NAVY}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      fontWeight: 700,
                      color: "#59607a",
                      cursor: "pointer",
                    }}
                  >
                    {revealed[i] ? char.toUpperCase() : "_"}
                  </Paper>
                ) : (
                  <Box key={i} sx={{ width: 14 }} />
                ),
              )}
            </Box>
          </>
        ) : (
          <>
            <Typography sx={{ color: "rgba(255,255,255,0.8)", fontWeight: 600, fontSize: 16, mt: 1.5 }}>
              {t.nameWas} {puzzle.name}!
            </Typography>
            <Typography sx={{ color: "#fff", fontWeight: 800, fontSize: 20, mt: 0.5, textAlign: "center" }}>
              {t.wordsTitle(targetWords.length)}
            </Typography>

            {/* Huecos de las palabras a encontrar */}
            <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1, maxWidth: 520 }}>
              {targetWords.map((word) => {
                const isFound = found.includes(word);
                return (
                  <Box
                    key={word}
                    sx={{
                      display: "flex",
                      gap: "3px",
                      px: 1,
                      py: 0.75,
                      borderRadius: 2,
                      backgroundColor: isFound ? "#27ae60" : "rgba(0,0,0,0.18)",
                      transition: "background-color 0.3s ease",
                    }}
                  >
                    {[...word].map((ch, i) => (
                      <Box
                        key={i}
                        sx={{
                          width: 22,
                          height: 26,
                          borderRadius: "4px",
                          backgroundColor: isFound ? "transparent" : "rgba(255,255,255,0.9)",
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: 18,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {isFound ? ch.toUpperCase() : ""}
                      </Box>
                    ))}
                  </Box>
                );
              })}
            </Box>

            {visibleHints.length > 0 && (
              <Box sx={{ mt: 1.5, display: "flex", flexDirection: "column", gap: 0.75, maxWidth: 480, width: "100%" }}>
                {visibleHints.map((w) => (
                  <Box
                    key={w}
                    sx={{
                      backgroundColor: "rgba(255,255,255,0.95)",
                      color: "#333",
                      borderRadius: 2,
                      px: 1.5,
                      py: 1,
                      fontSize: 15,
                      lineHeight: 1.35,
                      boxShadow: "0 3px 8px rgba(0,0,0,0.15)",
                    }}
                  >
                    <Box component="span" sx={{ fontWeight: 800, color: ACCENT, mr: 0.75 }}>
                      💡 {t.definitionHint(w.length)}:
                    </Box>
                    {definitions?.[w]}
                  </Box>
                ))}
              </Box>
            )}
            {nextHintWord && (
              <Button
                onClick={definitionAd.requestAd}
                disabled={!definitionAd.canShowAd}
                startIcon={<OndemandVideoRoundedIcon />}
                sx={{ ...outlineButtonSx, mt: 1.5 }}
              >
                {t.watchAdDefinitionButton}
              </Button>
            )}

            {/* Palabra en armado; tiembla si no es válida */}
            <Box
              key={shakeKey}
              sx={{
                mt: 2.5,
                minHeight: 52,
                minWidth: 200,
                px: 2,
                borderRadius: 999,
                backgroundColor: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: ACCENT,
                fontWeight: 900,
                fontSize: 28,
                letterSpacing: "4px",
                boxShadow: "0 6px 14px rgba(0,0,0,0.18)",
                animation: shakeKey ? "shake 0.35s ease" : "none",
                "@keyframes shake": {
                  "0%, 100%": { transform: "translateX(0)" },
                  "20%, 60%": { transform: "translateX(-8px)" },
                  "40%, 80%": { transform: "translateX(8px)" },
                },
              }}
            >
              {currentWord || "\u00a0"}
            </Box>
            <Typography sx={{ minHeight: 24, mt: 1, color: feedback?.ok ? "#b9f6ca" : "#ffe0dc", fontWeight: 700 }}>
              {feedback ? (feedback.ok ? `✅ ${feedback.text}` : feedback.text) : "\u00a0"}
            </Typography>

            {/* Fichas con las letras del nombre */}
            <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1, maxWidth: 480 }}>
              {tileOrder.map((tileIndex) => {
                const used = selected.includes(tileIndex);
                return (
                  <Box
                    key={tileIndex}
                    role="button"
                    aria-label={tiles[tileIndex]}
                    onClick={() => !used && pickTile(tileIndex)}
                    sx={{
                      width: tileSize,
                      height: tileSize,
                      borderRadius: "50%",
                      backgroundColor: used ? "rgba(255,255,255,0.25)" : "#fff",
                      color: used ? "transparent" : ACCENT,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 900,
                      fontSize: { xs: 20, md: 24 },
                      cursor: used ? "default" : "pointer",
                      userSelect: "none",
                      boxShadow: used ? "none" : "0 3px 6px rgba(0,0,0,0.25)",
                      transition: "all 0.15s ease",
                      "&:active": used ? {} : { transform: "scale(0.92)" },
                    }}
                  >
                    {tiles[tileIndex]}
                  </Box>
                );
              })}
            </Box>

            <Box sx={{ mt: 2.5, display: "flex", gap: 1.25, justifyContent: "center", flexWrap: "wrap" }}>
              <Button onClick={deleteLast} startIcon={<BackspaceRoundedIcon />} sx={outlineButtonSx}>
                {t.deleteButton}
              </Button>
              <Button onClick={() => setTileOrder((prev) => shuffled(prev))} startIcon={<ShuffleRoundedIcon />} sx={outlineButtonSx}>
                {t.shuffleButton}
              </Button>
              <Button
                variant="contained"
                onClick={submitWord}
                disabled={!currentWord}
                sx={{
                  backgroundColor: "#fff",
                  color: "#c93d2f",
                  borderRadius: 999,
                  px: 2.5,
                  fontWeight: 800,
                  textTransform: "none",
                  "&:hover": { backgroundColor: "#fff5f3" },
                  "&.Mui-disabled": { backgroundColor: "rgba(255,255,255,0.4)", color: "rgba(201,61,47,0.5)" },
                }}
              >
                {t.submitButton}
              </Button>
            </Box>
          </>
        )}

        <HowToPlayCollapse title={t.howToPlayTitle} body={t.howToPlayText} />
      </Box>

      {phase === "guess" && (
        <VirtualKeyboard
          onKeyPress={handleGuess}
          guessedLetters={guessedLetters}
          wrongLetters={wrongLetters}
          eliminatedLetters={eliminatedLetters}
          hasNumbers={/\d/.test(puzzle.name)}
          hasPtAccents={/[áàâãéêíóôõúç]/i.test(puzzle.name)}
          includeActionKeys
          soundEnabled={soundEnabled}
          onSoundToggle={() =>
            setSoundEnabled((prev) => {
              localStorage.setItem(SOUND_KEY, String(!prev));
              return !prev;
            })
          }
          onWatchAd={eliminateLettersAd.requestAd}
          canWatchAd={eliminateLettersAd.canShowAd && eliminatableLetters().length > 0}
          watchAdLoading={eliminateLettersAd.loadingAd}
          onClose={() => setKeyboardOpen(false)}
          open={keyboardOpen}
          gameSlug="exprimilo"
          locale={currentLanguage}
        />
      )}

      <Modal open={showSuccess} onClose={() => {}} aria-labelledby="success-modal-title">
        <Box sx={{ ...modalBoxSx, minWidth: 260 }}>
          <Typography sx={{ mb: 0.8, fontSize: "46px" }}>{puzzle.emoji}</Typography>
          <Typography id="success-modal-title" sx={{ color: ACCENT, fontWeight: 700, mb: 0.6, fontSize: 26 }}>
            {t.excellent}
          </Typography>
          {index + 1 < total && <Typography sx={{ color: "#666", fontSize: 14 }}>{t.nextEmoji}</Typography>}
        </Box>
      </Modal>

      <Modal open={showLevelDone} onClose={() => {}} aria-labelledby="level-done-title">
        <Box sx={modalBoxSx}>
          <Typography sx={{ mb: 0.8, fontSize: "46px" }}>🏆</Typography>
          <Typography id="level-done-title" sx={{ color: ACCENT, fontWeight: 800, mb: 0.6, fontSize: 24 }}>
            {t.levelDoneTitle(levelNumber)}
          </Typography>
          <Typography sx={{ color: "#666", fontSize: 14, mb: 2 }}>{t.levelDoneText}</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {nextLevelNumber !== undefined && (
              <Button
                variant="contained"
                onClick={() => {
                  localStorage.setItem(LAST_PLAYED_LEVEL_KEY, String(nextLevelNumber));
                  navigate("/game", { state: { level: nextLevelNumber }, replace: true });
                }}
                sx={{ backgroundColor: ACCENT, borderRadius: 999, fontWeight: 800, textTransform: "none", "&:hover": { backgroundColor: "#c0392b" } }}
              >
                {t.nextLevelButton}
              </Button>
            )}
            <Button onClick={() => navigate("/")} sx={{ color: ACCENT, fontWeight: 700, textTransform: "none" }}>
              {t.backHome}
            </Button>
          </Box>
        </Box>
      </Modal>

      <Modal open={showFailModal} onClose={() => {}} aria-labelledby="fail-modal-title">
        <Box sx={modalBoxSx}>
          <Typography id="fail-modal-title" sx={{ color: ACCENT, fontWeight: 700, mb: 1.5, fontSize: 24 }}>
            {t.gameOverLives}
          </Typography>
          {failTimerSeconds > 0 ? (
            <>
              <Button
                variant="contained"
                onClick={rewardedAd.requestAd}
                disabled={!rewardedAd.canShowAd}
                sx={{
                  mb: 1.5,
                  backgroundColor: "#f0b429",
                  color: "#1a1a1a",
                  fontWeight: 800,
                  textTransform: "none",
                  borderRadius: 999,
                  "&:hover": { backgroundColor: "#d99f1a" },
                  "&.Mui-disabled": { backgroundColor: "rgba(240,180,41,0.35)", color: "rgba(26,26,26,0.5)" },
                }}
              >
                {rewardedAd.loadingAd ? "..." : t.rewardedAdButton}
              </Button>
              <Typography sx={{ color: "#999", fontSize: 13, mb: 2 }}>
                {t.nextFreeRetry}: {formatFailTimer(failTimerSeconds)}
              </Typography>
              <Button onClick={() => navigate("/")} sx={{ color: ACCENT, fontWeight: 700, textTransform: "none" }}>
                {t.backHome}
              </Button>
            </>
          ) : (
            <Button variant="contained" onClick={restoreLives} sx={{ backgroundColor: ACCENT, "&:hover": { backgroundColor: "#c0392b" } }}>
              {t.tryAgain}
            </Button>
          )}
        </Box>
      </Modal>

      <RewardedAdModal
        locale={currentLanguage}
        open={rewardedAd.showingAd}
        adCreative={rewardedAd.adCreative}
        canConfirmReward={rewardedAd.canConfirmReward}
        secondsUntilCanConfirm={rewardedAd.secondsUntilCanConfirm}
        onConfirm={rewardedAd.handleAdWatched}
        onSkip={rewardedAd.handleAdSkipped}
        onImageClick={rewardedAd.handleImageClick}
        confirmLabel={t.rewardedAdConfirmButton}
        skipLabel={t.rewardedAdSkipButton}
        waitLabel={t.rewardedAdWaitLabel}
      />

      <RewardedAdModal
        locale={currentLanguage}
        open={definitionAd.showingAd}
        adCreative={definitionAd.adCreative}
        canConfirmReward={definitionAd.canConfirmReward}
        secondsUntilCanConfirm={definitionAd.secondsUntilCanConfirm}
        onConfirm={definitionAd.handleAdWatched}
        onSkip={definitionAd.handleAdSkipped}
        onImageClick={definitionAd.handleImageClick}
        confirmLabel={t.rewardedAdConfirmButton}
        skipLabel={t.rewardedAdSkipButton}
        waitLabel={t.rewardedAdWaitLabel}
      />

      <RewardedAdModal
        locale={currentLanguage}
        open={eliminateLettersAd.showingAd}
        adCreative={eliminateLettersAd.adCreative}
        canConfirmReward={eliminateLettersAd.canConfirmReward}
        secondsUntilCanConfirm={eliminateLettersAd.secondsUntilCanConfirm}
        onConfirm={eliminateLettersAd.handleAdWatched}
        onSkip={eliminateLettersAd.handleAdSkipped}
        onImageClick={eliminateLettersAd.handleImageClick}
        confirmLabel={t.rewardedAdConfirmButton}
        skipLabel={t.rewardedAdSkipButton}
        waitLabel={t.rewardedAdWaitLabel}
      />
    </Layout>
  );
}
