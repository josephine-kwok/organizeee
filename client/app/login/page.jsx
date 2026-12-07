"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import Logo from "../../components/Logo";

export default function Login() {
  const [mode, setMode] = useState("masuk");
  const [show, setShow] = useState(false);
  const router = useRouter();
  const register = mode === "daftar";
  const field = (Icon, props) => (
    <label className="relative block">
      <Icon className="absolute left-4 top-3 h-4 w-4 text-ink-soft" />
      <input className="input pl-11" {...props} />
    </label>
  );
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm p-8 text-center">
        <div className="flex justify-center"><Logo big /></div>
        <p className="mt-1 font-serif text-ink-soft">Plan. Do. Grow.</p>
        {!register && <p className="mt-4 text-sm text-ink-soft">Your personal productivity companion to stay organized, build good habits, and achieve your goals.</p>}
        <div className="mt-6 grid grid-cols-2 rounded-full bg-blush-100 p-1 text-sm">
          {["masuk", "daftar"].map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-full py-2 capitalize ${mode === m ? "bg-blush-500 text-white" : ""}`}>{m === "masuk" ? "Masuk" : "Mendaftar"}</button>
          ))}
        </div>
        <form className="mt-5 space-y-3 text-left" onSubmit={(e) => { e.preventDefault(); router.push("/dashboard"); }}>
          {register && field(User, { placeholder: "Nama lengkap", required: true })}
          {field(Mail, { type: "email", placeholder: "Email address", required: true })}
          <div className="relative">
            {field(Lock, { type: show ? "text" : "password", placeholder: "Password", required: true })}
            <button type="button" onClick={() => setShow(!show)} aria-label="Tampilkan password" className="absolute right-4 top-3 text-ink-soft">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
          <button className="btn w-full">{register ? "Register" : "Login"}</button>
        </form>
        {!register && (
          <>
            <p className="mt-3 text-sm">Lupa password?</p>
            <p className="my-3 text-xs text-ink-soft">atau</p>
            <button className="w-full rounded-xl border border-blush-200 bg-white/70 py-2.5 text-sm">Continue with Google</button>
          </>
        )}
        <p className="mt-4 text-xs text-ink-soft">
          {register ? "Sudah punya akun? " : "Belum punya akun? "}
          <button className="underline text-blush-600" onClick={() => setMode(register ? "masuk" : "daftar")}>{register ? "Masuk di sini" : "Daftar di sini"}</button>
        </p>
      </div>
    </div>
  );
}
