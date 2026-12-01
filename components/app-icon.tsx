export function AppIcon({ size = 512 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 512 512">
      <defs>
        <linearGradient id="night" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#173d35" />
          <stop offset="1" stopColor="#091619" />
        </linearGradient>
        <linearGradient id="wallet" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#a7f4cb" />
          <stop offset="1" stopColor="#4fcfa0" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#night)" />
      <circle cx="385" cy="116" r="155" fill="#59d9aa" opacity="0.08" />
      <path d="M128 148h237c25 0 45 20 45 45v20h-93c-31 0-56 25-56 56s25 56 56 56h93v20c0 25-20 45-45 45H128c-25 0-45-20-45-45V193c0-25 20-45 45-45Z" fill="url(#wallet)" />
      <path d="M128 154h232c20 0 37 16 37 37v16h-80" fill="none" stroke="#d9ffea" strokeWidth="7" strokeLinecap="round" opacity="0.75" />
      <path d="m139 309 49-48 38 31 48-55" fill="none" stroke="#143c31" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m255 237 20 0-1 20" fill="none" stroke="#143c31" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="276" y="225" width="150" height="87" rx="30" fill="#10382e" />
      <circle cx="331" cy="268" r="13" fill="#a7f4cb" />
      <path d="M365 268h30" stroke="#477e6e" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}