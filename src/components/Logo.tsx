import { useId } from "react";

interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 42, className = "" }: LogoProps) {
  const gradId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="16"
          y1="32"
          x2="46"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B7834F" />
          <stop offset="100%" stopColor="#E8B040" />
        </linearGradient>
      </defs>

      {/* Rounded-square espresso badge */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#2C1810" />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#B7834F"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Left steam curl shaped as a subtle "K" */}
      <g className="logo-steam-left">
        <path
          d="M24 27C23.4 23.2 24.4 18.8 24 14.5M24.2 21.4C26.2 19.6 28.1 17.6 29.4 15.6M24.4 21.2C26.4 22.8 28.2 24.6 29.2 26.5"
          stroke="#FAF6F0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Right steam curl */}
      <g className="logo-steam-right">
        <path
          d="M36 27C34.8 24.4 37.2 21.6 35.8 18.8C34.9 17 35.4 15.4 36.6 14.2"
          stroke="#FAF6F0"
          strokeOpacity="0.82"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>

      {/* Refined side-view cup body */}
      <path
        d="M17.5 31.5H42.5V37.5C42.5 44.1 37.1 48.5 30 48.5C22.9 48.5 17.5 44.1 17.5 37.5V31.5Z"
        fill={`url(#${gradId})`}
      />
      {/* Cup rim highlight */}
      <path
        d="M17.5 31.5H42.5"
        stroke="#FAF6F0"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Cup handle */}
      <path
        d="M42.5 34.2H45.2C47.8 34.2 49.4 35.9 49.4 38.4C49.4 40.9 47.8 42.6 45.2 42.6H41.6"
        stroke="#E8B040"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Thin saucer line */}
      <path
        d="M14 51.5H46"
        stroke="#FAF6F0"
        strokeOpacity="0.88"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
