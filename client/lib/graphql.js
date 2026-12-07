// Backend: Apollo GraphQL (server/). Atur alamatnya lewat client/.env.local
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/";

export async function gql(query, variables = {}) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data;
}
