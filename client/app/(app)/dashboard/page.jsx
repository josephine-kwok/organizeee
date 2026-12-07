"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, CalendarDays, Flame, Star, Trash2, FileText, Trophy, Square, CheckSquare } from "lucide-react";

export default function Dashboard() {
  const [tasks, setTasks] = useState([
    { id: 1, text: "Read web development docs", done: true },
    { id: 2, text: "Workout for 30 min", done: true },
    { id: 3, text: "Finish project API", done: false },
    { id: 4, text: "Drink 8 glasses of water", done: false },
  ]);
  const toggle = (id) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const done = tasks.filter((t) => t.done).length;
  const stats = [
    { icon: CheckCircle2, label: "Tasks Done", value: `${done} / ${tasks.length}` },
    { icon: CalendarDays, label: "This Week", value: "5 days" },
    { icon: Flame, label: "Streak", value: "7 days" },
    { icon: Star, label: "Habits", value: "80%" },
  ];
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">Good Morning, Nadya! ☀️</h1>
      <p className="mt-1 text-ink-soft">Let's make today productive!</p>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <Icon className="h-9 w-9 text-blush-500" />
            <div><p className="text-xs text-ink-soft">{label}</p><p className="font-semibold">{value}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="card p-5">
          <div className="mb-3 flex justify-between"><h2 className="font-serif text-xl font-semibold">Today's Overview</h2><Link href="/jadwal" className="text-sm">View All</Link></div>
          <ul>
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-blush-200 py-3 last:border-0">
                <button onClick={() => toggle(t.id)} aria-label={`Tandai ${t.text}`}>{t.done ? <CheckSquare className="text-blush-500" /> : <Square className="text-blush-300" />}</button>
                <span className={`flex-1 text-sm ${t.done ? "line-through opacity-60" : ""}`}>{t.text}</span>
                <button onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))} aria-label="Hapus"><Trash2 className="h-4 w-4 text-ink-soft" /></button>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-serif text-xl font-semibold">Quick Access</h2>
          <div className="space-y-3">
            {[["Add Note", FileText, "/notes"], ["Add Schedule", CalendarDays, "/jadwal"], ["Update Habit", Trophy, "/habits"]].map(([l, Icon, href]) => (
              <Link key={l} href={href} className="flex items-center justify-center gap-3 rounded-xl bg-blush-200/70 py-4 text-sm hover:bg-blush-200"><Icon className="h-5 w-5 text-blush-500" /> {l}</Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
