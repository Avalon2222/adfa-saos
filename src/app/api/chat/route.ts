import { NextResponse } from "next/server";
import type { Turn } from "@/lib/chat/engine";
import { reply } from "@/lib/chat/model";
import { wibDay } from "@/lib/format";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();

function allowed(key: string): boolean {
  const cutoff = Date.now() - WINDOW_MS;
  const recent = (hits.get(key) ?? []).filter((stamp) => stamp > cutoff);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return false;
  }
  recent.push(Date.now());
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/**
 * Menjawab pertanyaan pengunjung. Stok, muatan, rekomendasi, dan status batch selalu dihitung
 * mesin dari berkas data. Kalau GROQ_API_KEY tersedia, model bahasa merapikan kalimatnya;
 * tanpa kunci, atau saat model sibuk, jawaban mesin dipakai apa adanya.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ error: "rate" }, { status: 429 });

  let body: { lang?: unknown; turns?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad" }, { status: 400 });
  }
  const lang: Lang = body.lang === "en" ? "en" : "id";
  const turns: Turn[] = Array.isArray(body.turns)
    ? body.turns
        .filter((turn): turn is Turn => Boolean(turn) && typeof turn === "object" && (turn.role === "user" || turn.role === "bot") && typeof turn.text === "string")
        .slice(-8)
        .map((turn) => ({ role: turn.role, text: turn.text.slice(0, 600) }))
    : [];
  const last = turns.at(-1);
  if (!last || last.role !== "user" || !last.text.trim()) return NextResponse.json({ error: "bad" }, { status: 400 });

  return NextResponse.json(await reply(turns, lang, wibDay(), process.env.GROQ_API_KEY));
}
