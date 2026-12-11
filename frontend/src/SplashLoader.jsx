import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Splash from "./Splash";

const SPLASH_KEY = "splashShown";
// ~2s total: logo held ~1.5s, then slides out (once per session)
const MIN_DISPLAY_MS = 1500;
const SLIDE_MS = 500;

const readSplashShown = () => {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    return false;
  }
};

const SplashWrapper = ({ children }) => {
  // Show the splash only once per browser session
  const [skipSplash] = useState(readSplashShown);
  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [ready, setReady] = useState(skipSplash);
  const [translationsLoaded, setTranslationsLoaded] = useState(false);
  const { i18n } = useTranslation();

  // Check if translations are loaded
  useEffect(() => {
    if (i18n.isInitialized) {
      setTranslationsLoaded(true);
    }
  }, [i18n.isInitialized]);

  useEffect(() => {
    if (skipSplash) return;

    // Prevent scrolling during splash
    document.body.style.overflow = "hidden";

    let slideTimer;
    const timer = setTimeout(() => {
      setReady(true); // Start the slide-out animation

      // Wait for the animation to complete before removing the splash
      slideTimer = setTimeout(() => {
        setShowSplash(false);
        document.body.style.overflow = "unset";
        try {
          sessionStorage.setItem(SPLASH_KEY, "1");
        } catch {
          // sessionStorage unavailable, splash will show again next load
        }
      }, SLIDE_MS);
    }, MIN_DISPLAY_MS);

    return () => {
      clearTimeout(timer);
      clearTimeout(slideTimer);
      // Cleanup: ensure scrolling is re-enabled
      document.body.style.overflow = "unset";
    };
  }, [skipSplash]);

  if (skipSplash) {
    return <>{children}</>;
  }

  return (
    <>
      {/* Load children as soon as translations are ready, but keep them hidden until ready */}
      {translationsLoaded && (
        <div
          style={{
            visibility: ready ? "visible" : "hidden",
            position: showSplash ? "fixed" : "static",
            top: showSplash ? "0" : "auto",
            left: showSplash ? "0" : "auto",
            width: showSplash ? "100%" : "auto",
            height: showSplash ? "100vh" : "auto",
            overflow: showSplash ? "hidden" : "auto",
          }}
        >
          {children}
        </div>
      )}
      {/* Show splash overlay on top */}
      {showSplash && <Splash ready={ready} />}
    </>
  );
};

// This is the fallback component for Suspense (shown while translations are loading)
const SplashLoader = () => {
  return <Splash ready={false} />;
};

export default SplashLoader;
export { SplashWrapper };
