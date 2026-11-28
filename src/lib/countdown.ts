import { useEffect, useState } from "react";
import { parseIstIso } from "./time";

export interface CountdownParts {
  readonly totalMs: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly isReached: boolean;
}

export function getCountdownParts(targetIso: string, nowMs = Date.now()): CountdownParts {
  const targetMs = parseIstIso(targetIso);
  const diff = targetMs - nowMs;

  if (diff <= 0) {
    return {
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isReached: true,
    };
  }

  const totalSeconds = Math.ceil(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    isReached: false,
  };
}

type Listener = (nowMs: number) => void;

const listeners = new Set<Listener>();
let timerId: number | null = null;
let visibilityBound = false;

function notifyAll() {
  const now = Date.now();
  for (const listener of listeners) {
    listener(now);
  }
}

function startTimerIfVisible() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  if (document.hidden || timerId !== null || listeners.size === 0) {
    return;
  }
  timerId = window.setInterval(notifyAll, 1000);
}

function stopTimer() {
  if (typeof window !== "undefined" && timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function handleVisibilityChange() {
  if (typeof document === "undefined") return;
  if (document.hidden) {
    stopTimer();
  } else {
    notifyAll();
    startTimerIfVisible();
  }
}

export function subscribeSharedTicker(listener: Listener): () => void {
  listeners.add(listener);

  if (typeof document !== "undefined" && !visibilityBound) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    visibilityBound = true;
  }

  startTimerIfVisible();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopTimer();
      if (typeof document !== "undefined" && visibilityBound) {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        visibilityBound = false;
      }
    }
  };
}

export function useSharedNow(): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    return subscribeSharedTicker(setNowMs);
  }, []);

  return nowMs;
}
