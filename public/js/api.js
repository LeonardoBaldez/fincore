export async function api(method, path, body) {
  const response = await fetch(path, {
    method,
    ...(body && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error.message);
  return data;
}

/** Monta a query string sem os campos vazios. */
export function query(params) {
  return new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
}
