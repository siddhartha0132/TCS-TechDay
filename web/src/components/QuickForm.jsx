import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { api } from "../lib/api";
import { FIELD_LABELS, PRODUCT, VERDICT } from "../lib/constants";
import { fmtINR } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { statementSummary } from "../lib/useLoanChat";
import { Verdict } from "./ui";

const SCORES = [["780", "750 and above (excellent)"], ["725", "700 – 749 (good)"], ["675", "650 – 699 (fair)"], ["620", "Below 650"], ["unknown", "I don't know"]];
const CO_SCORES = [["780", "750 and above"], ["725", "700 – 749"], ["675", "650 – 699"], ["620", "Below 650"], ["unknown", "Don't know"]];
const BLANK = { amount: "", tenure: "", age: "", emp: "salaried", income: "", score: "780", emi: "0", property: "", vehicle: "", abroad: "false", coIncome: "", coScore: "780", coEmi: "0" };

function toApplicant(type, f) {
  const num = (v) => (v === "" ? undefined : +v), score = (v) => (v === "unknown" ? "unknown" : +v);
  const a = { loan_type: type, loan_amount: num(f.amount), tenure_years: num(f.tenure), age: num(f.age) };
  if (type === "education") Object.assign(a, { study_abroad: f.abroad === "true", co_applicant_income: num(f.coIncome), co_applicant_credit_score: score(f.coScore), co_applicant_existing_emi: num(f.coEmi) ?? 0 });
  else Object.assign(a, { employment_type: f.emp, monthly_income: num(f.income), credit_score: score(f.score), existing_emi: num(f.emi) ?? 0 });
  if (type === "home") a.property_value = num(f.property);
  if (type === "auto") a.vehicle_price = num(f.vehicle);
  return Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined));
}

function toSentence(a) {
  const parts = [`I want a ${PRODUCT[a.loan_type].label.toLowerCase()} of ${fmtINR(a.loan_amount)} for ${a.tenure_years} years.`, `I am ${a.age}.`];
  if (a.loan_type === "education") {
    parts.push(`The course is ${a.study_abroad ? "abroad" : "in India"}. My father earns ${a.co_applicant_income} per month,`,
      a.co_applicant_credit_score === "unknown" ? "his credit score is unknown," : `his credit score is ${a.co_applicant_credit_score},`,
      a.co_applicant_existing_emi ? `he pays ${a.co_applicant_existing_emi} EMI.` : "he has no EMIs.");
  } else {
    parts.push({ self_employed: "I am self-employed,", not_employed: "I am not working," }[a.employment_type] || "I am salaried,",
      `my salary is ${a.monthly_income} per month,`, a.credit_score === "unknown" ? "I don't know my credit score," : `my credit score is ${a.credit_score},`,
      a.existing_emi ? `I pay ${a.existing_emi} EMI.` : "no EMIs.");
    if (a.property_value) parts.push(`The property is worth ${fmtINR(a.property_value)}.`);
    if (a.vehicle_price) parts.push(`On-road price is ${fmtINR(a.vehicle_price)}.`);
  }
  return parts.join(" ");
}

function Field({ id, label, hint, children, full }) {
  const { T } = useI18n();
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1 flex items-baseline justify-between gap-2 font-semibold"><span>{T(label)}</span>{hint && <span className="wide text-leaf-700">{hint}</span>}</label>
      {children}
    </div>
  );
}

export default function QuickForm({ type, setType, onResult, onDiscuss, session }) {
  const { T } = useI18n();
  const [f, setF] = useState(BLANK), [errors, setErrors] = useState([]), [out, setOut] = useState(null), [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState(""), [consent, setConsent] = useState(false), [fetchNote, setFetchNote] = useState(""), [stmtNote, setStmtNote] = useState("");
  const [fetchedScore, setFetchedScore] = useState(null);
  const result = useRef(null);
  useEffect(() => { if (out) result.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [out]);
  const loan = type || "personal", edu = loan === "education";
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => x.filter((y) => y !== k)); };

  const number = (k, label, { money, full, ...attrs } = {}) => (
    <Field key={k} id={`f-${k}`} label={label} hint={money && f[k] ? fmtINR(+f[k]) : null} full={full}>
      <input id={`f-${k}`} type="number" inputMode="decimal" className={`field tnum ${errors.includes(k) ? "!border-rani-500" : ""}`} aria-invalid={errors.includes(k)} value={f[k]} onChange={set(k)} {...attrs} />
    </Field>
  );
  const choice = (k, label, options) => (
    <Field key={k} id={`f-${k}`} label={label}>
      <select id={`f-${k}`} className="field" value={f[k]} onChange={set(k)}>{options.map(([v, t]) => <option key={v} value={v}>{T(t)}</option>)}</select>
    </Field>
  );

  const submit = async (e) => {
    e.preventDefault();
    const need = ["amount", "tenure", "age", edu ? "coIncome" : "income", ...(loan === "home" ? ["property"] : loan === "auto" ? ["vehicle"] : [])];
    const empty = need.filter((k) => f[k] === "");
    if (empty.length) { setErrors(empty); setOut({ text: "Please fill in the highlighted fields." }); document.getElementById(`f-${empty[0]}`)?.focus(); return; }
    const applicant = toApplicant(loan, f), t0 = performance.now();
    setBusy(true); setErrors([]);
    try {
      const ev = await api.evaluate(applicant);
      if (ev.status === "INCOMPLETE") {
        const bad = ev.invalid_fields?.length ? ev.invalid_fields : ev.missing_fields || [];
        setOut({ text: `Some values look off: ${bad.map((k) => (FIELD_LABELS[k] || k).toLowerCase()).join(", ")}. Please check them.` });
        return;
      }
      onResult(applicant, ev, Math.round(performance.now() - t0));
      setOut({ ev, applicant });
    } catch (err) { setOut({ text: `Couldn't check right now (${err.message}). Please try again.` }); }
    finally { setBusy(false); }
  };

  const fetchDetails = async () => {
    if (!/^[0-9]{4}$/.test(mobile)) { setFetchNote("Enter the last 4 digits of your mobile number."); return; }
    if (!consent) { setFetchNote("Please tick the consent box first."); return; }
    setFetchNote("Fetching…");
    try {
      const [cb, aa] = await Promise.all([api.bureau(mobile), api.income(mobile)]);
      if (edu) setType("personal");
      setFetchedScore(cb.credit_score);
      setF((s) => ({ ...s, emp: aa.employment_type, income: String(Math.round(aa.avg_monthly_income)), emi: String(cb.total_monthly_emi), score: String(cb.credit_score) }));
      setFetchNote(`Filled from simulated bureau (score ${cb.credit_score}, ${cb.active_loans.length} active loan(s), report ${cb.report_id}) and Account Aggregator (avg income ${fmtINR(aa.avg_monthly_income)} over 6 months). Simulated data only.`);
    } catch (e) { setFetchNote(`Couldn't fetch right now (${e.message}).`); }
  };

  const readStatement = async (e) => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    setStmtNote("Analysing…");
    try {
      const a = await api.statement(file, session.current);
      session.current = a.session_id || session.current;
      if (edu) setType("personal");
      setF((s) => ({ ...s, emp: a.income_type, income: String(Math.round(a.avg_monthly_income)), emi: String(Math.round(a.avg_monthly_emi)) }));
      setStmtNote(`Verified from statement: ${statementSummary(a)}. File not stored.`);
    } catch (err) { setStmtNote(`Couldn't read it: ${err.message}`); }
  };

  const scores = fetchedScore && !SCORES.some(([v]) => v === String(fetchedScore)) ? [[String(fetchedScore), `${fetchedScore} (fetched)`], ...SCORES] : SCORES;
  const [lo, hi] = PRODUCT[loan].tenure;

  return (
    <form onSubmit={submit} noValidate className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
      <p className="max-w-prose">{T("Prefer a form? Fill these in and get your result instantly. Nothing is stored.")}</p>

      <div className="my-5 grid gap-5 rounded-2xl bg-peacock-50 p-4 sm:p-5 xl:grid-cols-2">
        <div>
          <p className="font-semibold">{T("Fetch my details")}</p>
          <p className="text-[15px] text-peacock-900/75">{T("simulated bureau + Account Aggregator")}</p>
          <div className="mt-2 flex gap-2">
            <input id="mobile4" inputMode="numeric" maxLength={4} className="field tnum" placeholder={T("Mobile last 4 digits")} aria-label="Mobile number, last 4 digits" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} />
            <button type="button" className="btn btn-dark px-5" onClick={fetchDetails}>{T("Fetch")}</button>
          </div>
          <label className="mt-2 flex items-start gap-2.5 py-1 text-[16px]"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-peacock-700" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{T("I consent to a soft credit check and bank-statement read")}</label>
          <p className="text-[15px]" aria-live="polite">{fetchNote}</p>
        </div>
        <div>
          <p className="font-semibold">{T("Or verify from your bank statement")}</p>
          <p className="text-[15px] text-peacock-900/75">{T("live analysis · not stored")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="btn btn-dark cursor-pointer px-5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-marigold-500">Choose a PDF or CSV<input type="file" className="sr-only" accept=".pdf,.csv,application/pdf,text/csv" onChange={readStatement} /></label>
            <a className="font-semibold underline" href="/static/demo_statement.pdf" download>{T("Sample statement")}</a>
          </div>
          <p className="mt-2 text-[15px]" aria-live="polite">{stmtNote}</p>
        </div>
      </div>

      <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
        <Field id="f-type" label="Loan type" full>
          <select id="f-type" className="field" value={loan} onChange={(e) => setType(e.target.value)}>
            {[["personal", "Personal loan"], ["home", "Home loan"], ["auto", "Car loan"], ["education", "Education loan"]].map(([v, t]) => <option key={v} value={v}>{T(t)}</option>)}
          </select>
        </Field>
        {number("amount", "Loan amount (₹)", { money: true, min: 10000, step: 10000, placeholder: "500000" })}
        {number("tenure", "Repay over (years)", { min: lo, max: hi, step: 1, placeholder: String(PRODUCT[loan].tenures[1]) })}
        {number("age", "Your age", { min: 17, max: 80, placeholder: "30" })}
        {edu ? <>
          {choice("abroad", "Where is the course?", [["false", "In India"], ["true", "Abroad"]])}
          {number("coIncome", "Parent / guardian monthly income (₹)", { money: true, min: 0, step: 1000, placeholder: "80000" })}
          {choice("coScore", "Parent / guardian credit score", CO_SCORES)}
          {number("coEmi", "Parent / guardian EMIs per month (₹)", { min: 0, step: 500 })}
        </> : <>
          {choice("emp", "Employment", [["salaried", "Salaried"], ["self_employed", "Self-employed / business"], ["not_employed", "Not working"]])}
          {number("income", "Net monthly income (₹)", { money: true, min: 0, step: 1000, placeholder: "60000" })}
          {choice("score", "Credit score (CIBIL)", scores)}
          {number("emi", "Existing EMIs per month (₹)", { min: 0, step: 500 })}
          {loan === "home" && number("property", "Property value (₹)", { money: true, min: 100000, step: 100000, placeholder: "7000000" })}
          {loan === "auto" && number("vehicle", "Vehicle on-road price (₹)", { money: true, min: 50000, step: 10000, placeholder: "1000000" })}
        </>}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="btn btn-gold px-8 text-lg">{busy ? "Checking…" : T("Check eligibility")}</button>
        <span className="text-peacock-900/75">{T("Soft check · no CIBIL impact")}</span>
      </div>

      <div aria-live="polite" ref={result}>
        {out && (
          <motion.div key={out.ev?.summary || out.text} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl bg-marigold-100 p-5">
            {out.text ? <p className="font-semibold">{out.text}</p> : <>
              <Verdict status={out.ev.status}>{T("Rules engine")} · {T(VERDICT[out.ev.status])}</Verdict>
              <p className="mt-2 text-lg font-semibold">{out.ev.summary}</p>
              {out.ev.improvements.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{out.ev.improvements.slice(0, 2).map((s) => <li key={s}>{s}</li>)}</ul>}
              <button type="button" className="mt-3 min-h-11 font-semibold underline" onClick={() => onDiscuss(toSentence(out.applicant))}>Discuss this result in chat</button>
            </>}
          </motion.div>
        )}
      </div>
    </form>
  );
}
