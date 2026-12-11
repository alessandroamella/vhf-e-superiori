import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaCheck, FaChevronDown } from "react-icons/fa";
import Flag from "react-world-flags";
import { LANGUAGES } from "../Flags";
import Popover, { POPOVER_ITEM } from "./Popover";

const LanguageMenu = () => {
  const { i18n, t } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || "it").slice(0, 2);
  const current = LANGUAGES.find(([, , code]) => code === lang) ?? LANGUAGES[0];

  const change = (code) => {
    i18n.changeLanguage(code);
    ReactGA.event({
      category: "UI Interaction",
      action: "Change Language",
      label: code,
    });
  };

  return (
    <Popover
      label={`${t("language")}: ${current[1]}`}
      triggerClassName="flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-gray-700 hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 dark:text-gray-100 dark:hover:bg-white/10"
      trigger={
        <>
          <Flag
            code={current[0]}
            className="h-5 w-7 rounded-[2px] object-cover ring-1 ring-black/10"
            alt=""
          />
          <span>{current[2].toUpperCase()}</span>
          <FaChevronDown
            className="h-2.5 w-2.5 opacity-60"
            aria-hidden="true"
          />
        </>
      }
    >
      {(close) =>
        LANGUAGES.map(([country, name, code]) => (
          <button
            key={code}
            type="button"
            lang={code}
            className={POPOVER_ITEM}
            aria-current={code === current[2] ? "true" : undefined}
            onClick={() => {
              change(code);
              close();
            }}
          >
            <Flag
              code={country}
              className="h-5 w-7 rounded-[2px] object-cover ring-1 ring-black/10"
              alt=""
            />
            <span className="flex-1">{name}</span>
            {code === current[2] && (
              <FaCheck className="h-3 w-3 text-cyan-600" aria-hidden="true" />
            )}
          </button>
        ))
      }
    </Popover>
  );
};

export default LanguageMenu;
