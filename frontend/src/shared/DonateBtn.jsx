import PropTypes from "prop-types";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaHeart } from "react-icons/fa";
import { Link } from "react-router";

const DonateBtn = ({ source }) => {
  const { t } = useTranslation();
  const isHeader = source === "header";
  return (
    <Link
      to="/donazioni"
      onClick={() =>
        ReactGA.event({ category: "Donation", action: "Click", label: source })
      }
      className={`inline-flex max-w-full items-center gap-2 rounded-full bg-yellow-400 px-5 py-2 font-extrabold uppercase text-gray-900 shadow-md transition-colors hover:bg-yellow-300 focus:outline-none focus:ring-4 focus:ring-yellow-200 ${
        isHeader ? "anim-loop donate-glow" : "hover:scale-105"
      }`}
      title={t("donateTooltip")}
    >
      <FaHeart className="shrink-0 text-red-600" />
      {isHeader ? (
        // Both labels share one grid cell: width/height = the larger one, no layout shift.
        <span className="grid text-center text-sm sm:text-base">
          <span className="donate-label-a col-start-1 row-start-1">
            {t("donateNow")}
          </span>
          <span
            className="donate-label-b col-start-1 row-start-1"
            aria-hidden="true"
          >
            {t("donateHelpCosts")}
          </span>
        </span>
      ) : (
        t("donate")
      )}
    </Link>
  );
};

DonateBtn.propTypes = {
  source: PropTypes.string,
};

export default DonateBtn;
