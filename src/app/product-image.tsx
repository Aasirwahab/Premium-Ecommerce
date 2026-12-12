/* eslint-disable @next/next/no-img-element */
import { catalog, cdn, type ProductId } from "./runway-data";

// Small product thumbnail for the bag, cart and look rail (handles sprite-sheet products too).
export default function ProductImage({ id }: { id: ProductId }) {
  const product = catalog[id];
  const bags = product.image.includes("bag-views");
  return product.sprite
    ? <div className="product-photo-frame"><div role="img" aria-label={product.name} className="product-photo" style={{ backgroundImage: 'url("' + product.image + '")', backgroundSize: bags ? "400% 200%" : undefined, backgroundPosition: (product.sprite.column * (bags ? 100 / 3 : 50)) + "% " + (product.sprite.row * (bags ? 100 : 20)) + "%" }} /></div>
    : <img src={product.image.startsWith("/") ? product.image : cdn + product.image + "&width=200"} alt={product.name} />;
}
