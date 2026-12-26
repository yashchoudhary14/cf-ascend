// CodeChef has no public API, and its own pages can't be read from another site. This uses a free
// community service that reads the public profile page (github.com/deepaksuthar40128/Codechef-API).
// If it's ever down, the last copy is kept and contests can still be ticked by hand.
const API = "https://codechef-api.vercel.app/handle/";

export interface CodeChefData {
  at: number;
  handle: string;
  rating: number | null;
  max: number | null;
  contests: { code: string; name: string; t: number; r: number }[]; // rated ones; t = when it ended (ms)
}

export async function fetchCodeChef(handle: string): Promise<CodeChefData> {
  let j: { success?: boolean; status?: number; currentRating?: unknown; highestRating?: unknown; ratingData?: unknown };
  try {
    j = await (await fetch(API + encodeURIComponent(handle))).json();
  } catch {
    throw new Error("Couldn't reach CodeChef. It will try again next time.");
  }
  if (!j?.success) throw new Error(j?.status === 404 ? `CodeChef has no user called ${handle}.` : "Couldn't read CodeChef. It will try again next time.");
  const contests: CodeChefData["contests"] = [];
  for (const c of Array.isArray(j.ratingData) ? j.ratingData : []) {
    const t = Date.parse(`${String(c?.end_date).replace(" ", "T")}+05:30`); // CodeChef writes Indian time
    if (Number.isFinite(t)) contests.push({ code: String(c.code), name: String(c.name), t, r: Number(c.rating) || 0 });
  }
  const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);
  return { at: Date.now(), handle, rating: num(j.currentRating), max: num(j.highestRating), contests };
}
