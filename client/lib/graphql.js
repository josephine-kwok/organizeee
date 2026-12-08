// Backend: Apollo GraphQL (server/). Atur alamatnya lewat client/.env.local
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/";
const TOKEN_KEY = "planly_token";
const NAME_KEY = "planly_name";

const hasWindow = () => typeof window !== "undefined";

export const getToken = () => (hasWindow() ? localStorage.getItem(TOKEN_KEY) : null);
export const getName = () => (hasWindow() ? localStorage.getItem(NAME_KEY) || "" : "");
export const setSession = (token, name = "") => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(NAME_KEY, name);
};
export const clearSession = () => {
  if (!hasWindow()) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NAME_KEY);
};

export const errMsg = (e) =>
  e?.message === "Failed to fetch" ? "Tidak bisa terhubung ke server. Pastikan backend sudah berjalan di port 4000." : e?.message || "Terjadi kesalahan";

export async function gql(query, variables = {}) {
  const token = getToken();
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) {
    const msg = json.errors[0].message;
    // token hilang/kedaluwarsa/salah -> paksa login ulang
    if (token && /unauthorized|jwt|invalid signature|invalid token/i.test(msg)) {
      clearSession();
      window.location.href = "/login";
    }
    throw new Error(msg);
  }
  return json.data;
}

// Dipanggil setelah task dibuat/diubah/dihapus agar lonceng notifikasi langsung menyegarkan diri
export const TASKS_EVENT = "planly:tasks";
export const notifyTasksChanged = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(TASKS_EVENT));
};