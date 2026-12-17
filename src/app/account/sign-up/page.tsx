import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "../account-forms";

export const metadata: Metadata = { title: "Create an account — The Runway" };
export default function SignUpPage() {
  return <main className="contact-page account-page"><h1>Create an account</h1><Suspense><SignUpForm /></Suspense></main>;
}
