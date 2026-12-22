"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { goTo } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Logo, useQuote } from "./Brand";

const links: [string, string, string][] = [
  ["perjalanan", "Perjalanan", "Journey"],
  ["produk", "Produk", "Products"],
  ["stok", "Stok", "Stock"],
  ["muatan", "Muatan", "Load"],
  ["lacak", "Lacak batch", "Track"],
  ["ekspor", "Ekspor", "Export"],
  ["kontak", "Kemitraan", "Partner"],
];

export function Header() {
  const { lang, setLang, t } = useLang();
  const quote = useQuote();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("perjalanan");
  const cartons = quote.lines.reduce((sum, line) => sum + line.cartons, 0);

  useEffect(() => {
    const nodes = links.map(([id]) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    nodes.forEach((node) => watcher.observe(node));
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const go = (id: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    setOpen(false);
    goTo(`#${id}`);
  };

  return (
    <header className="top" data-open={open || undefined}>
      <a className="top__brand" href="#perjalanan" onClick={go("perjalanan")} aria-label={site.name}>
        <Logo size={21} />
        {!site.official && <span className="top__tag">{t("konsep", "concept")}</span>}
      </a>
      <nav className="top__nav" aria-label={t("Bagian halaman", "Page sections")}>
        {links.map(([id, label, english]) => (
          <a key={id} href={`#${id}`} onClick={go(id)} aria-current={active === id ? "location" : undefined}>
            {t(label, english)}
          </a>
        ))}
      </nav>
      <div className="top__tools">
        <div className="lang" role="group" aria-label={t("Bahasa", "Language")}>
          {(["id", "en"] as const).map((code) => (
            <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <a className="top__quote" href="#muatan" onClick={go("muatan")}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" d="M2 5.2 8 2.4l6 2.8v5.6L8 13.6l-6-2.8ZM2 5.2l6 2.9 6-2.9M8 8.1v5.5" />
          </svg>
          <span>{t("Penawaran", "Quote")}</span>
          {cartons > 0 && <b>{quote.lines.length}</b>}
        </a>
        <button type="button" className="top__menu" aria-expanded={open} aria-label={t("Menu", "Menu")} onClick={() => setOpen((value) => !value)}>
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
