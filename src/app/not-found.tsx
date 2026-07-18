import Link from "next/link";

import { DinoRunner } from "@/components/DinoRunner";

export default function NotFound() {
  return (
    <div className="dark flex min-h-[100svh] flex-col items-center justify-center gap-8 bg-black px-6 py-16 text-center text-foreground">
      <div className="flex flex-col items-center gap-3">
        <p className="text-lg text-muted-foreground">
          This page doesn&apos;t exist — but the dinosaur does.
        </p>
        <h1 className="text-5xl font-black leading-[1.05] md:text-6xl">Page Not Found</h1>
      </div>

      <div className="w-full max-w-[800px]">
        <DinoRunner />
      </div>

      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
      >
        ← Back to site
      </Link>
    </div>
  );
}
