import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { api } from "../lib/api";
import { calcEmi, fmtINR } from "../lib/format";
import { journey } from "../three/journey";
import { Safe3D } from "../three/support";
import { CheckDot, CountUp, Slider, Verdict } from "./ui";

const JourneyScene = lazy(() => import("../three/JourneyScene"));

const SAMPLE = { loan_type: "home", loan_amount: 6000000, tenure_years: 20, age: 38, employment_type: "self_employed",
  monthly_income: 110000, credit_score: 720, existing_emi: 25000, property_value: 7000000 };
const SHORT = { tenure_range: "Tenure", age: "Age at maturity", employment: "Employment", min_income: "Minimum income", credit_score: "Credit score",
  credit_score_margin: "Score margin", amount_range: "Amount range", ltv: "Loan-to-value", collateral: "Collateral", foir: "Repayment ratio (FOIR)",
  foir_margin: "FOIR margin", income_multiple: "Income multiple" };

/** Shown when WebGL isn't available: the same arches and coin, drawn flat. */
const Poster = () => (
  <svg viewBox="0 0 600 600" className="absolute right-0 bottom-0 h-4/5 max-w-full opacity-95" aria-hidden="true">
    {[[330, 60, 0.45, "#ef5f97"], [300, 110, 0.7, "#dc2670"], [250, 190, 1, "#ef5f97"]].map(([x, y, s, c]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path fill={c} fillRule="evenodd" d="M0 0h300v410H0zM50 410V190q0-30 25-40 0-30 30-35 5-30 45-45 40 15 45 45 30 5 30 35 25 10 25 40v220z" /><path fill="#fffaf2" d="M-12-18h324v22H-12z" /></g>
    ))}
    <image href="/coin.svg" x="150" y="330" width="230" height="230" />
  </svg>
);

const Chapter = ({ n, children, wide, id }) => (
  <section id={id} data-chapter={n} className="pointer-events-none flex min-h-[135svh] items-center px-5 sm:px-8">
    <div className={`mx-auto w-full max-w-[1320px] ${wide ? "" : "max-[899px]:pt-[42svh]"}`}>
      <motion.div initial={{ opacity: 0.25, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ amount: 0.35 }} transition={{ type: "spring", stiffness: 90, damping: 20 }}
        className={`pointer-events-auto ${wide ? "max-w-[600px]" : "max-w-lg max-[899px]:rounded-3xl max-[899px]:bg-peacock-900/90 max-[899px]:p-6"}`}>{children}</motion.div>
    </div>
  </section>
);

function LiveExplanation() {
  const [ev, setEv] = useState(null), [error, setError] = useState("");
  useEffect(() => {
    let on = true;
    api.evaluate(SAMPLE).then((r) => {
      if (!on) return;
      setEv(r);
      journey.results = Object.fromEntries(r.checks.map((c) => [c.rule, c.passed])); // the arches show these results
    }).catch((e) => on && setError(e.message));
    return () => { on = false; };
  }, []);
  if (error) return <p>The live evaluation couldn't load ({error}). Try the chat instead.</p>;
  if (!ev) return <p>Loading a live evaluation…</p>;
  const label = { ELIGIBLE: "Eligible", CONDITIONAL: "Conditionally eligible", NOT_ELIGIBLE: "Not eligible" }[ev.status] || ev.status;
  return (
    <>
      <Verdict status={ev.status}>{label}</Verdict>
      <p className="mt-2 text-lg font-semibold">{ev.summary}</p>
      <ul className="mt-3 space-y-1.5">{ev.checks.map((c) => <li key={c.rule} className="flex gap-2.5 text-[15px] leading-snug"><CheckDot check={c} /><span><b>{SHORT[c.rule] || c.rule}.</b> {c.detail}</span></li>)}</ul>
      <p className="wide mt-3 font-bold">Next steps</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[15px]">{ev.improvements.slice(0, 3).map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="mt-3 text-[15px] leading-snug text-peacock-900/75">Live from the rules engine. Sample applicant: home loan ₹60 L, income ₹1.1 L a month, EMI ₹25,000, CIBIL 720, flat worth ₹70 L.</p>
    </>
  );
}

function EmiPlanner() {
  const [amount, setAmount] = useState(500000), [rate, setRate] = useState(11.5), [years, setYears] = useState(3);
  const emi = calcEmi(amount, rate, years), total = emi * years * 12, interest = total - amount, share = amount / total;
  useEffect(() => { journey.emi.principalShare = share; }, [share]);
  const q = `I need a loan of ${amount} rupees for ${years} years. What is my eligibility?`;
  return (
    <>
      <div className="mt-4 space-y-2">
        <Slider id="emi-amount" label="Loan amount" value={amount} display={fmtINR(amount)} min={50000} max={10000000} step={10000} onChange={setAmount} />
        <Slider id="emi-rate" label="Interest rate" value={rate} display={`${rate.toFixed(2)}% p.a.`} min={7} max={18} step={0.05} onChange={setRate} />
        <Slider id="emi-tenure" label="Tenure" value={years} display={`${years} ${years === 1 ? "year" : "years"}`} min={1} max={30} step={1} onChange={setYears} />
      </div>
      <p className="mt-4 text-peacock-900/75">Monthly EMI</p>
      <p className="display tnum text-5xl"><CountUp value={emi} format={fmtINR} /></p>
      <div className="mt-4 flex h-4 gap-1 overflow-hidden rounded-full" aria-hidden="true"><span className="bg-marigold-500 transition-[width] duration-300" style={{ width: `${share * 100}%` }} /><span className="flex-1 bg-rani-500" /></div>
      <dl className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1">
        <div><dt className="inline">Principal </dt><dd className="tnum inline font-bold">{fmtINR(amount)}</dd></div>
        <div><dt className="inline">Total interest </dt><dd className="tnum inline font-bold text-rani-600">{fmtINR(interest)}</dd></div>
        <div><dt className="inline">Total payable </dt><dd className="tnum inline font-bold">{fmtINR(total)}</dd></div>
      </dl>
      <Link to={`/chat?q=${encodeURIComponent(q)}`} className="btn btn-gold mt-5 w-full">Check eligibility for this loan</Link>
    </>
  );
}

export default function Story() {
  const wrap = useRef(null), [active, setActive] = useState(true), [ready, setReady] = useState(false);

  useEffect(() => {
    const chapters = [...wrap.current.querySelectorAll("[data-chapter]")];
    const read = () => {
      const mid = innerHeight / 2;
      // progress n is reached when chapter n is centred in the window
      const centres = chapters.map((c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; });
      let p = 0;
      for (let i = 0; i < centres.length - 1; i++) if (centres[i] <= mid) p = i + Math.min(1, (mid - centres[i]) / (centres[i + 1] - centres[i]));
      journey.progress = p;
    };
    // /?ch=5 opens the EMI planner, for example (handy in demos)
    const ch = new URLSearchParams(location.search).get("ch");
    if (/^[1-5]$/.test(ch || "")) { const r = chapters[+ch].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); }
    journey.measure = read; // called once per 3D frame, so late layout changes can't leave it stale
    read();
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting)); // stop rendering once the story is off screen
    io.observe(wrap.current);
    const idle = window.requestIdleCallback ? requestIdleCallback(() => setReady(true), { timeout: 800 }) : setTimeout(() => setReady(true), 200);
    return () => { journey.measure = null; io.disconnect(); window.cancelIdleCallback ? cancelIdleCallback(idle) : clearTimeout(idle); };
  }, []);

  return (
    <div ref={wrap} className="relative bg-peacock-800 text-white">
      <div className="sticky top-0 h-svh overflow-hidden">
        <Safe3D fallback={<Poster />}>
          {ready && <Suspense fallback={null}><motion.div className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9 }}><JourneyScene active={active} /></motion.div></Suspense>}
        </Safe3D>
        {/* keeps the text side calm and readable */}
        <div className="absolute inset-y-0 left-0 w-[62%] bg-linear-to-r from-peacock-800 from-35% to-transparent max-[899px]:hidden" />
      </div>

      <div className="relative -mt-[100svh]">
        <section data-chapter="0" className="pointer-events-none flex min-h-svh flex-col justify-end px-5 pt-24 pb-6 sm:px-8 min-[900px]:justify-center">
          <div className="mx-auto w-full max-w-[1320px]">
            <div className="pointer-events-auto max-w-[620px] max-[899px]:rounded-3xl max-[899px]:bg-peacock-900/90 max-[899px]:p-6">
              <h1 className="display text-[clamp(2.6rem,6.2vw,5.4rem)]">Understand your loan possibilities.</h1>
              <p className="mt-4 max-w-[52ch] text-lg text-peacock-50 sm:text-xl">Multilingual loan guidance in English, हिंदी and 10 more Indian languages. Every bank rule is checked transparently, with EMI estimates and a clear plan if you're not there yet.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link className="btn btn-gold px-8 text-lg" to="/chat">Check loan eligibility</Link>
                <a className="btn btn-line" href="#brief">See the jury brief</a>
              </div>
              <dl className="mt-8 flex flex-wrap gap-x-9 gap-y-3 max-[899px]:hidden">
                {[["12", "languages"], ["< 15 s", "per reply"], ["4", "lenders compared"], ["None", "CIBIL impact"]].map(([v, k]) => <div key={k}><dd className="display text-3xl">{v}</dd><dt className="text-peacock-100">{k}</dt></div>)}
              </dl>
            </div>
          </div>
        </section>

        <Chapter n={1} id="story">
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)]">Built on rules you can read.</h2>
          <p className="mt-4 text-lg text-peacock-50 sm:text-xl">Every decision comes from a transparent rules engine: age, income, CIBIL, repayment ratio, loan-to-value and tenure, written in one readable policy file. The AI listens and explains. It never decides.</p>
        </Chapter>
        <Chapter n={2}>
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)]">Tell it once, your way.</h2>
          <p className="mt-4 text-lg text-peacock-50 sm:text-xl">“Salary 65k, car EMI 8,500, need 5 lakh for 3 years.” Typed, spoken, or verified from your own bank statement, in memory and never stored. Before anything is decided, you confirm the exact numbers.</p>
        </Chapter>
        <Chapter n={3}>
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)]">Every rule, evaluated together.</h2>
          <p className="mt-4 text-lg text-peacock-50 sm:text-xl">Your facts pass through the engine: minimum income, credit score, fixed-obligation ratio, loan-to-value, age at maturity. The same policy runs across four lenders, so you see where you qualify and at what rate.</p>
        </Chapter>
        <Chapter n={4} wide>
          <div className="card">
            <h2 className="display mb-3 text-[clamp(1.7rem,2.6vw,2.2rem)]">Not just yes or no, but why and what next.</h2>
            <LiveExplanation />
          </div>
        </Chapter>
        <Chapter n={5} wide id="emi">
          <div className="card"><h2 className="display text-[clamp(1.9rem,3.2vw,2.7rem)]">Plan the EMI before you apply.</h2><EmiPlanner /></div>
        </Chapter>
      </div>
    </div>
  );
}
