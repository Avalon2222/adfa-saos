"use client";

import { useEffect, useRef } from "react";

/** Alat bantu untuk memotret adegan dan kemasan. Lihat scripts/potret.cjs. */
export function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    let world: import("@/film/world").World | null = null;
    (async () => {
      const style = getComputedStyle(document.documentElement);
      const first = (name: string) => style.getPropertyValue(name).split(",")[0]!.trim();
      const fonts = { display: first("--font-display"), body: first("--font-body"), arabic: first("--font-arabic") };
      await Promise.allSettled([
        document.fonts.load(`800 40px ${fonts.display}`),
        document.fonts.load(`500 40px ${fonts.display}`),
        document.fonts.load(`600 20px ${fonts.body}`),
        document.fonts.load(`700 20px ${fonts.arabic}`, "شطة"),
      ]);
      const [{ World }, { portrait }] = await Promise.all([import("@/film/world"), import("@/film/studio")]);
      if (!alive || !canvas.current) return;
      world = new World(canvas.current, fonts, false);
      world.buildAll();
      const api = {
        seek(p: number, time = 3, x = 0, y = 0) {
          world!.resize();
          world!.set(p, time, { x, y });
          world!.render();
          return world!.renderer.info.render;
        },
        product: (sku: string) => portrait(sku, fonts),
      };
      (window as unknown as { film: typeof api }).film = api;
      api.seek(0);
      document.body.dataset.ready = "1";
    })();
    return () => {
      alive = false;
      world?.dispose();
    };
  }, []);
  return <canvas ref={canvas} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", display: "block" }} />;
}
