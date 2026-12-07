"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2, Pencil } from "lucide-react";
import { gql } from "../../../lib/graphql";

const LIST = `query { getNotes { _id title content } }`;
const ADD = `mutation($payload: NoteInput) { addNote(payload: $payload) { _id } }`;
const UPDATE = `mutation($payload: NoteInput, $noteId: ID) { updateNote(payload: $payload, noteId: $noteId) { _id } }`;
const REMOVE = `mutation($noteId: ID) { deleteNote(noteId: $noteId) }`;

// Backend belum menyimpan tanggal, jadi diambil dari timestamp di dalam ObjectId
const dateOf = (id) =>
  new Date(parseInt(id.slice(0, 8), 16) * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await gql(LIST);
      setNotes([...(data.getNotes || [])].reverse());
      setError("");
    } catch (e) {
      setError(e.message === "Failed to fetch" ? "Tidak bisa terhubung ke server. Pastikan backend sudah berjalan di port 4000." : e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); await load(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const save = (e) => {
    e.preventDefault();
    const payload = { title: form.title, content: form.content };
    run(async () => {
      if (form._id) await gql(UPDATE, { payload, noteId: form._id });
      else await gql(ADD, { payload });
      setForm(null);
    });
  };

  const shown = notes.filter((n) => `${n.title} ${n.content || ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="flex items-start justify-between">
        <div><h1 className="font-serif text-3xl font-semibold">Notes</h1><p className="text-ink-soft">Keep your thoughts organized!</p></div>
        <button className="btn" onClick={() => setForm({ title: "", content: "" })}><Plus className="h-4 w-4" /> Create Note</button>
      </div>
      {error && <p role="alert" className="card mt-4 border-blush-400 p-3 text-sm text-blush-600">{error}</p>}
      {form && (
        <form onSubmit={save} className="card mt-5 space-y-3 p-5">
          <input className="input" placeholder="Judul" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea className="input" rows={3} placeholder="Isi catatan" value={form.content || ""} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          <div className="flex gap-2">
            <button className="btn disabled:opacity-60" disabled={busy}>{form._id ? "Simpan perubahan" : "Simpan catatan"}</button>
            <button type="button" className="px-4 text-sm" onClick={() => setForm(null)}>Batal</button>
          </div>
        </form>
      )}
      <div className="mt-5 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold">My Notes</h2>
        <label className="card flex items-center gap-2 px-3 py-1.5 text-sm"><Search className="h-4 w-4" /><input className="bg-transparent focus:outline-none" placeholder="Search notes..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {loading && <p className="mt-8 text-center text-sm text-ink-soft">Memuat catatan...</p>}
      {!loading && shown.length === 0 && !error && <p className="mt-8 text-center text-sm text-ink-soft">Belum ada catatan yang cocok. Klik Create Note untuk menambahkan.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((n) => (
          <article key={n._id} className="card flex min-h-[9rem] flex-col p-4">
            <div className="flex justify-between gap-2">
              <h3 className="font-semibold">{n.title}</h3>
              <div className="flex gap-2">
                <button onClick={() => setForm({ _id: n._id, title: n.title, content: n.content })} aria-label="Edit catatan"><Pencil className="h-4 w-4 text-ink-soft" /></button>
                <button disabled={busy} onClick={() => run(() => gql(REMOVE, { noteId: n._id }))} aria-label="Hapus catatan"><Trash2 className="h-4 w-4 text-ink-soft" /></button>
              </div>
            </div>
            <p className="mt-2 flex-1 whitespace-pre-wrap text-sm text-ink-soft">{n.content}</p>
            <p className="mt-3 text-xs text-ink-soft">{dateOf(n._id)}</p>
          </article>
        ))}
      </div>
    </>
  );
}
