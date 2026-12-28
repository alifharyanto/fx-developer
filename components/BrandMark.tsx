import React from "react";

export function BrandMark({
  size = 40,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-black border border-zinc-800 shadow-sm ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={Math.round(size * 0.52)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 28 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 2H26V8.5H10.5V14.5H23V20.5H10.5V32H4V2Z"
          fill="#E50914"
        />
      </svg>
    </div>
  );
}
