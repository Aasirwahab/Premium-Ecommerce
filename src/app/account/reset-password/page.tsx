import type { Metadata } from "next";
import { ResetForm } from "../account-forms";

export const metadata: Metadata = { title: "Reset your password — The Runway" };
export default function ResetPasswordPage() {
  return <main className="contact-page account-page"><h1>Reset your password</h1><ResetForm /></main>;
}
