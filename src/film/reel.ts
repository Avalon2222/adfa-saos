/**
 * Penggambar adegan: dua foto dicampur di satu kanvas WebGL. Tiap foto punya peta kedalaman,
 * jadi benda dekat dan latar bergeser berbeda saat kursor bergerak atau halaman digulung.
 * Tanpa pustaka; hanya satu program shader dan beberapa tekstur.
 */
import type { Cut, Shot } from "./shots.ts";
import { cameraAt, frameAt, keepInView, shots } from "./shots.ts";

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uDA;
uniform sampler2D uDB;
uniform vec2 uFitA;
uniform vec2 uFitB;
uniform vec4 uCamA;
uniform vec4 uCamB;
uniform vec2 uLookA;
uniform vec2 uLookB;
uniform vec2 uPointer;
uniform vec2 uAim;
uniform vec2 uRes;
uniform float uMix;
uniform float uCut;
uniform float uTime;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float cloud(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 2.9) * 0.15;
}

vec2 place(vec2 uv, vec2 fit, vec4 cam) {
  return (uv - 0.5) * fit / cam.x + 0.5 + cam.yz;
}

// look.x: 0 biasa, 1 air beriak, 2 uap. look.y: dorongan kedalaman selama foto terlihat.
vec3 look(sampler2D tex, sampler2D dep, vec2 uv, vec2 fit, vec4 cam, vec2 opt) {
  vec2 st = place(uv, fit, cam);
  float d = texture2D(dep, st).r;
  float lift = d - 0.45;
  st += lift * uPointer * vec2(0.011, 0.008) * cam.w;
  st += (st - 0.5) * lift * opt.y;
  if (opt.x > 0.5 && opt.x < 1.5) {
    vec3 seen = texture2D(tex, st).rgb;
    float sea = smoothstep(0.03, 0.16, seen.b - seen.r);
    st += vec2(sin(st.y * 84.0 + uTime * 1.25), cos(st.x * 66.0 - uTime * 1.05)) * 0.0012 * sea;
  }
  vec3 c = texture2D(tex, st).rgb;
  if (opt.x > 1.5) {
    float puff = cloud(vec2(uv.x * 2.6 + uTime * 0.018, uv.y * 2.0 + uTime * 0.075));
    float where = smoothstep(0.92, 0.2, uv.y) * (1.0 - d * 0.75);
    c = mix(c, vec3(0.97, 0.96, 0.94), puff * puff * where * 0.34);
  }
  return c;
}

void main() {
  vec2 uv = vUv;
  vec3 col;
  if (uCut > 3.5) {
    // Pintu peti kemas: dua daun pintu bergeser dari kiri dan kanan. 4 menutup (pintu = B), 5 membuka (pintu = A).
    float closing = step(uCut, 4.5);
    float shut = mix(1.0 - uMix, uMix, closing);
    float eased = shut * shut * (3.0 - 2.0 * shut);
    float edge = 0.5 * eased;
    float leaf = max(step(uv.x, edge), step(1.0 - edge, uv.x));
    vec2 slid = vec2(uv.x < 0.5 ? uv.x + 0.5 - edge : uv.x - 0.5 + edge, uv.y);
    vec3 door = closing > 0.5 ? look(uB, uDB, slid, uFitB, uCamB, uLookB) : look(uA, uDA, slid, uFitA, uCamA, uLookA);
    vec3 scene = closing > 0.5 ? look(uA, uDA, uv, uFitA, uCamA, uLookA) : look(uB, uDB, uv, uFitB, uCamB, uLookB);
    float gap = min(abs(uv.x - edge), abs(uv.x - (1.0 - edge)));
    // Di dalam peti makin gelap saat pintu menutup; saat membuka, mata sempat silau.
    scene *= mix(1.0 + 0.5 * eased, 1.0 - 0.72 * eased, closing);
    scene *= 0.62 + 0.38 * smoothstep(0.0, 0.07, gap);
    col = mix(scene, door, leaf);
  } else if (uMix < 0.001) {
    col = look(uA, uDA, uv, uFitA, uCamA, uLookA);
  } else if (uMix > 0.999) {
    col = look(uB, uDB, uv, uFitB, uCamB, uLookB);
  } else {
    vec3 a = look(uA, uDA, uv, uFitA, uCamA, uLookA);
    vec3 b = look(uB, uDB, uv, uFitB, uCamB, uLookB);
    float m = uMix * uMix * (3.0 - 2.0 * uMix);
    if (uCut > 0.5) {
      float pattern;
      float soft;
      if (uCut < 1.5) {
        pattern = dot(uv - 0.5, uAim) + 0.5 + (cloud(uv * 5.0) - 0.5) * 0.08;
        soft = 0.2;
      } else if (uCut < 2.5) {
        pattern = 1.0 - texture2D(uDB, place(uv, uFitB, uCamB)).r;
        soft = 0.5;
      } else {
        float aspect = uRes.x / uRes.y;
        vec2 away = (uv - uAim) * vec2(aspect, 1.0);
        pattern = length(away) / (0.62 * length(vec2(aspect, 1.0)));
        soft = 0.16;
      }
      float gate = mix(-soft * 0.5, 1.0 + soft * 0.5, uMix);
      m = clamp((gate - pattern) / soft + 0.5, 0.0, 1.0);
      m = m * m * (3.0 - 2.0 * m);
    }
    col = mix(a, b, m);
  }
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.34;
  col += (hash(uv * uRes + fract(uTime) * 61.0) - 0.5) * 0.016;
  gl_FragColor = vec4(col, 1.0);
}`;

const CUT_CODE: Record<Cut, number> = { larut: 0, sapu: 1, dalam: 2, iris: 3, tutup: 4, buka: 5 };
const WIDE = 2240 / 1260;
const TALL = 1080 / 1920;
/** Foto di luar jarak ini dari posisi sekarang dilepas dari memori. */
const KEEP = 3;
const RETRY_MS = 2500;

type Slot = { photo: WebGLTexture | null; depth: WebGLTexture | null; ready: boolean; failedAt: number; pending: [Picture, Picture] | null };
type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement;

async function fetchPicture(url: string): Promise<Picture> {
  if (typeof createImageBitmap === "function") {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      try {
        // Tanpa konversi tambahan, supaya unggah ke GPU lewat jalur cepat.
        return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
      } catch {
        return await createImageBitmap(blob);
      }
    } catch {
      // Lanjut ke cara biasa di bawah.
    }
  }
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  return image;
}

export class Reel {
  private gl: WebGLRenderingContext;
  private program!: WebGLProgram;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private slots = new Map<number, Slot>();
  private blank!: WebGLTexture;
  private tall: boolean;
  private maxSize: number;
  private alive = true;
  private lost = false;
  private width = 1;
  private height = 1;
  /** Foto terakhir yang berhasil digambar, dipakai selagi foto berikutnya masih dimuat. */
  private shown = -1;
  /** True kalau frame terakhir dipakai mengunggah foto, jadi wajar kalau lebih lambat. */
  busy = false;
  private onLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };
  private onRestored = () => {
    this.lost = false;
    for (const slot of this.slots.values()) if (slot.pending) for (const picture of slot.pending) if ("close" in picture) picture.close();
    this.slots.clear();
    this.setup();
  };

  constructor(
    private canvas: HTMLCanvasElement,
    tall: boolean,
  ) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL tidak tersedia");
    this.gl = gl;
    this.tall = tall;
    this.maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    this.setup();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
  }

  private setup() {
    const gl = this.gl;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "program");
    this.program = program;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    for (const name of ["uA", "uB", "uDA", "uDB", "uFitA", "uFitB", "uCamA", "uCamB", "uLookA", "uLookB", "uPointer", "uAim", "uRes", "uMix", "uCut", "uTime"]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(this.uniforms.uA!, 0);
    gl.uniform1i(this.uniforms.uB!, 1);
    gl.uniform1i(this.uniforms.uDA!, 2);
    gl.uniform1i(this.uniforms.uDB!, 3);
    this.blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([118, 118, 118]));
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  private texture(picture: Picture): WebGLTexture {
    const gl = this.gl;
    let source: Picture = picture;
    const width = "naturalWidth" in picture ? picture.naturalWidth : picture.width;
    const height = "naturalHeight" in picture ? picture.naturalHeight : picture.height;
    if (Math.max(width, height) > this.maxSize) {
      // Perangkat lama: foto dikecilkan dulu supaya muat sebagai tekstur.
      const scale = this.maxSize / Math.max(width, height);
      const shrink = document.createElement("canvas");
      shrink.width = Math.floor(width * scale);
      shrink.height = Math.floor(height * scale);
      shrink.getContext("2d")!.drawImage(picture, 0, 0, shrink.width, shrink.height);
      source = shrink;
    }
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  private load(index: number) {
    if (index < 0 || index >= shots.length) return;
    const old = this.slots.get(index);
    if (old) {
      // Foto yang gagal dimuat dicoba lagi setelah jeda singkat.
      if (!old.failedAt || performance.now() - old.failedAt < RETRY_MS) return;
      this.release(index);
    }
    const slot: Slot = { photo: null, depth: null, ready: false, failedAt: 0, pending: null };
    this.slots.set(index, slot);
    const name = `/film/${shots[index]!.id}-${this.tall ? "tegak" : "lebar"}`;
    const tall = this.tall;
    Promise.all([fetchPicture(`${name}.webp`), fetchPicture(`${name}-d.webp`)])
      .then(([photo, depth]) => {
        const current = this.alive && !this.lost && this.slots.get(index) === slot && tall === this.tall;
        // Foto yang sudah siap menunggu giliran diunggah di pump().
        if (current) slot.pending = [photo, depth];
        else for (const picture of [photo, depth]) if ("close" in picture) picture.close();
      })
      .catch(() => {
        slot.failedAt = performance.now();
      });
  }

  private release(index: number) {
    const slot = this.slots.get(index);
    if (!slot) return;
    if (slot.photo) this.gl.deleteTexture(slot.photo);
    if (slot.depth) this.gl.deleteTexture(slot.depth);
    if (slot.pending) for (const picture of slot.pending) if ("close" in picture) picture.close();
    slot.pending = null;
    this.slots.delete(index);
  }

  /**
   * Unggah paling banyak satu foto per frame, dahulukan yang sedang dibutuhkan,
   * supaya scroll tidak tersendat saat beberapa foto selesai dimuat bersamaan.
   */
  private pump(first: number, second: number): boolean {
    let pick = -1;
    let nearest = Infinity;
    for (const [index, slot] of this.slots) {
      if (!slot.pending) continue;
      const distance = Math.min(Math.abs(index - first), Math.abs(index - second));
      if (distance < nearest) {
        nearest = distance;
        pick = index;
      }
    }
    if (pick < 0) return false;
    const slot = this.slots.get(pick)!;
    const [photo, depth] = slot.pending!;
    slot.pending = null;
    slot.photo = this.texture(photo);
    slot.depth = this.texture(depth);
    slot.ready = true;
    for (const picture of [photo, depth]) if ("close" in picture) picture.close();
    return true;
  }

  /** Muat foto di sekitar posisi sekarang dan lepas yang sudah jauh. */
  private manage(index: number) {
    for (const offset of [0, 1, -1, 2]) this.load(index + offset);
    for (const key of [...this.slots.keys()]) if (Math.abs(key - index) > KEEP) this.release(key);
  }

  /** Mulai memuat foto untuk posisi p sebelum adegan terlihat. */
  warm(p: number) {
    this.manage(frameAt(p).a);
  }

  ready(index: number): boolean {
    return Boolean(this.slots.get(index)?.ready);
  }

  /** Ganti antara foto lanskap dan potret saat layar diputar. */
  setTall(tall: boolean) {
    if (tall === this.tall) return;
    this.tall = tall;
    for (const key of [...this.slots.keys()]) this.release(key);
    this.shown = -1;
  }

  /**
   * Atur ukuran kanvas. Mengembalikan true kalau ukurannya berubah: saat itu kanvas
   * dikosongkan browser, jadi pemanggil perlu langsung menggambar lagi.
   */
  size(width: number, height: number, ratio: number): boolean {
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    const changed = this.canvas.width !== w || this.canvas.height !== h;
    if (changed) {
      this.canvas.width = w;
      this.canvas.height = h;
      if (!this.lost) {
        // Warna dasar adegan, supaya tidak tampak hitam selagi foto belum siap.
        this.gl.viewport(0, 0, w, h);
        this.gl.clearColor(0.11, 0.07, 0.055, 1);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      }
    }
    this.width = w;
    this.height = h;
    return changed;
  }

  private bind(unit: number, texture: WebGLTexture | null) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture ?? this.blank);
  }

  private camera(suffix: "A" | "B", index: number, p: number, push: number) {
    const gl = this.gl;
    const shot: Shot = shots[index]!;
    const screen = this.width / this.height;
    const image = this.tall ? TALL : WIDE;
    const fitX = screen > image ? 1 : screen / image;
    const fitY = screen > image ? image / screen : 1;
    const cam = cameraAt(index, p, this.tall);
    const zoom = cam.zoom * push;
    // Geseran dibatasi supaya tepi foto tidak pernah masuk layar.
    const roomX = Math.max(0, 0.5 - (0.5 * fitX) / zoom - 0.01);
    const roomY = Math.max(0, 0.5 - (0.5 * fitY) / zoom - 0.01);
    const aim = this.tall ? cam.x : keepInView(cam.x, (0.5 * fitX) / zoom, shot.keep);
    const x = Math.max(-roomX, Math.min(roomX, aim));
    const y = Math.max(-roomY, Math.min(roomY, cam.y));
    gl.uniform2f(this.uniforms[`uFit${suffix}`]!, fitX, fitY);
    gl.uniform4f(this.uniforms[`uCam${suffix}`]!, zoom, x, y, shot.depth);
    // Saat kamera maju, benda dekat membesar lebih cepat daripada latar; saat mundur, sebaliknya.
    const dolly = -shot.dolly * (cam.t * 2 - 1) * Math.sign(shot.zoom[1] - shot.zoom[0]);
    gl.uniform2f(this.uniforms[`uLook${suffix}`]!, shot.effect === "air" ? 1 : shot.effect === "uap" ? 2 : 0, dolly);
  }

  /**
   * Gambar adegan di posisi p. Mengembalikan false kalau fotonya belum siap,
   * dan kanvas dibiarkan menampilkan gambar terakhir.
   */
  draw(p: number, time: number, pointer: { x: number; y: number }): boolean {
    if (!this.alive || this.lost) return false;
    const gl = this.gl;
    const frame = frameAt(p);
    this.manage(frame.mix > 0.5 ? frame.b : frame.a);
    this.busy = this.pump(frame.a, frame.b);
    let { a, b, mix } = frame;
    const cut = frame.cut;
    if (!this.ready(a) && this.ready(b) && mix > 0) {
      a = b;
      mix = 0;
    }
    if (!this.ready(a)) {
      if (this.shown < 0 || !this.ready(this.shown)) return false;
      a = this.shown;
      b = a;
      mix = 0;
    }
    if (!this.ready(b)) {
      b = a;
      mix = 0;
    }
    this.shown = mix > 0.5 ? b : a;
    const first = this.slots.get(a)!;
    const second = this.slots.get(b)!;
    gl.viewport(0, 0, this.width, this.height);
    this.bind(0, first.photo);
    this.bind(1, second.photo);
    this.bind(2, first.depth);
    this.bind(3, second.depth);
    // Saat berpindah, foto lama maju sedikit dan foto baru mundur ke tempatnya.
    const door = cut === "tutup" || cut === "buka";
    const eased = mix * mix * (3 - 2 * mix);
    this.camera("A", a, p, door || a === b ? 1 : 1 + 0.07 * eased);
    this.camera("B", b, p, door || a === b ? 1 : 1 + 0.07 * (1 - eased));
    const target = shots[b]!;
    if (cut === "sapu") {
      const angle = ((target.angle ?? 0) * Math.PI) / 180;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const span = Math.abs(dx) + Math.abs(dy);
      gl.uniform2f(this.uniforms.uAim!, dx / span, dy / span);
    } else {
      const centre = target.centre ?? [0.5, 0.5];
      gl.uniform2f(this.uniforms.uAim!, centre[0], centre[1]);
    }
    gl.uniform2f(this.uniforms.uRes!, this.width, this.height);
    gl.uniform2f(this.uniforms.uPointer!, pointer.x + Math.sin(time * 0.31) * 0.32, pointer.y + Math.cos(time * 0.23) * 0.26);
    gl.uniform1f(this.uniforms.uMix!, mix);
    gl.uniform1f(this.uniforms.uCut!, a === b ? 0 : CUT_CODE[cut]);
    gl.uniform1f(this.uniforms.uTime!, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  dispose() {
    this.alive = false;
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    for (const key of [...this.slots.keys()]) this.release(key);
    this.gl.deleteProgram(this.program);
  }
}
