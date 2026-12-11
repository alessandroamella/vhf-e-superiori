import {
  addDays,
  addHours,
  differenceInDays,
  isAfter,
  isBefore,
} from "date-fns";
import { useContext, useEffect, useMemo } from "react";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { EventsContext } from "../App";
import useUserStore from "../stores/userStore";

// every featured action is the same tile: same height, radius and type, only the colour changes
const TILE =
  "flex h-12 md:h-14 w-full xl:w-auto min-w-0 items-center justify-center whitespace-nowrap rounded-xl px-3 text-center text-xs md:text-sm font-bold uppercase tracking-wide text-black shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600";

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
      className={`${TILE} bg-[#fe8f44] xl:flex-1 hover:bg-[#fb7c2b]`}
    >
      AirScout Italia
    </Link>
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
    // one line each, never wrapping; on wide screens the rankings tile is a
    // compact one (the full rankings link is also in the nav bar below)
    <div className="grid grid-cols-2 gap-2 xl:flex">
      <AirscoutBtn />
      <Link
        to="/antenne-gianni"
        className={`${TILE} bg-[#A0CFE7] hover:bg-[#87b0c4] xl:flex-1`}
        title={t("gianni.mainTitle")}
      >
        {t("headerActions.antennas")}
      </Link>
      <Link
        to="/generate-map"
        className={`${TILE} bg-[#FFFE69] hover:bg-[#eceb4f] xl:flex-1`}
        title={t("generateMap.generateYourMap")}
      >
        {t("headerActions.map")}
      </Link>
      <Link
        to={rankingsEvent ? `/rankings/${rankingsEvent._id}` : "/rankings"}
        className={`${TILE} gap-1.5 bg-[#FFFE69] hover:bg-[#eceb4f] xl:flex-none xl:px-5`}
        title={t("visualizeScoreboard")}
      >
        <span aria-hidden="true">🏆</span>
        <span>{t("headerActions.rankings")}</span>
      </Link>
    </div>
  );
};

export default LogoBtns;
