import React, { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Collapse from "@mui/material/Collapse";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext";
import { SupportedLanguage } from "../../i18n/translations";
import { getLevels } from "../../levels/levels";

interface LayoutProps {
  children: React.ReactNode;
  showFooter?: boolean;
  hits?: number;
  plays?: number;
  isGridScreen?: boolean;
  headerTitle?: string;
  headerRight?: React.ReactNode;
}

// TODO: Personalizar con los emojis/decoraciones de tu juego
const RAIN_EMOJIS = [
  "😀",
  "😂",
  "🤣",
  "😍",
  "🥳",
  "🤩",
  "😎",
  "🤔",
  "😜",
  "🥸",
  "🤪",
  "😇",
  "🤗",
  "😻",
  "🎉",
  "🦄",
  "🌈",
  "🍕",
  "🎸",
  "🚀",
  "⭐",
  "💡",
  "🔥",
  "💎",
  "👑",
  "💪",
  "🎯",
  "🏆",
  "🎭",
  "🎨",
  "🌟",
  "💫",
  "🌙",
  "☀️",
  "🌸",
  "🌺",
  "🌼",
  "🌻",
];

const GAME_ROUTES = ["/game"];

// Fondo según idioma: es mantiene el rojo de siempre; en usa el azul de la
// bandera de EE.UU. (Old Glory Blue #0A3161) y pt el verde de la bandera de
// Brasil (#009C3B), de un tono más oscuro arriba al color de la bandera abajo.
// Mismo criterio que el hub (games-boilerplate). Otros idiomas caen al rojo.
const BACKGROUND_BY_LANGUAGE: Record<string, { from: string; to: string }> = {
  es: { from: "#a34747", to: "#F44336" },
  en: { from: "#061d3a", to: "#0A3161" },
  pt: { from: "#005c23", to: "#009C3B" },
};
function languageBackground(lang: string) {
  return BACKGROUND_BY_LANGUAGE[lang] ?? BACKGROUND_BY_LANGUAGE.es;
}

// Header, menú y diálogos: en inglés usan el rojo de la bandera de EE.UU.
// (Old Glory Red #B31942), igual que la card destacada de la home; el resto
// de los idiomas mantiene el rojo de siempre.
const ACCENT_BY_LANGUAGE: Record<string, string> = { en: "#B31942" };
const ACCENT_DEFAULT = "#e74c3c";

const Layout: React.FC<LayoutProps> = ({
  children,
  showFooter = true,
  hits,
  plays,
  isGridScreen = false,
  headerTitle,
  headerRight,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, currentLanguage, setLanguage, availableLanguages } = useLanguage();
  const ACCENT = ACCENT_BY_LANGUAGE[currentLanguage] ?? ACCENT_DEFAULT;
  const bg = languageBackground(currentLanguage);
  // El body asoma en el overscroll de celular: que acompañe al idioma.
  useEffect(() => {
    document.body.style.backgroundColor = bg.from;
  }, [bg.from]);
  const showHeader = location.pathname !== "/";
  const canvasRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);

  const isGameRoute = GAME_ROUTES.includes(location.pathname);

  // Funciones para manejar el dialog de salida
  const handleExitClick = () => {
    setShowExitDialog(true);
  };

  const handleConfirmExit = () => {
    setShowExitDialog(false);
    navigate("/");
  };

  const handleCancelExit = () => {
    setShowExitDialog(false);
  };

  // Funciones para manejar el menú hamburguesa
  const handleMenuToggle = () => {
    setMenuOpen(!menuOpen);
  };

  const handleMenuClose = () => {
    setMenuOpen(false);
    setLanguageMenuOpen(false);
  };

  const handleLanguageMenuToggle = () => {
    setLanguageMenuOpen(!languageMenuOpen);
  };

  const handleLanguageChange = (language: SupportedLanguage) => {
    setLanguage(language);
    setLanguageMenuOpen(false);
    setMenuOpen(false);
  };

  const handleMenuNavigation = (path: string) => {
    setMenuOpen(false);
    navigate(path);
  };

  const handleLevelNavigation = (level: number) => {
    setMenuOpen(false);
    navigate("/game", { state: { level } });
  };

  const levelMenuItems = getLevels(currentLanguage).map((level) => ({
    key: level.number,
    label: `${t.levelShort} ${level.number}`,
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isGameRoute) {
      canvas.innerHTML = "";
      return;
    }

    function spawnEmoji() {
      if (!canvas) return;

      // Cap active animated nodes to keep main thread responsive.
      if (canvas.childElementCount > 36) {
        canvas.firstElementChild?.remove();
      }

      const el = document.createElement("div");
      el.className = "rain-emoji";
      el.textContent =
        RAIN_EMOJIS[Math.floor(Math.random() * RAIN_EMOJIS.length)];
      const left = Math.random() * 100;
      const dur = 5 + Math.random() * 8;
      const size = 1.2 + Math.random() * 1.8;
      const delay = Math.random() * -dur;

      el.style.cssText = `
        left: ${left}%; 
        font-size: ${size}rem; 
        animation-duration: ${dur}s; 
        animation-delay: ${delay}s;
      `;

      canvas.appendChild(el);

      setTimeout(
        () => {
          if (el.parentNode) {
            el.parentNode.removeChild(el);
          }
        },
        (dur + Math.abs(delay)) * 1000,
      );
    }

    intervalRef.current = setInterval(spawnEmoji, 550);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (canvas) {
        canvas.innerHTML = "";
      }
    };
  }, [isGameRoute]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: `linear-gradient(${bg.from}, ${bg.to})`,
        alignItems: "center",
        width: { md: "480px", xs: "100%" },
        margin: "0 auto",
        position: "relative",
        overflow: "hidden",
        pb: 2,
      }}
    >
      {/* Canvas para lluvia de emojis */}
      <Box
        ref={canvasRef}
        id="bg-canvas"
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 0,
          "& .rain-emoji": {
            position: "absolute",
            top: "-50px",
            animation: "fall linear infinite",
            userSelect: "none",
            pointerEvents: "none",
            opacity: 0.7,
          },
          "@keyframes fall": {
            "0%": {
              transform: "translateY(-100px) rotate(0deg)",
              opacity: 0,
            },
            "10%": {
              opacity: 0.7,
            },
            "90%": {
              opacity: 0.7,
            },
            "100%": {
              transform: "translateY(100vh) rotate(360deg)",
              opacity: 0,
            },
          },
        }}
      />

      {showHeader && (
        <Box
          component="header"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 80,
            px: 2,
            borderBottom: `2px solid ${ACCENT}`,
            background: "#fff",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            width: "100%",
            position: "relative",
            zIndex: 10,
          }}
        >
          {/* Back arrow en Game screens, cruz en grid screens, menú en otras pantallas */}
          {isGameRoute ? (
            <Box
              sx={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                zIndex: 3,
                cursor: "pointer",
              }}
              onClick={() => navigate("/")}
              aria-label="Volver"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M26 6L14 19L26 32"
                  stroke={ACCENT}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Box>
          ) : isGridScreen ? (
            <Box
              sx={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                zIndex: 3,
                cursor: "pointer",
              }}
              onClick={handleExitClick}
              aria-label="Salir"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M11 11L27 27M11 27L27 11"
                  stroke={ACCENT}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Box>
          ) : (
            <Box
              sx={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                zIndex: 3,
                cursor: "pointer",
              }}
              onClick={handleMenuToggle}
              aria-label="Menú"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect y="8" width="38" height="4" rx="2" fill={ACCENT} />
                <rect y="17" width="38" height="4" rx="2" fill={ACCENT} />
                <rect y="26" width="38" height="4" rx="2" fill={ACCENT} />
              </svg>
            </Box>
          )}
          {/* Título centrado - TODO: Cambiar por el nombre de tu juego */}
          <Box
            sx={{
              position: "absolute",
              left: { xs: 74, md: 84 },
              right: { xs: 88, md: 112 },
              top: "50%",
              transform: "translateY(-50%)",
              fontFamily: headerTitle ? '"Roboto","Helvetica","Arial",sans-serif' : "Lobster, cursive",
              fontSize: headerTitle ? { xs: 18, md: 26 } : { xs: 32, md: 40 },
              color: ACCENT,
              letterSpacing: 1,
              cursor: "pointer",
              zIndex: 2,
              width: "auto",
              textAlign: "center",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              userSelect: "none",
              WebkitUserSelect: "none",
              WebkitTouchCallout: "none",
            }}
            onClick={() => headerTitle ? null : window.location.replace("/")}
          >
            {headerTitle ?? t.appTitle}
          </Box>
          {/* Counter at right */}
          {headerRight ? (
            <Box
              sx={{
                position: "absolute",
                right: { xs: 6, md: 10 },
                top: "50%",
                transform: "translateY(-50%)",
                fontSize: { xs: 14, md: 20 },
                color: ACCENT,
                fontWeight: 700,
                background: "#fff",
                px: { xs: 0.8, md: 1 },
                minWidth: { xs: 64, md: 84 },
                borderRadius: 2,
                textAlign: "center",
                lineHeight: 1.1,
              }}
            >
              {headerRight}
            </Box>
          ) : typeof hits === "number" && typeof plays === "number" ? (
            <Box
              sx={{
                position: "absolute",
                right: 16,
                top: "50%",
                transform: "translateY(-50%)",
                fontSize: 24,
                color: ACCENT,
                fontWeight: 700,
                background: "#fff",
                px: 2,
                borderRadius: 2,
                boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
              }}
              aria-label="Contador de aciertos/jugadas"
            >
              {hits}/{plays}
            </Box>
          ) : null}
        </Box>
      )}
      <Container
        disableGutters
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          mt: 2,
          px: 0,
          position: "relative",
          zIndex: 5,
        }}
      >
        {children}
      </Container>
      {showFooter && (
        <Box
          component="footer"
          sx={{
            py: 2,
            textAlign: "center",
            fontSize: 14,
            color: "rgba(255,255,255,0.7)",
            position: "relative",
            zIndex: 5,
            display: "flex",
            flexDirection: "column",
            gap: 0.5,
          }}
        >
          <Box>© {new Date().getFullYear()} {t.appTitle}</Box>
          <Box
            component="a"
            href="/privacidad"
            sx={{ color: "rgba(255,255,255,0.5)", fontSize: 12, textDecoration: "underline", cursor: "pointer" }}
          >
            Política de Privacidad
          </Box>
        </Box>
      )}

      {/* Menú hamburguesa */}
      <Drawer
        anchor="left"
        open={menuOpen}
        onClose={handleMenuClose}
        PaperProps={{
          sx: {
            width: 280,
            background: `linear-gradient(180deg, ${bg.from} 0%, ${bg.to} 100%)`,
          },
        }}
      >
        <Box sx={{ pt: 4, pb: 2 }}>
          {/* TODO: Cambiar por el nombre de tu juego */}
          <Box
            sx={{
              textAlign: "center",
              fontFamily: "Lobster, cursive",
              fontSize: 32,
              color: "#fff",
              mb: 3,
              px: 2,
            }}
          >
            {t.appTitle}
          </Box>
          <List>
            <ListItem disablePadding>
              <ListItemButton
                onClick={() => handleMenuNavigation("/")}
                sx={{
                  px: 3,
                  py: 2,
                  backgroundColor: "#fff",
                  borderBottom: "1px solid #e0e0e0",
                  "&:hover": {
                    backgroundColor: "#f5f5f5",
                  },
                }}
              >
                <ListItemText
                  primary={t.home}
                  primaryTypographyProps={{
                    fontSize: 22,
                    fontWeight: 500,
                    color: ACCENT,
                  }}
                />
              </ListItemButton>
            </ListItem>

            {levelMenuItems.map((item) => {
              return (
              <ListItem key={item.key} disablePadding>
                <ListItemButton
                  onClick={() => handleLevelNavigation(item.key)}
                  sx={{
                    px: 3,
                    py: 2,
                    backgroundColor: "#fff",
                    borderBottom: "1px solid #e0e0e0",
                    "&:hover": {
                      backgroundColor: "#f5f5f5",
                    },
                  }}
                >
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: 22,
                      fontWeight: 500,
                      color: ACCENT,
                    }}
                  />
                </ListItemButton>
              </ListItem>
              );
            })}

            {/* Opción de idiomas */}
            <ListItem disablePadding>
              <ListItemButton
                onClick={handleLanguageMenuToggle}
                sx={{
                  px: 3,
                  py: 2,
                  backgroundColor: "#fff",
                  borderBottom: "1px solid #e0e0e0",
                  "&:hover": {
                    backgroundColor: "#f5f5f5",
                  },
                }}
              >
                <ListItemText
                  primary={t.language}
                  primaryTypographyProps={{
                    fontSize: 22,
                    fontWeight: 500,
                    color: ACCENT,
                  }}
                />
                {languageMenuOpen ? <ExpandLess /> : <ExpandMore />}
              </ListItemButton>
            </ListItem>

            {/* Submenú de idiomas */}
            <Collapse in={languageMenuOpen} timeout="auto" unmountOnExit>
              <List component="div" disablePadding>
                {availableLanguages.map((language) => (
                  <ListItem
                    key={`${language.code}-${language.name}`}
                    disablePadding
                  >
                    <ListItemButton
                      onClick={() => handleLanguageChange(language.code)}
                      sx={{
                        pl: 6,
                        pr: 3,
                        py: 1.5,
                        backgroundColor:
                          currentLanguage === language.code
                            ? "#f1c40f22"
                            : "#f5f5f5",
                        borderBottom: "1px solid #e0e0e0",
                        "&:hover": {
                          backgroundColor:
                            currentLanguage === language.code
                              ? "#f1c40f33"
                              : "#eee",
                        },
                      }}
                    >
                      <ListItemText
                        primary={`${language.flag} ${language.name}`}
                        primaryTypographyProps={{
                          fontSize: 18,
                          fontWeight:
                            currentLanguage === language.code ? 600 : 400,
                          color:
                            currentLanguage === language.code
                              ? "#f1c40f"
                              : "#666",
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </Collapse>

            <ListItem disablePadding>
              <ListItemButton
                onClick={() => handleMenuNavigation("/privacidad")}
                sx={{
                  px: 3,
                  py: 2,
                  backgroundColor: "#fff",
                  borderBottom: "1px solid #e0e0e0",
                  "&:hover": { backgroundColor: "#f5f5f5" },
                }}
              >
                <ListItemText
                  primary="Política de Privacidad"
                  primaryTypographyProps={{ fontSize: 18, fontWeight: 500, color: ACCENT }}
                />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>

      {/* Dialog de confirmación para salir */}
      <Dialog
        open={showExitDialog}
        onClose={handleCancelExit}
        aria-labelledby="exit-dialog-title"
        PaperProps={{
          sx: {
            borderRadius: 3,
            minWidth: 300,
          },
        }}
      >
        <DialogTitle
          id="exit-dialog-title"
          sx={{
            textAlign: "center",
            fontWeight: 700,
            color: ACCENT,
          }}
        >
          {t.confirmExit}
        </DialogTitle>
        <DialogContent sx={{ textAlign: "center", pb: 2 }}>
          {t.loseProgress}
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-around", pb: 2 }}>
          <Button
            onClick={handleCancelExit}
            variant="outlined"
            sx={{
              color: "#666",
              borderColor: "#666",
              "&:hover": {
                borderColor: "#999",
                backgroundColor: "#f5f5f5",
              },
            }}
          >
            {t.cancel}
          </Button>
          <Button
            onClick={handleConfirmExit}
            variant="contained"
            sx={{
              backgroundColor: ACCENT,
              "&:hover": {
                backgroundColor: "#c0392b",
              },
            }}
          >
            {t.confirm}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Layout;
