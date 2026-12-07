"use client";
import { useState } from "react";
import { Bell, CalendarClock, Star, MessageCircle, X } from "lucide-react";

const initial = [
  { id: 1, icon: CalendarClock, title: "Reminder", text: "Workout for 30 min", time: "10m ago", reminder: true },
  { id: 2, icon: Star, title: "Habit Update", text: 'You completed "Read a book"!', time: "1h ago" },
  { id: 3, icon: MessageCircle, title: "AI Assistant", text: "Need help with your tasks?", time: "2h ago" },
  { id: 4, icon: CalendarClock, title: "Schedule", text: "Team meeting at 2 PM", time: "1d ago" },
];

export default function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initial);
  const [reminder, setReminder] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-label="Notifikasi" className="relative grid h-10 w-10 place-items-center rounded-full bg-blush-50 border border-blush-200">
        <Bell className="h-5 w-5" />
        {items.length > 0 && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-blush-500 text-[10px] text-white">{items.length}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-20 mt-2 w-80 p-4">
          <div className="mb-3 flex justify-between text-sm">
            <b>Notifications</b>
            <button className="text-blush-600" onClick={() => setItems([])}>Mark all as read</button>
          </div>
          {items.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">Semua notifikasi sudah dibaca.</p>}
          {items.map((n) => (
            <button key={n.id} onClick={() => n.reminder && (setReminder(true), setOpen(false))} className="flex w-full items-start gap-3 border-b border-blush-200 py-3 text-left text-sm last:border-0">
              <n.icon className="mt-0.5 h-4 w-4 text-blush-500" />
              <span className="flex-1"><b className="block">{n.title}</b><span className="text-ink-soft">{n.text}</span></span>
              <span className="text-xs text-ink-soft">{n.time}</span>
            </button>
          ))}
        </div>
      )}
      {reminder && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-ink/20 p-4" role="dialog" aria-modal="true">
          <div className="card w-full max-w-sm bg-blush-50 p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold"><CalendarClock className="text-blush-500" /> Reminder</h2>
              <button onClick={() => setReminder(false)} aria-label="Tutup"><X /></button>
            </div>
            <p className="mt-6 text-lg">Workout for 30 min</p>
            <p className="text-sm text-ink-soft">Today at 10:00 AM</p>
            <button className="btn mt-6 w-full" onClick={() => setReminder(false)}>Got it!</button>
          </div>
        </div>
      )}
    </div>
  );
}
