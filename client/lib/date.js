const pad = (n) => String(n).padStart(2, "0");

// "YYYY-MM-DD" memakai zona waktu lokal (format yang diminta backend untuk habit)
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Senin..Minggu pada minggu ini
export const weekDates = (base = new Date()) => {
  const offset = (base.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => ymd(new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset + i)));
};

// Backend mengirim dueDate sebagai String; dari objek Date Mongo bisa berupa epoch ms ("1796...") atau ISO
export const toDate = (v) => new Date(/^\d+$/.test(String(v)) ? Number(v) : v);

export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Sapaan mengikuti jam lokal -> [teks, emoji]
export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 11) return ["Good Morning", "☀️"];
  if (h < 15) return ["Good Afternoon", "🌤️"];
  if (h < 19) return ["Good Evening", "🌇"];
  return ["Good Night", "🌙"];
};

// Hari pada minggu ini yang boleh diisi: mulai dari startDate habit (YYYY-MM-DD bisa dibandingkan sebagai string)
export const eligibleDays = (habit, week) => week.filter((d) => !habit.startDate || d >= habit.startDate);

// "2026-12-08" -> "8 Des 2026"
export const fmtYmd = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";
};