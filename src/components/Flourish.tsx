import flourishSrc from "../assets/ornaments/flourish-divider.webp";

interface FlourishProps {
  className?: string;
}

export function Flourish({ className = "" }: FlourishProps) {
  return (
    <div className={`flex justify-center py-2 ${className}`} aria-hidden="true">
      <img
        src={flourishSrc}
        alt=""
        width={480}
        height={58}
        decoding="async"
        className="h-auto w-56 max-w-full opacity-90 sm:w-72"
      />
    </div>
  );
}
