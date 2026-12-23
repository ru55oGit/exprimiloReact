import { useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Layout from "../components/Layout";
import { useLanguage } from "../i18n/LanguageContext";

// Provisorio: la pantalla de juego (adivinar el emoji y después formar las
// palabras) todavía no está hecha. Por ahora solo confirma a qué nivel se
// entró desde la Home.
export default function Game() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const level = (location.state as { level?: number } | null)?.level ?? 1;

  return (
    <Layout showFooter={false}>
      <Box sx={{ width: "100%", px: 2, py: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, textAlign: "center" }}>
        <Typography sx={{ color: "#fff", fontSize: 28, fontWeight: 800 }}>{t.comingSoonTitle}</Typography>
        <Typography sx={{ color: "rgba(255,255,255,0.85)", fontSize: 18 }}>
          {t.levelShort} {level} · {t.levelGoal(level)}
        </Typography>
        <Typography sx={{ color: "rgba(255,255,255,0.85)" }}>{t.comingSoonText}</Typography>
        <Button
          variant="contained"
          onClick={() => navigate("/")}
          sx={{ mt: 2, borderRadius: 999, backgroundColor: "#fff", color: "#c93d2f", fontWeight: 800, textTransform: "none", "&:hover": { backgroundColor: "#fff5f3" } }}
        >
          {t.backHome}
        </Button>
      </Box>
    </Layout>
  );
}
