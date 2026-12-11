import "swiper/css";
import "swiper/css/effect-coverflow";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import { Autoplay, EffectCoverflow, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useScheduledAnimation } from "../shared/animations";

const IDLE_RESUME_MS = 20_000; // resume autoplay/zoom after this much idle time
const AUTOPLAY_DELAY_MS = 3500;
const SPOTLIGHT_EVERY_MS = 30_000;
const SPOTLIGHT_MS = 7000;

/**
 * Homepage event posters: coverflow carousel with big arrows, swipe,
 * keyboard, slow autoplay and a periodic "spotlight" on a random poster.
 * Any user interaction pauses everything for IDLE_RESUME_MS.
 * Clicking a poster opens it full screen.
 */
const PosterWheel = ({ posters }) => {
  const { t } = useTranslation();
  const swiperRef = useRef(null);
  const idleTimer = useRef(null);
  const [interacting, setInteracting] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [spotlightIndex, setSpotlightIndex] = useState(null);

  const paused = interacting || !!lightbox;
  const spotlight = useScheduledAnimation("posterSpotlight", {
    every: SPOTLIGHT_EVERY_MS,
    duration: SPOTLIGHT_MS,
    priority: 8,
    jitter: 0.05,
    paused,
  });

  const userInteracted = useCallback(() => {
    setInteracting(true);
    swiperRef.current?.autoplay?.stop();
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      setInteracting(false);
    }, IDLE_RESUME_MS);
  }, []);

  useEffect(() => () => clearTimeout(idleTimer.current), []);

  // autoplay follows the pause state
  useEffect(() => {
    const s = swiperRef.current;
    if (!s?.autoplay) return;
    if (paused || spotlight) s.autoplay.stop();
    else s.autoplay.start();
  }, [paused, spotlight]);

  // spotlight: bring a random poster to the centre and enlarge it
  useEffect(() => {
    const s = swiperRef.current;
    if (!spotlight || !s || posters.length < 2) {
      setSpotlightIndex(null);
      return;
    }
    let idx = Math.floor(Math.random() * posters.length);
    if (idx === s.realIndex) idx = (idx + 1) % posters.length;
    let cancelled = false;
    let timer;
    const show = () => {
      if (cancelled) return;
      s.slideToLoop(idx, 1200);
      timer = setTimeout(() => setSpotlightIndex(idx), 1200);
    };
    // preload so the poster isn't blank when it reaches the centre
    const img = new Image();
    img.src = posters[idx].image;
    const fallback = setTimeout(show, 2500);
    img
      .decode()
      .catch(() => {})
      .finally(() => {
        clearTimeout(fallback);
        show();
      });
    return () => {
      cancelled = true;
      clearTimeout(fallback);
      clearTimeout(timer);
    };
  }, [spotlight, posters]);

  // close the lightbox with Esc
  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => e.key === "Escape" && setLightbox(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const go = (dir) => {
    userInteracted();
    if (dir < 0) swiperRef.current?.slidePrev();
    else swiperRef.current?.slideNext();
  };

  if (!posters.length) return null;

  const arrowCls =
    "absolute top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-white shadow-lg border-2 border-gray-300 dark:border-gray-600 hover:scale-110 active:scale-95 transition-transform";

  return (
    <div
      className="relative poster-wheel"
      onPointerDown={userInteracted}
      onMouseEnter={userInteracted}
    >
      <Swiper
        onSwiper={(s) => {
          swiperRef.current = s;
        }}
        modules={[EffectCoverflow, Autoplay, Keyboard]}
        effect="coverflow"
        grabCursor
        centeredSlides
        loop={posters.length >= 4}
        slidesPerView={1.5}
        breakpointsBase="container"
        breakpoints={{
          560: { slidesPerView: 2.2 },
          900: { slidesPerView: 3 },
        }}
        speed={900}
        coverflowEffect={{
          rotate: 30,
          stretch: 0,
          depth: 120,
          modifier: 1,
          slideShadows: false,
        }}
        autoplay={{
          delay: AUTOPLAY_DELAY_MS,
          disableOnInteraction: false,
          pauseOnMouseEnter: false,
        }}
        keyboard={{ enabled: true, onlyInViewport: true }}
        onKeyPress={userInteracted}
        onClick={(s) => {
          // fires only for real clicks, not for drags
          const idx = s.clickedSlide?.dataset?.posterIndex;
          if (idx === undefined) return;
          userInteracted();
          setLightbox(posters[Number(idx)]);
        }}
        className="!py-10"
      >
        {posters.map((p, i) => (
          <SwiperSlide key={p.id} data-poster-index={i}>
            <img
              src={p.image}
              alt={p.alt}
              loading={i < 6 ? "eager" : "lazy"}
              draggable={false}
              className={`mx-auto w-auto h-auto max-w-full max-h-[22rem] md:max-h-[26rem] object-contain rounded-lg shadow-xl cursor-zoom-in select-none transition-transform duration-700 ${
                spotlightIndex === i ? "scale-125 relative z-10" : ""
              }`}
            />
          </SwiperSlide>
        ))}
      </Swiper>

      <button
        type="button"
        aria-label={t("posterWheel.previous")}
        onClick={() => go(-1)}
        className={`${arrowCls} left-1 md:left-2`}
      >
        <FaChevronLeft className="w-6 h-6 md:w-8 md:h-8" />
      </button>
      <button
        type="button"
        aria-label={t("posterWheel.next")}
        onClick={() => go(1)}
        className={`${arrowCls} right-1 md:right-2`}
      >
        <FaChevronRight className="w-6 h-6 md:w-8 md:h-8" />
      </button>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-2 cursor-zoom-out"
          onClick={() => setLightbox(null)}
          onKeyDown={(e) => e.key === "Escape" && setLightbox(null)}
        >
          <img
            src={lightbox.image}
            alt={lightbox.alt}
            className="max-w-full max-h-full object-contain"
          />
          <button
            type="button"
            aria-label={t("posterWheel.close")}
            onClick={() => setLightbox(null)}
            className="absolute top-3 right-3 w-12 h-12 rounded-full bg-white/90 text-black flex items-center justify-center"
          >
            <FaTimes className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
};

PosterWheel.propTypes = {
  posters: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      image: PropTypes.string.isRequired,
      alt: PropTypes.string,
    }),
  ).isRequired,
};

export default PosterWheel;
