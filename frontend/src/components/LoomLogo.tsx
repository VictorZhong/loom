export function LoomLogo({ size = 28 }: { size?: number }) {
  return (
    <div
      className="rounded-md bg-gradient-to-br from-slate-800 to-slate-600 flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size * 0.62}
        height={size * 0.62}
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Three weaving threads, left → right, with subtle directional convergence */}
        <path d="M3 6 C 9 6, 11 12, 17 12" />
        <path d="M3 12 L 17 12" />
        <path d="M3 18 C 9 18, 11 12, 17 12" />
        {/* Arrowhead at the right where they meet */}
        <path d="M17 12 L 21 12" />
        <path d="M19 10 L 21 12 L 19 14" fill="none" />
        {/* Small source dot */}
        <circle cx="3" cy="12" r="1.2" fill="white" stroke="none" />
      </svg>
    </div>
  );
}
