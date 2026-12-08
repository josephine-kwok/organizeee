"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import { gql, errMsg } from "../../../lib/graphql";
import { weekDates, ymd } from "../../../lib/date";

const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LIST = `query { getAllHabits { _id name isActive completedDates } }`;
const ADD = `mutation($newHabit: HabitInput!) { createHabit(newHabit: $newHabit) }`;
const UPDATE = `mutation($habitId: ID, $input: HabitUpdate!) { updateHabit(habitId: $habitId, input: $input) }`;
const REMOVE = `mutation($habitId: ID) { deleteHabit(habitId: $habitId) }`;
const CHECK = `mutation($habitId: ID, $date: String!) { checkHabit(habitId: $habitId, date: $date) { _id completedDates } }`;

export default function Habits() {
  const [list, setList] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null); // { id, name }
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await gql(LIST);
      setList((data.getAllHabits || []).filter((h) => h.isActive !== false));
      setError("");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // 7 lingkaran Senin-Minggu diturunkan dari completedDates milik backend
  const week = weekDates();
  const habits = list.map((h) => ({ ...h, days: week.map((d) => ((h.completedDates || []).includes(d) ? 1 : 0)) }));

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await gql(ADD, { newHabit: { name: name.trim(), startDate: ymd() } });
      setName("");
      await load();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const toggle = async (id, i) => {
    try {
      const data = await gql(CHECK, { habitId: id, date: week[i] });
      setList((l) => l.map((h) => (h._id === id ? { ...h, completedDates: data.checkHabit.completedDates } : h)));
    } catch (err) { setError(errMsg(err)); }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    setBusy(true);
    try {
      await gql(UPDATE, { habitId: editing.id, input: { name: editing.name.trim() } });
      setEditing(null);
      await load();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const remove = async (h) => {
    if (!window.confirm(`Hapus kebiasaan "${h.name}"?`)) return;
    try {
      await gql(REMOVE, { habitId: h._id });
      setList((l) => l.filter((x) => x._id !== h._id));
    } catch (err) { setError(errMsg(err)); }
  };

  const done = habits.reduce((s, h) => s + h.days.filter(Boolean).length, 0);
  const pct = habits.length ? Math.round((done / (habits.length * 7)) * 100) : 0;
  const r = 52, c = 2 * Math.PI * r;
  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Habits</h1><p className="text-ink-soft">Build better habits, one day at a time!</p></div>
      </div>
      {error && <p role="alert" className="card mt-4 border-blush-400 p-3 text-sm text-blush-600">{error}</p>}
      <form className="card mt-5 flex gap-3 p-4" onSubmit={add}>
        <input className="input flex-1" placeholder="Nama kebiasaan baru" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn disabled:opacity-60" disabled={busy}><Plus className="h-4 w-4" /> Add Habit</button>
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
          {loading && <p className="py-4 text-center text-sm text-ink-soft">Memuat kebiasaan...</p>}
          {!loading && habits.length === 0 && <p className="py-4 text-center text-sm text-ink-soft">Belum ada kebiasaan. Tambahkan di atas.</p>}
          {habits.map((h) => (
            <div key={h._id} className="grid grid-cols-[1fr_repeat(7,1.75rem)] items-center gap-x-1 border-b border-blush-200 py-3 text-sm last:border-0">
              {editing?.id === h._id ? (
                <form onSubmit={saveEdit} className="flex items-center gap-1">
                  <input autoFocus className="input min-w-0 flex-1 py-1" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                  <button disabled={busy} aria-label="Simpan" className="disabled:opacity-60"><Check className="h-4 w-4 text-blush-500" /></button>
                  <button type="button" onClick={() => setEditing(null)} aria-label="Batal"><X className="h-4 w-4 text-ink-soft" /></button>
                </form>
              ) : (
                <span className="flex items-center gap-2">
                  <span>{h.name} <span className="text-xs text-ink-soft">({h.days.filter(Boolean).length}/7)</span></span>
                  <button onClick={() => setEditing({ id: h._id, name: h.name })} aria-label={`Edit ${h.name}`}><Pencil className="h-3.5 w-3.5 text-ink-soft" /></button>
                  <button onClick={() => remove(h)} aria-label={`Hapus ${h.name}`}><Trash2 className="h-3.5 w-3.5 text-ink-soft" /></button>
                </span>
              )}
              {h.days.map((v, i) => (
                <button key={i} onClick={() => toggle(h._id, i)} aria-label={`${h.name} ${labels[i]}`} aria-pressed={!!v} className={`mx-auto h-6 w-6 rounded-full border ${v ? "border-blush-500 bg-blush-500" : "border-blush-300 bg-white/60"}`} />
              ))}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}