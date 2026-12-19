import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import ChatPanel from "../components/ChatPanel";
import Dashboard from "../components/Dashboard";
import QuickForm from "../components/QuickForm";
import { Brand, Icon } from "../components/ui";
import { LANGUAGES, LOAN_TYPES, PRODUCT } from "../lib/constants";
import { useI18n } from "../lib/i18n";
import { useLoanChat } from "../lib/useLoanChat";
import { useVoice } from "../lib/useVoice";
import { Safe3D } from "../three/support";

const LoanShelf = lazy(() => import("../three/LoanShelf"));

function Shelf({ selected, onPick, disabled }) {
  const { T, lang } = useI18n(), [hovered, setHovered] = useState(null);
  return (
    <div className="relative shrink-0" role="group" aria-label="Choose a loan">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28">
        <Safe3D><Suspense fallback={null}><LoanShelf selected={selected} hovered={hovered} /></Suspense></Safe3D>
      </div>
      <div className="grid grid-cols-4">
        {LOAN_TYPES.map((t) => {
          const on = selected === t;
          return (
            <button key={t} type="button" aria-pressed={on} disabled={disabled} onClick={() => onPick(t)} onPointerEnter={() => setHovered(t)} onPointerLeave={() => setHovered(null)} onFocus={() => setHovered(t)} onBlur={() => setHovered(null)}
              className="group flex min-w-0 flex-col items-center justify-start rounded-2xl pt-24 pb-1 text-center text-white sm:pt-28">
              <span className={`relative rounded-full py-0.5 font-semibold transition-colors sm:px-4 sm:text-lg ${lang === "en" ? "px-3 text-[16px]" : "px-1.5 text-[14px] leading-tight"} ${on ? "text-ink" : "group-hover:bg-white/15"}`}>
                {on && <motion.span layoutId="shelf" className="absolute inset-0 rounded-full bg-marigold-500" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                <span className="relative">{T(PRODUCT[t].short)}</span>
              </span>
              <small className="text-[14px] text-peacock-100 sm:text-[15px]">{T("from")} {PRODUCT[t].rate}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Chat() {
  const { T, lang, setLang } = useI18n();
  const [params] = useSearchParams();
  const [language, setLanguage] = useState("auto"), [tab, setTab] = useState("chat");
  const [draft, setDraft] = useState(() => (params.get("q") || "").slice(0, 500)); // hand-off from the EMI planner
  const [formType, setFormType] = useState("personal");
  const input = useRef(null), speakRef = useRef(null);

  const chat = useLoanChat({ language, onReply: useCallback((t, l) => speakRef.current?.(t, l), []) });
  const voice = useVoice({
    engine: chat.engine.voice, language, onNotice: chat.notice, onInterim: setDraft,
    onFinal: (text, spoken) => {
      setDraft("");
      const known = language === "auto" && LANGUAGES.some(([v]) => v === spoken) ? spoken : undefined;
      if (known) setLang(known);
      chat.send(text, { lang: known });
    },
  });
  speakRef.current = voice.speak;

  useEffect(() => { document.title = "LoanMitra — Check Loan Eligibility"; if (matchMedia("(pointer: fine)").matches) input.current?.focus(); }, []);
  const { thinking } = chat;
  useEffect(() => { if (!thinking && tab === "chat" && matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true }); }, [thinking, tab]);

  const changeLanguage = (v) => { setLanguage(v); setLang(v === "auto" ? chat.state.language : v); };
  const reset = () => { chat.reset(); setDraft(""); };
  const pickLoan = (t) => {
    setFormType(t);
    if (tab === "form") return;
    const label = PRODUCT[t].label;
    chat.send(`I want a ${label.toLowerCase()}`, lang !== "en" ? { lang, display: T(label) } : {});
  };
  const selected = tab === "form" ? formType : chat.state.profile.loan_type;
  const iconBtn = "grid size-11 place-items-center rounded-full text-white transition hover:bg-white/15 active:scale-90";

  return (
    <div className="min-h-dvh bg-peacock-800">
      <header className="mx-auto flex h-18 max-w-[1440px] items-center gap-2 px-4 sm:px-6">
        <Link to="/" className="mr-auto rounded-full" aria-label="Back to overview"><Brand compact /></Link>
        <select value={language} onChange={(e) => changeLanguage(e.target.value)} aria-label="Reply language" className="h-11 max-w-36 rounded-full border-2 border-white/30 bg-peacock-800 px-3.5 text-[16px] text-white hover:border-white sm:max-w-none">
          {LANGUAGES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <button type="button" onClick={voice.toggleSpeaking} aria-pressed={voice.speaking} aria-label="Read replies aloud" title="Read replies aloud" className={`${iconBtn} ${voice.speaking ? "!bg-marigold-500 !text-ink" : ""}`}><Icon name={voice.speaking ? "sound" : "mute"} /></button>
        <button type="button" onClick={reset} disabled={thinking} title={T("New check")} className="flex h-11 items-center gap-2 rounded-full px-3 font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"><Icon name="reset" /><span className="max-sm:sr-only">{T("New check")}</span></button>
      </header>

      <main className="mx-auto grid max-w-[1440px] gap-6 px-4 pb-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_440px]">
        <h1 className="sr-only">Check your loan eligibility</h1>
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-4 lg:h-[calc(100dvh-5.5rem)] lg:min-h-[600px]">
          <Shelf selected={selected} onPick={pickLoan} disabled={thinking} />
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-white max-lg:h-[calc(100dvh-16rem)] max-lg:min-h-[500px] max-lg:flex-none" aria-label="Chat with LoanMitra">
            <div className="flex gap-1 border-b-2 border-peacock-50 px-4 pt-2 sm:px-5" role="tablist" aria-label="How do you want to check?">
              {[["chat", "Chat", "chat"], ["form", "Quick form", "form"]].map(([k, label, icon]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`relative flex min-h-12 items-center gap-2 px-3 font-semibold ${tab === k ? "text-ink" : "text-peacock-900/65 hover:text-ink"}`}>
                  <Icon name={icon} />{T(label)}
                  {tab === k && <motion.span layoutId="tab" className="absolute inset-x-1 -bottom-0.5 h-1 rounded-full bg-marigold-500" />}
                </button>
              ))}
            </div>
            {tab === "chat"
              ? <ChatPanel chat={chat} voice={voice} draft={draft} setDraft={setDraft} onSend={chat.send} onReset={reset} inputRef={input} />
              : <QuickForm type={formType} setType={setFormType} session={chat.session} onResult={chat.showResult} onDiscuss={(s) => { setTab("chat"); chat.send(s); }} />}
          </section>
        </div>
        <aside className="min-w-0"><Dashboard chat={chat} /></aside>
      </main>
      <footer className="mx-auto max-w-[1440px] px-4 pb-8 text-[15px] text-peacock-100 sm:px-6">{T("LoanMitra is a demo built for TCS Technology Day. Rates and rules are illustrative (synthetic policy). Not a loan offer.")}</footer>
    </div>
  );
}
