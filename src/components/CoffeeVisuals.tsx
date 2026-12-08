import { Coffee } from "lucide-react";

const HERO_BEANS = [
  { top: "8%", left: "6%", size: 28, rotate: -22, opacity: 0.11, delay: "0s" },
  { top: "14%", left: "44%", size: 22, rotate: 35, opacity: 0.09, delay: "1.2s" },
  { top: "12%", right: "8%", size: 32, rotate: 18, opacity: 0.12, delay: "2.4s" },
  { top: "36%", left: "3%", size: 24, rotate: 64, opacity: 0.08, delay: "0.8s" },
  { top: "48%", left: "49%", size: 20, rotate: -48, opacity: 0.1, delay: "1.8s" },
  { top: "58%", right: "5%", size: 26, rotate: -15, opacity: 0.13, delay: "3.1s" },
  { top: "76%", left: "14%", size: 30, rotate: 40, opacity: 0.11, delay: "1.5s" },
  { top: "82%", left: "58%", size: 22, rotate: -65, opacity: 0.09, delay: "2.7s" },
  { top: "72%", right: "18%", size: 25, rotate: 12, opacity: 0.14, delay: "0.5s" },
  { top: "28%", right: "24%", size: 19, rotate: 78, opacity: 0.08, delay: "2.1s" },
];

export function CoffeeBeanIcon({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <ellipse
        cx="16"
        cy="16"
        rx="10"
        ry="13"
        fill="currentColor"
      />
      <path
        d="M16 4C13.5 10 18.5 22 16 28"
        stroke="#FAF6F0"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FloatingCoffeeBeans() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {HERO_BEANS.map((bean, idx) => (
        <div
          key={idx}
          className="coffee-bean-float absolute text-espresso"
          style={{
            top: bean.top,
            left: bean.left,
            right: bean.right,
            opacity: bean.opacity,
            animationDelay: bean.delay,
          }}
        >
          <div style={{ transform: `rotate(${bean.rotate}deg)` }}>
            <CoffeeBeanIcon size={bean.size} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SteamWisps() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 120"
      fill="none"
      className="pointer-events-none absolute -top-14 right-6 h-28 w-44 text-amber-accent/20"
    >
      <path
        d="M42 110C30 84 56 64 42 36C34 20 44 10 50 4"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="steam-wisp-1"
      />
      <path
        d="M88 112C76 82 104 60 88 32C80 18 90 8 96 2"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="steam-wisp-2"
      />
      <path
        d="M134 108C124 84 146 66 134 40C128 28 136 16 142 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="steam-wisp-3"
      />
    </svg>
  );
}

export function LatteArtSwirl() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      className="pointer-events-none absolute -bottom-3 -right-3 h-28 w-28 text-amber-soft/10"
    >
      <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M60 22C78 24 92 40 90 58C88 76 72 88 54 86C40 84 30 72 32 58C34 46 44 38 56 40C66 42 72 50 70 60C68 68 60 72 52 70"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SectionDivider({ icon = "bean" }: { icon?: "bean" | "cup" }) {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex max-w-6xl items-center gap-4 px-4 sm:px-6"
    >
      <div className="h-px flex-1 bg-border-warm" />
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border-warm bg-surface text-amber-accent">
        {icon === "cup" ? (
          <Coffee className="h-3.5 w-3.5" />
        ) : (
          <CoffeeBeanIcon size={14} />
        )}
      </span>
      <div className="h-px flex-1 bg-border-warm" />
    </div>
  );
}

export function FooterBeanRow() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-5 overflow-hidden border-b border-white/10 py-2.5 text-amber-soft/20"
    >
      {Array.from({ length: 14 }).map((_, i) => (
        <div
          key={i}
          style={{ transform: `rotate(${(i % 2 === 0 ? 1 : -1) * 28}deg)` }}
        >
          <CoffeeBeanIcon size={14} />
        </div>
      ))}
    </div>
  );
}
