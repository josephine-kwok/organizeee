"use client";
import { useState } from "react";
import { Plus } from "lucide-react";

const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Habits() {
  const [habits, setHabits] = useState([
    { id: 1, name: "Drink 8 glasses of water", days: [1, 1, 1, 1, 1, 1, 1] },
    { id: 2, name: "Exercise regularly", days: [1, 1, 0, 1, 1, 1, 0] },
    { id: 3, name: "Read for 20 minutes", days: [0, 0, 0, 0, 0, 0, 0] },
  ]);
  const [name, setName] = useState("");
  const toggle = (id, i) => setHabits(habits.map((h) => (h.id === id ? { ...h, days: h.days.map((v, j) => (j === i ? 1 - v : v)) } : h)));
  const done = habits.reduce((s, h) => s + h.days.filter(Boolean).length, 0);
  const pct = habits.length ? Math.round((done / (habits.length * 7)) * 100) : 0;
  const r = 52, c = 2 * Math.PI * r;
  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Habits</h1><p className="text-ink-soft">Build better habits, one day at a time!</p></div>
      </div>
      <form className="card mt-5 flex gap-3 p-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; setHabits([...habits, { id: Date.now(), name, days: Array(7).fill(0) }]); setName(""); }}>
        <input className="input flex-1" placeholder="Nama kebiasaan baru" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn"><Plus className="h-4 w-4" /> Add Habit</button>
      </form>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_2fr]">
        <section className="card grid place-items-center p-6">
          <svg width="150" height="150" viewBox="0 0 120 120" role="img" aria-label={`Progres minggu ini ${pct}%`}>
            <circle cx="60" cy="60" r={r} fill="none" stroke="#F8D9D1" strokeWidth="8" />
            <circle cx="60" cy="60" r={r} fill="none" stroke="#D4847E" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 60 60)" />
            <text x="60" y="68" textAnchor="middle" className="fill-ink font-serif text-2xl font-semibold">{pct}%</text>
          </svg>
          <p className="mt-2 text-sm text-ink-soft">This Week</p>
        </section>
        <section className="card p-5">
          <h2 className="mb-2 font-semibold">Habit List</h2>
          <div className="grid grid-cols-[1fr_repeat(7,1.75rem)] items-center gap-x-1 text-xs text-ink-soft">
            <span />{labels.map((l) => <span key={l} className="text-center">{l.slice(0, 2)}</span>)}
          </div>
          {habits.map((h) => (
            <div key={h.id} className="grid grid-cols-[1fr_repeat(7,1.75rem)] items-center gap-x-1 border-b border-blush-200 py-3 text-sm last:border-0">
              <span>{h.name} <span className="text-xs text-ink-soft">({h.days.filter(Boolean).length}/7)</span></span>
              {h.days.map((v, i) => (
                <button key={i} onClick={() => toggle(h.id, i)} aria-label={`${h.name} ${labels[i]}`} aria-pressed={!!v} className={`mx-auto h-6 w-6 rounded-full border ${v ? "border-blush-500 bg-blush-500" : "border-blush-300 bg-white/60"}`} />
              ))}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
