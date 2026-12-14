import { Button } from "flowbite-react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import {
  FaBroadcastTower,
  FaCamera,
  FaTimes,
  FaTrophy,
  FaUserSecret,
} from "react-icons/fa";
import { Link, useLocation } from "react-router";
import LanguageMenu from "./header/LanguageMenu";
import UserMenu from "./header/UserMenu";
import LogoBtns from "./homepage/LogoBtns";
import { useScheduledAnimation } from "./shared/animations";
import DonateBtn from "./shared/DonateBtn";
import useRankingsLink from "./shared/useRankingsLink";
import useUserStore from "./stores/userStore";

// xl+: plain text links next to the site name; below xl: segments of the bar under the tiles
const NavLink = ({ to, match, icon: Icon, children, variant }) => {
  const location = useLocation();
  const isActive = location.pathname?.startsWith(match || to);

  if (variant === "inline") {
    return (
      <Link
        to={to}
        aria-current={isActive ? "page" : undefined}
        className={`flex h-11 items-center gap-2 whitespace-nowrap border-b-[3px] px-1 text-lg font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 ${
          isActive
            ? "border-cyan-600 text-cyan-800 dark:text-cyan-300"
            : "border-transparent text-gray-700 hover:border-gray-300 hover:text-cyan-800 dark:text-gray-200 dark:hover:text-cyan-300"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
        {children}
      </Link>
    );
  }

  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      className={`header-btn-shift anim-loop flex h-12 items-center justify-center gap-2 px-2 text-center text-sm font-bold uppercase leading-tight tracking-wide text-white transition-colors focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white ${
        isActive
          ? "bg-cyan-900 shadow-[inset_0_-4px_0_#fffe69]"
          : "bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-700 dark:hover:bg-cyan-800"
      }`}
    >
      <Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
};

NavLink.propTypes = {
  to: PropTypes.string.isRequired,
  match: PropTypes.string,
  icon: PropTypes.elementType.isRequired,
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(["inline", "bar"]),
};

const NavItems = ({ variant }) => {
  const { t } = useTranslation();
  const rankingsLink = useRankingsLink();
  return (
    <>
      <NavLink to="/social" icon={FaCamera} variant={variant}>
        {t("photoVideo")}
      </NavLink>
      <NavLink to="/beacon" icon={FaBroadcastTower} variant={variant}>
        {t("beacon")}
      </NavLink>
      <NavLink
        to={rankingsLink}
        match="/rankings"
        icon={FaTrophy}
        variant={variant}
      >
        {t("scoreboards")}
      </NavLink>
    </>
  );
};

NavItems.propTypes = { variant: PropTypes.oneOf(["inline", "bar"]) };

const Header = () => {
  const user = useUserStore((store) => store.user);
  const impersonatedUserId = useUserStore((store) => store.impersonatedUserId);
  const stopImpersonation = useUserStore((store) => store.stopImpersonation);
  const location = useLocation();
  const isHome = location.pathname === "/";
  // homepage only: logo spins on its Y axis every ~20s
  const logoFlip = useScheduledAnimation("logoFlip", {
    every: 20000,
    duration: 1100,
    priority: 6,
    paused: !isHome,
  });

  const { t } = useTranslation();

  const handleStopImpersonation = () => {
    stopImpersonation();
    window.location.href = "/eventmanager"; // Torna all'admin
  };

  return (
    <>
      {impersonatedUserId && (
        <div className="w-full bg-red-600 text-white text-center py-2 px-4 flex justify-between items-center font-bold animate-pulse">
          <div className="flex items-center gap-2 mx-auto">
            <FaUserSecret size={20} />
            <span>
              MODALITÀ IMPERSONATION ATTIVA: Stai agendo come {user?.callsign}
            </span>
          </div>
          <Button
            size="xs"
            color="light"
            onClick={handleStopImpersonation}
            className="whitespace-nowrap"
          >
            <FaTimes className="mr-1" /> Esci
          </Button>
        </div>
      )}
      <header className="bg-lightGray-normal px-3 pt-4 pb-4 dark:bg-gray-800 dark:text-white md:px-6 md:pt-5">
        <div className="flex gap-3 md:gap-5">
          <Link to="/" className="shrink-0 self-start [perspective:600px]">
            <img
              className={`w-11 md:w-[7.25rem] cursor-pointer transition-transform hover:scale-105 ${
                logoFlip ? "logo-flip" : ""
              }`}
              src="/logo-min.png"
              alt="VHF e Superiori"
              width="128"
              height="128"
            />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4">
            {/* row 1: name, nav (xl+), language, account; right padding = room for the fixed MENU button */}
            <div className="flex h-11 items-center gap-2 pr-[6.25rem] md:gap-4 md:pr-[6.75rem]">
              <Link to="/" className="min-w-0 shrink">
                <h1
                  className={`truncate text-base font-extrabold tracking-tight text-red-500 dark:text-white md:text-2xl lg:text-3xl 2xl:text-4xl ${
                    isHome
                      ? "underline decoration-2 underline-offset-4 md:decoration-[3px] md:underline-offset-[6px]"
                      : "hover:underline"
                  }`}
                >
                  {/* phones: drop the "www." so the name fits next to the account icon */}
                  <span className="hidden sm:inline">www.</span>
                  vhfesuperiori.eu
                </h1>
              </Link>
              <nav
                className="ml-auto hidden items-center gap-6 xl:flex"
                aria-label={t("mainNav")}
              >
                <NavItems variant="inline" />
              </nav>
              <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-2">
                <div className="hidden md:block">
                  <LanguageMenu />
                </div>
                <UserMenu />
              </div>
            </div>
            {/* row 2 (md+): featured tiles + donate, all the same height */}
            <div className="hidden grid-cols-4 gap-2 md:grid lg:grid-cols-5">
              <LogoBtns />
              <DonateBtn source="header" className="col-span-4 lg:col-span-1" />
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 md:hidden">
          <LogoBtns />
          <DonateBtn source="header" className="col-span-2" />
        </div>
        {/* below xl the nav sits in its own segmented bar */}
        <nav
          className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-cyan-900 shadow-sm md:mt-4 xl:hidden"
          aria-label={t("mainNav")}
        >
          <NavItems variant="bar" />
        </nav>
      </header>
    </>
  );
};

export default Header;
