import type { Metadata } from "next";
import ContactForm from "../../contact-form";

export const metadata: Metadata = { title: "Contact — The Runway" };
export default function ContactPage() {
  return <main className="contact-page"><h1>Contact</h1><ContactForm /></main>;
}
