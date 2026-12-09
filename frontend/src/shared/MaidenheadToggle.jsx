import L from "leaflet";
import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useMap } from "react-leaflet";
import MaidenheadLayer from "./MaidenheadLayer";

const STORAGE_KEY = "maidenheadGrid";

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

/** Map control that toggles the Maidenhead locator grid overlay (default off). */
const MaidenheadToggle = ({ highlight }) => {
  const { t } = useTranslation();
  const map = useMap();
  const [on, setOn] = useState(readStored);
  const [container, setContainer] = useState(null);

  useEffect(() => {
    const control = L.control({ position: "topright" });
    control.onAdd = () => {
      const div = L.DomUtil.create("div", "leaflet-bar");
      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.disableScrollPropagation(div);
      return div;
    };
    control.addTo(map);
    setContainer(control.getContainer());
    return () => {
      control.remove();
      setContainer(null);
    };
  }, [map]);

  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      {container &&
        createPortal(
          <button
            type="button"
            onClick={toggle}
            aria-pressed={on}
            title={t("maidenheadGrid")}
            style={{
              background: on ? "#dbeafe" : "#fff",
              border: "none",
              cursor: "pointer",
              padding: "4px 8px",
              fontSize: "12px",
              fontWeight: 600,
              color: "#1e293b",
              display: "block",
            }}
          >
            {t("maidenheadGrid")}
          </button>,
          container,
        )}
      {on && <MaidenheadLayer highlight={highlight} />}
    </>
  );
};

MaidenheadToggle.propTypes = {
  highlight: PropTypes.arrayOf(PropTypes.string),
};

export default MaidenheadToggle;
