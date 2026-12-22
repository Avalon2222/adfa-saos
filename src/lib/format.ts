import type { Lang } from "./types.ts";

const locale = (lang: Lang) => (lang === "en" ? "en-US" : "id-ID");

export const num = (value: number, lang: Lang, digits = 0): string =>
  new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

/** Tanggal kalender di zona WIB dalam bentuk YYYY-MM-DD. */
export function wibDay(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + 7 * 3600_000);
  return shifted.toISOString().slice(0, 10);
}

/** Jam di zona WIB, 0 sampai 23. */
export function wibHour(date: Date = new Date()): number {
  return new Date(date.getTime() + 7 * 3600_000).getUTCHours();
}

export const dayIndex = (day: string): number => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + amount * 86_400_000).toISOString().slice(0, 10);
}

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) && addDays(text, 0) === text;

export function dateLabel(day: string, lang: Lang, withYear = true): string {
  return new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

/** Selisih hari yang enak dibaca: "hari ini", "3 hari lagi", "5 hari lalu". */
export function relativeDay(day: string, today: string, lang: Lang): string {
  const gap = dayIndex(day) - dayIndex(today);
  if (gap === 0) return lang === "en" ? "today" : "hari ini";
  if (gap > 0) return lang === "en" ? `in ${gap} day${gap > 1 ? "s" : ""}` : `${gap} hari lagi`;
  return lang === "en" ? `${-gap} day${gap < -1 ? "s" : ""} ago` : `${-gap} hari lalu`;
}

/** Angka acak yang selalu sama untuk teks yang sama, 0 sampai mendekati 1. */
export function seeded(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return ((hash >>> 0) % 100_000) / 100_000;
}

export const pick = <T,>(list: readonly T[], seed: string): T => list[Math.floor(seeded(seed) * list.length)]!;
