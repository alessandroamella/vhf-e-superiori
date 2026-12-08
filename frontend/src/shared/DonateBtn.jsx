import PropTypes from "prop-types";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaHeart } from "react-icons/fa";
import { Link } from "react-router";

const DonateBtn = ({ source }) => {
  const { t } = useTranslation();
  return (
    <Link
      to="/donazioni"
      onClick={() =>
        ReactGA.event({ category: "Donation", action: "Click", label: source })
      }
      className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-5 py-2 font-bold uppercase text-gray-900 shadow-md transition hover:scale-105 hover:bg-yellow-300 focus:outline-none focus:ring-4 focus:ring-yellow-200"
      title={t("donateTooltip")}
    >
      <FaHeart className="text-red-600" />
      {t("donate")}
    </Link>
  );
};

DonateBtn.propTypes = {
  source: PropTypes.string,
};

export default DonateBtn;
