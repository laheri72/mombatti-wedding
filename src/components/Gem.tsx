interface GemProps {
  className?: string;
  size?: number;
  glint?: boolean;
}

export function Gem({ className = "", size = 18, glint = false }: GemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`inline-block shrink-0 ${glint ? "gem-glint" : ""} ${className}`}
    >
      <polygon
        points="12,2 20,9 12,22 4,9"
        fill="#901B32"
        stroke="#C09A4A"
        strokeWidth="1.4"
      />
      <polygon points="12,2 16,9 12,15 8,9" fill="#C93750" opacity="0.7" />
      <polygon points="12,15 20,9 12,22" fill="#520B1A" opacity="0.55" />
    </svg>
  );
}
