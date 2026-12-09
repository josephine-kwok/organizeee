"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2 } from "lucide-react";
import { gql, errMsg, notifyTasksChanged } from "../../../lib/graphql";
import { toDate, hhmm, ymd } from "../../../lib/date";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const key = (y, m, d) => `${y}-${m}-${d}`;
const LIST = `query { getTasks { _id title status dueDate } }`;
const ADD = `mutation($payload: TaskInput!) { addTask(payload: $payload) { _id } }`;
const UPDATE = `mutation($payload: UpdateTaskInput, $id: ID) { updateTaskById(payload: $payload, taskId: $id) { _id } }`;
const REMOVE = `mutation($id: ID) { deleteTaskById(taskId: $id) }`;

export default function Jadwal() {
  const [view, setView] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [sel, setSel] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() }; });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(null); // { id (null = tambah), title, date, time }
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
      (map[k] = map[k] || []).push({ id: t._id, dt, time: hhmm(dt), title: t.title, done: t.status === "completed" });
    }
    for (const k in map) map[k].sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [tasks]);

  const first = new Date(view.y, view.m, 1).getDay();
  const total = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const go = (n) => { const d = new Date(view.y, view.m + n, 1); setView({ y: d.getFullYear(), m: d.getMonth() }); };
  const selDate = new Date(sel.y, sel.m, sel.d);
  const list = events[key(sel.y, sel.m, sel.d)] || [];

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      await load();
      notifyTasksChanged();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const openAdd = () => setForm({ id: null, title: "", date: ymd(selDate), time: "09:00" });
  const openEdit = (e) => {
    setForm({ id: e.id, title: e.title, date: ymd(e.dt), time: e.time });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = (e) => {
    e.preventDefault();
    const [y, m, d] = form.date.split("-").map(Number);
    const [hh, mm] = form.time.split(":").map(Number);
    const dueDate = new Date(y, m - 1, d, hh, mm).toISOString();
    run(async () => {
      if (form.id) await gql(UPDATE, { payload: { title: form.title, dueDate }, id: form.id });
      else await gql(ADD, { payload: { title: form.title, dueDate } });
      setForm(null);
      // pindah ke tanggal acara supaya hasilnya langsung terlihat
      setSel({ y, m: m - 1, d });
      setView({ y, m: m - 1 });
    });
  };

  const remove = (e) => {
    if (!window.confirm(`Hapus acara "${e.title}"?`)) return;
    if (form?.id === e.id) setForm(null);
    run(() => gql(REMOVE, { id: e.id }));
  };

  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Jadwal</h1><p className="text-ink-soft">Plan your day, stay on track!</p></div>
        <button className="btn" onClick={openAdd}><Plus className="h-4 w-4" /> Add Event</button>
      </div>
      {error && <p role="alert" className="card mt-4 border-blush-400 p-3 text-sm text-blush-600">{error}</p>}
      {form && (
        <form onSubmit={save} className="card mt-5 space-y-3 p-4">
          <h2 className="text-sm font-semibold">{form.id ? "Edit acara" : "Tambah acara"}</h2>
          <div className="flex flex-wrap gap-3">
            <input type="date" required aria-label="Tanggal" className="input w-44" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input type="time" required aria-label="Jam" className="input w-32" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            <input className="input min-w-[12rem] flex-1" placeholder="Nama acara" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button className="btn disabled:opacity-60" disabled={busy}>{form.id ? "Simpan perubahan" : "Simpan acara"}</button>
            <button type="button" className="px-4 text-sm" onClick={() => setForm(null)}>Batal</button>
          </div>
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
          <h2 className="mb-3 font-semibold">{selDate.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</h2>
          {list.length === 0 && <p className="text-sm text-ink-soft">Belum ada acara di tanggal ini. Tambahkan dengan tombol Add Event.</p>}
          {list.map((e) => (
            <div key={e.id} className="flex items-center gap-3 border-b border-blush-200 py-3 text-sm last:border-0">
              <span className="w-12 shrink-0 text-ink-soft">{e.time}</span>
              <i className="h-2.5 w-2.5 shrink-0 rounded-full bg-blush-400" />
              <span className={`flex-1 ${e.done ? "line-through opacity-60" : ""}`}>{e.title}</span>
              <button disabled={busy} onClick={() => openEdit(e)} aria-label={`Edit ${e.title}`}><Pencil className="h-4 w-4 text-ink-soft" /></button>
              <button disabled={busy} onClick={() => remove(e)} aria-label={`Hapus ${e.title}`}><Trash2 className="h-4 w-4 text-ink-soft" /></button>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}