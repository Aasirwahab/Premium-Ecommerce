import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"The Runway — Premium Ecommerce",description:"Six looks, styled head to toe. Explore and shop the look."};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
