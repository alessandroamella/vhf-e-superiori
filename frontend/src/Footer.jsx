import { Spinner } from "flowbite-react";
import { useContext } from "react";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { FaCircle } from "react-icons/fa";
import { Link } from "react-router";
import { ViewsContext } from "./App";

const Footer = () => {
  const { views } = useContext(ViewsContext);
  const { t, i18n } = useTranslation();
  const isItalian = (i18n.resolvedLanguage || i18n.language || "it").startsWith(
    "it",
  );

  return (
    <footer
      id="site-footer"
      className="bg-lightGray-normal dark:bg-gray-700 dark:text-white p-4 flex items-center flex-col md:flex-row justify-center"
    >
      <span className="text-center">
        {t("websiteBy")}{" "}
        <a
          href={
            isItalian ? "https://www.amella.it/it" : "https://www.amella.it"
          }
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            // For Website Link
            ReactGA.event({
              category: "Outbound Link",
              action: "Click",
              label: "Alessandro Amella Website",
            });
          }}
          className="underline decoration-dotted text-center hover:text-black hover:dark:text-white transition-colors"
        >
          IU4QSG
        </a>
      </span>

      <FaCircle className="hidden md:block scale-[.25] text-gray-700 dark:text-gray-300 mx-2" />

      <span className="text-center">
        <Link
          to="/document/tos"
          className="underline decoration-dotted text-center hover:text-black hover:dark:text-white transition-colors"
        >
          {t("termsAndConditions")}
        </Link>
      </span>

      <FaCircle className="hidden md:block scale-[.25] text-gray-700 dark:text-gray-300 mx-2" />

      <span className="text-center">
        <Link
          to="/document/privacy"
          className="underline decoration-dotted text-center hover:text-black hover:dark:text-white transition-colors"
        >
          {t("privacyPolicy")}
        </Link>
      </span>

      <FaCircle className="hidden md:block scale-[.25] text-gray-700 dark:text-gray-300 mx-2" />

      <span className="text-center">
        <Link
          to="/vetrina"
          className="underline decoration-dotted text-center hover:text-black hover:dark:text-white transition-colors"
        >
          {t("vetrina.footerLink")}
        </Link>
      </span>

      <FaCircle className="hidden md:block scale-[.25] text-gray-700 dark:text-gray-300 mx-2" />

      <span className="text-center">
        {t("accessCounter")}:{" "}
        {views ? (
          <strong>{views}</strong>
        ) : views === false ? (
          <Spinner />
        ) : (
          <span>{t("loadingError")}💀💀</span>
        )}
      </span>
      {/* <FaCircle className="hidden md:block scale-[.25] text-gray-700 mx-2" />
        <span className="text-center">
          Aperto per commissioni{" "}
          <a
            href="mailto:info@bitrey.it"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted text-center hover:text-black transition-colors"
          >
            info@bitrey.it
          </a>
        </span> */}
    </footer>
  );
};

export default Footer;
