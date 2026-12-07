"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const key = (y, m, d) => `${y}-${m}-${d}`;

export default function Jadwal() {
  const [view, setView] = useState({ y: 2026, m: 11 });
  const [sel, setSel] = useState({ y: 2026, m: 11, d: 3 });
  const [events, setEvents] = useState({
    [key(2026, 11, 3)]: [
      { id: 1, time: "09:00", title: "Study for project" },
      { id: 2, time: "13:00", title: "Workout" },
      { id: 3, time: "19:00", title: "Read a book" },
    ],
  });
  const [form, setForm] = useState(null);
  const first = new Date(view.y, view.m, 1).getDay();
  const total = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const go = (n) => { const d = new Date(view.y, view.m + n, 1); setView({ y: d.getFullYear(), m: d.getMonth() }); };
  const list = events[key(sel.y, sel.m, sel.d)] || [];
  const add = (e) => {
    e.preventDefault();
    const k = key(sel.y, sel.m, sel.d);
    setEvents({ ...events, [k]: [...(events[k] || []), { id: Date.now(), ...form }].sort((a, b) => a.time.localeCompare(b.time)) });
    setForm(null);
  };
  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Jadwal</h1><p className="text-ink-soft">Plan your day, stay on track!</p></div>
        <button className="btn" onClick={() => setForm({ time: "09:00", title: "" })}><Plus className="h-4 w-4" /> Add Event</button>
      </div>
      {form && (
        <form onSubmit={add} className="card mt-5 flex flex-wrap gap-3 p-4">
          <input type="time" className="input w-32" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          <input className="input min-w-[12rem] flex-1" placeholder="Nama acara" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <button className="btn">Simpan acara</button>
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
              <span className="w-12 text-ink-soft">{e.time}</span><i className="h-2.5 w-2.5 rounded-full bg-blush-400" />{e.title}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
