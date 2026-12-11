import { Button } from "flowbite-react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { FaTimes, FaUserSecret } from "react-icons/fa";
import { Link, useLocation } from "react-router";
import Flags from "./Flags";
import LogoBtns from "./homepage/LogoBtns";
import { useScheduledAnimation } from "./shared/animations";
import DonateBtn from "./shared/DonateBtn";
import useUserStore from "./stores/userStore";

const NavLink = ({ to, children, keepCurrent }) => {
  const location = useLocation();
  const isActive = to && location.pathname?.startsWith(to);

  // if keepCurrent is true, add to search params "to=${current location}"
  const searchParams = new URLSearchParams(); // don't use current search params
  if (keepCurrent) {
    searchParams.set("to", location.pathname);
  }

  return (
    <Link
      to={{ pathname: to, search: searchParams.toString() }}
      aria-current={isActive ? "page" : undefined}
      className={`header-btn-shift anim-loop flex h-12 items-center justify-center px-3 text-center text-sm uppercase leading-tight tracking-wide text-white transition-colors focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white ${
        isActive
          ? "bg-cyan-900 shadow-[inset_0_-4px_0_#fffe69]"
          : "bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-700 dark:hover:bg-cyan-800"
      }`}
    >
      {children}
    </Link>
  );
};

NavLink.propTypes = {
  to: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  keepCurrent: PropTypes.bool,
};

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
      <header className="bg-lightGray-normal px-3 pt-4 pb-4 dark:bg-gray-800 dark:text-white md:px-8">
        <div className="flex gap-3 md:gap-6">
          <Link to="/" className="shrink-0 self-start [perspective:600px]">
            <img
              className={`w-12 md:w-28 xl:w-32 cursor-pointer transition-transform hover:scale-105 ${
                logoFlip ? "logo-flip" : ""
              }`}
              src="/logo-min.png"
              alt="VHF e Superiori"
              width="128"
              height="128"
            />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4">
            {/* row 1: site name + languages; right padding leaves room for the fixed MENU button */}
            <div className="flex min-h-12 items-center justify-between gap-6 pr-[7.25rem] md:min-h-0 md:items-end md:pr-40">
              <Link to="/" className="min-w-0">
                <h1
                  className={`text-base font-extrabold tracking-tight text-red-500 dark:text-white md:text-3xl xl:text-4xl ${
                    isHome
                      ? "underline decoration-2 underline-offset-4 md:decoration-[3px] md:underline-offset-[6px]"
                      : "hover:underline"
                  }`}
                >
                  www.vhfesuperiori.eu
                </h1>
              </Link>
              <div className="hidden lg:block">
                <Flags />
              </div>
            </div>
            {/* row 2: featured actions + donate */}
            <div className="hidden md:flex gap-2">
              <div className="min-w-0 flex-1">
                <LogoBtns />
              </div>
              <div className="flex w-48 shrink-0 xl:w-52">
                <DonateBtn source="header" />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-2 md:hidden">
          <LogoBtns />
          <div className="flex h-12">
            <DonateBtn source="header" />
          </div>
        </div>
        {/* tablet: no room next to the name, languages get their own row */}
        <div className="mt-4 hidden justify-center md:flex lg:hidden">
          <Flags />
        </div>
        {/* row 3: main navigation as one segmented bar */}
        <nav className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-cyan-900 font-bold shadow-sm md:mt-4 lg:grid-cols-4">
          <NavLink to="/social">{t("photoVideo")}</NavLink>
          <NavLink to="/beacon">{t("beacon")}</NavLink>
          {user === false ? (
            // still checking the login: keep the segment, fill it when we know
            <div
              className="h-12 bg-cyan-600 dark:bg-cyan-700"
              aria-hidden="true"
            />
          ) : user ? (
            <NavLink to="/profile">
              {t("profileOf")}&nbsp;
              <span className="normal-case">{user.callsign}</span>
            </NavLink>
          ) : (
            <NavLink to="/login" keepCurrent>
              {t("enterWithCallsign")}
            </NavLink>
          )}
          <NavLink to="/rankings">{t("scoreboards")}</NavLink>
        </nav>
      </header>
    </>
  );
};

export default Header;
