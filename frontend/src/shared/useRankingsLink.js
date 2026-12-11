import { addDays, addHours, isAfter, isBefore } from "date-fns";
import { useContext, useMemo } from "react";
import { EventsContext } from "../App";

/**
 * Where "Classifiche" should point: the most recent event's rankings from
 * 2 hours after it starts up to 20 days later, otherwise the rankings index.
 */
const useRankingsLink = () => {
  const { events } = useContext(EventsContext) ?? {};

  return useMemo(() => {
    if (!Array.isArray(events)) return "/rankings";
    const now = new Date();
    const current = events
      .filter((e) => {
        const date = new Date(e.date);
        return (
          isAfter(now, addHours(date, 2)) && isBefore(now, addDays(date, 20))
        );
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    return current ? `/rankings/${current._id}` : "/rankings";
  }, [events]);
};

export default useRankingsLink;
