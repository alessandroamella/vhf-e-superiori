import { useEffect } from "react";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import useUserStore from "../stores/userStore";

// every featured action is the same tile: same height, radius and type, only the colour changes
const TILE =
  "flex h-12 md:h-14 w-full min-w-0 items-center justify-center whitespace-nowrap rounded-xl px-3 text-center text-xs md:text-sm font-bold uppercase tracking-wide text-black shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600";

const AirscoutBtn = () => {
  const url = "https://forms.gle/3NctoQ7Sy8ksbBQR7";

  const user = useUserStore((store) => store.user);

  const [search, setSearch] = useSearchParams();

  const isOpenAirscout = search.get("openairscout") === "true";

  useEffect(() => {
    if (isOpenAirscout && user) {
      search.delete("openairscout");
      setSearch(search);
      // For Airscout Button
      ReactGA.event({
        category: "Outbound Link",
        action: "Click",
        label: "Airscout",
      });
      window.open(url, "_blank");
    }
  }, [isOpenAirscout, search, setSearch, user]);

  return (
    <Link
      to={user ? url : `/login?to=/&openairscout=true`}
      target={user ? "_blank" : undefined}
      rel={user ? "noopener noreferrer" : undefined}
      className={`${TILE} bg-[#fe8f44] hover:bg-[#fb7c2b]`}
    >
      AirScout Italia
    </Link>
  );
};

// the four featured tiles; the header puts them in its grid next to the donate tile
const LogoBtns = () => {
  const { t } = useTranslation();

  return (
    <>
      <AirscoutBtn />
      <Link
        to="/antenne-gianni"
        className={`${TILE} bg-[#A0CFE7] hover:bg-[#87b0c4]`}
        title={t("gianni.mainTitle")}
      >
        {t("headerActions.antennas")}
      </Link>
      <Link
        to="/software-ic8tem"
        className={`${TILE} bg-[#A9E2B0] hover:bg-[#8ecf97]`}
        title={t("ic8tem.title")}
      >
        {t("headerActions.software")}
      </Link>
      <Link
        to="/generate-map"
        className={`${TILE} bg-[#FFFE69] hover:bg-[#eceb4f]`}
        title={t("generateMap.generateYourMap")}
      >
        {t("headerActions.map")}
      </Link>
    </>
  );
};

export default LogoBtns;
