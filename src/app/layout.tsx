import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";
import "./mobile.css";
import "./shop.css";
import SiteShell from "./site-shell";
import { CatalogProvider } from "./catalog-context";
import { getCatalogItems, getStoreProducts } from "@/lib/catalog";
const display = Inter({ subsets: ["latin"], weight: ["400", "900"], variable: "--font-display" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
export const metadata: Metadata={title:"The Runway — Premium Ecommerce",description:"Six looks, styled head to toe. Explore and shop the look."};
export default async function Layout({children}:{children:React.ReactNode}){const [items,products]=await Promise.all([getCatalogItems(),getStoreProducts()]);return <html lang="en" className={display.variable+" "+serif.variable}><body><CatalogProvider items={items} products={products}><SiteShell>{children}</SiteShell></CatalogProvider></body></html>}
