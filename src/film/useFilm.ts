"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { chapterAt, voyage } from "./timeline";
import type { World } from "./world";

export type FilmMode = "wait" | "live" | "flat";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function fade(p: number, band: number[]): number {
  const [a, b, c, d] = band as [number, number, number, number];
  if (p <= a || p >= d) return a < 0 && p <= c ? 1 : 0;
  if (p < b) return (p - a) / (b - a);
  if (p > c) return 1 - (p - c) / (d - c);
  return 1;
}

/**
 * Menghubungkan posisi scroll dengan dunia 3D. Posisi dihaluskan berdasarkan waktu,
 * jadi gerak kamera terasa sama di layar 60 Hz maupun 120 Hz.
 */
export function useFilm(root: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>) {
  const [mode, setMode] = useState<FilmMode>("wait");
  const [chapter, setChapter] = useState(0);
  const progress = useRef(0);

  useEffect(() => {
    const host = root.current;
    const view = canvas.current;
    if (!host || !view) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMode("flat");
      return;
    }

    let alive = true;
    let world: World | null = null;
    let frame = 0;
    let visible = true;
    let target = 0;
    let current = -1;
    let shownChapter = -1;
    let last = performance.now();
    let clock = 0;
    let slow = 0;
    let samples = 0;
    let steps = 0;
    const small = window.matchMedia("(max-width: 820px)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    const lite = small || cores <= 4;
    let ratio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const bands = Array.from(host.querySelectorAll<HTMLElement>("[data-band]")).map((node) => ({ node, band: node.dataset.band!.split(",").map(Number), shown: -1 }));
    const day = host.querySelector<HTMLElement>("[data-sail-day]");

    const measure = () => {
      const box = host.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      target = room > 0 ? clamp01(-box.top / room) : 0;
    };

    const paint = (p: number) => {
      host.style.setProperty("--p", p.toFixed(4));
      host.style.setProperty("--sail", voyage(p).toFixed(4));
      if (day) day.textContent = String(Math.max(1, Math.min(21, Math.round(voyage(p) * 21))));
      for (const item of bands) {
        const value = fade(p, item.band);
        const rounded = Math.round(value * 100) / 100;
        if (rounded === item.shown) continue;
        item.shown = rounded;
        item.node.style.opacity = String(rounded);
        item.node.style.visibility = rounded > 0 ? "visible" : "hidden";
        item.node.style.setProperty("--in", String(rounded));
        if (rounded > 0.6) item.node.removeAttribute("inert");
        else item.node.setAttribute("inert", "");
      }
      const index = chapterAt(p);
      if (index !== shownChapter) {
        shownChapter = index;
        setChapter(index);
      }
      progress.current = p;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible || !world) return;
      clock += delta;
      measure();
      const before = current;
      if (current < 0) current = target;
      else {
        current += (target - current) * (1 - Math.exp(-delta * 7));
        if (Math.abs(target - current) < 0.00004) current = target;
      }
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-delta * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-delta * 4));
      if (current !== before) paint(current);
      world.set(current, clock, pointer);
      world.render();

      // Kalau perangkat kewalahan, ketajaman diturunkan sedikit demi sedikit, lalu bayangan dimatikan.
      samples += 1;
      slow += delta;
      if (samples >= 45) {
        const average = slow / samples;
        if (average > 0.034 && steps < 4) {
          steps += 1;
          if (ratio > 1) {
            ratio = Math.max(1, ratio - 0.25);
            world.setRatio(ratio);
          } else world.setShadows(false);
        }
        samples = 0;
        slow = 0;
      }
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      // Dipakai gaya halaman: selama adegan terlihat, tombol obrolan di ponsel pindah ke atas.
      document.documentElement.toggleAttribute("data-film", visible);
      last = performance.now();
    });
    watcher.observe(host);
    const sizer = new ResizeObserver(() => world?.resize());
    sizer.observe(view);
    window.addEventListener("pointermove", onPointer, { passive: true });

    (async () => {
      try {
        const style = getComputedStyle(document.documentElement);
        const first = (name: string) => style.getPropertyValue(name).split(",")[0]!.trim();
        const fonts = { display: first("--font-display"), body: first("--font-body"), arabic: first("--font-arabic") };
        const [module] = await Promise.all([
          import("./world"),
          Promise.allSettled([
            document.fonts.load(`800 40px ${fonts.display}`),
            document.fonts.load(`500 40px ${fonts.display}`),
            document.fonts.load(`600 20px ${fonts.body}`),
            document.fonts.load(`700 20px ${fonts.arabic}`, "شطة"),
          ]),
        ]);
        if (!alive) return;
        world = new module.World(view, fonts, lite);
        world.setRatio(ratio);
        measure();
        world.start(target);
        paint(target);
        current = target;
        world.set(current, 0, pointer);
        world.render();
        setMode("live");
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } catch {
        // Tanpa WebGL, cerita tetap bisa dibaca lewat gambar diam.
        if (alive) setMode("flat");
      }
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      document.documentElement.removeAttribute("data-film");
      sizer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      world?.dispose();
    };
  }, [root, canvas]);

  /** Menggulung halaman ke posisi p di dalam adegan. */
  const seek = (p: number) => {
    const host = root.current;
    if (!host) return;
    const top = host.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (host.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return { mode, chapter, seek };
}
