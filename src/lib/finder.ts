import { products } from "../data/products.ts";
import type { Dish, Family, Heat, Product } from "../data/products.ts";

export type Taste = { dish?: Dish; heat?: Heat; family?: Family };

/**
 * Mencari saus yang cocok untuk sebuah hidangan dan tingkat pedas.
 * Produk yang memang dipasangkan dengan hidangan itu didahulukan, lalu yang pedasnya paling dekat.
 */
export function recommend(taste: Taste, limit = 3): Product[] {
  const scored = products
    .filter((product) => !taste.family || product.family === taste.family)
    .map((product) => {
      let score = 0;
      if (taste.dish) score += product.pairs.includes(taste.dish) ? 3 - product.pairs.indexOf(taste.dish) * 0.25 : 0;
      if (taste.heat !== undefined) score += 2.4 - Math.abs(product.heat - taste.heat) * 1.1;
      if (product.tags.includes("laris")) score += 0.3;
      if (taste.dish && (taste.dish === "nasi-arab" || taste.dish === "shawarma") && product.tags.includes("khas-arab")) score += 0.6;
      if (product.pack === "pouch" || product.pack === "kaleng") score -= 0.4;
      return { product, score };
    })
    .sort((a, b) => b.score - a.score || a.product.sku.localeCompare(b.product.sku));
  return scored.slice(0, limit).map((item) => item.product);
}
