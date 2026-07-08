import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface WelcomeCardProps {
  name: string;
}

export default function WelcomeCard({ name }: WelcomeCardProps) {
  return (
    <div className="glass-card relative h-[340px] overflow-hidden p-8 flex flex-col justify-between">
      <Image
        src="/images/admin/welcome-jellyfish.png"
        alt=""
        fill
        priority
        className="object-cover object-[65%_50%] -z-10"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />

      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/60 mb-3">Welcome back,</p>
        <h2 className="text-3xl font-bold text-white tracking-tight mb-3">{name}</h2>
        <p className="text-[15px] text-white/70 leading-relaxed">
          Glad to see you again!
          <br />
          Ask me anything.
        </p>
      </div>

      <a
        href="#"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white group w-fit"
      >
        Tap to record
        <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
      </a>
    </div>
  );
}
