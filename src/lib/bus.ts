/** Pesan kecil antar bagian halaman, misalnya chatbot meminta katalog membuka sebuah produk. */
type Events = {
  product: string;
  track: string;
  toast: string;
  chat: string;
};

const target = typeof window === "undefined" ? null : new EventTarget();

export function emit<K extends keyof Events>(name: K, detail: Events[K]): void {
  target?.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on<K extends keyof Events>(name: K, handler: (detail: Events[K]) => void): () => void {
  if (!target) return () => {};
  const listener = (event: Event) => handler((event as CustomEvent<Events[K]>).detail);
  target.addEventListener(name, listener);
  return () => target.removeEventListener(name, listener);
}

/** Menggulung ke sebuah bagian halaman, dengan memperhitungkan kepala halaman yang menempel. */
export function goTo(hash: string): void {
  const node = document.querySelector(hash);
  if (!node) return;
  const top = node.getBoundingClientRect().top + window.scrollY - (hash === "#perjalanan" ? 0 : 76);
  window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
