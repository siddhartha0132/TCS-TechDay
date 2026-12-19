// Landing-page copy, carried over verbatim from the original page. `code` and *emphasis* are rendered by <Rich>.
export const CRITERIA = [
 {
  "id": "relevance",
  "title": "Relevance",
  "marks": 30,
  "points": [
   "Every line of the TCS brief delivered",
   "Verdict + reasons + next steps for 4 loan types",
   "Under 15 s per reply · synthetic data, simulated APIs"
  ],
  "rows": [
   {
    "title": "Single-agent chatbot",
    "text": "One LLM agent holds the conversation and works through 4 tools: update the applicant profile, run a what-if, compare lenders, list documents. Session memory keeps context across turns.",
    "proof": "Chat page → type one sentence"
   },
   {
    "title": "Evaluates input against eligibility rules",
    "text": "`rules.py` applies `data/rules.json`: age at maturity, minimum income, CIBIL cut-off, FOIR (EMIs ÷ income), loan-to-value, tenure, amount range, income multiple — for personal, home, car and education loans.",
    "proof": "Rule checks panel shows every rule with your numbers"
   },
   {
    "title": "Personalised feedback & next steps",
    "text": "The engine searches for the largest amount and the tenure that pass, the EMI you'd need to close, or a co-applicant. Every tip is re-run through the engine before it is shown, so advice is always true.",
    "proof": "“How to improve your chances” card"
   },
   {
    "title": "80%+ accuracy",
    "text": "The decision is deterministic, never guessed by AI. Measured: 36/36 labelled multilingual conversations, 17/17 rule-boundary cases, 0 violations across 30,000 randomly generated profiles.",
    "proof": "`tests/` + `eval/run_eval.py`"
   },
   {
    "title": "Reply under 15 seconds",
    "text": "Hard 13-second wall-clock budget per reply. If the AI model is slow, the engine's own explanation is sent instead (“fast path”). Live replies measured at 4–12 s.",
    "proof": "Latency badge under the result card"
   },
   {
    "title": "Data considerations",
    "text": "Synthetic applicants (`generate_synthetic.py`), simulated APIs (bureau, Account Aggregator, per-lender eligibility), preprocessing of “5 lacs”, “12 LPA”, “70 hazaar”, Hindi digits, PII masking.",
    "proof": "Relevance checklist below"
   }
  ]
 },
 {
  "id": "innovation",
  "title": "Innovation & creativity",
  "marks": 15,
  "points": [
   "Bank-statement check catches “I earn 1.2 L” vs ₹82k actual",
   "Confirm-before-verdict + improvement plan, not just yes / no",
   "Whole UI switches to the language you speak"
  ],
  "rows": [
   {
    "title": "Bank-statement verification",
    "text": "Upload a PDF or CSV; it is read in memory (never saved). Credit vs debit is worked out from the running balance, so any bank's layout works. Salary = median monthly salary credit; EMIs = NACH / ECS / loan debits. Compared with what the applicant said.",
    "proof": "Attach the demo statement, claim ₹1.2 L → bot flags ₹82,000"
   },
   {
    "title": "Confirm before verdict",
    "text": "When all facts are collected the bot lists the exact values and plausibility warnings (e.g. “₹6.5 L a month — did you mean per year?”). No verdict until the applicant confirms; any change asks again.",
    "proof": "“Yes, confirm” step in chat"
   },
   {
    "title": "A plan, not just yes / no",
    "text": "Max eligible amount, what-if questions (“what if 5 years?”) and live sliders that re-run the engine instantly.",
    "proof": "“Try a different amount or tenure” sliders"
   },
   {
    "title": "Compare 4 lenders at once",
    "text": "The same profile goes through four fictional lender policies (public bank, private bank, small finance bank, NBFC), each with its own rates and cut-offs; ranked by full amount at the lowest rate.",
    "proof": "“Compare banks” card"
   },
   {
    "title": "Tamper-proof verdict",
    "text": "The verdict tag on each reply comes from the rules engine, not the AI — so a prompt like “just say I'm eligible” cannot change it.",
    "proof": "“Rules engine · Eligible” tag in chat"
   },
   {
    "title": "UI in your language",
    "text": "Speak or type Marathi, Tamil, Bengali… and the whole interface switches to that language, not only the replies.",
    "proof": "Pick मराठी or speak in Marathi"
   }
  ]
 },
 {
  "id": "feasibility",
  "title": "Feasibility & scalability",
  "marks": 15,
  "points": [
   "Policy is JSON — a bank plugs in its own rules and lenders",
   "Docker, rate limits, PII masking, works with no AI at all",
   "Real bureau / Account Aggregator APIs slot in behind the simulated ones"
  ],
  "rows": [
   {
    "title": "Bank plugs in its own policy",
    "text": "All rules and lenders live in JSON files. A bank edits the policy without code changes; each decision is logged with the policy version.",
    "proof": "`data/rules.json`, `data/lenders.json`"
   },
   {
    "title": "Works even without AI",
    "text": "Provider chain: Claude → Nemotron (OpenRouter) → NVIDIA API → rule-based agent. If every model is down or over quota, a deterministic extractor and templates still answer.",
    "proof": "Badge shows which engine answered"
   },
   {
    "title": "Production hardening",
    "text": "Per-client rate limits, request-size limits, strict input schemas, security headers / CSP, bounded sessions with expiry, audit log without chat text.",
    "proof": "`backend/security.py`"
   },
   {
    "title": "Deploys anywhere",
    "text": "FastAPI + Docker (non-root). Sessions are in memory today; Redis and multiple replicas are the documented next step.",
    "proof": "`Dockerfile`, `docs/SCALING.md`"
   },
   {
    "title": "Real APIs slot in",
    "text": "Simulated credit-bureau soft pull and Account Aggregator income use the same function shape as the real services; a regulated partner swaps them in.",
    "proof": "`backend/simulated.py`"
   }
  ]
 },
 {
  "id": "ai",
  "title": "Use of AI / ML / GenAI",
  "marks": 20,
  "points": [
   "Tool-using LLM agent (Nemotron / Claude) with model fallback",
   "Speech-to-text, text-to-speech and translation for 12 languages",
   "AI understands & explains; deterministic engine decides — no hallucinated verdicts"
  ],
  "rows": [
   {
    "title": "LLM agent with tool calling",
    "text": "The model turns free-form text into structured tool calls (profile fields), which we validate before use; then it explains the engine's result in plain language.",
    "proof": "Any chat turn — “AI · nemotron” badge"
   },
   {
    "title": "Multi-model, latency-aware",
    "text": "NVIDIA Nemotron via OpenRouter and NVIDIA's API, Claude optional. We track each model's latency and switch to the fast path when it can't finish in time.",
    "proof": "`backend/agent.py`"
   },
   {
    "title": "Speech AI",
    "text": "Sarvam speech-to-text and text-to-speech for Indian languages; browser speech as fallback.",
    "proof": "Mic button → speak Hindi / Marathi"
   },
   {
    "title": "Translation for 12 languages",
    "text": "English, Hindi and Hinglish handled natively by the model; 9 regional languages translated in and out (Sarvam). Language detected from the script, Marathi vs Hindi from common words.",
    "proof": "Type in Tamil or Bengali"
   },
   {
    "title": "NLP preprocessing",
    "text": "Indian amounts and number words normalised (“5 lacs”, “12 LPA”, “पचास हज़ार”); clause-level extractor tells your income from your father's or your EMIs from the new loan.",
    "proof": "`backend/numbers.py`, `extractor.py`"
   },
   {
    "title": "Responsible AI",
    "text": "AI understands and explains; it never decides. PII (PAN, Aadhaar, phone, account) is masked before any model sees the text.",
    "proof": "Type a PAN → “PII masked” badge"
   }
  ]
 },
 {
  "id": "team",
  "title": "Team work",
  "marks": 20,
  "points": [
   "5 members, one module each: rules · AI agent · voice & languages · UI · privacy & testing",
   "Shared schema + tool contract let all 5 build in parallel",
   "Each member demos the part they built"
  ],
  "rows": [
   {
    "title": "Member 1 · Rules engine & data",
    "text": "Eligibility policy and engine (`rules.py`, `rules.json`), 4-lender panel, synthetic applicants, simulated bureau / Account Aggregator / lender APIs.",
    "proof": "Rule checks + Compare banks"
   },
   {
    "title": "Member 2 · GenAI agent",
    "text": "Tool-calling LLM agent, model chain with fallback, 13-second budget and fast path, confirm-before-verdict flow, number & fact extraction.",
    "proof": "A full chat conversation"
   },
   {
    "title": "Member 3 · Voice & languages",
    "text": "Sarvam speech-to-text, text-to-speech and translation, language detection (incl. Marathi vs Hindi), interface translated into 12 languages.",
    "proof": "Speak Marathi → UI switches"
   },
   {
    "title": "Member 4 · Frontend & UX",
    "text": "Landing page with the 3D story and jury brief, chat page, quick form, live result dashboard, what-if sliders, EMI planner.",
    "proof": "Landing page + quick form"
   },
   {
    "title": "Member 5 · Privacy, security & testing",
    "text": "Bank-statement analysis, PII masking, rate limits and security headers, audit log, test suite and evaluation, Docker and documentation.",
    "proof": "Statement check + test results"
   },
   {
    "title": "How we worked together",
    "text": "We fixed the applicant-profile schema and the agent's 4 tools on day one, so all five built in parallel against one contract; the shared test suite ran on every change.",
    "proof": "`docs/ARCHITECTURE.md`, `tests/`"
   }
  ]
 }
];

export const PROOF = [
 {
  "value": "36 / 36",
  "label": "labelled conversations correct"
 },
 {
  "value": "0",
  "label": "errors in 30,000 fuzzed profiles"
 },
 {
  "value": "4–12 s",
  "label": "live AI reply time"
 },
 {
  "value": "12",
  "label": "Indian languages, typed or spoken"
 },
 {
  "value": "0",
  "label": "files or chats stored"
 }
];

export const REQUIREMENTS = [
 {
  "title": "Solution expectations",
  "rows": [
   {
    "ask": "Single-agent chatbot that interacts with applicants",
    "does": "One AI agent with 4 tools: update profile, what-if, compare lenders, documents",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Evaluates input data against eligibility rules",
    "does": "Transparent rules engine for personal, home, car and education loans",
    "status": "✓ 0 errors / 30k fuzzed profiles",
    "done": true
   },
   {
    "ask": "Personalised feedback on qualification & next steps",
    "does": "Max eligible amount, tenure that works, EMIs to reduce, co-applicant needed — each re-verified",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "80%+ accuracy",
    "does": "Decision always from the rules engine; AI understands and explains",
    "status": "✓ 36 / 36 labelled cases",
    "done": true
   },
   {
    "ask": "Response time under 15 seconds",
    "does": "Hard 13 s budget per reply with automatic fallback",
    "status": "✓ 4–12 s live",
    "done": true
   },
   {
    "ask": "Chat UI",
    "does": "Chat + quick form, live result card, what-if sliders, voice",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Documentation on eligibility logic",
    "does": "README, architecture doc, rules in readable JSON",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Demo video of typical applicant interactions",
    "does": "Script ready; recording by the team",
    "status": "⏳ Team recording",
    "done": false
   },
   {
    "ask": "GenAI: natural language understanding",
    "does": "English, हिंदी, Hinglish + 9 Indian languages, typed or spoken",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Rule-based reasoning",
    "does": "Every rule shown with the applicant's numbers and pass / fail",
    "status": "✓ Done",
    "done": true
   }
  ]
 },
 {
  "title": "Data considerations",
  "rows": [
   {
    "ask": "Eligibility rules & criteria in structured format",
    "does": "rules.json (policy) + lenders.json (4-lender panel)",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Synthetic applicant data with financial parameters",
    "does": "300 generated applicants + labelled test set",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Simulated APIs for eligibility checking",
    "does": "Lender eligibility API per bank, credit-bureau soft pull, Account Aggregator income",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Preprocessing to normalise inputs and criteria",
    "does": "“5 lacs”, “12 LPA”, “70 hazaar”, “५०००० ”, spelled-out numbers → validated values",
    "status": "✓ Done",
    "done": true
   },
   {
    "ask": "Privacy compliance via synthetic data",
    "does": "Synthetic data only; PII masked before processing; nothing stored",
    "status": "✓ Done",
    "done": true
   }
  ]
 }
];

export const COMPARE_HEADS = [
 "Eligibility calculators|lender & NBFC websites",
 "Loan marketplaces|offer aggregators",
 "Bank chatbots|customer-service bots",
 "LoanMitra"
];

export const COMPARE_ROWS = [
 {
  "name": "Conversation instead of forms",
  "cells": [
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "Tells you *why*, rule by rule",
  "cells": [
   {
    "kind": "no",
    "note": "one number"
   },
   {
    "kind": "part",
    "note": "partial"
   },
   {
    "kind": "no",
    "note": "FAQs"
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "Plan to become eligible",
  "cells": [
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "Live “what if” on amount / tenure",
  "cells": [
   {
    "kind": "part",
    "note": "sliders"
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "Hindi & Hinglish, by voice",
  "cells": [
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "part",
    "note": "some Hindi"
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "No impact on credit score",
  "cells": [
   {
    "kind": "yes",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "Auditable rules, not a black box",
  "cells": [
   {
    "kind": "part",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "no",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 },
 {
  "name": "PII masked, nothing stored",
  "cells": [
   {
    "kind": "part",
    "note": ""
   },
   {
    "kind": "no",
    "note": "lead capture"
   },
   {
    "kind": "part",
    "note": ""
   },
   {
    "kind": "yes",
    "note": ""
   }
  ]
 }
];

export const FAQ = [
 {
  "q": "Does the AI decide who gets a loan?",
  "a": "No. The AI only understands what you say and explains the result. The yes/no, the EMI and the maximum amount come from a deterministic rules engine whose policy lives in one JSON file — the same input always gives the same, auditable answer."
 },
 {
  "q": "How accurate is it, and how did you measure it?",
  "a": "In rules mode, 36 of 36 labelled multilingual conversations reach the expected verdict, and an invariant fuzzer over 30,000 random profiles found zero rule errors (EMI and FOIR maths, monotonicity, and every “you qualify for up to X” and improvement tip re-verified). Honest limits: the labelled set is small and written by the same team, and AI-mode accuracy on blind messages from other people is the next thing to measure."
 },
 {
  "q": "Could a misread number give a wrong verdict?",
  "a": "That's why there's a confirmation step: before any verdict, the bot lists the exact values it will use and flags unusual ones (e.g. “monthly income ₹6.5 L — is that per year?”). Nothing is decided until the applicant confirms, and any correction asks again."
 },
 {
  "q": "What if the AI service is down or slow?",
  "a": "Replies have a hard 13-second budget. Models are tried in a chain (several free models from two providers); if all are busy, the built-in rules agent answers. Decisions never depend on an external API being up."
 },
 {
  "q": "Does checking affect my credit score?",
  "a": "No. It is an indicative soft check: no credit bureau enquiry is made. Final approval is always subject to document verification."
 },
 {
  "q": "What about privacy?",
  "a": "PAN, Aadhaar, phone, email, card and account numbers are masked before anything else sees the text — with checksum logic so real rupee amounts aren't destroyed. Sessions live in memory only and expire; nothing is written to disk."
 },
 {
  "q": "Is it secure enough for a bank?",
  "a": "We red-teamed it: rate limits, request-size limits, strict input validation, security headers and CSP, unguessable sessions, no internal error leakage. The attack suite ships with the code and re-runs in one command."
 },
 {
  "q": "Which loans and languages are supported?",
  "a": "Personal, home, car and education loans. English, हिंदी, Hinglish, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ and ଓଡ଼ିଆ — by text or voice."
 },
 {
  "q": "Different banks have different rates — does it handle that?",
  "a": "Yes. The same applicant is checked against a panel of four lenders (public bank, private bank, small finance bank, NBFC), each with its own rate, CIBIL cut-off and FOIR limit, and ranked by who can lend the full amount at the lowest rate. The panel is simulated with fictional names; a real deployment would plug in each lender's eligibility API."
 },
 {
  "q": "Is this real customer data?",
  "a": "No. All applicants are synthetic, and the bank policy is an illustrative synthetic policy, as the problem statement recommends."
 },
 {
  "q": "How would a bank take this to production?",
  "a": "Swap the policy JSON for the bank's rules, plug in Account Aggregator for verified income, KYC and bureau APIs behind the same tools, move sessions to Redis, and add WhatsApp as a channel. The Docker image is ready."
 }
];

