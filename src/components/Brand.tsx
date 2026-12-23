"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Heat, Product } from "@/data/products";
import { heatLabel } from "@/data/products";
import { on } from "@/lib/bus";
import { wibDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { quoteStore } from "@/lib/quote";

/** Lambang ADFA Saos: tetes saus berdaun. */
export function Mark({ size = 28, body = "currentColor", leaf = "#3f8f4a" }: { size?: number; body?: string; leaf?: string }) {
  return (
    <svg width={size * 0.72} height={size} viewBox="-38 -58 78 112" aria-hidden="true" focusable="false">
      <path fill={body} d="M0-44C10-24 34-6 34 18 34 38 18 50 0 50-18 50-34 38-34 18-34-6-10-24 0-44Z" />
      <path fill={leaf} d="M2-40C14-56 30-54 36-46 26-36 12-34 2-40Z" />
    </svg>
  );
}

export function Logo({ size = 26, tone = "#d8281c", leaf }: { size?: number; tone?: string; leaf?: string }) {
  return (
    <span className="logo" style={{ color: tone, fontSize: size }}>
      <Mark size={size * 1.12} leaf={leaf} />
      <span className="logo__word">
        <b>ADFA</b> saos
      </span>
    </span>
  );
}

export function HeatDots({ heat }: { heat: Heat }) {
  const { tx } = useLang();
  return (
    <span className="heat" role="img" aria-label={tx(heatLabel[heat])} title={tx(heatLabel[heat])}>
      {[1, 2, 3, 4, 5].map((level) => (
        <i key={level} data-on={level <= heat || undefined} />
      ))}
    </span>
  );
}

/** Foto kemasan di atas latar berwarna label produknya. */
export function PackShot({ product, eager = false }: { product: Product; eager?: boolean }) {
  const { tx } = useLang();
  return (
    <span className="shot" style={{ ["--tone" as string]: product.tone.label }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/products/${product.sku}.webp`} alt={tx(product.name)} width={720} height={900} loading={eager ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}

export const useQuote = () => useSyncExternalStore(quoteStore.subscribe, quoteStore.get, quoteStore.getServer);

/** Tanggal hari ini di zona WIB. Kosong saat halaman masih dirender di server. */
export function useToday(): string | null {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    setDay(wibDay());
  }, []);
  return day;
}

/** Pemberitahuan singkat di bawah layar. */
export function Toaster() {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => on("toast", (text) => setMessage({ id: Date.now(), text })), []);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [message]);
  return (
    <div className="toast" role="status" aria-live="polite" data-on={message ? "" : undefined}>
      {message?.text}
    </div>
  );
}
