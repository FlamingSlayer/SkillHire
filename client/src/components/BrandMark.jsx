export default function BrandMark({ size = 24, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="24" height="24" rx="3" stroke="currentColor" strokeWidth="2.2" />
      <rect x="7" y="7" width="6" height="6" fill="hsl(var(--primary))" />
      <path d="M7 18H21M15 10H21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}
