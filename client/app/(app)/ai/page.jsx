"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Bot } from "lucide-react";

const quick = {
  "Create a to-do list": "Berikut to-do list hari ini: 1) Selesaikan project API, 2) Olahraga 30 menit, 3) Minum 8 gelas air.",
  "Plan my study schedule": "Saran jadwal: 09:00 belajar fokus 90 menit, 13:00 review materi, 19:00 baca 20 menit.",
  "Give wellness tips": "Istirahat 5 menit tiap 50 menit kerja, minum air cukup, dan tidur 7–8 jam.",
};

export default function AI() {
  const [msgs, setMsgs] = useState([{ from: "bot", text: "Hi Nadya! ✨ What can I help you with today?" }]);
  const [text, setText] = useState("");
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);
  // TODO: ganti dengan pemanggilan API backend/LLM kamu
  const send = (t) => {
    if (!t.trim()) return;
    setMsgs((m) => [...m, { from: "me", text: t }, { from: "bot", text: quick[t] || "Terima kasih! Fitur jawaban AI akan tersambung ke backend." }]);
    setText("");
  };
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">AI Personal Assistant ✨</h1>
      <p className="text-ink-soft">Your smart companion!</p>
      <section className="card mt-5 flex h-[60vh] flex-col p-5">
        <div className="flex-1 space-y-3 overflow-y-auto">
          {msgs.map((m, i) => (
            <div key={i} className={`flex items-end gap-2 ${m.from === "me" ? "justify-end" : ""}`}>
              {m.from === "bot" && <Bot className="h-6 w-6 text-blush-500" />}
              <p className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.from === "me" ? "bg-blush-500 text-white" : "bg-blush-100"}`}>{m.text}</p>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="my-3 flex flex-wrap gap-2">
          {Object.keys(quick).map((q) => <button key={q} onClick={() => send(q)} className="rounded-full border border-blush-300 px-4 py-1.5 text-xs hover:bg-blush-100">{q}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input className="input" placeholder="Type a message..." value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn px-4" aria-label="Kirim"><Send className="h-4 w-4" /></button>
        </form>
      </section>
    </>
  );
}
