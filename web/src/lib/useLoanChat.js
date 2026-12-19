import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { fmtINR } from "./format";
import { useI18n } from "./i18n";

const EMPTY = { profile: {}, missing: [], evaluation: null, documents: [], pending: false, nextField: "loan_type", latency: null, pii: [], language: null };
let uid = 0;

export const statementSummary = (a) =>
  `${a.months_covered} months read · ${a.income_type === "salaried" ? "salary" : "income"} ≈ ${fmtINR(a.avg_monthly_income)}/month · ` +
  `EMIs ≈ ${fmtINR(a.avg_monthly_emi)}/month · ${a.bounced_payments} bounced payment(s)`;

/** Conversation state: messages, the applicant's profile so far, and the rules engine's latest decision. */
export function useLoanChat({ language, onReply }) {
  const { lang: uiLang, setLang } = useI18n();
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState(EMPTY);
  const [engine, setEngine] = useState({ mode: null, model: null, voice: "browser", online: null });
  const [thinking, setThinking] = useState(false);
  const [verdictCount, setVerdictCount] = useState(0); // bumps on every new verdict, to trigger the animation
  const session = useRef(null), busy = useRef(false), live = useRef({});
  live.current = { language, uiLang, onReply };

  const say = useCallback((role, text, extra = {}) => setMessages((m) => [...m, { id: ++uid, role, text, ...extra }]), []);

  useEffect(() => {
    let on = true;
    api.health().then((h) => on && setEngine({ mode: h.mode, model: h.model, voice: h.voice, online: true }))
      .catch(() => on && setEngine((e) => ({ ...e, online: false })));
    return () => { on = false; };
  }, []);

  /** `display` is what the applicant sees when the English message behind a translated button differs. */
  const send = useCallback(async (text, { lang, display } = {}) => {
    text = (text || "").trim();
    if (!text || busy.current) return false;
    busy.current = true; setThinking(true);
    say("user", display || text);
    try {
      const r = await api.chat(session.current, text, lang || live.current.language);
      session.current = r.session_id;
      if (live.current.language === "auto") setLang(r.language);
      const source = r.reply_source === "genai+rules-template" ? "AI + rules" : r.reply_source === "rules" ? "rules" : "AI";
      say("bot", r.reply, { tag: `${source} · ${(r.latency_ms / 1000).toFixed(1)} s`, verdict: r.verified_verdict });
      setState({ profile: r.profile || {}, missing: r.missing_fields || [], evaluation: r.evaluation, documents: r.documents || [],
        pending: r.pending_confirmation, nextField: r.next_field, latency: r.latency_ms, pii: r.pii_masked || [], language: r.language });
      setEngine((e) => ({ ...e, mode: r.mode, model: r.model || e.model, online: true }));
      if (r.verified_verdict) setVerdictCount((n) => n + 1);
      live.current.onReply?.(r.reply, r.language);
      return true;
    } catch (e) {
      say("bot", `Sorry — ${e.message}`);
      return false;
    } finally { busy.current = false; setThinking(false); }
  }, [say, setLang]);

  const reset = useCallback(async () => {
    if (busy.current) return;
    const id = session.current;
    session.current = null;
    setMessages([]); setState(EMPTY);
    if (id) api.reset(id).catch(() => {});
  }, []);

  const attachStatement = useCallback(async (file) => {
    if (busy.current) return;
    busy.current = true; setThinking(true);
    say("user", `Attached: ${file.name}`);
    let a;
    try {
      a = await api.statement(file, session.current);
      session.current = a.session_id || session.current;
      say("bot", `Statement analysed (${a.period}). ${statementSummary(a)}.\nThe file wasn't stored.`);
    } catch (e) { say("bot", `Sorry — ${e.message}`); }
    busy.current = false; setThinking(false);
    if (a) {
      const salaried = a.income_type === "salaried";
      await send(`My bank statement shows ${salaried ? "a salary" : "income"} of ${Math.round(a.avg_monthly_income)} per month and ` +
        `${a.avg_monthly_emi ? `EMIs of ${Math.round(a.avg_monthly_emi)} per month` : "no EMIs"}. I am ${salaried ? "salaried" : "self-employed"}.`);
    }
  }, [say, send]);

  /** Show a decision made by the quick form in the same dashboard. */
  const showResult = useCallback((applicant, evaluation, ms) => {
    setState({ ...EMPTY, profile: applicant, evaluation, documents: evaluation.documents || [], nextField: null, latency: ms, language: "en" });
    setVerdictCount((n) => n + 1);
  }, []);

  return { messages, state, engine, thinking, verdictCount, send, reset, attachStatement, showResult, notice: (t) => say("bot", t), session };
}
