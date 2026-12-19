import { createContext, useCallback, useContext, useMemo, useState } from "react";

const I18n = createContext({ lang: "en", T: (s) => s, setLang: () => {} });
export const useI18n = () => useContext(I18n);

/** The interface follows the applicant's language. Strings are generated offline by data/make_ui_translations.py
 *  and downloaded only when a language other than English is needed. Anything missing stays in English. */
export function I18nProvider({ children }) {
  const [lang, setCode] = useState("en");
  const [strings, setStrings] = useState(null);

  const setLang = useCallback(async (code) => {
    const next = !code || code === "auto" || code === "hinglish" ? "en" : code;
    if (next !== "en" && !window.UI_STRINGS) {
      try { await import("../../../frontend/ui_strings.js"); } catch (e) { console.warn("translations unavailable", e); }
    }
    setStrings(window.UI_STRINGS || null);
    setCode(next);
    document.documentElement.lang = next === "od" ? "or" : next;
  }, []);

  const value = useMemo(() => ({ lang, setLang, T: (s) => strings?.[lang]?.[s] || s }), [lang, strings, setLang]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

/** Display a stored profile value in the applicant's language. */
export function showValue(T, fmtINR, PRODUCT, k, v) {
  if (v === "unknown") return T("Not known");
  if (k === "loan_type") return T(PRODUCT[v]?.label || v);
  if (k === "employment_type") return T({ salaried: "Salaried", self_employed: "Self-employed", not_employed: "Not employed" }[v] || v);
  if (k === "study_abroad") return T(v ? "Abroad" : "India");
  if (k === "tenure_years") return `${+Number(v).toFixed(1)} ${T("years")}`;
  if (k === "employment_months") return `${v} months`;
  if (k === "age" || k.includes("score")) return String(v);
  return fmtINR(v);
}
