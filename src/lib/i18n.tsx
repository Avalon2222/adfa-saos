"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Lang, Text } from "./types";

type Value = {
  lang: Lang;
  setLang(lang: Lang): void;
  /** Memilih teks sesuai bahasa: t("Produk", "Products"). */
  t(id: string, en: string): string;
  tx(text: Text): string;
};

const Context = createContext<Value | null>(null);
const KEY = "adfa-saos-lang";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setState] = useState<Lang>("id");

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("lang");
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {
      saved = null;
    }
    const next = query === "en" || query === "id" ? query : saved === "en" ? "en" : "id";
    if (next !== "id") setState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Penyimpanan bisa ditolak peramban; bahasa tetap berganti untuk kunjungan ini.
    }
    const url = new URL(window.location.href);
    if (next === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
  }, []);

  const value = useMemo<Value>(
    () => ({
      lang,
      setLang,
      t: (id, en) => (lang === "en" ? en : id),
      tx: (text) => text[lang],
    }),
    [lang, setLang],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLang(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useLang dipakai di luar LangProvider");
  return value;
}
