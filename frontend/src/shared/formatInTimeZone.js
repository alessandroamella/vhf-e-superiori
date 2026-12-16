import { it } from "date-fns/locale";
import { format, toZonedTime } from "date-fns-tz";

export const formatInTimeZone = (date, tz, fmt, options = {}) => {
  return format(toZonedTime(date, tz), fmt, {
    timeZone: tz,
    locale: it,
    ...options,
  });
};
