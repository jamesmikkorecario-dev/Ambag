import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/legal-page";
import { legal } from "@/lib/content";

export const metadata: Metadata = { title: `${legal.terms.title} · Ambag`, alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return <LegalPage doc={legal.terms} />;
}
