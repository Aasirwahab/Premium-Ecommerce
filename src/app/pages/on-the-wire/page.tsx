import type { Metadata } from "next";
import OnTheWire from "../../on-the-wire";

export const metadata: Metadata = { title: "On the wire — The Runway", description: "New in: pieces hanging on the wire." };
export default function OnTheWirePage() { return <OnTheWire />; }
