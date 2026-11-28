import { afterEach, describe, expect, it, vi } from "vitest";
import { wedding } from "../../src/data/wedding";
import { getCountdownParts, subscribeSharedTicker } from "../../src/lib/countdown";
import { parseIstIso } from "../../src/lib/time";

describe("countdown calculations and shared ticker", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("handles 1 second before start and exact start boundaries", () => {
    const targetMs = parseIstIso(wedding.mainDateIso);

    const oneSecBefore = getCountdownParts(wedding.mainDateIso, targetMs - 1000);
    expect(oneSecBefore).toEqual({
      totalMs: 1000,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
      isReached: false,
    });

    const atStart = getCountdownParts(wedding.mainDateIso, targetMs);
    expect(atStart).toEqual({
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isReached: true,
    });

    const afterStart = getCountdownParts(wedding.mainDateIso, targetMs + 60_000);
    expect(afterStart.isReached).toBe(true);
    expect(afterStart.totalMs).toBe(0);
  });

  it("shares a single interval across subscribers and pauses when document is hidden", () => {
    vi.useFakeTimers();

    let hidden = false;
    const listeners = new Map<string, Array<() => void>>();
    const docMock = {
      get hidden() {
        return hidden;
      },
      addEventListener: (event: string, fn: () => void) => {
        const list = listeners.get(event) ?? [];
        list.push(fn);
        listeners.set(event, list);
      },
      removeEventListener: (event: string, fn: () => void) => {
        const list = listeners.get(event) ?? [];
        listeners.set(
          event,
          list.filter((f) => f !== fn),
        );
      },
    };

    const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("document", docMock);

    const a = vi.fn();
    const b = vi.fn();
    const unsubA = subscribeSharedTicker(a);
    const unsubB = subscribeSharedTicker(b);

    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(3000);
    expect(a).toHaveBeenCalledTimes(3);
    expect(b).toHaveBeenCalledTimes(3);

    // Pause when hidden
    hidden = true;
    (listeners.get("visibilitychange") ?? []).forEach((fn) => fn());
    vi.advanceTimersByTime(5000);
    expect(a).toHaveBeenCalledTimes(3);
    expect(b).toHaveBeenCalledTimes(3);

    // Resume and immediately notify when visible again
    hidden = false;
    (listeners.get("visibilitychange") ?? []).forEach((fn) => fn());
    expect(a).toHaveBeenCalledTimes(4);
    expect(b).toHaveBeenCalledTimes(4);

    vi.advanceTimersByTime(1000);
    expect(a).toHaveBeenCalledTimes(5);
    expect(b).toHaveBeenCalledTimes(5);

    unsubA();
    unsubB();
  });
});
