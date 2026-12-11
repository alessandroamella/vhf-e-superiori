import useAnimationStore from "./store";

// pages where people type / work: no decorative animations there
const QUIET_ROUTES =
  /^\/(qsomanager|eventmanager|login|signup|resetpw|profile|social\/new|blog\/(editor|edit)|beacon\/editor|generate-map)(\/|$)/i;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const isTyping = () => {
  const el = typeof document !== "undefined" ? document.activeElement : null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable === true
  );
};

/** Whether a decorative animation may start right now. */
export function canAnimate() {
  if (typeof document === "undefined") return false;
  if (!useAnimationStore.getState().enabled) return false;
  if (document.hidden) return false;
  if (prefersReducedMotion()) return false;
  if (isTyping()) return false;
  if (QUIET_ROUTES.test(window.location.pathname)) return false;
  return true;
}
