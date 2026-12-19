import { useEffect, useRef, useState } from "react";
import { animate, motion } from "motion/react";
import { prefersReduced } from "../lib/format";

const PATHS = {
  send: "M5 12h14M13 6l6 6-6 6", mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  clip: "M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4", stop: "M8 8h8v8H8z",
  sound: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12", mute: "M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4",
  reset: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4", chat: "M4 5h16v11H9l-5 4z", form: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4", plus: "M12 5v14M5 12h14",
  check: "M5 12.5 10 17 19 7", cross: "M6 6l12 12M18 6 6 18", minus: "M6 12h12", bang: "M12 5v9M12 18.5v.01", back: "M19 12H5M11 6l-6 6 6 6", menu: "M4 7h16M4 12h16M4 17h16",
};
export const Icon = ({ name, className = "size-5" }) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export const CoinMark = ({ className = "size-9" }) => <img src="/coin.svg" alt="" className={className} width="36" height="36" />;

export const Brand = ({ compact }) => (
  <span className="flex items-center gap-2.5 text-white">
    <CoinMark />
    <b className={`wide text-xl font-bold tracking-tight ${compact ? "max-sm:sr-only" : ""}`}>LoanMitra</b>
  </span>
);

/** `code` and *emphasis* from the content file, without raw HTML. */
export const Rich = ({ children }) =>
  children.split(/(`[^`]+`|\*[^*]+\*)/).map((s, i) =>
    s.startsWith("`") ? <code key={i}>{s.slice(1, -1)}</code> : s.startsWith("*") && s.length > 2 ? <i key={i}>{s.slice(1, -1)}</i> : s);

/** Rolls from the previous number to the next one. */
export function CountUp({ value, format = (v) => Math.round(v), className }) {
  const [shown, setShown] = useState(value), from = useRef(value);
  useEffect(() => {
    if (value == null || from.current == null || prefersReduced()) { from.current = value; setShown(value); return; }
    const c = animate(from.current, value, { duration: 0.8, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { from.current = v; setShown(v); } });
    return () => c.stop();
  }, [value]);
  return <span className={className}>{value == null ? "–" : format(shown ?? value)}</span>;
}

export function Slider({ label, value, display, min, max, step, onChange, id }) {
  const fill = ((value - min) / (max - min || 1)) * 100;
  return (
    <label className="block" htmlFor={id}>
      <span className="flex items-baseline justify-between gap-3"><span className="text-peacock-900/75">{label}</span><b className="wide tnum text-xl">{display}</b></span>
      <input id={id} type="range" className="range" style={{ "--fill": `${fill}%` }} min={min} max={max} step={step} value={value} aria-valuetext={display}
        onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

const TONE = { ELIGIBLE: "bg-leaf-100 text-leaf-700", CONDITIONAL: "bg-marigold-100 text-[#7a4600]", NOT_ELIGIBLE: "bg-rani-100 text-rani-700" };
export const Verdict = ({ status, children, title }) => (
  <span title={title} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-semibold ${TONE[status] || "bg-peacock-100 text-peacock-900"}`}>
    <Icon name={status === "ELIGIBLE" ? "check" : status === "CONDITIONAL" ? "bang" : "cross"} className="size-4" />{children}
  </span>
);

export const CheckDot = ({ check }) => {
  const [cls, icon] = check.passed ? ["bg-leaf-500 text-white", "check"] : check.hard ? ["bg-rani-500 text-white", "cross"] : ["bg-marigold-500 text-ink", "bang"];
  return <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${cls}`}><Icon name={icon} className="size-3.5" /><span className="sr-only">{check.passed ? "Passed" : check.hard ? "Failed" : "Caution"}</span></span>;
};

/** Gentle entrance as a block scrolls in. Content is readable without it. */
export const Rise = ({ children, delay = 0, className }) => (
  <motion.div className={className} initial={prefersReduced() ? false : { y: 36 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }}
    transition={{ type: "spring", stiffness: 110, damping: 20, delay }}>{children}</motion.div>
);
