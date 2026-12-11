import { Button, Spinner } from "flowbite-react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { FaTimes, FaUserSecret } from "react-icons/fa";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Link, useLocation } from "react-router";
import Flags from "./Flags";
import LogoBtns from "./homepage/LogoBtns";
import { useScheduledAnimation } from "./shared/animations";
import DonateBtn from "./shared/DonateBtn";
import useUserStore from "./stores/userStore";

const LinkButton = ({ to, children, keepCurrent }) => {
  const location = useLocation();
  const isActive = to && location.pathname?.startsWith(to);

  // if keepCurrent is true, add to search params "to=${current location}"
  const searchParams = new URLSearchParams(); // don't use current search params
  if (keepCurrent) {
    searchParams.set("to", location.pathname);
  }

  return (
    <Button
      as={Link}
      to={{ pathname: to, search: searchParams.toString() }}
      color={isActive ? "purple" : "info"}
      className="uppercase w-full h-fit header-btn-shift anim-loop"
    >
      {children}
    </Button>
  );
};

LinkButton.propTypes = {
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
      <header className="bg-lightGray-normal dark:bg-gray-800 dark:text-white py-4 px-2 md:pl-8 md:pr-24">
        <div className="flex flex-col lg:flex-row md:items-center gap-4">
          <div className="w-full min-w-0 flex items-center gap-4">
            <Link to="/" className="[perspective:600px]">
              <LazyLoadImage
                className={`w-20 md:w-36 cursor-pointer hover:scale-105 transition-transform ${
                  logoFlip ? "logo-flip" : ""
                }`}
                src="/logo-min.png"
                alt="Logo"
              />
            </Link>
            <div className="flex md:min-w-[500px] flex-col gap-2">
              <div className="flex items-center gap-">
                <Link
                  to="/"
                  className="hover:scale-105 transition-transform w-fit"
                >
                  <h1
                    className={`font-bold text-xl md:text-3xl block text-red-500 ${
                      isHome ? "underline" : ""
                    } dark:text-white`}
                  >
                    www.vhfesuperiori.eu
                  </h1>
                </Link>
                <div className="hidden md:flex md:ml-4">
                  <Flags />
                </div>
              </div>
              <div className="hidden md:block">
                <LogoBtns />
              </div>
            </div>
          </div>
          <div className="mx-auto lg:ml-auto shrink-0 flex items-center gap-4">
            <DonateBtn source="header" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2 justify-items-center items-center">
          <div className="block md:hidden col-span-2 w-full">
            <LogoBtns />
          </div>
          <LinkButton to="/social">{t("photoVideo")}</LinkButton>
          <LinkButton to="/beacon">{t("beacon")}</LinkButton>
          {user === false ? (
            <Spinner />
          ) : user ? (
            <LinkButton to="/profile">
              {t("profileOf")}{" "}
              <span className="font-semibold ml-1">{user.callsign}</span>
            </LinkButton>
          ) : (
            <LinkButton to="/login" keepCurrent>
              {t("enterWithCallsign")}
            </LinkButton>
          )}
          <LinkButton to="/rankings">{t("scoreboards")}</LinkButton>
        </div>
      </header>
    </>
  );
};

export default Header;
