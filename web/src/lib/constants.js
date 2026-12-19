export const PRODUCT = {
  personal: { label: "Personal Loan", short: "Personal", rate: "11.5%", amounts: [200000, 500000, 1000000], tenures: [2, 3, 5], tenure: [1, 5] },
  home: { label: "Home Loan", short: "Home", rate: "8.5%", amounts: [2500000, 5000000, 7500000], tenures: [10, 20, 30], tenure: [5, 30] },
  auto: { label: "Car Loan", short: "Car", rate: "9.5%", amounts: [500000, 800000, 1200000], tenures: [3, 5, 7], tenure: [1, 7] },
  education: { label: "Education Loan", short: "Education", rate: "10%", amounts: [1000000, 2000000, 4000000], tenures: [5, 10, 15], tenure: [5, 15] },
};
export const LOAN_TYPES = Object.keys(PRODUCT);

export const LANGUAGES = [
  ["auto", "Auto language"], ["en", "English"], ["hi", "हिंदी"], ["hinglish", "Hinglish"], ["bn", "বাংলা"], ["ta", "தமிழ்"], ["te", "తెలుగు"],
  ["mr", "मराठी"], ["gu", "ગુજરાતી"], ["kn", "ಕನ್ನಡ"], ["ml", "മലയാളം"], ["pa", "ਪੰਜਾਬੀ"], ["od", "ଓଡ଼ିଆ"],
];

export const FIELD_LABELS = {
  loan_type: "Loan type", loan_amount: "Amount", tenure_years: "Tenure", age: "Age", monthly_income: "Net income / month",
  employment_type: "Employment", employment_months: "Experience", credit_score: "Credit score", existing_emi: "Existing EMIs",
  property_value: "Property value", vehicle_price: "Vehicle price", study_abroad: "Study location",
  co_applicant_income: "Co-applicant income", co_applicant_credit_score: "Co-applicant score", co_applicant_existing_emi: "Co-applicant EMIs",
};

export const RULE_LABELS = {
  tenure_range: "Tenure within product limits", age: "Age at loan maturity", employment: "Employment", employment_vintage: "Work experience",
  min_income: "Minimum income", credit_score: "Credit score", credit_score_margin: "Score margin", amount_range: "Amount within product range",
  ltv: "Loan-to-value", collateral: "Collateral", foir: "Repayment capacity (FOIR)", foir_margin: "FOIR margin", income_multiple: "Income multiple cap",
};

export const VERDICT = { ELIGIBLE: "Eligible", CONDITIONAL: "Conditionally eligible", NOT_ELIGIBLE: "Not eligible right now" };

const STEP_FIELDS = [
  ["loan_type", "loan_amount", "tenure_years"],
  ["age", "employment_type", "study_abroad"],
  ["monthly_income", "credit_score", "existing_emi", "property_value", "vehicle_price", "co_applicant_income", "co_applicant_credit_score", "co_applicant_existing_emi"],
];

/** 0 loan, 1 about you, 2 finances, 3 result */
export function activeStep(profile, missing, evaluation) {
  if (evaluation) return 3;
  if (!profile.loan_type) return 0;
  const required = new Set([...missing, ...Object.keys(profile)]);
  const i = STEP_FIELDS.findIndex((fields) => fields.some((f) => required.has(f) && !(f in profile)));
  return i === -1 ? 2 : i;
}
