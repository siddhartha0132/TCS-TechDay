import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import Story from "../components/Story";
import { Brand, Icon, Rich, Rise } from "../components/ui";
import { COMPARE_HEADS, COMPARE_ROWS, CRITERIA, FAQ, PROOF, REQUIREMENTS } from "../data/content";

const NAV = [["#story", "How it works"], ["#brief", "Jury brief"], ["#problem", "Problem"], ["#relevance", "Relevance"], ["#gap", "Market gap"], ["#faq", "FAQ"]];
const H2 = "display text-[clamp(2.1rem,4.6vw,3.9rem)]";
const Wrap = ({ children, className = "" }) => <div className={`mx-auto w-full max-w-[1320px] ${className}`}>{children}</div>;
const BAND = "relative px-5 py-20 sm:px-8 sm:py-28";

function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-peacock-900 px-5 sm:px-8">
      <Wrap className="flex h-18 items-center gap-4">
        <Link to="/" aria-label="LoanMitra home" className="mr-auto" onClick={() => scrollTo({ top: 0 })}><Brand /></Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">{NAV.map(([h, t]) => <a key={h} href={h} className="rounded-full px-3.5 py-2 font-medium text-white transition hover:bg-white/15">{t}</a>)}</nav>
        <Link to="/chat" className="btn btn-gold min-h-11 px-5 max-sm:hidden">Check eligibility</Link>
        <button type="button" className="grid size-11 place-items-center text-white lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><Icon name={open ? "cross" : "menu"} /></button>
      </Wrap>
      {open && <nav className="grid pb-4 lg:hidden" aria-label="Sections">{NAV.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)} className="py-3 text-lg font-semibold text-white">{t}</a>)}<Link to="/chat" className="btn btn-gold mt-2 sm:hidden">Check eligibility</Link></nav>}
    </header>
  );
}

function Brief() {
  const [id, setId] = useState("relevance"), c = CRITERIA.find((x) => x.id === id);
  return (
    <section id="brief" className={`${BAND} bg-white`}>
      <Wrap>
        <Rise><h2 className={`${H2} max-w-[18ch]`}>An AI loan officer that explains every decision, in your language.</h2></Rise>
        <div className="mt-12 grid gap-x-12 gap-y-8 md:grid-cols-3">
          {[["Problem", "Applicants can't tell whether they qualify or why they were rejected. Bank staff answer the same eligibility questions all day."],
            ["Our solution", "A single AI agent collects your details by chat, voice or bank statement. A transparent rules engine decides; the AI explains why and what to do next, compared across 4 lenders."],
            ["Market gap", "Bank calculators return one number, in English, with no reasons. Nobody explains the rules, verifies income from a statement or plans the fix in 12 Indian languages."]].map(([t, p]) => (
            <div key={t}><h3 className="wide text-2xl font-bold">{t}</h3><p className="mt-2 text-lg">{p}</p></div>
          ))}
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div role="tablist" aria-label="Judging criteria" className="thin-scroll flex gap-2 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:pb-2 lg:flex-col">
            {CRITERIA.map((x) => {
              const on = x.id === id;
              return (
                <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={on} aria-controls="how" onClick={() => setId(x.id)} className={`relative flex items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left max-lg:shrink-0 ${on ? "text-white" : "hover:bg-peacock-50"}`}>
                  {on && <motion.span layoutId="crit" className="absolute inset-0 rounded-2xl bg-peacock-800" transition={{ type: "spring", stiffness: 320, damping: 30 }} />}
                  <span className="wide relative text-lg font-bold">{x.title}</span><span className="display relative text-3xl">{x.marks}</span>
                </button>
              );
            })}
          </div>
          <div id="how" role="tabpanel" aria-labelledby={`tab-${id}`} className="min-w-0 rounded-3xl bg-peacock-50 p-6 sm:p-9">
            <AnimatePresence mode="wait">
              <motion.div key={id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                <ul className="grid gap-x-8 gap-y-2 text-lg font-semibold md:grid-cols-3">{c.points.map((p) => <li key={p} className="flex gap-2.5"><span className="mt-0.5 text-leaf-500"><Icon name="check" /></span>{p}</li>)}</ul>
                <h3 className="wide mt-8 mb-2 text-2xl font-bold">How we did it</h3>
                <dl className="divide-y-2 divide-white">
                  {c.rows.map((r) => (
                    <div key={r.title} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[210px_minmax(0,1fr)]">
                      <dt className="font-bold">{r.title}</dt>
                      <dd><p><Rich>{r.text}</Rich></p><p className="mt-1.5 text-peacock-700"><b>See it:</b> <Rich>{r.proof}</Rich></p></dd>
                    </div>
                  ))}
                </dl>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

const ProofBand = () => (
  <section className="bg-marigold-500 px-5 py-14 sm:px-8" aria-label="Measured results">
    <Wrap><dl className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-3 lg:grid-cols-5">{PROOF.map((p, i) => <Rise key={p.label} delay={i * 0.05}><div className="flex flex-col-reverse justify-end"><dt className="text-[17px]">{p.label}</dt><dd className="display text-[clamp(2.4rem,4.4vw,3.8rem)] whitespace-nowrap">{p.value}</dd></div></Rise>)}</dl></Wrap>
  </section>
);

const Problem = () => (
  <section id="problem" className={`${BAND} bg-rani-600 text-white`}>
    <Wrap>
      <Rise><h2 className={`${H2} max-w-[20ch]`}>Loan eligibility is a black box, for applicants and for banks.</h2></Rise>
      <div className="mt-14 grid gap-x-12 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
        <Rise><p className="display text-[clamp(6rem,17vw,14rem)] leading-[0.8]">~30%</p><p className="mt-5 max-w-[34ch] text-2xl font-medium">of Indians have faced a loan or card rejection. Many were never told why.<sup>1</sup></p></Rise>
        <div className="flex flex-col justify-end gap-8">
          <p className="text-xl"><b className="display mb-1 block text-4xl">1 number</b>is all a typical online eligibility calculator returns: no reasons, no plan.<sup>2</sup></p>
          <p className="text-xl"><b className="display mb-1 block text-4xl">Blind</b>applications risk a hard credit enquiry on your report, and another rejection.</p>
        </div>
      </div>
      <div className="mt-16 grid gap-x-12 gap-y-8 border-t-2 border-white/30 pt-10 md:grid-cols-3">
        {[["Applicants", "Criteria like FOIR, LTV, age-at-maturity and CIBIL cut-offs are hard to interpret. Static forms don't adapt, and a rejection rarely says what to change."],
          ["Bank staff", "Hours go into answering the same eligibility and document questions, and into reworking applications that were never viable."],
          ["The business", "Slow, inconsistent guidance means drop-offs, application errors and lost customers: the exact pain the TCS problem statement describes."]].map(([t, p]) => (
          <div key={t}><h3 className="wide text-2xl font-bold">{t}</h3><p className="mt-2 text-lg">{p}</p></div>
        ))}
      </div>
    </Wrap>
  </section>
);

const Relevance = () => (
  <section id="relevance" className={`${BAND} bg-white`}>
    <Wrap>
      <Rise><h2 className={H2}>Every line of the brief, with proof.</h2></Rise>
      <p className="mt-4 max-w-[60ch] text-lg">Taken line by line from the TCS problem statement: “Solution expectations” and “Data considerations”.</p>
      {REQUIREMENTS.map((g) => (
        <div key={g.title} className="mt-12">
          <h3 className="wide border-b-4 border-ink pb-3 text-2xl font-bold">{g.title}</h3>
          <ul>{g.rows.map((r) => (
            <li key={r.ask} className="grid gap-x-8 gap-y-1 border-b-2 border-peacock-100 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_230px]">
              <b>{r.ask}</b><span>{r.does}</span>
              <span className={`font-semibold md:text-right ${r.done ? "text-leaf-700" : "text-marigold-600"}`}>{r.status.replace(/^[✓⏳]\s*/u, "")}{r.done && <Icon name="check" className="ml-1.5 inline size-5" />}</span>
            </li>
          ))}</ul>
        </div>
      ))}
    </Wrap>
  </section>
);

const MARK = { yes: ["check", "bg-leaf-500 text-white", "Yes"], part: ["minus", "bg-marigold-500 text-ink", "Partly"], no: ["cross", "bg-white/15 text-white", "No"] };
const Gap = () => (
  <section id="gap" className={`${BAND} bg-peacock-900 text-white`}>
    <Wrap>
      <Rise><h2 className={`${H2} max-w-[22ch]`}>Tools exist. None of them tell you why, or how to get there.</h2></Rise>
      <p className="mt-4 text-lg text-peacock-100">By tool category, from public descriptions of typical products; individual products vary.</p>
      <div className="thin-scroll relative mt-10 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left">
          <thead><tr className="align-bottom"><th className="pb-4"><span className="sr-only">Capability</span></th>{COMPARE_HEADS.map((h, i) => { const [a, b] = h.split("|"), us = i === 3; return <th key={h} className={`px-4 pt-4 pb-4 ${us ? "rounded-t-2xl bg-marigold-500 text-ink" : ""}`}><span className="wide text-lg font-bold">{a}</span>{b && <small className="block text-[15px] font-normal text-peacock-100">{b}</small>}</th>; })}</tr></thead>
          <tbody>{COMPARE_ROWS.map((r, ri) => (
            <tr key={r.name}><th scope="row" className="border-t-2 border-white/15 py-4 pr-4 text-lg font-semibold"><Rich>{r.name}</Rich></th>
              {r.cells.map((c, i) => { const us = i === 3, [icon, cls, word] = MARK[c.kind]; return (
                <td key={i} className={`px-4 py-4 ${us ? `bg-marigold-500 text-ink ${ri === COMPARE_ROWS.length - 1 ? "rounded-b-2xl" : ""}` : "border-t-2 border-white/15"}`}>
                  <span className="flex items-center gap-2"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${cls}`}><Icon name={icon} className="size-4" /></span><span className={c.note ? "" : "sr-only"}>{c.note || word}</span></span>
                </td>); })}</tr>
          ))}</tbody>
        </table>
      </div>
    </Wrap>
  </section>
);

const Faq = () => (
  <section id="faq" className={`${BAND} bg-white`}>
    <Wrap className="grid gap-x-12 gap-y-8 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div><h2 className={`${H2} lg:sticky lg:top-28`}>Questions people ask</h2></div>
      <div>{FAQ.map((f) => (
        <details key={f.q} className="border-b-2 border-peacock-100">
          <summary className="flex min-h-16 items-center justify-between gap-4 py-4 text-xl font-semibold hover:text-rani-600"><span>{f.q}</span><span className="chev"><Icon name="plus" className="size-6" /></span></summary>
          <p className="max-w-[68ch] pb-6 text-lg"><Rich>{f.a}</Rich></p>
        </details>
      ))}</div>
    </Wrap>
  </section>
);

export default function Landing() {
  const { hash } = useLocation();
  useEffect(() => { document.title = "LoanMitra — Understand your loan possibilities"; }, []);
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);
  const example = "I'm 30, salaried, earn 60k a month, need a 5 lakh personal loan for 3 years.";
  return (
    <Fragment>
      <Nav />
      <main>
        <Story /><Brief /><ProofBand /><Problem /><Relevance /><Gap /><Faq />
        <section className="bg-marigold-500 px-5 py-20 sm:px-8 sm:py-28">
          <Wrap className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div><p className="text-xl font-semibold">One message is enough.</p><h2 className="display mt-3 max-w-[22ch] text-[clamp(2rem,4.6vw,3.8rem)]">“{example}”</h2></div>
            <Link className="btn btn-dark min-h-14 px-9 text-lg" to={`/chat?q=${encodeURIComponent(example)}`}>Check loan eligibility</Link>
          </Wrap>
        </section>
      </main>
      <footer className="bg-peacock-900 px-5 py-12 text-peacock-100 sm:px-8">
        <Wrap className="space-y-3"><Brand />
          <p>Built for TCS Technology Day. Rates and rules are illustrative (synthetic policy); lenders are fictional. Not a loan offer.</p>
          <p className="text-[15px]"><sup>1</sup> Business Today, “30% Indians face loan rejection without knowing why”, May 2026. <sup>2</sup> Public eligibility-calculator pages of Indian lenders and NBFCs. 3D: Three.js (MIT). Typeface: Anek by Ek Type (OFL).</p>
        </Wrap>
      </footer>
    </Fragment>
  );
}
