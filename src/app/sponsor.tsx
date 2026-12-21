import { ArrowUpRight } from "lucide-react";
import { sponsors } from "../config/sponsors";
export function Sponsor({ slot }: { slot: keyof typeof sponsors }) {
  const ad = sponsors[slot];
  return (
    <aside className="my-6 rounded-2xl border border-[#1b43321c] bg-[#f2f3ec] px-5 py-4">
      <small className="text-xs font-semibold tracking-wide">
        Annons{ad.example ? " · Exempel" : ""}
      </small>
      <a
        href={ad.href}
        data-sponsor={slot}
        referrerPolicy="no-referrer"
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="mt-1 flex items-center justify-between gap-3 hover:underline"
      >
        <span>
          <strong>{ad.title}</strong>
          <span className="mt-1 block text-sm text-[#526258]">{ad.text}</span>
        </span>
        <ArrowUpRight size={19} className="shrink-0" aria-hidden />
      </a>
    </aside>
  );
}
