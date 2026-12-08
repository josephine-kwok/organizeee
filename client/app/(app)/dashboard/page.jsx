"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CalendarDays, Flame, Star, Trash2, FileText, Trophy, Square, CheckSquare } from "lucide-react";
import { gql, getName, errMsg, notifyTasksChanged } from "../../../lib/graphql";
import { toDate, ymd, weekDates, greeting, eligibleDays } from "../../../lib/date";

const LOAD = `query { getTasks { _id title status dueDate } getAllHabits { _id isActive completedDates startDate } }`;
const SET_STATUS = `mutation($payload: UpdateTaskInput, $taskId: ID) { updateTaskById(payload: $payload, taskId: $taskId) { _id status } }`;
const REMOVE = `mutation($taskId: ID) { deleteTaskById(taskId: $taskId) }`;

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await gql(LOAD);
      setTasks(data.getTasks || []);
      setHabits((data.getAllHabits || []).filter((h) => h.isActive !== false));
      setError("");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { setName(getName().split(" ")[0]); load(); }, [load]);

  const [hello, icon] = greeting();
  const today = ymd();
  const todays = tasks
    .filter((t) => ymd(toDate(t.dueDate)) === today)
    .sort((a, b) => toDate(a.dueDate) - toDate(b.dueDate));
  const done = todays.filter((t) => t.status === "completed").length;

  const toggle = async (t) => {
    const status = t.status === "completed" ? "pending" : "completed";
    try {
      await gql(SET_STATUS, { payload: { status }, taskId: t._id });
      setTasks((list) => list.map((x) => (x._id === t._id ? { ...x, status } : x)));
      notifyTasksChanged();
    } catch (e) { setError(errMsg(e)); }
  };
  const remove = async (id) => {
    try {
      await gql(REMOVE, { taskId: id });
      setTasks((list) => list.filter((x) => x._id !== id));
      notifyTasksChanged();
    } catch (e) { setError(errMsg(e)); }
  };

  // statistik dihitung dari completedDates milik habit
  const week = weekDates();
  const has = (h, d) => (h.completedDates || []).includes(d);
  const weekDone = habits.reduce((s, h) => s + eligibleDays(h, week).filter((d) => has(h, d)).length, 0);
  const possible = habits.reduce((s, h) => s + eligibleDays(h, week).length, 0); // hanya hari sejak startDate
  const habitPct = possible ? Math.round((weekDone / possible) * 100) : 0;
  const activeDays = week.filter((d) => habits.some((h) => has(h, d))).length;
  const checked = new Set(habits.flatMap((h) => h.completedDates || []));
  let streak = 0;
  const cur = new Date();
  if (!checked.has(ymd(cur))) cur.setDate(cur.getDate() - 1); // hari ini belum diisi tidak memutus streak
  while (checked.has(ymd(cur))) { streak++; cur.setDate(cur.getDate() - 1); }

  const dayText = (n) => `${n} day${n === 1 ? "" : "s"}`;
  const stats = [
    { icon: CheckCircle2, label: "Tasks Done", value: `${done} / ${todays.length}` },
    { icon: CalendarDays, label: "This Week", value: dayText(activeDays) },
    { icon: Flame, label: "Streak", value: dayText(streak) },
    { icon: Star, label: "Habits", value: `${habitPct}%` },
  ];
  return (
    <>
      <h1 className="font-serif text-3xl font-semibold">{hello}{name ? `, ${name}` : ""}! {icon}</h1>
      <p className="mt-1 text-ink-soft">Let's make today productive!</p>
      {error && <p role="alert" className="card mt-4 border-blush-400 p-3 text-sm text-blush-600">{error}</p>}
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
          {loading && <p className="py-4 text-center text-sm text-ink-soft">Memuat tugas...</p>}
          {!loading && todays.length === 0 && <p className="py-4 text-center text-sm text-ink-soft">Belum ada tugas hari ini. Tambahkan lewat Jadwal atau AI Assistant.</p>}
          <ul>
            {todays.map((t) => {
              const isDone = t.status === "completed";
              return (
                <li key={t._id} className="flex items-center gap-3 border-b border-blush-200 py-3 last:border-0">
                  <button onClick={() => toggle(t)} aria-label={`Tandai ${t.title}`}>{isDone ? <CheckSquare className="text-blush-500" /> : <Square className="text-blush-300" />}</button>
                  <span className={`flex-1 text-sm ${isDone ? "line-through opacity-60" : ""}`}>{t.title}</span>
                  <button onClick={() => remove(t._id)} aria-label="Hapus"><Trash2 className="h-4 w-4 text-ink-soft" /></button>
                </li>
              );
            })}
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