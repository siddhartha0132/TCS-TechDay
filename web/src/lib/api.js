async function request(path, options) {
  const res = await fetch(path, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : `HTTP ${res.status}`);
  return body;
}
const post = (path, body) =>
  request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  health: () => request("/api/health"),
  chat: (session_id, message, language) => post("/api/chat", { session_id, message, language }),
  reset: (session_id) => post("/api/reset", { session_id }),
  evaluate: (applicant) => post("/api/evaluate", { applicant }),
  lenders: (applicant) => post("/api/lenders/compare", { applicant }),
  bureau: (mobile_last4) => post("/api/sim/bureau/soft-pull", { consent: true, mobile_last4 }),
  income: (mobile_last4) => post("/api/sim/aa/income", { consent: true, mobile_last4 }),
  tts: (text, language) => post("/api/tts", { text, language }),
  stt: (blob) => request("/api/stt", { method: "POST", headers: { "Content-Type": blob.type }, body: blob }),
  /** The file is analysed in memory by the server and never stored. */
  async statement(file, sessionId) {
    if (file.size > 5 * 1024 * 1024) throw new Error("File is larger than 5 MB");
    const type = file.type || (file.name.toLowerCase().endsWith(".csv") ? "text/csv" : "application/pdf");
    const qs = new URLSearchParams({ consent: "true", ...(sessionId ? { session_id: sessionId } : {}) });
    return request(`/api/statement/analyze?${qs}`, { method: "POST", headers: { "Content-Type": type }, body: file });
  },
};
