import { useEffect, useState } from "react";
import { wedding } from "../data/wedding";
import { fetchStats, type StatsResponse } from "./api";

export interface StatsState {
  readonly stats: StatsResponse;
  readonly loading: boolean;
  readonly error: boolean;
}

const DEFAULT_STATS: StatsResponse = {
  ok: true,
  serverNow: "",
  config: {
    banner: "",
    rsvpOpen: true,
    publicCounters: wedding.defaults.publicCounters,
    wishesWallEnabled: wedding.defaults.wishesWallEnabled,
  },
  counters: null,
  wall: [],
};

const BASE_POLL_MS = 60_000;
const MAX_BACKOFF_MS = 240_000;

export function useWeddingStats(boardInView: boolean): StatsState & { refresh: () => void } {
  const [stats, setStats] = useState<StatsResponse>(DEFAULT_STATS);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  // Initial fetch on mount + manual refresh trigger
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchStats()
      .then((res) => {
        if (cancelled) return;
        setStats(res);
        setError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshNonce]);

  // Near-live polling (60s + jitter + exponential backoff) ONLY while board is visible and tab active
  useEffect(() => {
    if (!boardInView || typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    let delayMs = BASE_POLL_MS + Math.floor(Math.random() * 5000);

    const scheduleNext = () => {
      if (cancelled || document.hidden) return;
      timerId = window.setTimeout(runPoll, delayMs);
    };

    const runPoll = () => {
      if (cancelled || document.hidden) return;
      fetchStats()
        .then((res) => {
          if (cancelled) return;
          setStats(res);
          setError(false);
          delayMs = BASE_POLL_MS;
        })
        .catch(() => {
          if (cancelled) return;
          delayMs = Math.min(MAX_BACKOFF_MS, delayMs * 2);
        })
        .finally(() => {
          scheduleNext();
        });
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (timerId !== null) {
          window.clearTimeout(timerId);
          timerId = null;
        }
      } else {
        scheduleNext();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    scheduleNext();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [boardInView]);

  return {
    stats,
    loading,
    error,
    refresh: () => setRefreshNonce((n) => n + 1),
  };
}
