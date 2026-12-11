import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ink p-3 md:p-6 flex items-center justify-center">
      <div className="w-full max-w-[720px] rounded-panel bg-lilac-bg p-8 sm:p-12 flex flex-col items-center text-center gap-5">
        <span className="w-14 h-14 rounded-pill bg-electric-50 text-electric inline-flex items-center justify-center">
          <Compass size={26} strokeWidth={1.75} />
        </span>
        <div className="space-y-2">
          <p className="font-display font-bold text-[14px] uppercase tracking-[0.08em] text-electric">
            404 — Page not found
          </p>
          <h1 className="font-display font-semibold text-[clamp(1.6rem,3vw,2.4rem)] leading-tight text-ink">
            This lesson doesn&apos;t exist
          </h1>
          <p className="text-[16px] text-text max-w-[46ch]">
            The link may be outdated or the page may have moved. Head back to
            the academy home or sign in to your portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/">
            <Button variant="electric">Back to academy home</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline">Sign in</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
