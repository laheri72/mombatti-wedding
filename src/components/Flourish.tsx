import flourishSrc from "../assets/card/web/ornaments/flourish-gold.webp";

interface FlourishProps {
  className?: string;
}

export function Flourish({ className = "" }: FlourishProps) {
  return (
    <div className={`flex justify-center py-2 ${className}`} aria-hidden="true">
      <img
        src={flourishSrc}
        alt=""
        width={989}
        height={120}
        loading="lazy"
        decoding="async"
        className="h-auto w-60 max-w-full opacity-95 sm:w-80"
      />
    </div>
  );
}
