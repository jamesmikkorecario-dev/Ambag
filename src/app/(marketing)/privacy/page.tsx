import type { Metadata } from "next";
import { LegalPage } from "@/components/sections/legal-page";
import { legal } from "@/lib/content";

export const metadata: Metadata = { title: `${legal.privacy.title} · Ambag`, alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return <LegalPage doc={legal.privacy} />;
}
