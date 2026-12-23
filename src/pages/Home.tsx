import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import AdsenseScript from "../components/AdsenseScript";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import LanguageSelector from "../components/LanguageSelector";
import { useLanguage } from "../i18n/LanguageContext";
import HouseAdBanner from "../ads/HouseAdBanner";
import HubAdPromoBanner from "../ads/HubAdPromoBanner";
import ShareButtons from "../ads/ShareButtons";
import { isAdFree, purchaseAdFree, syncAdFreeAfterReturn } from "../ads/adFreeEntitlement";
import {
  getLevels,
  getSolvedCount,
  LAST_PLAYED_AT_KEY,
  LAST_PLAYED_LEVEL_KEY,
  Level,
} from "../levels/levels";
import { track } from "../lib/analytics";

// Misma Home que imaginaloReact (header fijo al hub, título Lobster, card
// destacada roja con botón JUGAR, caja gris con chips + grilla de cards,
// secciones de texto y banners del hub). Acá las "categorías" son niveles:
// el nivel N agrupa los emojis que esconden exactamente N palabras.

// En inglés el rojo de la página (header, botones, fichas) es el de la
// bandera de EE.UU. (Old Glory Red #B31942); el resto mantiene el de siempre.
const ACCENT_BY_LANGUAGE: Record<string, string> = { en: "#B31942" };
const ACCENT_DEFAULT = "#e74c3c";
// UTM: distingue en GA4 del hub cuánto tráfico de "volver" viene
// específicamente del header de este juego.
const HUB_URL = "https://www.boludeando.com/?utm_source=exprimilo&utm_medium=cross_game&utm_campaign=header_back";

function handleHubLinkClick() {
  track("select_content", { content_type: "cross_game", item_id: "boludeando_hub" });
}

// Cantidad de fichas a mostrar para el nombre (sin tildes; la Ñ cuenta
// como una letra igual).
function letterCount(name: string): number {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^\p{L}]/gu, "").length;
}

// Próximo emoji a jugar dentro del nivel: el primero sin resolver, o el
// último si ya está completo.
function nextPuzzle(level: Level, solved: number) {
  return level.puzzles[Math.min(solved, level.puzzles.length - 1)];
}

// Card destacada: en inglés usa el rojo de la bandera de EE.UU. (Old Glory
// Red #B31942), que acompaña al fondo azul; el resto de los idiomas
// mantiene el salmón de siempre.
const CARD_BG_BY_LANGUAGE: Record<string, string> = { en: "#B31942" };
const CARD_BG_DEFAULT = "#ef7063";

export default function WelcomeScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, currentLanguage } = useLanguage();
  const ACCENT = ACCENT_BY_LANGUAGE[currentLanguage] ?? ACCENT_DEFAULT;
  const CARD_BG = CARD_BG_BY_LANGUAGE[currentLanguage] ?? CARD_BG_DEFAULT;

  const [adFree, setAdFree] = useState(false);
  const [buyingAdFree, setBuyingAdFree] = useState(false);

  useEffect(() => {
    if (searchParams.get("adfree_return") === "1") {
      syncAdFreeAfterReturn().then((active) => {
        setAdFree(active);
        setSearchParams(
          (prev) => {
            prev.delete("adfree_return");
            return prev;
          },
          { replace: true },
        );
      });
    } else {
      isAdFree().then(setAdFree);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRemoveAds = async () => {
    setBuyingAdFree(true);
    const returnUrl = `${window.location.origin}${window.location.pathname}?adfree_return=1`;
    const checkoutUrl = await purchaseAdFree(returnUrl);
    if (checkoutUrl) {
      window.location.href = checkoutUrl;
    } else {
      setBuyingAdFree(false);
    }
  };

  // El idioma viaja hub→juego por query param al entrar; esto lo hace
  // viajar también juego→hub al volver.
  const hubUrlWithLang = `${HUB_URL}&lang=${currentLanguage}`;

  const levels = useMemo(() => getLevels(currentLanguage), [currentLanguage]);

  const [solvedByLevel, setSolvedByLevel] = useState<Record<number, number>>({});
  const readProgress = useCallback(() => {
    const next: Record<number, number> = {};
    levels.forEach((level) => {
      next[level.number] = Math.min(getSolvedCount(currentLanguage, level.number), level.puzzles.length);
    });
    setSolvedByLevel(next);
  }, [levels, currentLanguage]);

  useEffect(() => {
    readProgress();
    window.addEventListener("focus", readProgress);
    document.addEventListener("visibilitychange", readProgress);
    window.addEventListener("exprimilo:progress-updated", readProgress);
    return () => {
      window.removeEventListener("focus", readProgress);
      document.removeEventListener("visibilitychange", readProgress);
      window.removeEventListener("exprimilo:progress-updated", readProgress);
    };
  }, [readProgress]);

  // Nivel destacado: el último jugado; si no hay, el primero sin completar.
  const [selectedLevel, setSelectedLevel] = useState<number>(() => {
    const stored = Number.parseInt(localStorage.getItem(LAST_PLAYED_LEVEL_KEY) ?? "", 10);
    return Number.isFinite(stored) && stored > 0 ? stored : 1;
  });
  useEffect(() => {
    if (!levels.some((l) => l.number === selectedLevel) && levels.length) {
      setSelectedLevel(levels[0].number);
    }
  }, [levels, selectedLevel]);

  const lastPlayedAt = localStorage.getItem(LAST_PLAYED_AT_KEY);
  const inactivityDays = (() => {
    if (!lastPlayedAt) return 0;
    const lastPlayedDate = new Date(lastPlayedAt);
    if (Number.isNaN(lastPlayedDate.getTime())) return 0;
    return Math.floor((Date.now() - lastPlayedDate.getTime()) / (1000 * 60 * 60 * 24));
  })();
  const nowHour = new Date().getHours();
  const timeGreeting = nowHour < 12 ? t.goodMorning : nowHour < 20 ? t.goodAfternoon : t.goodEvening;
  const greetingMessage =
    lastPlayedAt && inactivityDays > 1
      ? `${timeGreeting}, ${t.daysWithoutTrainingMessage.replace("{{days}}", String(inactivityDays))}`
      : timeGreeting;

  const featured = levels.find((l) => l.number === selectedLevel) ?? levels[0];
  const featuredSolved = featured ? solvedByLevel[featured.number] ?? 0 : 0;
  const featuredPuzzle = featured ? nextPuzzle(featured, featuredSolved) : null;

  const goToLevel = (level: number) => {
    track("select_content", { content_type: "level", item_id: String(level) });
    localStorage.setItem(LAST_PLAYED_LEVEL_KEY, String(level));
    navigate("/game", { state: { level } });
  };

  return (
    <Layout showFooter={false}>
      <AdsenseScript />
      {
        // Header fijo al hub, igual que en imaginaloReact (ver comentario
        // ahí sobre el shell full-width + boxSizing).
      }
      <Box sx={{ position: "fixed", top: 0, left: 0, width: "100%", zIndex: 10, display: "flex", justifyContent: "center" }}>
        <Box component="header" sx={{
          display: "flex", alignItems: "center",
          height: 80, px: 2,
          boxSizing: "border-box",
          borderBottom: `2px solid ${ACCENT}`,
          background: "#fff",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          width: { xs: "100%", md: "480px" }, position: "relative",
        }}>
          <Box component="a" href={hubUrlWithLang} onClick={handleHubLinkClick} aria-label="Volver" sx={{ display: "flex", alignItems: "center", zIndex: 1 }}>
            <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
              <path d="M26 6L14 19L26 32" stroke={ACCENT} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Box>
          <Box
            component="a"
            href={hubUrlWithLang}
            onClick={handleHubLinkClick}
            sx={{
              position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)",
              fontFamily: "Lobster, cursive", fontSize: 28, color: ACCENT, textDecoration: "none",
            }}
          >
            Boludeando
          </Box>
        </Box>
      </Box>
      <Box
        sx={{
          width: "100%",
          px: { xs: 1.5, md: 2 },
          pt: "80px",
          pb: 2,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <LanguageSelector />

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Typography
            variant="h2"
            sx={{ color: "#fff", fontWeight: 700, letterSpacing: "1px", fontFamily: "Lobster, cursive", textAlign: "center", width: "100%" }}
          >
            {t.appTitle}
          </Typography>
          <Typography
            variant="h6"
            sx={{ color: "rgba(255, 255, 255, 0.64)", fontStyle: "italic", letterSpacing: "2px", width: "100%", textAlign: "center", fontSize: { xs: 18, md: 22 } }}
          >
            {t.tagline}
          </Typography>
        </Box>

        <Typography sx={{ color: "#ffe6e6", fontSize: 18, fontWeight: 600 }}>{greetingMessage}</Typography>
        <Typography sx={{ color: "#fff", fontSize: 24, fontWeight: 700, lineHeight: 1.4 }}>{t.whatPlayToday}</Typography>

        {/* Card destacada: el próximo emoji del nivel elegido */}
        <Box
          sx={{
            width: "100%",
            borderRadius: "24px",
            backgroundColor: CARD_BG,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            p: 2,
            boxShadow: "0 12px 24px rgba(0,0,0,0.18)",
          }}
        >
          <Box
            sx={{
              mb: 2,
              borderRadius: "16px",
              overflow: "hidden",
              backgroundColor: "#ffffff",
              width: "100%",
              aspectRatio: "1",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: { xs: 2, md: 3 },
              px: 2,
            }}
          >
            {featuredPuzzle && (
              <>
                <Box sx={{ fontSize: { xs: 120, md: 160 }, lineHeight: 1 }} aria-hidden>
                  {featuredPuzzle.emoji}
                </Box>
                <Typography sx={{ color: "#9a3a30", fontWeight: 700, fontSize: { xs: 16, md: 20 } }}>
                  {t.heroHint}
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1 }}>
                  {Array.from({ length: letterCount(featuredPuzzle.name) }).map((_, i) => (
                    <Box
                      key={i}
                      sx={{
                        width: { xs: 36, md: 44 },
                        height: { xs: 36, md: 44 },
                        borderRadius: "50%",
                        backgroundColor: ACCENT,
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 900,
                        fontSize: { xs: 18, md: 22 },
                        boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                      }}
                    >
                      ?
                    </Box>
                  ))}
                </Box>
              </>
            )}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
            <Button
              variant="contained"
              onClick={() => featured && goToLevel(featured.number)}
              startIcon={<PlayArrowRoundedIcon sx={{ fontSize: "28px !important" }} />}
              sx={{
                alignSelf: "flex-start",
                borderRadius: 999,
                backgroundColor: "#fff",
                color: "#c93d2f",
                px: 3,
                py: 1.4,
                fontWeight: 800,
                fontSize: 18,
                textTransform: "none",
                boxShadow: "0 0 0 4px rgba(255,255,255,0.35), 0 10px 24px rgba(0,0,0,0.4)",
                "&:hover": {
                  backgroundColor: "#fff5f3",
                  boxShadow: "0 0 0 4px rgba(255,255,255,0.5), 0 12px 26px rgba(0,0,0,0.45)",
                },
              }}
            >
              {t.playButton}
            </Button>

            {featured && (
              <Box sx={{ flex: 1, minWidth: 0, textAlign: "right", color: "#fff", pr: { xs: 0.5, md: 1.5 } }}>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 14, md: 18 }, lineHeight: 1.1 }}>
                  {t.levelShort} {featured.number} · {t.levelGoal(featured.number)}
                </Typography>
                <Typography sx={{ opacity: 0.9, fontWeight: 600, fontSize: { xs: 13, md: 16 }, lineHeight: 1.2 }}>
                  {t.emojisProgress(featuredSolved, featured.puzzles.length)}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>

        <HouseAdBanner slot="exprimilo-home-double-banner" gameSlug="exprimilo" locale={currentLanguage} format="banner_double" />

        {!adFree && (
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <Button
              size="small"
              onClick={handleRemoveAds}
              disabled={buyingAdFree}
              sx={{ color: "rgba(255,255,255,0.7)", textTransform: "none", fontSize: 13 }}
            >
              {buyingAdFree ? t.removeAdsButtonBuying : t.removeAdsButton}
            </Button>
          </Box>
        )}

        {/* Caja gris: chips de niveles + grilla de cards (mismo estilo que
            las categorías de imaginaloReact) */}
        <Box sx={{ width: "100%", backgroundColor: "#f2f1f1", borderRadius: 4, px: 2, pt: 2, pb: 3 }}>
          <Typography sx={{ color: "#1f2025", fontWeight: 700, fontSize: { xs: 18, md: 28 }, letterSpacing: "1px", mb: 1.75 }}>
            {t.levelsTitle}
          </Typography>

          <Box
            sx={{
              display: "flex",
              flexWrap: "nowrap",
              gap: 1,
              overflowX: "auto",
              overflowY: "hidden",
              WebkitOverflowScrolling: "touch",
              scrollbarWidth: "none",
              pb: 0.5,
              mb: 1.75,
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            {levels.map((level) => (
              <Box
                key={level.number}
                onClick={() => setSelectedLevel(level.number)}
                sx={{
                  px: 2,
                  py: 0.75,
                  borderRadius: 999,
                  border: "1px solid #d0d0d0",
                  backgroundColor: selectedLevel === level.number ? "#cb3d2b" : "#f9f9f9",
                  color: selectedLevel === level.number ? "#fff" : "#3a3a3f",
                  fontWeight: 500,
                  fontSize: { xs: 18, md: 22 },
                  whiteSpace: "nowrap",
                  flex: "0 0 auto",
                  cursor: "pointer",
                  userSelect: "none",
                  transition: "all 0.2s ease",
                }}
              >
                {t.levelShort} {level.number}
              </Box>
            ))}
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.25 }}>
            {levels.map((level) => {
              const solved = solvedByLevel[level.number] ?? 0;
              const done = solved >= level.puzzles.length;
              const preview = nextPuzzle(level, solved);
              return (
                <Box
                  key={level.number}
                  onClick={() => goToLevel(level.number)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      goToLevel(level.number);
                    }
                  }}
                  sx={{
                    borderRadius: 4,
                    overflow: "hidden",
                    backgroundColor: "#fff",
                    border: "1px solid #e3e3e3",
                    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
                    cursor: "pointer",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                    "&:hover": { transform: "translateY(-2px)", boxShadow: "0 6px 14px rgba(0, 0, 0, 0.08)" },
                  }}
                >
                  <Box sx={{ height: { xs: 90, md: 130 }, display: "flex", alignItems: "center", justifyContent: "center", fontSize: { xs: 56, md: 80 }, lineHeight: 1 }} aria-hidden>
                    {preview.emoji}
                  </Box>
                  <Box sx={{ px: 1, py: 1 }}>
                    <Typography sx={{ fontWeight: 700, color: "#313236", fontSize: { xs: 14, md: 20 }, lineHeight: 1.1 }}>
                      {t.levelShort} {level.number}
                    </Typography>
                    <Typography sx={{ color: "#a0a0a4", fontWeight: 600, mt: 0.35, fontSize: { xs: 14, md: 18 }, lineHeight: 1.1 }}>
                      {done ? t.levelCompleted : t.emojisProgress(solved, level.puzzles.length)}
                    </Typography>
                    <Typography sx={{ color: "#6b6b70", fontWeight: 400, mt: 0.5, fontSize: { xs: 12, md: 14 }, lineHeight: 1.35 }}>
                      {t.levelGoal(level.number)}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>

        {!adFree && (
          <HouseAdBanner slot="exprimilo-home-double-banner-2" gameSlug="exprimilo" locale={currentLanguage} format="banner_double" />
        )}

        <Box component="section" sx={{ backgroundColor: "rgba(0,0,0,0.18)", borderRadius: "24px", px: 2, py: 2.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#fff", mb: 1 }}>{t.aboutTitle}</Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.7 }}>{t.aboutText}</Typography>
        </Box>

        <Box component="section" sx={{ backgroundColor: "rgba(0,0,0,0.18)", borderRadius: "24px", px: 2, py: 2.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#fff", mb: 1 }}>{t.howToPlayTitle}</Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.7 }}>{t.howToPlayText}</Typography>
        </Box>

        <Box component="section" sx={{ backgroundColor: "rgba(0,0,0,0.18)", borderRadius: "24px", px: 2, py: 2.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#fff", mb: 1.5 }}>{t.faqTitle}</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
            {t.faq.map((item, i) => (
              <Box key={i}>
                <Typography sx={{ color: "#fff", fontWeight: 700, mb: 0.25 }}>{item.q}</Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.6, fontSize: 15 }}>{item.a}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {!adFree && (
          <>
            <HubAdPromoBanner locale={currentLanguage} />
            <ShareButtons locale={currentLanguage} />
          </>
        )}
      </Box>
    </Layout>
  );
}
