export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0B2545" />
      <path d="M26 12h12M28 12v14L16 48a4 4 0 0 0 3.5 6h25a4 4 0 0 0 3.5-6L36 26V12" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 42h22l4 8H17z" fill="#0E9F8E" />
      <circle cx="44" cy="20" r="5" fill="none" stroke="#5EEAD4" strokeWidth="3" />
      <path d="M44 17.5v1.6M44 21.6v.1" stroke="#5EEAD4" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
