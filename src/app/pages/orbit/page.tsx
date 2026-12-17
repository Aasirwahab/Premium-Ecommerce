import type { Metadata } from "next";
import { OrbitPage } from "../../feature-pages";

export const metadata: Metadata = { title: "Orbit — The Runway", description: "Drag the wheel through seven pairs." };
export default function OrbitRoute() { return <OrbitPage />; }
