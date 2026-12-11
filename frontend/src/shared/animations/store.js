import { create } from "zustand";
import { persist } from "zustand/middleware";

const applyNoAnim = (enabled) => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("no-anim", !enabled);
};

/**
 * Decorative animations orchestrator.
 * - `enabled`: user preference ("Disattiva animazioni" in the menu), persisted.
 *   When off, `html.no-anim` is set and CSS loops (`.anim-loop`) stop.
 * - `current` / `busyUntil`: the one "big" scheduled animation running now
 *   (wheel zoom, first-RFM zoom, logo flip...), so they never overlap.
 */
const useAnimationStore = create(
  persist(
    (set, get) => ({
      enabled: true,
      current: null,
      busyUntil: 0,
      setEnabled: (enabled) => {
        set({ enabled });
        applyNoAnim(enabled);
      },
      toggle: () => get().setEnabled(!get().enabled),
      /** Try to take the big-animation slot; true if granted. */
      acquire: (name, durationMs) => {
        const now = Date.now();
        if (get().busyUntil > now) return false;
        set({ current: name, busyUntil: now + durationMs });
        return true;
      },
      release: (name) => {
        if (get().current === name) set({ current: null, busyUntil: 0 });
      },
    }),
    {
      name: "vhf-animations",
      partialize: (s) => ({ enabled: s.enabled }),
      onRehydrateStorage: () => (state) => applyNoAnim(state?.enabled ?? true),
    },
  ),
);

export default useAnimationStore;
