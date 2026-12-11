import {
  addDays,
  addHours,
  differenceInDays,
  isAfter,
  isBefore,
} from "date-fns";
import { Button } from "flowbite-react";
import { useContext, useEffect, useMemo } from "react";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { EventsContext } from "../App";
import useUserStore from "../stores/userStore";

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
    <Button
      as={user ? "a" : Link}
      to={user ? url : `/login?to=/&openairscout=true`}
      href={user ? url : `/login?to=/&openairscout=true`}
      target={user ? "_blank" : undefined}
      rel={user ? "noopener noreferrer" : undefined}
      className="w-full m-0 p-0 md:p-2 bg-[#fe8f44] hover:bg-[#fb7c2b] dark:bg-[#fe8f44] dark:hover:bg-[#fb7c2b] text-black font-bold uppercase"
    >
      <div className="hidden md:flex flex-col items-center justify-center leading-tight">
        <span className="tracking-wide">AirScout</span>
        <span className="tracking-widest">Italia</span>
      </div>
      <div className="flex md:hidden flex-col items-center justify-center leading-tight">
        <span className="tracking-wide">AirScout Italia</span>
      </div>
    </Button>
  );
};

const LogoBtns = () => {
  const { t } = useTranslation();
  const { events } = useContext(EventsContext) ?? {};

  // show rankings from 2 hours after event start up to 20 days later
  const rankingsEvent = useMemo(() => {
    if (!Array.isArray(events)) return null;
    const now = new Date();
    const _events = events
      .filter((e) => isBefore(e.date, new Date("2040-01-01")))
      .filter((e) => {
        const eventDate = new Date(e.date);
        return (
          isAfter(now, addHours(eventDate, 2)) &&
          isBefore(now, addDays(eventDate, 20))
        );
      });
    _events.sort(
      (a, b) =>
        differenceInDays(now, new Date(b.date)) -
        differenceInDays(now, new Date(a.date)),
    );
    return _events[_events.length - 1] ?? null;
  }, [events]);

  return (
    <div className="flex flex-wrap gap-2 md:gap-4 md:justify-start">
      <AirscoutBtn />

      <Button
        as={Link}
        to="/antenne-gianni"
        className="w-full bg-[#A0CFE7] m-0 p-0 hover:bg-[##87b0c4] dark:bg-[#6b8c9c] dark:hover:bg-[#536c78] text-black dark:text-white font-bold uppercase"
      >
        <div className="flex flex-col items-center justify-center leading-tight">
          <span className="tracking-wide">{t("gianni.mainTitle")}</span>
        </div>
      </Button>

      {/* map + rankings side by side, always visible at the top */}
      <div className="grid grid-cols-2 gap-2 w-full">
        {/* giallo con testo nero (bianco in dark) */}
        <Link
          to="/generate-map"
          className="w-full uppercase bg-[#FFFE69] text-black font-bold px-2 md:px-4 py-2 rounded-lg hover:bg-[#dedd52] transition-colors h-full text-center flex items-center justify-center text-sm md:text-base"
        >
          {t("generateMap.generateYourMap")}
        </Link>
        <Link
          to={rankingsEvent ? `/rankings/${rankingsEvent._id}` : "/rankings"}
          className="w-full uppercase bg-[#FFFE69] text-black font-bold px-2 md:px-4 py-2 rounded-lg hover:bg-[#dedd52] transition-colors h-full text-center flex items-center justify-center text-sm md:text-base"
        >
          🏆 {t("visualizeScoreboard")}
        </Link>
      </div>
    </div>
  );
};

export default LogoBtns;
