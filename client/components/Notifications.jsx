"use client";
import { useCallback, useEffect, useState } from "react";
import { Bell, CalendarClock, X } from "lucide-react";
import { gql } from "../lib/graphql";
import { toDate } from "../lib/date";

const LIST = `query { getTasks { _id title status dueDate reminderBefore } }`;
const READ_KEY = "planly_read_notifs";
const SHOWN_KEY = "planly_shown_reminders";
const DAY = 24 * 60 * 60 * 1000;

const loadIds = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
};
const saveIds = (key, ids) => {
  try { localStorage.setItem(key, JSON.stringify(ids)); } catch {}
};

// selisih waktu jatuh tempo -> "in 30m" / "2h ago"
const rel = (ms) => {
  const m = Math.round(Math.abs(ms) / 60000);
  const t = m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
  return ms >= 0 ? `in ${t}` : `${t} ago`;
};

export default function Notifications() {
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [read, setRead] = useState([]);
  const [shown, setShown] = useState([]);
  const [detail, setDetail] = useState(null);

  const load = useCallback(() => {
    gql(LIST).then((d) => setTasks(d.getTasks || [])).catch(() => {});
  }, []);
  useEffect(() => {
    setRead(loadIds(READ_KEY));
    setShown(loadIds(SHOWN_KEY));
    load();
    const t = setInterval(load, 30000); // segarkan tiap 30 detik agar pengingat tepat waktu
    return () => clearInterval(t);
  }, [load]);

  // notifikasi = task yang belum selesai dengan jatuh tempo dalam 24 jam terakhir / 24 jam ke depan
  const now = Date.now();
  const items = tasks
    .map((t) => ({ ...t, due: toDate(t.dueDate) }))
    .filter((t) => t.status !== "completed" && !isNaN(t.due) && Math.abs(t.due - now) <= DAY && !read.includes(t._id))
    .sort((a, b) => a.due - b.due)
    .map((t) => {
      const ms = t.due - now;
      const label = ms < 0 ? "Overdue" : ms <= (t.reminderBefore ?? 30) * 60000 ? "Reminder" : "Upcoming";
      return { ...t, ms, label };
    });

  // pengingat otomatis: saat task masuk jendela 30 menit sebelum jatuh tempo, popup muncul sekali
  useEffect(() => {
    if (detail) return;
    const next = items.find((i) => i.label === "Reminder" && !shown.includes(i._id));
    if (!next) return;
    setDetail(next);
    const ids = [...shown, next._id];
    setShown(ids);
    saveIds(SHOWN_KEY, ids);
  }, [tasks, detail]); // eslint-disable-line react-hooks/exhaustive-deps

  const markAll = () => {
    const next = [...new Set([...read, ...items.map((i) => i._id)])];
    setRead(next);
    saveIds(READ_KEY, next);
  };

  return (
    <div className="relative">
      <button onClick={() => { if (!open) load(); setOpen(!open); }} aria-label="Notifikasi" className="relative grid h-10 w-10 place-items-center rounded-full bg-blush-50 border border-blush-200">
        <Bell className="h-5 w-5" />
        {items.length > 0 && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-blush-500 text-[10px] text-white">{items.length}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-20 mt-2 w-80 bg-blush-50 p-4">
          <div className="mb-3 flex justify-between text-sm">
            <b>Notifications</b>
            <button className="text-blush-600" onClick={markAll}>Mark all as read</button>
          </div>
          {items.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">Tidak ada notifikasi baru.</p>}
          {items.map((n) => (
            <button key={n._id} onClick={() => { setDetail(n); setOpen(false); }} className="flex w-full items-start gap-3 border-b border-blush-200 py-3 text-left text-sm last:border-0">
              <CalendarClock className="mt-0.5 h-4 w-4 text-blush-500" />
              <span className="flex-1"><b className="block">{n.label}</b><span className="text-ink-soft">{n.title}</span></span>
              <span className="text-xs text-ink-soft">{rel(n.ms)}</span>
            </button>
          ))}
        </div>
      )}
      {detail && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-ink/20 p-4" role="dialog" aria-modal="true">
          <div className="card w-full max-w-sm bg-blush-50 p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold"><CalendarClock className="text-blush-500" /> {detail.label}</h2>
              <button onClick={() => setDetail(null)} aria-label="Tutup"><X /></button>
            </div>
            <p className="mt-6 text-lg">{detail.title}</p>
            <p className="text-sm text-ink-soft">{detail.due.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>
            {detail.label === "Reminder" && <p className="mt-1 text-sm text-blush-600">Due {rel(detail.due - Date.now())}</p>}
            <button className="btn mt-6 w-full" onClick={() => setDetail(null)}>Got it!</button>
          </div>
        </div>
      )}
    </div>
  );
}