"use client";

/**
 * Quantia Club animated candlestick logo.
 * Minimalist candlestick with subtle wick + body animations.
 * Color follows currentColor → adapts to light/dark theme.
 */
export default function QuantiaLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Quantia Club"
      style={{ display: "block" }}
    >
      <defs>
        <linearGradient id="qg-up" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stopColor="currentColor" stopOpacity="0.95" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* Left candle (down) — short body, wicks fade */}
      <g>
        <line x1="9" y1="9" x2="9" y2="32" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.6">
          <animate attributeName="opacity" values="0.4;0.85;0.4" dur="3.2s" repeatCount="indefinite" />
        </line>
        <rect x="6" y="14" width="6" height="11" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.6">
          <animate attributeName="height" values="11;13;11" dur="3.2s" repeatCount="indefinite" />
          <animate attributeName="y" values="14;13;14" dur="3.2s" repeatCount="indefinite" />
        </rect>
      </g>

      {/* Middle candle (up, filled) — taller body, growing */}
      <g>
        <line x1="20" y1="5" x2="20" y2="35" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7">
          <animate attributeName="opacity" values="0.5;1;0.5" dur="2.6s" repeatCount="indefinite" />
        </line>
        <rect x="17" y="9" width="6" height="22" rx="1.2" fill="url(#qg-up)" stroke="currentColor" strokeWidth="1.4">
          <animate attributeName="height" values="22;26;22" dur="2.6s" repeatCount="indefinite" />
          <animate attributeName="y" values="9;7;9" dur="2.6s" repeatCount="indefinite" />
        </rect>
      </g>

      {/* Right candle (up, hollow) */}
      <g>
        <line x1="31" y1="11" x2="31" y2="33" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.6">
          <animate attributeName="opacity" values="0.4;0.85;0.4" dur="2.9s" repeatCount="indefinite" />
        </line>
        <rect x="28" y="15" width="6" height="14" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.6">
          <animate attributeName="height" values="14;17;14" dur="2.9s" repeatCount="indefinite" />
          <animate attributeName="y" values="15;13;15" dur="2.9s" repeatCount="indefinite" />
        </rect>
      </g>
    </svg>
  );
}
