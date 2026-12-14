import PropTypes from "prop-types";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaHeart } from "react-icons/fa";
import { Link } from "react-router";

const DonateBtn = ({ source, className = "" }) => {
  const { t } = useTranslation();
  const isHeader = source === "header";
  return (
    <Link
      to="/donazioni"
      onClick={() =>
        ReactGA.event({ category: "Donation", action: "Click", label: source })
      }
      className={
        isHeader
          ? `${className} anim-loop donate-glow flex h-12 w-full min-w-0 items-center md:h-14 justify-center gap-2.5 rounded-xl bg-red-600 px-4 text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300`
          : "inline-flex max-w-full items-center gap-2 rounded-full bg-yellow-400 px-5 py-2 font-extrabold uppercase text-gray-900 shadow-md transition-colors hover:bg-yellow-300 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-yellow-200"
      }
      title={t("donateTooltip")}
    >
      {isHeader ? (
        // Both labels share one grid cell: size = the larger one, no layout shift.
        // The heart sits inside each label so it stays next to the text.
        <span className="grid place-items-center text-center text-xs font-extrabold uppercase leading-tight tracking-wide md:text-sm">
          <span className="donate-label-a col-start-1 row-start-1 flex items-center gap-2">
            <FaHeart className="shrink-0 md:text-lg" />
            {t("donateNow")}
          </span>
          <span
            className="donate-label-b col-start-1 row-start-1 flex items-center gap-2"
            aria-hidden="true"
          >
            <FaHeart className="shrink-0 md:text-lg" />
            {t("donateHelpCosts")}
          </span>
        </span>
      ) : (
        <>
          <FaHeart className="shrink-0 text-red-600" />
          {t("donate")}
        </>
      )}
    </Link>
  );
};

DonateBtn.propTypes = {
  source: PropTypes.string,
  className: PropTypes.string,
};

export default DonateBtn;
