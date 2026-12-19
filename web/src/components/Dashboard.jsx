import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { api } from "../lib/api";
import { FIELD_LABELS, LANGUAGES, PRODUCT, RULE_LABELS, VERDICT } from "../lib/constants";
import { fmtINR } from "../lib/format";
import { showValue, useI18n } from "../lib/i18n";
import { Safe3D } from "../three/support";
import { CheckDot, CoinMark, CountUp, Icon, Slider, Verdict } from "./ui";

const VerdictStage = lazy(() => import("../three/VerdictStage"));

const Card = ({ title, aside, children, className = "" }) => (
  <motion.section layout="position" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ type: "spring", stiffness: 170, damping: 24 }} className={`card ${className}`}>
    <h3 className="wide mb-3 flex flex-wrap items-baseline justify-between gap-x-3 text-xl font-bold">{title}{aside && <small className="text-[15px] font-normal text-peacock-900/70">{aside}</small>}</h3>
    {children}
  </motion.section>
);

const Fold = ({ title, aside, open, children }) => (
  <details open={open} className="card !py-0">
    <summary className="flex min-h-16 items-center gap-3"><h3 className="wide min-w-0 text-xl font-bold [overflow-wrap:anywhere]">{title}</h3><span className="text-peacock-900/70">{aside}</span><span className="chev ml-auto"><Icon name="plus" /></span></summary>
    <div className="pb-5">{children}</div>
  </details>
);

function Headline({ chat }) {
  const { T, lang } = useI18n();
  const { state, thinking, verdictCount } = chat, { evaluation: ev, profile, missing, pending } = state;
  const known = Object.keys(profile).length, total = known + missing.filter((k) => !(k in profile)).length;
  const no = ev?.status === "NOT_ELIGIBLE";
  const amount = ev && (ev.status === "ELIGIBLE" ? ev.requested_amount : ev.max_eligible_amount);
  const kpis = [
    [T("Monthly EMI"), ev?.emi, fmtINR], [T("Interest"), ev?.interest_rate, (v) => `${+v.toFixed(2)}%`],
    [T("Tenure"), ev?.tenure_years, (v) => `${+v.toFixed(1)} ${T("years")}`], ["FOIR", ev?.foir != null ? ev.foir * 100 : null, (v) => `${Math.round(v)}%`],
  ];
  return (
    <section id="result" className="scroll-mt-24 text-center text-white" aria-live="polite">
      <div className="relative mx-auto h-72 max-w-md">
        {/* larger than its box so the petals have room to fly */}
        <div className="pointer-events-none absolute -inset-x-4 -top-18 -bottom-16"><Safe3D fallback={<div className="grid h-full place-items-center"><CoinMark className="size-40" /></div>}>
          <Suspense fallback={null}><VerdictStage filled={known} total={total} evaluation={ev} thinking={thinking} pulse={verdictCount} /></Suspense>
        </Safe3D></div>
      </div>
      {ev && <p className="relative mb-3 text-peacock-100"><b className="display text-2xl text-white"><CountUp value={ev.score} /></b>/100 {T("strength")}</p>}
      <p className="relative text-lg text-peacock-100">
        {ev ? T(ev.status === "ELIGIBLE" ? "You're eligible for" : ev.status === "CONDITIONAL" ? "You're eligible for up to" : "Eligible amount today")
          : pending ? T("Confirm your details") : known ? `${T("Collecting details")} · ${known}/${total}` : T("Your eligible amount")}
      </p>
      <p className={`display relative my-1 ${ev && !no ? "text-6xl" : lang === "en" ? "text-4xl" : "text-[1.65rem] leading-tight sm:text-4xl"}`}>
        {ev ? (no ? T("Not yet") : <CountUp value={amount} format={fmtINR} />) : pending ? T("One step left") : known ? <CountUp value={Math.round((known / total) * 100)} format={(v) => `${Math.round(v)}%`} /> : T("Awaiting details")}
      </p>
      <p className="mx-auto max-w-sm text-peacock-100">
        {ev ? ev.summary : pending ? T("Check the values in the chat and confirm — your result appears right after.")
          : known && missing.length ? `${T("Still needed:")} ${missing.map((k) => T(FIELD_LABELS[k] || k).toLowerCase()).join(", ")}` : T("Share your details and your eligibility appears here.")}
      </p>
      <dl className="mt-5 grid grid-cols-4 divide-x divide-white/20 rounded-2xl bg-peacock-900 py-3.5">
        {kpis.map(([k, v, f]) => <div key={k} className="px-1.5"><dt className="truncate text-sm text-peacock-100">{k}</dt><dd className="tnum text-lg font-bold"><CountUp value={v ?? null} format={f} /></dd></div>)}
      </dl>
    </section>
  );
}

function Lenders({ profile, evaluation }) {
  const { T } = useI18n();
  const [r, setR] = useState(null);
  useEffect(() => {
    let on = true;
    api.lenders(profile).then((x) => on && setR(x)).catch(() => on && setR(null));
    return () => { on = false; };
  }, [profile, evaluation]);
  if (!r) return null;
  return (
    <Card title={T("Compare banks")} aside={T("simulated lender panel")}>
      <ul className="space-y-2.5">
        {r.offers.map((o, i) => {
          const best = o.lender_id === r.best_lender_id;
          const line = o.full_amount ? `EMI ${fmtINR(o.emi)}/mo · fee ${fmtINR(o.processing_fee)}` : o.status === "CONDITIONAL" ? `Up to ${fmtINR(o.max_eligible_amount)}` : "Not eligible";
          return (
            <motion.li key={o.lender_id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07, type: "spring", stiffness: 200, damping: 24 }}
              className={`grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-2xl p-3.5 ${best ? "bg-marigold-500" : "bg-peacock-50"}`}>
              <div><b className="text-lg">{o.lender}</b>{best && <span className="ml-2 rounded-full bg-ink px-2.5 py-0.5 text-sm font-semibold text-white">Best</span>}
                <p className="text-[15px]">{o.type} · {line}</p></div>
              <b className="display tnum text-2xl">{o.interest_rate}%</b>
              {!o.full_amount && o.top_reason && <p className={`col-span-2 mt-1 text-[15px] ${best ? "" : "text-peacock-900/75"}`}>{o.top_reason}</p>}
            </motion.li>
          );
        })}
      </ul>
    </Card>
  );
}

function Simulator({ profile, evaluation }) {
  const { T } = useI18n(), p = PRODUCT[profile.loan_type];
  const top = Math.max(profile.loan_amount, evaluation.max_eligible_amount || 0) * 1.6, step = top > 5e6 ? 100000 : 10000, max = Math.ceil(top / step) * step;
  const [amount, setAmount] = useState(+profile.loan_amount), [years, setYears] = useState(Math.round(profile.tenure_years || p.tenure[0]));
  const [out, setOut] = useState(evaluation), [error, setError] = useState(""), first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    let on = true;
    const id = setTimeout(() => api.evaluate({ ...profile, loan_amount: amount, tenure_years: years })
      .then((ev) => { if (on) { setOut(ev); setError(""); } }).catch((e) => on && setError(`Couldn't recalculate right now (${e.message}).`)), 220);
    return () => { on = false; clearTimeout(id); };
  }, [amount, years, profile]);
  return (
    <Card title={T("Try a different amount or tenure")}>
      <div className="space-y-3">
        <Slider id="sim-amount" label={T("Loan amount")} value={amount} display={fmtINR(amount)} min={step} max={max} step={step} onChange={setAmount} />
        <Slider id="sim-tenure" label={T("Tenure")} value={years} display={`${years} ${T("years")}`} min={p.tenure[0]} max={p.tenure[1]} step={1} onChange={setYears} />
      </div>
      <div className="mt-3 rounded-2xl bg-peacock-50 p-4" aria-live="polite">
        {error || <>
          <Verdict status={out.status}>{T(VERDICT[out.status] || out.status)}</Verdict>
          <p className="mt-2 text-lg"><span>EMI </span><b className="tnum"><CountUp value={out.emi} format={fmtINR} /></b>/month · FOIR <b>{out.foir != null ? `${Math.round(out.foir * 100)}%` : "–"}</b>
            {out.status !== "ELIGIBLE" && out.max_eligible_amount ? <> · max <b>{fmtINR(out.max_eligible_amount)}</b></> : null}</p>
        </>}
      </div>
    </Card>
  );
}

export default function Dashboard({ chat }) {
  const { T } = useI18n();
  const { state, engine } = chat, { profile, missing, evaluation: ev, documents } = state;
  const keys = Object.keys(profile), todo = missing.filter((k) => !(k in profile)), total = keys.length + todo.length;
  const langName = state.language && (LANGUAGES.find(([v]) => v === state.language)?.[1] || state.language);
  const id = JSON.stringify(profile);
  return (
    <div className="space-y-4">
      <Headline chat={chat} />
      <AnimatePresence>
        {ev?.improvements.length > 0 && (
          <Card key="steps" title={T("How to improve your chances")}>
            <ol className="space-y-3">{ev.improvements.map((s, i) => <li key={s} className="flex gap-3"><b className="display grid size-8 shrink-0 place-items-center rounded-full bg-rani-500 text-white">{i + 1}</b><span className="pt-1">{s}</span></li>)}</ol>
          </Card>
        )}
        {ev && <Lenders key="lenders" profile={profile} evaluation={ev} />}
        {ev && PRODUCT[profile.loan_type] && profile.loan_amount && <Simulator key={`sim-${id}`} profile={profile} evaluation={ev} />}
      </AnimatePresence>

      <Fold title={T("Rule checks")} open aside={ev ? `${ev.checks.filter((c) => c.passed).length}/${ev.checks.length}` : ""}>
        {ev?.checks.length ? (
          <ul className="space-y-3.5">{ev.checks.map((c, i) => (
            <motion.li key={c.rule} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.06 }} className="flex gap-3"><CheckDot check={c} /><div><b>{T(RULE_LABELS[c.rule] || c.rule)}</b><p className="text-[16px] text-peacock-900/80">{c.detail}</p></div></motion.li>
          ))}</ul>
        ) : <p className="text-peacock-900/80">{T("Every bank rule we check will appear here, with the numbers.")}</p>}
      </Fold>

      {total > 0 && (
        <Fold title={T("Your details")} aside={`${keys.length}/${total}`}>
          <dl className="divide-y divide-peacock-100">
            {keys.map((k) => <div key={k} className="flex justify-between gap-4 py-2"><dt>{T(FIELD_LABELS[k] || k)}</dt><dd className="text-right font-bold">{showValue(T, fmtINR, PRODUCT, k, profile[k])}</dd></div>)}
            {todo.map((k) => <div key={k} className="flex justify-between gap-4 py-2 text-peacock-900/65"><dt>{T(FIELD_LABELS[k] || k)}</dt><dd>–</dd></div>)}
          </dl>
        </Fold>
      )}
      {documents.length > 0 && <Fold title={T("Documents to keep ready")} aside={documents.length}><ul className="space-y-2">{documents.map((d) => <li key={d} className="flex gap-3"><span className="mt-0.5 text-leaf-500"><Icon name="check" /></span>{d}</li>)}</ul></Fold>}

      <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[15px] text-peacock-100">
        <span>{engine.online === false ? "Server offline" : engine.mode === "genai" ? `AI · ${(engine.model || "").split("/").pop().replace(":free", "")}` : engine.mode?.includes("error") ? `${T("Rules engine")} (AI busy)` : engine.mode ? T("Rules engine") : "Connecting…"}</span>
        {state.latency != null && <span>{T("Latency")} {(state.latency / 1000).toFixed(1)} s</span>}
        <span>{state.pii.length ? `PII masked: ${state.pii.join(", ")}` : T("PII guard on")}</span>
        {langName && <span>{T("Language")} {langName}</span>}
      </p>
    </div>
  );
}
