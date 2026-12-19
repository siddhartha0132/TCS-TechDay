import { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { I18nProvider } from "./lib/i18n";
import Landing from "./pages/Landing";
import "./fonts.css";
import "./index.css";

const Chat = lazy(() => import("./pages/Chat"));

function ScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname, hash]);
  return null;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <ScrollReset />
        <Suspense fallback={<div className="min-h-dvh bg-peacock-800" />}>
          <Routes>
            <Route path="/chat" element={<Chat />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </I18nProvider>
  </StrictMode>,
);
