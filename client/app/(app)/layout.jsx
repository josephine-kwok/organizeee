"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import Notifications from "../../components/Notifications";
import { gql, getToken, getName, setSession } from "../../lib/graphql";

const PROFILE = `query { getProfile { name } }`;

export default function AppLayout({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    setName(getName());
    setReady(true);
    gql(PROFILE)
      .then((d) => {
        const n = d.getProfile?.name;
        if (n) { setName(n); setSession(token, n); }
      })
      .catch(() => {});
  }, [router]);

  // halaman anak baru dirender setelah token ada, jadi tidak ada query tanpa login
  if (!ready) return null;

  return (
    <div className="mx-auto my-0 flex min-h-screen max-w-6xl flex-col overflow-hidden bg-blush-50/40 md:my-6 md:min-h-[calc(100vh-3rem)] md:flex-row md:rounded-3xl md:border md:border-blush-200 md:shadow-soft">
      <Sidebar />
      <main className="flex-1 p-5 md:p-8">
        <div className="mb-6 flex items-center justify-end gap-3">
          <Notifications />
          <div className="grid h-10 w-10 place-items-center rounded-full bg-blush-300 font-semibold text-white">{(name || "?").charAt(0).toUpperCase()}</div>
        </div>
        {children}
      </main>
    </div>
  );
}