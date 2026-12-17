"use client";
import { useRouter } from "next/navigation";
import HomeRail from "./home-rail";
import ShoeOrbit from "./shoe-orbit";
import { bag } from "./bag-store";
import { useCatalog, useStoreProducts } from "./catalog-context";

// Full-page versions of the home sections, as on the reference's Nike Orbit and Hand Rail Pro pages.
export function OrbitPage() {
  const router = useRouter(), catalog = useCatalog(), { byTitle } = useStoreProducts();
  return <main className="feature-page orbit-feature"><ShoeOrbit onDetails={id => { const page = byTitle(catalog[id].name); if (page) router.push("/products/" + page.handle); }} /></main>;
}
export function SceneRailPage() {
  return <main className="feature-page scene-rail-page"><HomeRail className="scene-rail" shopHref="/collections/men" onAdd={(id, size) => bag.add([{ id, size }])} /></main>;
}
