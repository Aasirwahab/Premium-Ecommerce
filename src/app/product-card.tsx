/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { money } from "./runway-data";
import { imageUrl, type StoreProduct } from "./store-data";

// Grid card: front photo, swapping to the second photo on hover.
export default function ProductCard({ product }: { product: StoreProduct }) {
  return <Link className={"product-card " + (product.type === "Shoes" ? "is-shoe" : "")} href={"/products/" + product.handle}>
    <span className="product-card-media">
      <img src={imageUrl(product.images[0], 700)} alt={product.title} loading="lazy" />
      {product.images[1] && <img className="product-card-alt" src={imageUrl(product.images[1], 700)} alt="" loading="lazy" />}
    </span>
    <span className="product-card-title">{product.title}</span>
    <span className="product-card-price">{money(product.price)}</span>
  </Link>;
}
