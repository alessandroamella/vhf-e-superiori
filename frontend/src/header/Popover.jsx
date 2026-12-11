import PropTypes from "prop-types";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Small anchored dropdown for the header: a trigger button and a panel under
 * it, right-aligned. Closes on outside click, Escape, or after picking an item
 * (children receive `close`).
 */
const Popover = ({
  trigger,
  triggerClassName,
  label,
  children,
  panelClassName,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const btnRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={ref} className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={panelId}
          className={`popover-in absolute right-0 top-full z-50 mt-2 min-w-44 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 text-gray-900 shadow-lg dark:border-gray-600 dark:bg-gray-800 dark:text-white ${
            panelClassName || ""
          }`}
        >
          {typeof children === "function" ? children(close) : children}
        </div>
      )}
    </div>
  );
};

Popover.propTypes = {
  trigger: PropTypes.node.isRequired,
  triggerClassName: PropTypes.string,
  label: PropTypes.string.isRequired,
  children: PropTypes.oneOfType([PropTypes.node, PropTypes.func]).isRequired,
  panelClassName: PropTypes.string,
};

// base row; pair it with a text colour (links get the site-wide red otherwise)
export const POPOVER_ROW =
  "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-none dark:hover:bg-gray-700 dark:focus-visible:bg-gray-700";

export default Popover;

export const POPOVER_ITEM = `${POPOVER_ROW} text-gray-800 hover:text-gray-900 dark:text-gray-100 dark:hover:text-white`;
