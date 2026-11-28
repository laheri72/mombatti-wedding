export type MotionTier = "static" | "lite" | "full";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithHints extends Navigator {
  connection?: NetworkInformationLike;
  deviceMemory?: number;
}

export function detectMotionTier(): MotionTier {
  if (typeof window === "undefined") {
    return "static";
  }

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return "static";
  }

  const nav = window.navigator as NavigatorWithHints;
  const conn = nav.connection;
  if (conn?.saveData) {
    return "lite";
  }

  const effective = conn?.effectiveType?.toLowerCase();
  if (effective === "slow-2g" || effective === "2g") {
    return "lite";
  }

  // Only treat hardware hints as constrained when both low memory and low core count are reported.
  if (
    typeof nav.deviceMemory === "number" &&
    nav.deviceMemory <= 2 &&
    typeof nav.hardwareConcurrency === "number" &&
    nav.hardwareConcurrency <= 2
  ) {
    return "lite";
  }

  return "full";
}

export function subscribeMotionTier(onChange: (tier: MotionTier) => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const handler = () => onChange(detectMotionTier());
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
