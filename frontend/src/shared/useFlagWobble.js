import { useEffect, useState } from "react";
import useScheduledAnimation from "./animations/useScheduledAnimation";

/**
 * Every ~15s picks a random flag (0..count-1) and returns its index
 * while it should wobble, otherwise -1.
 */
export default function useFlagWobble(name, count) {
  const active = useScheduledAnimation(name, {
    every: 15000,
    duration: 1400,
    big: false,
    priority: 2,
  });
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (active) setIndex(Math.floor(Math.random() * count));
  }, [active, count]);
  return active ? index : -1;
}
