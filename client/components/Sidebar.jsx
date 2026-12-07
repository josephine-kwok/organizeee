"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FileText, CalendarDays, PlusCircle, Trophy, User, LogOut } from "lucide-react";
import Logo from "./Logo";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/jadwal", label: "Jadwal", icon: CalendarDays },
  { href: "/habits", label: "Habits", icon: PlusCircle },
  { href: "/ai", label: "AI Assistant", icon: Trophy },
];

export default function Sidebar() {
  const path = usePathname();
  const item = (active) =>
    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${active ? "bg-blush-200 font-medium" : "hover:bg-blush-100"}`;
  return (
    <aside className="flex shrink-0 items-center gap-1 border-b border-blush-200 bg-blush-50/70 p-3 md:w-56 md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-5">
      <div className="mr-2 md:mb-6 md:mr-0 md:px-2"><Logo /></div>
      <nav className="flex flex-1 gap-1 overflow-x-auto md:flex-col" aria-label="Menu utama">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={item(path === href)}>
            <Icon className="h-4 w-4 shrink-0" /> <span className="whitespace-nowrap">{label}</span>
          </Link>
        ))}
      </nav>
      <div className="hidden flex-col gap-1 md:flex">
        <Link href="#" className={item(false)}><User className="h-4 w-4" /> Profile</Link>
        <Link href="/login" className={item(false)}><LogOut className="h-4 w-4" /> Logout</Link>
      </div>
    </aside>
  );
}
