"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { gql, errMsg, notifyTasksChanged } from "../../../lib/graphql";
import { toDate, hhmm } from "../../../lib/date";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const key = (y, m, d) => `${y}-${m}-${d}`;
const LIST = `query { getTasks { _id title status dueDate } }`;
const ADD = `mutation($payload: TaskInput!) { addTask(payload: $payload) { _id } }`;

export default function Jadwal() {
  const [view, setView] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [sel, setSel] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() }; });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await gql(LIST);
      setTasks(data.getTasks || []);
      setError("");
    } catch (e) {
      setError(errMsg(e));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // kelompokkan task per tanggal (dueDate dari backend)
  const events = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      const dt = toDate(t.dueDate);
      if (isNaN(dt)) continue;
      const k = key(dt.getFullYear(), dt.getMonth(), dt.getDate());
      (map[k] = map[k] || []).push({ id: t._id, time: hhmm(dt), title: t.title, done: t.status === "completed" });
    }
    for (const k in map) map[k].sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [tasks]);
  const first = new Date(view.y, view.m, 1).getDay();
  const total = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const go = (n) => { const d = new Date(view.y, view.m + n, 1); setView({ y: d.getFullYear(), m: d.getMonth() }); };
  const list = events[key(sel.y, sel.m, sel.d)] || [];
  const add = async (e) => {
    e.preventDefault();
    const [hh, mm] = form.time.split(":").map(Number);
    const due = new Date(sel.y, sel.m, sel.d, hh, mm);
    setBusy(true);
    try {
      await gql(ADD, { payload: { title: form.title, dueDate: due.toISOString() } });
      setForm(null);
      await load();
      notifyTasksChanged();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Jadwal</h1><p className="text-ink-soft">Plan your day, stay on track!</p></div>
        <button className="btn" onClick={() => setForm({ time: "09:00", title: "" })}><Plus className="h-4 w-4" /> Add Event</button>
        <p className="w-full text-xs text-ink-soft">Pengingat muncul otomatis 30 menit sebelum waktu acara.</p>
      </div>
      {error && <p role="alert" className="card mt-4 border-blush-400 p-3 text-sm text-blush-600">{error}</p>}
      {form && (
        <form onSubmit={add} className="card mt-5 flex flex-wrap gap-3 p-4">
          <input type="time" className="input w-32" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          <input className="input min-w-[12rem] flex-1" placeholder="Nama acara" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <button className="btn disabled:opacity-60" disabled={busy}>Simpan acara</button>
        </form>
      )}
      <div className="mt-5 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => go(-1)} aria-label="Bulan sebelumnya"><ChevronLeft /></button>
            <b>{new Date(view.y, view.m).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</b>
            <button onClick={() => go(1)} aria-label="Bulan berikutnya"><ChevronRight /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {days.map((d) => <span key={d} className="py-1 text-xs text-ink-soft">{d}</span>)}
            {cells.map((d, i) => {
              const active = d && sel.y === view.y && sel.m === view.m && sel.d === d;
              const has = d && events[key(view.y, view.m, d)]?.length;
              return d ? (
                <button key={i} onClick={() => setSel({ ...view, d })} className={`relative mx-auto grid h-10 w-10 place-items-center rounded-lg ${active ? "bg-blush-500 text-white" : "hover:bg-blush-200"}`}>
                  {d}{has ? <i className={`absolute bottom-1 h-1 w-1 rounded-full ${active ? "bg-white" : "bg-blush-500"}`} /> : null}
                </button>
              ) : <span key={i} />;
            })}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Today's Schedule</h2>
          {list.length === 0 && <p className="text-sm text-ink-soft">Belum ada acara di tanggal ini. Tambahkan dengan tombol Add Event.</p>}
          {list.map((e) => (
            <div key={e.id} className="flex items-center gap-3 border-b border-blush-200 py-3 text-sm last:border-0">
              <span className="w-12 text-ink-soft">{e.time}</span><i className="h-2.5 w-2.5 rounded-full bg-blush-400" /><span className={e.done ? "line-through opacity-60" : ""}>{e.title}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}