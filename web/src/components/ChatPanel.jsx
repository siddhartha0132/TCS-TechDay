import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { activeStep, PRODUCT, VERDICT } from "../lib/constants";
import { fmtINR } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { CoinMark, Icon, Verdict } from "./ui";

/** Plain text with **bold** and bullets. Everything is rendered as text nodes, never as HTML. */
function ReplyText({ text }) {
  const blocks = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/), last = blocks[blocks.length - 1];
    if (m) { if (last?.list) last.list.push(m[1]); else blocks.push({ list: [m[1]] }); }
    else if (line.trim()) blocks.push({ p: line });
  }
  const bold = (s) => s.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));
  return (
    <div className="space-y-2">
      {blocks.map((b, i) => b.list
        ? <ul key={i} className="space-y-1">{b.list.map((x, j) => <li key={j} className="relative pl-4 before:absolute before:left-0 before:top-[0.62em] before:size-1.5 before:rounded-full before:bg-marigold-500">{bold(x)}</li>)}</ul>
        : <p key={i}>{bold(b.p)}</p>)}
    </div>
  );
}

function Bubble({ m }) {
  const { T } = useI18n(), mine = m.role === "user";
  return (
    <motion.div layout="position" initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className={`flex items-end gap-2.5 ${mine ? "justify-end" : ""}`} style={{ transformOrigin: mine ? "100% 100%" : "0% 100%" }}>
      {!mine && <CoinMark className="size-8 max-sm:hidden" />}
      <div className={`max-w-[88%] break-words px-4.5 py-3 sm:max-w-[78%] ${mine ? "rounded-3xl rounded-br-md bg-peacock-800 text-white" : "rounded-3xl rounded-bl-md bg-peacock-50"}`}>
        {m.verdict && VERDICT[m.verdict.status] && (
          // Written by the rules engine, not the model: this is the authoritative decision.
          <div className="mb-2"><Verdict status={m.verdict.status} title={m.verdict.summary}>{T("Rules engine")} · {T(VERDICT[m.verdict.status])}</Verdict></div>
        )}
        <ReplyText text={m.text} />
        {m.tag && <div className="mt-1.5 text-sm text-peacock-700/80">{m.tag}</div>}
      </div>
    </motion.div>
  );
}

const Thinking = () => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-end gap-2.5" role="status">
    <span className="sr-only">LoanMitra is replying</span>
    <CoinMark className="size-8 max-sm:hidden" />
    <div className="flex gap-1.5 rounded-3xl rounded-bl-md bg-peacock-50 px-5 py-4" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.img key={i} src="/coin.svg" alt="" className="size-5" animate={{ rotateY: [0, 180, 360], y: [0, -5, 0] }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16, ease: "easeInOut" }} />
      ))}
    </div>
  </motion.div>
);

function quickReplies(T, state) {
  const { profile, evaluation, pending, nextField } = state;
  const p = PRODUCT[profile.loan_type] || PRODUCT.personal, co = profile.loan_type === "education" ? "My father's " : "";
  if (pending) return [["Yes, confirm", "Yes, confirm", "main"], ["Change something", "__edit__"]];
  if (evaluation) {
    const t = Number(profile.tenure_years || 0), max = p.tenure[1], more = Math.min(max, t + (max > 10 ? 5 : 2));
    return [
      ...(t && t < max ? [[`${T("What if")} ${more} ${T("years")}?`, `What if I take it for ${more} years?`]] : []),
      ["Compare banks", "Which bank is best for me?"], ["Documents needed", "Which documents do I need?"], ["New check", "__reset__"],
    ];
  }
  switch (nextField) {
    case "loan_type": return Object.values(PRODUCT).map((v) => [v.label, `I want a ${v.label.toLowerCase()}`]);
    case "loan_amount": return p.amounts.map((a) => [fmtINR(a), `${a / 1e5} lakh`]);
    case "tenure_years": return p.tenures.map((t) => [`${t} ${T("years")}`, `${t} years`]);
    case "monthly_income": return [30000, 50000, 75000, 100000].map((a) => [fmtINR(a), `My salary is ${a} per month`]);
    case "co_applicant_income": return [50000, 100000, 150000].map((a) => [fmtINR(a), `${co}income is ${a} per month`]);
    case "employment_type": return [["Salaried", "I am salaried"], ["Self-employed", "I am self-employed"], ["Not working", "I am not working"]];
    case "credit_score": case "co_applicant_credit_score":
      return [["750+", `${co}credit score is 770`], ["700–749", `${co}credit score is 725`], ["650–699", `${co}credit score is 675`], ["Don't know", "I don't know"]];
    case "existing_emi": case "co_applicant_existing_emi": return [["No EMIs", "No EMIs"], ["₹5,000", "5000"], ["₹10,000", "10000"], ["₹20,000", "20000"]];
    case "study_abroad": return [["In India", "The course is in India"], ["Abroad", "The course is abroad"]];
    case "property_value": return [5000000, 7500000, 10000000].map((a) => [fmtINR(a), `Property is worth ${a / 1e5} lakh`]);
    case "vehicle_price": return [700000, 1000000, 1500000].map((a) => [fmtINR(a), `On-road price is ${a / 1e5} lakh`]);
    default: return [];
  }
}

export function Stepper({ state }) {
  const { T } = useI18n();
  const active = activeStep(state.profile, state.missing, state.evaluation), done = !!state.evaluation;
  return (
    <ol className="flex gap-1.5" aria-label="Progress">
      {["Loan", "About you", "Finances", "Result"].map((s, i) => {
        const full = i < active || (done && i === 3);
        return (
          <li key={s} className="min-w-0 flex-1" aria-current={i === active ? "step" : undefined}>
            <div className="h-1.5 overflow-hidden rounded-full bg-peacock-100">
              <motion.div className={`h-full origin-left rounded-full ${full ? "bg-leaf-500" : "bg-marigold-500"}`} initial={false} animate={{ scaleX: full ? 1 : i === active ? 0.5 : 0 }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
            </div>
            <span className={`mt-1 block truncate text-sm ${i === active ? "font-semibold text-ink" : "text-peacock-900/65"}`}>{T(s)}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function ChatPanel({ chat, voice, draft, setDraft, onSend, onReset, inputRef }) {
  const { T, lang } = useI18n();
  const { messages, state, thinking } = chat;
  const list = useRef(null), file = useRef(null);
  const [consent, setConsent] = useState(false);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [messages.length, thinking]);
  useEffect(() => {
    const el = inputRef.current;
    if (el) { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }
  }, [draft, inputRef]);

  const submit = (e) => { e?.preventDefault(); if (!thinking && draft.trim()) { onSend(draft); setDraft(""); } };
  const pick = ([label, text]) => {
    if (text === "__reset__") onReset();
    else if (text === "__edit__") { inputRef.current.placeholder = "e.g. “my salary is 65,000 per month”"; inputRef.current.focus(); }
    else onSend(text, lang !== "en" ? { lang, display: T(label) } : {});
  };
  const chips = thinking ? [] : quickReplies(T, state);
  const round = "grid size-11 sm:size-12 shrink-0 place-items-center rounded-full transition active:scale-90 disabled:opacity-40";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-5 pt-4 sm:px-6"><Stepper state={state} /></div>
      {state.evaluation && (
        <a href="#result" className="mx-5 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-marigold-100 px-4 py-2.5 font-semibold lg:hidden">
          <span>{T(VERDICT[state.evaluation.status])}</span><span className="underline">See full result</span>
        </a>
      )}

      <div ref={list} className="thin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6" aria-live="polite" tabIndex={0} aria-label="Conversation">
        <div className="flex items-end gap-2.5">
          <CoinMark className="size-8 max-sm:hidden" />
          <div className="max-w-[88%] rounded-3xl rounded-bl-md bg-peacock-50 px-4.5 py-3.5 sm:max-w-[78%]">
            <p className="wide mb-1 text-2xl font-bold leading-tight">{T("Namaste, I'm LoanMitra.")}</p>
            <p>{T("Pick a loan below, or just tell me what you need — for example: “I'm 30, salaried, earn 60k a month and need a 5 lakh personal loan for 3 years.”")}</p>
          </div>
        </div>
        {messages.map((m) => <Bubble key={m.id} m={m} />)}
        <AnimatePresence>{thinking && <Thinking />}</AnimatePresence>
      </div>

      <div className="px-4 pb-4 sm:px-5">
        {chips.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2" aria-label="Quick replies" role="group">
            {chips.map((c, i) => (
              <motion.button key={c[1]} type="button" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, type: "spring", stiffness: 300, damping: 24 }}
                onClick={() => pick(c)} className={`min-h-11 rounded-full px-4.5 font-semibold transition-colors ${c[2] ? "bg-leaf-700 text-white hover:bg-leaf-500" : "border-2 border-peacock-100 bg-white hover:border-marigold-500 hover:bg-marigold-100"}`}>
                {T(c[0])}
              </motion.button>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {consent && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mb-3 rounded-2xl bg-marigold-100 p-4">
                <p className="font-semibold">Read your bank statement to verify income and EMIs?</p>
                <p className="mt-0.5 text-[16px]">It is analysed in memory and never stored; only monthly totals are used.</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn btn-dark min-h-11" onClick={() => { setConsent(false); file.current.click(); }}>Choose a PDF or CSV</button>
                  <button type="button" className="min-h-11 rounded-full px-4 font-semibold" onClick={() => setConsent(false)}>Cancel</button>
                  <a className="ml-auto font-semibold underline" href="/static/demo_statement.pdf" download>{T("Try the sample")}</a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={submit} className="flex items-end gap-1 rounded-[28px] border-2 border-peacock-100 bg-white p-1 transition focus-within:border-peacock-500" autoComplete="off">
          <button type="button" className={`${round} hover:bg-peacock-50`} onClick={() => setConsent((v) => !v)} aria-expanded={consent} aria-label="Upload bank statement (PDF or CSV)" title="Upload bank statement"><Icon name="clip" /></button>
          <input ref={file} type="file" accept=".pdf,.csv,application/pdf,text/csv" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) chat.attachStatement(f); }} />
          <textarea ref={inputRef} id="message" rows={1} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }}
            placeholder={voice.listening ? "Listening…" : voice.busy ? "Transcribing…" : T("Type your message…")} aria-label="Message"
            className="thin-scroll min-h-12 min-w-0 flex-1 resize-none bg-transparent px-1 py-3 text-[16px] leading-6 outline-none sm:px-1.5 sm:text-[17px] placeholder:text-peacock-900/55" />
          <button type="button" onClick={voice.toggleMic} disabled={!voice.micAvailable || voice.busy} aria-pressed={voice.listening} aria-label={voice.listening ? "Stop recording" : "Speak"}
            title={voice.micAvailable ? "Speak" : "Voice input needs Chrome or Edge"} className={`${round} relative ${voice.listening ? "bg-rani-500 text-white" : "hover:bg-peacock-50"}`}>
            {voice.listening && <motion.span className="absolute inset-0 rounded-full bg-rani-500" animate={{ scale: [1, 1.7], opacity: [0.5, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}
            <Icon name={voice.listening ? "stop" : "mic"} className="relative size-5" />
          </button>
          <button type="submit" disabled={thinking || !draft.trim()} className={`${round} bg-marigold-500 text-ink hover:bg-marigold-300`} aria-label="Send"><Icon name="send" /></button>
        </form>
      </div>
    </div>
  );
}
