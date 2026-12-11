import { useEffect, useRef, useState } from "react";
import { canAnimate } from "./canAnimate";
import useAnimationStore from "./store";

/**
 * Runs a decorative animation every `every` ms for `duration` ms.
 * Returns `true` while it should play (toggle a CSS class with it).
 *
 * - `big: true` (default): takes the global slot, so only one big
 *   animation plays at a time; if busy it retries soon.
 * - `priority` (1-10): higher = retries faster when blocked.
 * - `initialDelay`: first run (defaults to `every`).
 * - `jitter`: random +/- fraction of `every` (default 0.15) so loops drift apart.
 * - `paused`: caller-side pause (e.g. user is interacting).
 */
export default function useScheduledAnimation(
  name,
  {
    every,
    duration,
    priority = 5,
    initialDelay,
    jitter = 0.15,
    big = true,
    paused = false,
  },
) {
  const [active, setActive] = useState(false);
  const enabled = useAnimationStore((s) => s.enabled);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (!enabled) return undefined;
    let timer;
    let stopped = false;
    const store = useAnimationStore.getState;
    const retryMs = Math.max(500, 5000 - priority * 450);
    const nextDelay = () => every * (1 + (Math.random() * 2 - 1) * jitter);

    const schedule = (ms) => {
      timer = setTimeout(tick, ms);
    };
    const tick = () => {
      if (stopped) return;
      if (pausedRef.current || !canAnimate()) return schedule(retryMs);
      if (big && !store().acquire(name, duration)) return schedule(retryMs);
      setActive(true);
      timer = setTimeout(() => {
        setActive(false);
        if (big) store().release(name);
        schedule(nextDelay());
      }, duration);
    };
    schedule(initialDelay ?? nextDelay());

    return () => {
      stopped = true;
      clearTimeout(timer);
      setActive(false);
      if (big) store().release(name);
    };
  }, [name, every, duration, priority, initialDelay, jitter, big, enabled]);

  return active;
}
