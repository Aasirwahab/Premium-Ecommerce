import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "../account-forms";

export const metadata: Metadata = { title: "Sign in — The Runway" };
export default function SignInPage() {
  return <main className="contact-page account-page"><h1>Sign in</h1><Suspense><SignInForm /></Suspense></main>;
}
