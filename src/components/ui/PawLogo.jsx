export function PawLogo({ className = 'w-6 h-6', style }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="currentColor"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <circle cx="17" cy="24" r="6" />
      <circle cx="29" cy="15" r="6" />
      <circle cx="43" cy="18" r="5.8" />
      <circle cx="51" cy="30" r="5.2" />
      <path d="M16 42c0-7.2 7.5-13.2 15.8-13.2 7.6 0 15.2 5.6 15.2 12.8 0 6.8-5.1 10.6-11.2 10-2.6-.2-4.6-1.1-6.5-1.1s-3.7.9-5.9 1.1c-4.7.5-7.4-3.6-7.4-9.6z" />
    </svg>
  );
}
