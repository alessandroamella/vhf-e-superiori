import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import Flag from "react-world-flags";
import useFlagWobble from "./shared/useFlagWobble";

export const LANGUAGES = [
  ["IT", "Italiano", "it"],
  ["ES", "Español", "es"],
  ["FR", "Français", "fr"],
  ["DE", "Deutsch", "de"],
  ["MT", "Malti", "mt"],
  ["GB", "English", "en"],
];

const Flags = () => {
  const { i18n } = useTranslation(); // Usa il contesto i18n per accedere alla funzione di cambio lingua

  // Funzione per gestire il cambio di lingua
  const handleLanguageChange = (languageCode) => {
    i18n.changeLanguage(languageCode); // Cambia la lingua in base al codice della lingua selezionata
    ReactGA.event({
      category: "UI Interaction",
      action: "Change Language",
      label: languageCode,
    });
  };

  const wobbleIndex = useFlagWobble("flags-wobble", LANGUAGES.length);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-300">
        LANGUAGE / LINGUA
      </span>
      <div className="flex gap-2">
        {LANGUAGES.map(([countryCode, countryName, languageCode], i) => (
          <button
            type="button"
            key={countryCode}
            className="cursor-pointer rounded-[3px] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
            onClick={() => handleLanguageChange(languageCode)}
            title={countryName}
          >
            <span className={`block ${wobbleIndex === i ? "flag-wobble" : ""}`}>
              <Flag
                code={countryCode}
                className="h-[30px] w-10 rounded-[3px] object-cover shadow-sm ring-1 ring-black/10"
                alt={countryName}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Flags;
