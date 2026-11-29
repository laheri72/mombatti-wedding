import { useEffect, useRef, useState } from "react";

interface SceneCardLayerProps {
  imageSrc: string;
}

/**
 * Full-bleed card background layer (`background-size: cover`, `top center`)
 * that defers loading below-the-fold card artwork until near the viewport.
 */
export function SceneCardLayer({ imageSrc }: SceneCardLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setLoaded(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLoaded(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="scene-feather-edge pointer-events-none absolute inset-0 z-0"
      style={{
        backgroundImage: loaded ? `url(${imageSrc})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "top center",
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}
