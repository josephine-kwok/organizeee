"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import Logo from "../../components/Logo";
import { gql, setSession, clearSession, errMsg } from "../../lib/graphql";

const REGISTER = `mutation($newUser: UserInput!) { register(newUser: $newUser) }`;
const LOGIN = `mutation($payload: LoginInput!) { login(payload: $payload) }`;
const PROFILE = `query { getProfile { name } }`;

export default function Login() {
  const [mode, setMode] = useState("masuk");
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const register = mode === "daftar";
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (register) await gql(REGISTER, { newUser: { name: form.name, email: form.email, password: form.password } });
      const { login } = await gql(LOGIN, { payload: { email: form.email, password: form.password } });
      setSession(login); // token dulu, supaya getProfile terkirim dengan Authorization
      const { getProfile } = await gql(PROFILE);
      setSession(login, getProfile?.name || "");
      router.push("/dashboard");
    } catch (err) {
      clearSession();
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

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
            <button key={m} onClick={() => { setMode(m); setError(""); }} className={`rounded-full py-2 capitalize ${mode === m ? "bg-blush-500 text-white" : ""}`}>{m === "masuk" ? "Masuk" : "Mendaftar"}</button>
          ))}
        </div>
        <form className="mt-5 space-y-3 text-left" onSubmit={submit}>
          {register && field(User, { placeholder: "Nama lengkap", required: true, value: form.name, onChange: set("name") })}
          {field(Mail, { type: "email", placeholder: "Email address", required: true, value: form.email, onChange: set("email") })}
          <div className="relative">
            {field(Lock, { type: show ? "text" : "password", placeholder: "Password", required: true, minLength: register ? 5 : undefined, value: form.password, onChange: set("password") })}
            <button type="button" onClick={() => setShow(!show)} aria-label="Tampilkan password" className="absolute right-4 top-3 text-ink-soft">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
          {error && <p role="alert" className="text-sm text-blush-600">{error}</p>}
          <button className="btn w-full disabled:opacity-60" disabled={loading}>{loading ? "Memproses..." : register ? "Register" : "Login"}</button>
        </form>
        <p className="mt-4 text-xs text-ink-soft">
          {register ? "Sudah punya akun? " : "Belum punya akun? "}
          <button className="underline text-blush-600" onClick={() => { setMode(register ? "masuk" : "daftar"); setError(""); }}>{register ? "Masuk di sini" : "Daftar di sini"}</button>
        </p>
      </div>
    </div>
  );
}