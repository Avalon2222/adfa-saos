import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { productBySku } from "../data/products.ts";
import type { Fonts } from "./kit.ts";
import { buildPack } from "./packs.ts";

/**
 * Studio foto kecil untuk gambar katalog: satu kemasan di atas latar tembus pandang.
 * Hanya dipakai halaman /studio saat menyiapkan gambar, tidak ikut dimuat pengunjung.
 */
export function portrait(sku: string, fonts: Fonts, width = 720, height = 900): string {
  const product = productBySku(sku);
  if (!product) throw new Error(`Produk ${sku} tidak ada`);
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight("#fff4e2", 2.4);
  key.position.set(-2.4, 3.2, 4);
  const rim = new THREE.DirectionalLight("#ffffff", 1.1);
  rim.position.set(3, 2, -3);
  scene.add(key, rim, new THREE.HemisphereLight("#ffffff", "#c9a06b", 0.9));
  const pack = buildPack(product, fonts, 2);
  pack.node.rotation.y = -0.32;
  // Di atas latar tembus pandang kaca bening nyaris hilang, jadi untuk foto katalog kacanya dibuat sedikit lebih pekat.
  pack.node.traverse((item) => {
    const mesh = item as THREE.Mesh;
    const material = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (!mesh.isMesh || !material || Array.isArray(material) || !material.transparent || material.opacity > 0.3) return;
    const glass = material.clone();
    glass.opacity = 0.34;
    glass.color.set(product.tone.sauce).lerp(new THREE.Color("#ffffff"), 0.42);
    mesh.material = glass;
  });
  scene.add(pack.node);
  // Semua kemasan difoto dengan skala yang sama, supaya botol kecil memang terlihat kecil.
  const camera = new THREE.PerspectiveCamera(24, width / height, 0.1, 20);
  camera.position.set(0, 0.62, 3.05);
  camera.lookAt(0, 0.5, 0);
  renderer.render(scene, camera);
  const url = canvas.toDataURL("image/png");
  pmrem.dispose();
  scene.environment.dispose();
  renderer.dispose();
  return url;
}
