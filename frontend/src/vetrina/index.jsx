import axios from "axios";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import { FaArrowLeft, FaExpand } from "react-icons/fa";
import { Link } from "react-router";

const POSTER_MS = 10_000;
const VIDEO_MS = 7000;
const POSTERS_PER_VIDEO = 2; // a video after every N posters
const REFRESH_MS = 30 * 60 * 1000;

/** Interleave posters and videos: P P V P P V ... */
function buildPlaylist(posters, videos) {
  const out = [];
  let v = 0;
  posters.forEach((p, i) => {
    out.push({ type: "poster", src: p.src, title: p.title });
    if ((i + 1) % POSTERS_PER_VIDEO === 0 && videos.length > 0) {
      out.push({ type: "video", src: videos[v % videos.length] });
      v++;
    }
  });
  if (out.length === 0)
    videos.forEach((src) => {
      out.push({ type: "video", src });
    });
  return out;
}

/**
 * "Modalità Vetrina": full-screen kiosk page for fairs / club meetings.
 * Cycles event posters (~10s) and short gallery videos (~7s, muted),
 * one video loaded at a time; keeps the screen awake when possible.
 */
const Vetrina = () => {
  const { t } = useTranslation();
  const [posters, setPosters] = useState([]);
  const [videos, setVideos] = useState([]);
  const [index, setIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const rootRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const [{ data: events }, { data: postData }] = await Promise.all([
        axios.get("/api/event"),
        axios.get("/api/post", { params: { limit: 50 } }),
      ]);
      setPosters(
        (Array.isArray(events) ? events : [])
          .filter((e) => e.logoUrl && !e.logoUrl.endsWith("logo-min.png"))
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .map((e) => ({ src: e.logoUrl, title: e.name })),
      );
      setVideos(
        (postData?.posts || []).flatMap((p) => p.videos || []).slice(0, 15),
      );
    } catch (err) {
      console.error("vetrina: load failed", err);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const playlist = useMemo(
    () => buildPlaylist(posters, videos),
    [posters, videos],
  );
  const item = playlist.length ? playlist[index % playlist.length] : null;

  const next = useCallback(
    () => setIndex((i) => (playlist.length ? (i + 1) % playlist.length : 0)),
    [playlist.length],
  );

  // advance on a timer (videos also advance when they end)
  useEffect(() => {
    if (!item) return undefined;
    const id = setTimeout(next, item.type === "video" ? VIDEO_MS : POSTER_MS);
    return () => clearTimeout(id);
  }, [item, next]);

  // preload the next poster
  useEffect(() => {
    if (!playlist.length) return;
    const n = playlist[(index + 1) % playlist.length];
    if (n?.type === "poster") {
      const img = new Image();
      img.src = n.src;
    }
  }, [index, playlist]);

  // keep the screen on
  useEffect(() => {
    let lock = null;
    const request = async () => {
      try {
        if ("wakeLock" in navigator && document.visibilityState === "visible")
          lock = await navigator.wakeLock.request("screen");
      } catch {
        // not supported / denied: nothing to do
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      document.removeEventListener("visibilitychange", request);
      lock?.release?.().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const enterFullscreen = () => {
    rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  return (
    <div
      ref={rootRef}
      className={`fixed inset-0 z-[10000] bg-black text-white flex flex-col ${
        isFullscreen ? "cursor-none" : ""
      }`}
    >
      <Helmet>
        <title>{t("vetrina.pageTitle")}</title>
      </Helmet>

      <header className="flex items-center gap-4 px-4 md:px-8 py-3 bg-gradient-to-r from-blue-900 via-blue-700 to-blue-900 shadow-lg">
        <img
          src="/logo-min.png"
          alt="VHF e Superiori"
          className="h-14 md:h-20 w-auto"
        />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-2xl md:text-4xl truncate">
            VHF e Superiori
          </p>
          <p className="text-[#FFFE69] font-extrabold tracking-widest text-lg md:text-2xl uppercase truncate">
            {t("vetrina.banner")}
          </p>
        </div>
        {!isFullscreen && (
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 !text-white no-underline"
            >
              <FaArrowLeft /> {t("vetrina.exit")}
            </Link>
            <button
              type="button"
              onClick={enterFullscreen}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFFE69] text-black font-bold hover:bg-[#dedd52]"
            >
              <FaExpand /> {t("vetrina.fullscreen")}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 min-h-0 flex items-center justify-center p-4">
        {!item && (
          <div className="animate-spin rounded-full h-24 w-24 border-t-2 border-b-2 border-white" />
        )}
        {item?.type === "poster" && (
          <img
            key={`${index}-${item.src}`}
            src={item.src}
            alt={item.title}
            className="vetrina-fade max-h-full max-w-full object-contain rounded-lg shadow-2xl"
          />
        )}
        {item?.type === "video" && (
          // only the current video is mounted, so one is loaded at a time
          <video
            key={`${index}-${item.src}`}
            src={item.src}
            className="vetrina-fade max-h-full max-w-full rounded-lg shadow-2xl"
            muted
            autoPlay
            playsInline
            preload="metadata"
            onEnded={next}
            onError={next}
          />
        )}
      </main>
    </div>
  );
};

export default Vetrina;
