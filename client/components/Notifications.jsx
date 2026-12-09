"use client";
import { useCallback, useEffect, useState } from "react";
import { Bell, CalendarClock, X } from "lucide-react";
import { gql, TASKS_EVENT } from "../lib/graphql";
import { toDate } from "../lib/date";

const LIST = `query { getTasks { _id title status dueDate reminderBefore } }`;
const READ_KEY = "planly_read_notifs";
const SHOWN_KEY = "planly_shown_reminders"; // popup sudah tampil
const PUSHED_KEY = "planly_pushed_reminders"; // notifikasi browser sudah dikirim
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
const clock = (d) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export default function Notifications() {
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [now, setNow] = useState(() => Date.now());
  const [read, setRead] = useState([]);
  const [shown, setShown] = useState([]);
  const [pushed, setPushed] = useState([]);
  const [detail, setDetail] = useState(null);
  const [perm, setPerm] = useState("unsupported");

  const load = useCallback(() => {
    gql(LIST).then((d) => setTasks(d.getTasks || [])).catch(() => {});
  }, []);
  useEffect(() => {
    setRead(loadIds(READ_KEY));
    setShown(loadIds(SHOWN_KEY));
    setPushed(loadIds(PUSHED_KEY));
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
    load();
    const poll = setInterval(load, 30000); // ambil task terbaru
    const tick = setInterval(() => setNow(Date.now()), 15000); // cek jendela 30 menit tanpa perlu request
    window.addEventListener(TASKS_EVENT, load); // task dibuat/diubah di halaman lain
    return () => { clearInterval(poll); clearInterval(tick); window.removeEventListener(TASKS_EVENT, load); };
  }, [load]);

  // Notifikasi baru ada saat sisa waktu <= reminderBefore (30 menit) dan tetap ada (sebagai Overdue)
  // sampai dibaca / task selesai. Task yang deadline-nya masih jauh belum punya notifikasi.
  const items = tasks
    .map((t) => ({ ...t, due: toDate(t.dueDate) }))
    .map((t) => ({ ...t, ms: t.due - now }))
    .filter((t) => t.status !== "completed" && !isNaN(t.due) && t.ms <= (t.reminderBefore ?? 30) * 60000 && t.ms >= -DAY && !read.includes(t._id))
    .sort((a, b) => a.due - b.due)
    .map((t) => ({ ...t, label: t.ms < 0 ? "Overdue" : "Reminder" }));

  // 1) popup di dalam aplikasi, sekali per task, satu per satu
  useEffect(() => {
    if (detail) return;
    const next = items.find((i) => i.label === "Reminder" && !shown.includes(i._id));
    if (!next) return;
    setDetail(next);
    const ids = [...shown, next._id];
    setShown(ids);
    saveIds(SHOWN_KEY, ids);
  }, [tasks, now, detail]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2) notifikasi browser (jika diizinkan), sekali per task
  useEffect(() => {
    if (perm !== "granted") return;
    const fresh = items.filter((i) => i.label === "Reminder" && !pushed.includes(i._id));
    if (!fresh.length) return;
    fresh.forEach((i) => {
      try { new Notification(`Reminder: ${i.title}`, { body: `Due ${clock(i.due)} (${rel(i.ms)})`, tag: i._id }); } catch {}
    });
    const ids = [...pushed, ...fresh.map((i) => i._id)];
    setPushed(ids);
    saveIds(PUSHED_KEY, ids);
  }, [tasks, now, perm]); // eslint-disable-line react-hooks/exhaustive-deps

  const markAll = () => {
    const next = [...new Set([...read, ...items.map((i) => i._id)])];
    setRead(next);
    saveIds(READ_KEY, next);
  };
  const enableBrowser = () => Notification.requestPermission().then(setPerm).catch(() => {});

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
          {items.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">Belum ada pengingat. Notifikasi muncul 30 menit sebelum deadline task.</p>}
          {items.map((n) => (
            <button key={n._id} onClick={() => { setDetail(n); setOpen(false); }} className="flex w-full items-start gap-3 border-b border-blush-200 py-3 text-left text-sm last:border-0">
              <CalendarClock className="mt-0.5 h-4 w-4 text-blush-500" />
              <span className="flex-1"><b className="block">{n.label}</b><span className="text-ink-soft">{n.title}</span></span>
              <span className="text-xs text-ink-soft">{rel(n.ms)}</span>
            </button>
          ))}
          {perm === "default" && (
            <button onClick={enableBrowser} className="mt-3 w-full rounded-xl border border-blush-300 py-2 text-xs hover:bg-blush-100">Aktifkan notifikasi browser</button>
          )}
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