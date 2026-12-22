"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Lock } from "lucide-react";
import { Button, Logo } from "@/components/ui";
import { signInWithGoogle } from "@/server/actions";

/** `name` is set when the visitor is already signed in. */
export function StartForm({ name, failed }: { name: string | null; failed: boolean }) {
  const router = useRouter();
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from("[data-in]", { y: 40, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.07 });
      gsap.to("[data-orbit]", { rotate: 360, duration: 60, repeat: -1, ease: "none" });
    },
    { scope }
  );

  return (
    <div ref={scope} className="relative grid min-h-screen overflow-hidden lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_50%,rgba(255,106,61,0.22),transparent_70%)]" />
        <div className="absolute left-12 top-12 z-10"><Logo /></div>
        <div className="relative grid h-full place-items-center p-12">
          {/* the quote sits inside the ring; type scales with the ring's own size */}
          <div className="relative aspect-square w-[min(100%,78vh,620px)] [container-type:size]">
            <svg data-orbit viewBox="0 0 400 400" className="absolute inset-0 h-full w-full opacity-60" aria-hidden>
              {Array.from({ length: 24 }, (_, h) => (
                <line key={h} x1="200" y1="20" x2="200" y2={h % 6 === 0 ? 44 : 32} stroke="#edeae3" strokeOpacity={h % 6 === 0 ? 0.6 : 0.2} transform={`rotate(${h * 15} 200 200)`} />
              ))}
              <circle cx="200" cy="200" r="180" fill="none" stroke="#edeae3" strokeOpacity="0.1" />
              <circle cx="200" cy="200" r="140" fill="none" stroke="#ff6a3d" strokeWidth="18" strokeDasharray="120 40 60 80 200 90" strokeOpacity="0.8" />
            </svg>
            <p data-in className="serif absolute inset-0 grid place-content-center text-center text-[6.2cqw] leading-[1.05]">
              <span>Don&apos;t build a life<br />that looks busy.</span>
              <em className="mt-[0.35em] block text-ember">Understand the one<br />you&apos;re living.</em>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><Logo /></div>
          {name ? (
            <div data-in>
              <div className="eyebrow mb-3">Welcome back</div>
              <h1 className="serif mb-8 text-5xl">Continue as <em className="text-ember">{name}</em></h1>
              <Button onClick={() => router.push("/dashboard")}>Open my dashboard <ArrowRight size={16} /></Button>
            </div>
          ) : (
            <form action={signInWithGoogle} className="space-y-6">
              <div data-in>
                <div className="eyebrow mb-3">Sign in or create your workspace</div>
                <h1 className="serif text-5xl leading-none">Let&apos;s start your log.</h1>
                <p className="mt-4 text-muted">One account keeps your log in sync on every device you use.</p>
              </div>
              {failed && (
                <p role="alert" className="rounded-xl border border-[#c2453f]/40 px-4 py-3 text-sm text-[#ff8a84]">
                  Google sign-in didn&apos;t complete. Please try again.
                </p>
              )}
              <div data-in>
                <GoogleButton />
              </div>
              <p data-in className="flex items-start gap-2 text-[12px] leading-relaxed text-faint">
                <Lock size={13} className="mt-0.5 shrink-0" />
                No predefined goals, no categories, no prefilled routines. Your records are private to your account.
              </p>
              <p data-in className="text-[12px] text-faint">
                By continuing you agree to the{" "}
                <Link href="/terms" className="underline hover:text-paper">terms</Link> and{" "}
                <Link href="/privacy" className="underline hover:text-paper">privacy policy</Link>.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full !h-12" disabled={pending}>
      <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {pending ? "Opening Google…" : "Continue with Google"}
    </Button>
  );
}
