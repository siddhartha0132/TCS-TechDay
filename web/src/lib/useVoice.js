import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const speechLang = (v) => (v === "hinglish" ? "hi-IN" : ["auto", "en"].includes(v) ? "en-IN" : `${v}-IN`);

/** Sarvam speech through the server, with the browser's own speech engines as fallback. */
export function useVoice({ engine, language, onInterim, onFinal, onNotice }) {
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false); // read replies aloud
  const [fellBack, setFellBack] = useState(false);
  const rec = useRef(null), recorder = useRef(null), audio = useRef(null), aloud = useRef(false);
  const cb = useRef({});
  cb.current = { language, onInterim, onFinal, onNotice };
  const useServer = engine === "sarvam" && !fellBack && !!window.MediaRecorder;

  const record = useCallback(async () => {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { cb.current.onNotice("Microphone permission was denied."); return; }
    const chunks = [], r = new MediaRecorder(stream);
    recorder.current = r;
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder.current = null; setListening(false); setBusy(true);
      try {
        const { transcript, language_code } = await api.stt(new Blob(chunks, { type: chunks[0]?.type || "audio/webm" }));
        if (transcript?.trim()) cb.current.onFinal(transcript.trim(), (language_code || "").split("-")[0]);
      } catch (e) {
        // Speech service down or out of credits: use the browser's recognition for the rest of the session.
        if (SR) { setFellBack(true); cb.current.onNotice("The voice service is busy, so I've switched to your browser's voice input. Tap the mic and speak again."); }
        else cb.current.onNotice(`Sorry, I couldn't hear that clearly. Please type your message. (${e.message})`);
      } finally { setBusy(false); }
    };
    r.start(); setListening(true);
    setTimeout(() => r.state === "recording" && r.stop(), 20000);
  }, []);

  const toggleMic = useCallback(() => {
    if (useServer) { if (recorder.current) recorder.current.stop(); else record(); return; }
    if (!SR) return;
    if (rec.current) { rec.current.stop(); return; }
    const r = (rec.current = new SR());
    let finalText = "", heard = "";
    r.lang = speechLang(cb.current.language);
    r.interimResults = true;
    r.onresult = (ev) => {
      let interim = ""; finalText = "";
      for (const x of ev.results) (x.isFinal ? (finalText += `${x[0].transcript} `) : (interim += x[0].transcript));
      heard = (finalText + interim).trim();
      cb.current.onInterim(heard);
    };
    r.onend = () => { rec.current = null; setListening(false); if (heard) cb.current.onFinal(heard); };
    r.onerror = () => { rec.current = null; setListening(false); };
    r.start(); setListening(true);
  }, [useServer, record]);

  const stopAudio = useCallback(() => { window.speechSynthesis?.cancel(); audio.current?.pause(); }, []);
  const toggleSpeaking = useCallback(() => {
    aloud.current = !aloud.current; setSpeaking(aloud.current);
    if (!aloud.current) stopAudio();
  }, [stopAudio]);

  const speak = useCallback(async (text, lang) => {
    if (!aloud.current) return;
    if (engine === "sarvam") {
      try {
        audio.current?.pause();
        const { audio_wav_base64 } = await api.tts(text, lang);
        audio.current = new Audio(`data:audio/wav;base64,${audio_wav_base64}`);
        if (aloud.current) await audio.current.play();
        return;
      } catch (e) { console.warn("Sarvam speech failed, using the browser voice", e); }
    }
    if (!window.speechSynthesis || !aloud.current) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[•✅🟡🔴→☐*#_]/gu, " ").replace(/\s+/g, " ").slice(0, 900));
    u.lang = /[\u0900-\u097F]/.test(text) || lang === "hi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(u);
  }, [engine]);

  useEffect(() => () => { stopAudio(); rec.current?.stop(); if (recorder.current?.state === "recording") recorder.current.stop(); }, [stopAudio]);

  return { listening, busy, speaking, toggleMic, toggleSpeaking, speak, micAvailable: useServer || !!SR };
}
