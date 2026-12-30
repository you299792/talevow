interface TalevowLogoProps {
  className?: string
}

export function TalevowLogo({ className = 'h-5 w-5' }: TalevowLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="20" y="21" width="60" height="7.5" fill="#B93525" />
      <path d="M46 28.5H54V55L50 61.5L46 55V28.5Z" fill="currentColor" />
      <path d="M21.5 34.5H30.5L50 65.5L69.5 34.5H78.5L50 79L21.5 34.5Z" fill="currentColor" />
    </svg>
  )
}
