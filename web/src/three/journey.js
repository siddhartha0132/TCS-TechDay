/** Shared between the page (which writes) and the 3D scene (which reads every frame), so scrolling never re-renders React. */
export const journey = {
  progress: 0, // 0 hero, 1..5 story chapters
  emi: { principalShare: 0.84 },
  measure: null, // set by the page: updates `progress` from the scroll position
  results: null, // rule -> passed, from a live /api/evaluate call
};

export const GATES = [
  { rule: "age", name: "AGE" },
  { rule: "min_income", name: "INCOME" },
  { rule: "credit_score", name: "CIBIL" },
  { rule: "tenure_range", name: "TENURE" },
  { rule: "ltv", name: "LOAN-TO-VALUE" },
  { rule: "foir", name: "FOIR" },
];
