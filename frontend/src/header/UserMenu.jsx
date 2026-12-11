import axios from "axios";
import { useState } from "react";
import ReactGA from "react-ga4";
import { useTranslation } from "react-i18next";
import {
  FaChevronDown,
  FaSignOutAlt,
  FaUserAlt,
  FaUserCircle,
  FaUserShield,
} from "react-icons/fa";
import { Link, useLocation } from "react-router";
import { getErrorStr } from "../shared";
import useUserStore from "../stores/userStore";
import Popover, { POPOVER_ITEM, POPOVER_ROW } from "./Popover";

const TRIGGER =
  "flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-gray-700 hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 dark:text-gray-100 dark:hover:bg-white/10";

/** Top-right account entry: "Accedi" when logged out, callsign + menu when logged in. */
const UserMenu = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const user = useUserStore((s) => s.user);
  const logoutStore = useUserStore((s) => s.logout);
  // QRZ picture URL that failed to load, to fall back to the icon
  const [brokenPp, setBrokenPp] = useState(null);

  if (user === false) {
    // still checking the login: hold the space, no spinner
    return <div className="h-11 w-11" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <Link
        to={{
          pathname: "/login",
          search: new URLSearchParams({ to: location.pathname }).toString(),
        }}
        className={TRIGGER}
        title={t("enterWithCallsign")}
      >
        <FaUserCircle className="h-7 w-7 text-cyan-700 dark:text-cyan-400" />
        <span className="hidden lg:inline">{t("headerLogin")}</span>
      </Link>
    );
  }

  const logout = async () => {
    try {
      await axios.post("/api/auth/logout");
      ReactGA.event({ category: "Authentication", action: "User Logout" });
      logoutStore();
    } catch (err) {
      window.alert(getErrorStr(err?.response?.data?.err));
    }
  };

  return (
    <Popover
      label={`${t("accountOf")} ${user.callsign}`}
      triggerClassName={TRIGGER}
      trigger={
        <>
          {user.pp && user.pp !== brokenPp ? (
            <img
              src={user.pp}
              alt=""
              className="h-7 w-7 rounded-full object-cover"
              onError={() => setBrokenPp(user.pp)}
            />
          ) : (
            <FaUserCircle className="h-7 w-7 text-cyan-700 dark:text-cyan-400" />
          )}
          <span className="hidden lg:inline">{user.callsign}</span>
          <FaChevronDown
            className="hidden h-2.5 w-2.5 opacity-60 lg:block"
            aria-hidden="true"
          />
        </>
      }
    >
      {(close) => (
        <>
          <div className="border-b border-gray-200 px-4 pb-2 pt-1.5 text-xs text-gray-500 dark:border-gray-600 dark:text-gray-400">
            {t("accountOf")}{" "}
            <strong className="text-gray-900 dark:text-white">
              {user.callsign}
            </strong>
          </div>
          <Link to="/profile" className={POPOVER_ITEM} onClick={close}>
            <FaUserAlt className="opacity-70" />
            {t("myProfile")}
          </Link>
          {user.isAdmin && (
            <Link to="/eventmanager" className={POPOVER_ITEM} onClick={close}>
              <FaUserShield className="opacity-70" />
              {t("adminArea")}
            </Link>
          )}
          <button
            type="button"
            className={`${POPOVER_ROW} text-red-600 dark:text-red-400`}
            onClick={() => {
              close();
              logout();
            }}
          >
            <FaSignOutAlt className="opacity-70" />
            {t("logout")}
          </button>
        </>
      )}
    </Popover>
  );
};

export default UserMenu;
