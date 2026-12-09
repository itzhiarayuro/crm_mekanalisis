export function MekanalisisLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Mekanálisis"
    >
      <circle cx="40" cy="2" r="3.5" fill="#F4A018" />
      <line x1="40" y1="5.5" x2="40" y2="10" stroke="#F4A018" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="21" y="10" width="38" height="24" rx="4.5" fill="#F4A018" />
      <circle cx="31.5" cy="21" r="5.5" fill="#131B2D" />
      <circle cx="48.5" cy="21" r="5.5" fill="#131B2D" />
      <circle cx="33.5" cy="19" r="1.8" fill="rgba(255,255,255,0.9)" />
      <circle cx="50.5" cy="19" r="1.8" fill="rgba(255,255,255,0.9)" />
      <path
        d="M 14,72 L 14,28 L 40,52 L 66,28 L 66,72"
        fill="none"
        stroke="#0B3D91"
        strokeWidth="12"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
