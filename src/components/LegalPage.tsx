import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/ui";
import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site";

/** Shared layout for the privacy policy and terms pages. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12 md:py-20">
      <div className="mb-16 flex items-center justify-between">
        <Logo />
        <Link href="/" className="flex items-center gap-2 text-[13px] text-muted hover:text-paper">
          <ArrowLeft size={14} /> Back to LIFELOG
        </Link>
      </div>
      <div className="eyebrow mb-4">Last updated {LEGAL_UPDATED}</div>
      <h1 className="serif mb-6 text-5xl leading-none md:text-6xl">{title}</h1>
      <p className="mb-12 text-lg leading-relaxed text-muted">{intro}</p>
      <div className="space-y-10 leading-relaxed text-paper/85 [&_h2]:serif [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:text-paper [&_li]:mt-2 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-ember [&_a]:underline">
        {children}
        <section>
          <h2>Contact</h2>
          <p>
            Questions or requests: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </section>
      </div>
      <div className="mt-16 flex gap-6 border-t border-line pt-8 text-[13px] text-faint">
        <Link href="/privacy" className="hover:text-paper">Privacy policy</Link>
        <Link href="/terms" className="hover:text-paper">Terms of service</Link>
      </div>
    </main>
  );
}
