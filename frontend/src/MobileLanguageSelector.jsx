import PropTypes from "prop-types";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaLanguage } from "react-icons/fa";
import Flag from "react-world-flags";
import useFlagWobble from "./shared/useFlagWobble";

const MobileLanguageSelector = ({ className }) => {
  const { i18n } = useTranslation();

  const languages = [
    { code: "it", name: "Italiano", countryCode: "IT" },
    { code: "es", name: "Español", countryCode: "ES" },
    { code: "fr", name: "Français", countryCode: "FR" },
    { code: "de", name: "Deutsch", countryCode: "DE" },
    { code: "mt", name: "Malti", countryCode: "MT" },
    { code: "en", name: "English", countryCode: "GB" },
  ];

  const wobbleIndex = useFlagWobble("mobile-flags-wobble", languages.length);

  const handleLanguageChange = (languageCode) => {
    i18n.changeLanguage(languageCode);
    ReactGA.event({
      category: "UI Interaction",
      action: "Change Language",
      label: languageCode,
    });
  };

  return (
    <div className={`${className || ""}`}>
      <div className="flex items-center mb-2">
        <FaLanguage size={26} className="text-white mr-2" />
        <span className="text-white text-base font-extrabold uppercase tracking-wide">
          LANGUAGE / LINGUA
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {languages.map((language, i) => (
          <button
            type="button"
            key={language.code}
            onClick={() => handleLanguageChange(language.code)}
            className={`flex w-full min-w-0 items-center gap-1.5 px-2 py-2 rounded-md transition-colors ${
              i18n.language === language.code
                ? "bg-blue-500 text-white"
                : "bg-gray-700 text-gray-200 hover:bg-gray-600"
            }`}
            title={language.name}
          >
            <span className={`block ${wobbleIndex === i ? "flag-wobble" : ""}`}>
              <Flag
                code={language.countryCode}
                className="h-5 w-7 shrink-0 rounded-[2px] object-cover drop-shadow"
                alt={language.name}
              />
            </span>
            <span className="truncate text-sm">{language.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

MobileLanguageSelector.propTypes = {
  className: PropTypes.string,
};

export default MobileLanguageSelector;
