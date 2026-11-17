export function isUrl(v: string) {
  try { const u = new URL(v.trim()); return (u.protocol === "https:" || u.protocol === "http:") && /\.[a-z]{2,}$/i.test(u.hostname); } catch { return false; }
}
