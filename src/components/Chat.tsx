"use client";

import { useEffect, useRef, useState } from "react";
import { packs, productBySku } from "@/data/products";
import { site } from "@/data/site";
import { findBatch } from "@/lib/batch";
import { emit, goTo, on } from "@/lib/bus";
import { answer } from "@/lib/chat/engine";
import type { Answer, Card, Turn } from "@/lib/chat/engine";
import { dateLabel, num, wibDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { planLoad } from "@/lib/load";
import { quoteStore } from "@/lib/quote";
import { stockOf } from "@/lib/stock";
import { HeatDots, Mark, PackShot } from "./Brand";
import { statusText } from "./Catalog";
import { stepText } from "./Tracker";

type Message = { id: number; role: "user" | "bot"; text: string; cards?: Card[]; chips?: string[] };
const KEY = "adfa-saos-chat:v1";

/** Asisten Sari: menjawab soal produk, stok, muatan, pengiriman, dan lacak batch. */
export function Chat() {
  const { t, tx, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const counter = useRef(1);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]") as Message[];
      if (Array.isArray(saved) && saved.length) {
        setMessages(saved.slice(-30));
        counter.current = Math.max(...saved.map((item) => item.id)) + 1;
      }
    } catch {
      // Riwayat rusak diabaikan.
    }
    return on("chat", (text) => {
      setOpen(true);
      if (text) void sendRef.current(text);
    });
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Tanpa penyimpanan, obrolan tetap jalan.
    }
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 600);
    if (!text || busy) return;
    const mine: Message = { id: counter.current++, role: "user", text };
    const history = [...messages, mine];
    setMessages(history);
    setDraft("");
    setBusy(true);
    const turns: Turn[] = history.slice(-8).map((item) => ({ role: item.role, text: item.text }));
    let result: Answer;
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns, lang }), signal: AbortSignal.timeout(24_000) });
      if (!response.ok) throw new Error(String(response.status));
      result = (await response.json()) as Answer;
      if (typeof result.text !== "string") throw new Error("bentuk");
    } catch {
      // Kalau server tidak terjangkau, mesin jawab yang sama dijalankan di peramban.
      result = answer(turns, lang, wibDay());
    }
    setMessages((current) => [...current, { id: counter.current++, role: "bot", text: result.text, cards: result.cards, chips: result.chips }]);
    setBusy(false);
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  const starters = [t("Saus apa yang cocok untuk shawarma?", "Which sauce suits shawarma?"), t("Cek stok hari ini", "Check today's stock"), t("300 karton T01 dan 200 karton S01", "300 cartons T01 and 200 cartons S01"), t("Berapa lama kirim ke Jeddah?", "How long is shipping to Jeddah?")];
  const lastId = messages.at(-1)?.id;

  const act = (card: Card) => {
    if (card.kind === "batch") emit("track", card.code);
    if (card.kind === "load") {
      quoteStore.replace(card.lines);
      goTo("#muatan");
      emit("toast", t("Pesanan dimasukkan ke kalkulator muatan", "Order placed in the load calculator"));
    }
    if (card.kind === "link" && card.href.startsWith("#")) goTo(card.href);
    if (window.matchMedia("(max-width: 720px)").matches) setOpen(false);
  };

  const renderCard = (card: Card, index: number) => {
    const today = wibDay();
    if (card.kind === "products") {
      return (
        <ul key={index} className="bub__cards">
          {card.skus.map((sku) => {
            const product = productBySku(sku);
            if (!product) return null;
            return (
              <li key={sku}>
                <PackShot product={product} />
                <span>
                  <b>{tx(product.name)}</b>
                  <small>{sku} · {tx(packs[product.pack])} {product.net}</small>
                  <HeatDots heat={product.heat} />
                </span>
                <span className="bub__acts">
                  <button type="button" onClick={() => { emit("product", sku); if (window.matchMedia("(max-width: 720px)").matches) setOpen(false); }}>{t("Detail", "Details")}</button>
                  <button type="button" onClick={() => { quoteStore.add(sku, 50); emit("toast", t(`50 karton ${product.name.id} masuk ke penawaran`, `50 cartons of ${product.name.en} added to the quote`)); }}>+ {t("Penawaran", "Quote")}</button>
                </span>
              </li>
            );
          })}
        </ul>
      );
    }
    if (card.kind === "stock") {
      return (
        <ul key={index} className="bub__stock">
          {card.skus.map((sku) => {
            const product = productBySku(sku);
            if (!product) return null;
            const row = stockOf(product, today);
            return (
              <li key={sku}>
                <b>{tx(product.name)}</b>
                <span className="pill" data-status={row.status}>{t(...statusText[row.status])}</span>
                <small>Cikarang {num(row.factory, lang)} · Jeddah {num(row.jeddah, lang)}{row.sailing ? ` · ${t("di kapal", "at sea")} ${num(row.sailing, lang)}` : ""}</small>
              </li>
            );
          })}
        </ul>
      );
    }
    if (card.kind === "batch") {
      const found = findBatch(card.code, today);
      if (!found.ok) return null;
      return (
        <div key={index} className="bub__box">
          <small>{found.batch.code}</small>
          <b>{t(...stepText[found.batch.now.id]!)}</b>
          <small>{dateLabel(found.batch.now.day, lang, false)} · {found.batch.vessel}</small>
          <button type="button" className="btn btn--red" onClick={() => act(card)}>{t("Lihat perjalanannya", "See the journey")}</button>
        </div>
      );
    }
    if (card.kind === "load") {
      const plan = planLoad(card.lines);
      return (
        <div key={index} className="bub__box">
          <small>{plan.kind === "lcl" ? "LCL" : `${plan.count} × ${plan.kind.toUpperCase()}`} · {Math.round(plan.fill * 100)}%</small>
          <b>{num(plan.cartons, lang)} {t("karton", "cartons")} · {num(plan.cbm, lang, 1)} CBM · {num(plan.kg, lang)} kg</b>
          <small>{plan.lines.map((line) => `${line.product.sku} × ${num(line.cartons, lang)}`).join(", ")}</small>
          <button type="button" className="btn btn--red" onClick={() => act(card)}>{t("Pakai di kalkulator", "Use in the calculator")}</button>
        </div>
      );
    }
    return card.href.startsWith("#") ? (
      <button key={index} type="button" className="bub__link" onClick={() => act(card)}>{card.label} →</button>
    ) : (
      <a key={index} className="bub__link" href={card.href} target="_blank" rel="noopener noreferrer">{card.label} ↗</a>
    );
  };

  return (
    <>
      <button type="button" className="chat__fab" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="obrolan">
        <Mark size={22} body="#fff4e2" leaf="#7fd17f" />
        <span>{open ? t("Tutup", "Close") : t(`Tanya ${site.assistant}`, `Ask ${site.assistant}`)}</span>
      </button>
      <section id="obrolan" className="chat" data-open={open || undefined} aria-label={t(`Obrolan dengan ${site.assistant}`, `Chat with ${site.assistant}`)} inert={!open}>
        <header className="chat__head">
          <span className="chat__face"><Mark size={24} body="#fff4e2" leaf="#7fd17f" /></span>
          <div>
            <b>{site.assistant}</b>
            <small>{t("Asisten ADFA Saos · menjawab otomatis", "ADFA Saos assistant · automated replies")}</small>
          </div>
          {messages.length > 0 && <button type="button" className="chat__clear" onClick={() => setMessages([])}>{t("Mulai ulang", "Restart")}</button>}
          <button type="button" className="chat__x" onClick={() => setOpen(false)} aria-label={t("Tutup obrolan", "Close chat")}>×</button>
        </header>
        <div className="chat__list" ref={list} aria-live="polite">
          <div className="bub bub--bot">
            <p>{t(`Halo, saya ${site.assistant}. Saya bisa bantu pilih saus yang cocok, cek stok hari ini, hitung muatan kontainer, dan lacak batch.`, `Hello, I am ${site.assistant}. I can help pick the right sauce, check today's stock, plan a container load and track a batch.`)}</p>
          </div>
          {messages.length === 0 && (
            <div className="chat__chips">
              {starters.map((text) => (
                <button key={text} type="button" className="chip" onClick={() => send(text)}>{text}</button>
              ))}
            </div>
          )}
          {messages.map((message) => (
            <div key={message.id} className={`bub bub--${message.role}`}>
              <p>{message.text}</p>
              {message.cards?.map(renderCard)}
              {message.role === "bot" && message.id === lastId && !busy && message.chips && message.chips.length > 0 && (
                <div className="chat__chips">
                  {message.chips.map((text) => (
                    <button key={text} type="button" className="chip" onClick={() => send(text)}>{text}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="bub bub--bot bub--wait" aria-label={t("Sedang mengetik", "Typing")}>
              <i /><i /><i />
            </div>
          )}
        </div>
        <form className="chat__form" onSubmit={(event) => { event.preventDefault(); void send(draft); }}>
          <input ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t("Tulis pertanyaan…", "Type a question…")} maxLength={600} aria-label={t("Pesan", "Message")} enterKeyHint="send" />
          <button type="submit" className="btn btn--red" disabled={!draft.trim() || busy}>{t("Kirim", "Send")}</button>
        </form>
      </section>
    </>
  );
}
