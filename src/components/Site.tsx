"use client";

import { useEffect } from "react";
import { emit } from "@/lib/bus";
import { LangProvider, useLang } from "@/lib/i18n";
import { quoteStore } from "@/lib/quote";
import { Toaster } from "./Brand";
import { Catalog } from "./Catalog";
import { Chat } from "./Chat";
import { ExportMap } from "./ExportMap";
import { Film } from "./Film";
import { Header } from "./Header";
import { Footer, Partner, Stats } from "./Partner";
import { Planner } from "./Planner";
import { StockBoard } from "./StockBoard";
import { Tracker } from "./Tracker";

function Page() {
  const { t } = useLang();

  useEffect(() => {
    // Pesanan dari tautan berbagi atau dari kunjungan sebelumnya.
    const source = quoteStore.restore(window.location.search);
    if (source === "tautan") emit("toast", document.documentElement.lang === "en" ? "Order loaded from the shared link" : "Pesanan dari tautan dimuat");
    const hash = window.location.hash;
    if (hash.length > 1 && hash !== "#perjalanan") window.setTimeout(() => document.querySelector(hash)?.scrollIntoView(), 60);
  }, []);

  return (
    <>
      <a className="skip" href="#produk">{t("Langsung ke katalog", "Skip to the catalog")}</a>
      <Header />
      <main>
        <Film />
        <Stats />
        <Catalog />
        <StockBoard />
        <Planner />
        <Tracker />
        <ExportMap />
        <Partner />
      </main>
      <Footer />
      <Chat />
      <Toaster />
    </>
  );
}

export function Site() {
  return (
    <LangProvider>
      <Page />
    </LangProvider>
  );
}
