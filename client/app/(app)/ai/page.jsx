"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Bot } from "lucide-react";
import { gql, getName, errMsg, notifyTasksChanged } from "../../../lib/graphql";
import { toDate } from "../../../lib/date";

const ASK = `mutation($prompt: String!) { addTaskUsingAI(prompt: $prompt) { action needsClarification message tasks { _id title dueDate } } }`;

// Backend AI-nya khusus mengelola task (buat / ubah), jadi contoh prompt disesuaikan
const quick = [
  "Tambah tugas besok jam 9 meeting dengan tim",
  "Buat tugas olahraga hari ini jam 17.00",
  "Pindahkan tugas meeting ke lusa jam 10.00",
];

const fmt = (v) => {
  const d = toDate(v);
  return isNaN(d) ? "" : d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

export default function AI() {
  const [msgs, setMsgs] = useState([{ from: "bot", text: `Hi ${getName().split(" ")[0] || "there"}! ✨ What can I help you with today?` }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const send = async (t) => {
    if (!t.trim() || busy) return;
    setMsgs((m) => [...m, { from: "me", text: t }]);
    setText("");
    setBusy(true);
    let reply;
    try {
      const { addTaskUsingAI: r } = await gql(ASK, { prompt: t });
      notifyTasksChanged();
      const lines = r.needsClarification ? [] : (r.tasks || []).map((x) => `• ${x.title}${fmt(x.dueDate) ? ` — ${fmt(x.dueDate)}` : ""}`);
      reply = [r.message, ...lines].filter(Boolean).join("\n") || "Selesai.";
    } catch (e) {
      reply = `Maaf, ada kendala: ${errMsg(e)}`;
    } finally {
      setBusy(false);
    }
    setMsgs((m) => [...m, { from: "bot", text: reply }]);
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
              <p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.from === "me" ? "bg-blush-500 text-white" : "bg-blush-100"}`}>{m.text}</p>
            </div>
          ))}
          {busy && <div className="flex items-end gap-2"><Bot className="h-6 w-6 text-blush-500" /><p className="rounded-2xl bg-blush-100 px-4 py-2 text-sm text-ink-soft">Sedang berpikir...</p></div>}
          <div ref={end} />
        </div>
        <div className="my-3 flex flex-wrap gap-2">
          {quick.map((q) => <button key={q} disabled={busy} onClick={() => send(q)} className="rounded-full border border-blush-300 px-4 py-1.5 text-xs hover:bg-blush-100 disabled:opacity-60">{q}</button>)}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input className="input" placeholder="Type a message..." value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn px-4 disabled:opacity-60" disabled={busy} aria-label="Kirim"><Send className="h-4 w-4" /></button>
        </form>
      </section>
    </>
  );
}