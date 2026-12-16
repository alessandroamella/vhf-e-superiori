import axios from "axios";
import { getDate } from "date-fns";
import { de, enGB, es, fr, it, mt } from "date-fns/locale";
import { Alert, Avatar, Button, Dropdown, Modal, Table } from "flowbite-react";
import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import {
  FaArrowLeft,
  FaClone,
  FaExternalLinkAlt,
  FaPlay,
  FaPlus,
} from "react-icons/fa";
import { MapContainer, Polyline, TileLayer } from "react-leaflet";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import {
  EmailIcon,
  EmailShareButton,
  FacebookIcon,
  FacebookShareButton,
  TelegramIcon,
  TelegramShareButton,
  TwitterIcon,
  TwitterShareButton,
  WhatsappIcon,
  WhatsappShareButton,
} from "react-share";
import { getErrorStr } from "../shared";
import CallsignLoading from "../shared/CallsignLoading";
import { formatInTimeZone } from "../shared/formatInTimeZone";
import MaidenheadToggle from "../shared/MaidenheadToggle";
import MapPrint from "../shared/MapPrint";
import StationMapMarker from "../shared/StationMapMarker";

const dateLocales = { it, en: enGB, de, es, fr, mt };

const PostTile = ({ post }) => {
  const { t } = useTranslation();
  const pictures = post.pictures || [];
  const videos = post.videos || [];
  const firstIsVideo = !pictures[0] && !!videos[0];
  const badgeClass = "h-4 w-4 text-white drop-shadow-md";

  return (
    <li>
      <Link
        to={`/social/${post._id}`}
        aria-label={post.description || t("post")}
        className="block relative aspect-square overflow-hidden bg-gray-200 dark:bg-gray-700 md:rounded-lg group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
      >
        {pictures[0] ? (
          <img
            src={pictures[0]}
            loading="lazy"
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          videos[0] && (
            <video
              src={`${videos[0]}#t=0.5`}
              preload="metadata"
              muted
              playsInline
              className="h-full w-full object-cover pointer-events-none"
              aria-hidden
            />
          )
        )}
        {(firstIsVideo || pictures.length + videos.length > 1) && (
          <div className="absolute top-2 right-2">
            {firstIsVideo ? (
              <FaPlay className={badgeClass} aria-hidden />
            ) : (
              <FaClone className={badgeClass} aria-hidden />
            )}
          </div>
        )}
        {post.description && (
          <div className="hidden md:block absolute inset-x-0 bottom-0 p-3 pt-8 bg-gradient-to-t from-black/70 to-transparent opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity motion-reduce:transition-none">
            <p className="text-sm text-white line-clamp-2">
              {post.description}
            </p>
          </div>
        )}
      </Link>
    </li>
  );
};

const ViewPublished = () => {
  const { t, i18n } = useTranslation();

  const [searchParams, setSearchParams] = useSearchParams();

  const [alert, setAlert] = useState(null);
  const [loaded, setLoaded] = useState(null);
  const [user, setUser] = useState(null);

  const navigate = useNavigate();

  const { callsign } = useParams();

  // hide the floating button while the footer is on screen, so it doesn't cover it
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    const footer = document.getElementById("site-footer");
    if (!footer || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setFooterVisible(entry.isIntersecting),
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    async function fetchPosts() {
      try {
        const { data } = await axios.get(`/api/auth/${callsign}`);
        console.log("user", data);
        setUser(data);
      } catch (err) {
        console.error(err);
        setAlert({
          color: "failure",
          msg: getErrorStr(err?.response?.data?.err),
        });
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } finally {
        setLoaded(true);
      }
    }
    fetchPosts();
  }, [callsign]);

  const [mappedEvents, setMappedEvents] = useState(null);

  const validQsos = useMemo(() => {
    if (!user?.qsos) return;
    return user.qsos.filter(
      (e) =>
        e.fromStationLat &&
        e.fromStationLon &&
        e.toStationLat &&
        e.toStationLon,
    );
  }, [user]);

  useEffect(() => {
    if (!validQsos) return;
    const events = [...new Set(validQsos.map((e) => e.event._id))].map(
      (e) => validQsos.find((q) => q.event._id === e).event,
    );
    setMappedEvents(events);
  }, [validQsos]);

  const _eventToFilter = searchParams.get("event");

  const setEventToFilter = (_id) => {
    if (_id === null) {
      searchParams.delete("event");
    } else {
      searchParams.set("event", _id);
    }
    setSearchParams(searchParams);
  };

  const qsoPoints = useMemo(() => {
    if (!validQsos) return;

    const _points = []; // {callsign, locator, lat, lon}[]
    const filtered = validQsos.filter((e) =>
      !_eventToFilter ? true : e.event._id === _eventToFilter,
    );

    for (const qso of filtered) {
      const from = [qso.fromStationLat, qso.fromStationLon];
      const to = [qso.toStationLat, qso.toStationLon];

      if (from.every((e) => !Number.isNaN(e))) {
        _points.push({
          callsign:
            qso.fromStationCallsignOverride ||
            qso.fromStationCallsignOverride ||
            qso.fromStation?.callsign ||
            qso.callsign,
          locator: qso.fromLocator || qso.locator,
          lat: from[0],
          lon: from[1],
        });
      }
      if (to.every((e) => !Number.isNaN(e))) {
        _points.push({
          callsign: qso.callsign,
          locator: qso.locator,
          lat: to[0],
          lon: to[1],
        });
      }
    }

    // remove duplicates (same lat and lon)
    const points = _points.filter(
      (e, i, a) => a.findIndex((t) => t.lat === e.lat && t.lon === e.lon) === i,
    );

    return points;
  }, [_eventToFilter, validQsos]);

  const qsoLines = useMemo(() => {
    if (!validQsos) return;

    const lines = validQsos
      ?.filter((e) => (!_eventToFilter ? true : e.event._id === _eventToFilter))
      .filter(
        (e) =>
          e.fromStationLat &&
          e.fromStationLon &&
          e.toStationLat &&
          e.toStationLon,
      );

    return lines;
  }, [_eventToFilter, validQsos]);

  const showQsosModal = searchParams.get("showQsosModal");
  const setShowQsosModal = (show) => {
    if (show) {
      searchParams.set("showQsosModal", true);
    } else {
      searchParams.delete("showQsosModal");
    }
    setSearchParams(searchParams);
  };

  // const [showQsosModal, setShowQsosModal] = useState(false);

  const socialTitle = user
    ? t("qsoByCallsign", { callsign: user?.callsign })
    : t("viewQSO");
  const socialBody =
    socialTitle +
    " " +
    (validQsos?.length
      ? t("viewQSOWithCount", {
          count: validQsos.length,
          callsign: user?.callsign,
        })
      : t("viewAllQSO"));

  const statsLine = useMemo(() => {
    const parts = [];
    if (validQsos?.length)
      parts.push(t("profileQsos", { count: validQsos.length }));
    if (mappedEvents?.length)
      parts.push(t("profileEvents", { count: mappedEvents.length }));
    if (user?.posts?.length)
      parts.push(t("profilePosts", { count: user.posts.length }));
    return parts.length ? `${parts.join(", ")}.` : null;
  }, [validQsos, mappedEvents, user, t]);

  const location = useLocation();
  const curUrl = `https://${window.location.hostname}${location.pathname}`;

  return (
    <>
      <Helmet>
        <title>{user?.callsign || callsign} - VHF e Superiori</title>
      </Helmet>

      <Modal
        position="center"
        size="7xl"
        show={showQsosModal}
        onClose={() => setShowQsosModal(false)}
      >
        <Modal.Header>
          <CallsignLoading
            prefix="QSO di"
            user={user}
            className="font-bold"
            suffix={
              validQsos && (
                <span>
                  {" "}
                  (<strong>{validQsos.length}</strong> {t("signUpLowercase")})
                </span>
              )
            }
          />
        </Modal.Header>
        <Modal.Body>
          <div className="max-h-[69vh] -m-6 overflow-y-auto">
            <Table striped>
              <Table.Head>
                <Table.HeadCell className="hidden md:block">
                  {t("number")}
                </Table.HeadCell>
                <Table.HeadCell>{t("activator")}</Table.HeadCell>
                <Table.HeadCell>{t("callsign")}</Table.HeadCell>
                <Table.HeadCell>{t("date")}</Table.HeadCell>
                <Table.HeadCell>{t("band")}</Table.HeadCell>
                <Table.HeadCell>{t("mode")}</Table.HeadCell>
                <Table.HeadCell>{t("locator")}</Table.HeadCell>
                <Table.HeadCell>{t("RST")}</Table.HeadCell>
              </Table.Head>
              <Table.Body>
                {validQsos?.map((qso, i) => (
                  <Table.Row
                    key={qso._id}
                    onClick={() => navigate(`/qso/${qso._id}`)}
                    className="dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    <Table.Cell className="font-light hidden md:block">
                      {i + 1}
                    </Table.Cell>
                    <Table.Cell
                      className={
                        (qso.fromStationCallsignOverride ||
                          qso.fromStation?.callsign) &&
                        user?.callsign &&
                        (
                          qso.fromStationCallsignOverride ||
                          qso.fromStation?.callsign ||
                          ""
                        ).includes(user?.callsign)
                          ? "font-bold"
                          : ""
                      }
                    >
                      {qso.fromStationCallsignOverride ||
                        qso.fromStation?.callsign || (
                          <span className="text-red-500">--</span>
                        )}
                    </Table.Cell>
                    <Table.Cell
                      className={
                        qso.callsign &&
                        user?.callsign &&
                        qso.callsign.includes(user?.callsign)
                          ? "font-bold"
                          : ""
                      }
                    >
                      {qso.callsign}
                    </Table.Cell>
                    <Table.Cell>
                      {formatInTimeZone(
                        new Date(qso.qsoDate),
                        "Europe/Rome",
                        "dd/MM/yyyy HH:mm",
                      )}
                    </Table.Cell>
                    <Table.Cell>{qso.band || qso.frequency}</Table.Cell>
                    <Table.Cell>{qso.mode}</Table.Cell>
                    <Table.Cell>{qso.locator}</Table.Cell>
                    <Table.Cell>{qso.rst}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <div className="w-full flex justify-center gap-2">
            <Button
              color="gray"
              type="button"
              onClick={() => setShowQsosModal(false)}
            >
              {t("close")}
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      <div className="min-h-[80vh] bg-white dark:bg-gray-900 dark:text-white pb-24">
        <div className="mx-auto max-w-6xl px-4 md:px-8 pt-4 md:pt-6">
          {alert && (
            <Alert
              className="mb-6 dark:text-black"
              color={alert.color}
              onDismiss={() => setAlert(null)}
            >
              <span>{alert.msg}</span>
            </Alert>
          )}

          {searchParams?.get("created") && (
            <Alert
              className="mb-6 dark:text-black"
              color="success"
              onDismiss={() => navigate("/social")}
            >
              <p>
                {t("post")}{" "}
                <span className="font-semibold">
                  {searchParams?.get("created")}
                </span>{" "}
                {t("successfullyCreated")}
              </p>
            </Alert>
          )}

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-6 inline-flex items-center gap-2 rounded text-sm text-gray-600 hover:text-gray-900 hover:underline dark:text-gray-300 dark:hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 dark:focus-visible:ring-cyan-300 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
          >
            <FaArrowLeft className="h-3 w-3" aria-hidden="true" />
            {t("back")}
          </button>

          <Button
            as={Link}
            to="/social/new"
            pill
            aria-label={t("insertPhotoVideo")}
            className={`fixed bottom-6 right-6 z-40 shadow-lg text-sm font-semibold focus-visible:ring-4 transition-opacity motion-reduce:transition-none ${
              footerVisible ? "opacity-0 pointer-events-none" : ""
            }`}
            tabIndex={footerVisible ? -1 : undefined}
            aria-hidden={footerVisible || undefined}
          >
            <FaPlus className="h-4 w-4 md:mr-2" aria-hidden="true" />
            <span className="hidden md:inline">{t("insertPhotoVideo")}</span>
          </Button>

          {/* top area: hero + map */}
          {(user || !loaded) && (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-8 lg:gap-10 items-start pb-8 border-b border-gray-200 dark:border-gray-700">
              {user?.callsign ? (
                <header className="flex flex-row items-center gap-4 sm:gap-8">
                  <div className="shrink-0">
                    <Avatar
                      size="lg"
                      rounded
                      img={user?.pp}
                      alt="Profile"
                      className="sm:hidden"
                    />
                    <Avatar
                      size="xl"
                      rounded
                      img={user?.pp}
                      alt="Profile"
                      className="hidden sm:flex"
                    />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <CallsignLoading
                      user={user}
                      className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none"
                    />
                    {user?.name && <p className="text-lg mt-2">{user.name}</p>}
                    {user?.createdAt && (
                      <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t("memberSince")}
                        {i18n.language?.startsWith("it") &&
                        [1, 8].includes(getDate(new Date(user.createdAt)))
                          ? "l'"
                          : " "}
                        {formatInTimeZone(
                          user.createdAt,
                          "Europe/Rome",
                          "d MMMM yyyy",
                          {
                            locale:
                              dateLocales[i18n.language?.slice(0, 2)] || it,
                          },
                        )}
                      </p>
                    )}
                    <a
                      href={`https://www.qrz.com/db/${user.callsign}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-fit items-center gap-1.5 text-sm text-cyan-700 dark:text-cyan-300 hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 dark:focus-visible:ring-cyan-300"
                    >
                      qrz.com/{user.callsign}
                      <FaExternalLinkAlt
                        className="h-3 w-3"
                        aria-hidden="true"
                      />
                    </a>
                    {statsLine && (
                      <p className="text-gray-500 dark:text-gray-400 mt-2">
                        {statsLine}
                      </p>
                    )}
                  </div>
                </header>
              ) : (
                <div
                  className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-8 animate-pulse"
                  aria-hidden="true"
                >
                  <div className="h-36 w-36 rounded-full bg-gray-200 dark:bg-gray-700" />
                  <div className="flex flex-col gap-3">
                    <div className="h-12 w-56 rounded bg-gray-200 dark:bg-gray-700" />
                    <div className="h-5 w-40 rounded bg-gray-200 dark:bg-gray-700" />
                    <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-700" />
                  </div>
                </div>
              )}

              {/* map panel */}
              {!loaded ? (
                <div
                  className="h-[320px] sm:h-[380px] lg:h-[420px] w-full rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse"
                  aria-hidden="true"
                />
              ) : (
                user && (
                  <section id="user-map-container" className="min-w-0">
                    <h2 className="text-base font-semibold mb-3">
                      {t("profileMapHeading")}
                    </h2>
                    {validQsos?.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Dropdown
                            label={
                              (
                                _eventToFilter &&
                                validQsos?.find(
                                  (e) => e.event._id === _eventToFilter,
                                )
                              )?.event?.name || t("profileAllMyQsos")
                            }
                            aria-label={t("profileFilterByEvent")}
                            id="filterByEvent"
                            className="rounded z-50"
                            size="sm"
                            color="light"
                          >
                            <Dropdown.Item
                              onClick={() => setEventToFilter(null)}
                            >
                              {t("all")}({validQsos?.length})
                            </Dropdown.Item>
                            {mappedEvents?.map((e) => (
                              <Dropdown.Item
                                key={e._id}
                                onClick={() => setEventToFilter(e._id)}
                              >
                                {e.name} (
                                {
                                  validQsos?.filter(
                                    (q) => q.event._id === e._id,
                                  )?.length
                                }
                                )
                              </Dropdown.Item>
                            ))}
                          </Dropdown>
                          <Button
                            size="sm"
                            onClick={() => setShowQsosModal(true)}
                          >
                            <FaExternalLinkAlt className="inline mr-1" />
                            <span className="mr-1">{t("viewQSOsOf")}</span>{" "}
                            <CallsignLoading user={user} />
                          </Button>
                        </div>
                        {qsoLines && qsoLines.length > 0 ? (
                          <>
                            <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                              <MapContainer
                                center={[41.895643, 12.4831082]}
                                zoom={5}
                                className="!w-full !h-[320px] sm:!h-[380px] lg:!h-[420px]"
                              >
                                <MapPrint
                                  position="topleft"
                                  sizeModes={["A4Portrait", "A4Landscape"]}
                                  hideControlContainer={false}
                                  title="Print"
                                  exportOnly
                                  filename={`mappa-${user.callsign.toLowerCase()}`}
                                />

                                <TileLayer
                                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                  referrerPolicy="strict-origin-when-cross-origin"
                                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                />

                                {qsoPoints?.map((point) => (
                                  <StationMapMarker
                                    key={
                                      point.callsign +
                                      point.locator +
                                      point.lat +
                                      point.lon
                                    }
                                    callsign={point.callsign}
                                    locator={point.locator}
                                    lat={point.lat}
                                    lon={point.lon}
                                    iconRescaleFactor={0.69}
                                  />
                                ))}

                                {qsoLines?.map((line) => (
                                  <Polyline
                                    key={line._id}
                                    positions={[
                                      [
                                        line.fromStationLat,
                                        line.fromStationLon,
                                      ],
                                      [line.toStationLat, line.toStationLon],
                                    ]}
                                    color="blue"
                                    weight={2} // make a bit thinner
                                  />
                                ))}
                                <MaidenheadToggle />
                              </MapContainer>
                            </div>
                            <div className="flex items-center gap-2 justify-end">
                              <span className="text-sm text-gray-500 dark:text-gray-400 mr-1">
                                {t("share")}
                              </span>
                              <FacebookShareButton
                                url={curUrl}
                                quote={socialTitle}
                                hashtag="#vhfesuperiori"
                              >
                                <FacebookIcon size={28} round />
                              </FacebookShareButton>
                              <TwitterShareButton
                                url={curUrl}
                                title={socialTitle}
                                hashtags={["vhfesuperiori"]}
                              >
                                <TwitterIcon size={28} round />
                              </TwitterShareButton>
                              <WhatsappShareButton
                                url={curUrl}
                                title={socialTitle}
                              >
                                <WhatsappIcon size={28} round />
                              </WhatsappShareButton>
                              <TelegramShareButton
                                url={curUrl}
                                title={socialTitle}
                              >
                                <TelegramIcon size={28} round />
                              </TelegramShareButton>
                              <EmailShareButton
                                url={curUrl}
                                subject={socialTitle}
                                body={socialBody}
                              >
                                <EmailIcon size={28} round />
                              </EmailShareButton>
                            </div>
                          </>
                        ) : (
                          <div className="flex h-[320px] sm:h-[380px] lg:h-[420px] flex-col items-center justify-center gap-4 rounded-lg border border-gray-200 dark:border-gray-700 p-4 text-center">
                            <p>
                              {t("noQSOsHavingCallsign")} {user?.callsign}
                              {_eventToFilter && (
                                <span>
                                  {" "}
                                  {t("forEvent")}{" "}
                                  <strong>
                                    {
                                      mappedEvents?.find(
                                        (e) => e._id === _eventToFilter,
                                      )?.name
                                    }
                                  </strong>
                                </span>
                              )}
                            </p>
                            <Button onClick={() => setEventToFilter(null)}>
                              <FaArrowLeft className="inline mr-2 mt-[3px]" />
                              {t("backToNoFilterMap")}
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex h-40 lg:h-[420px] items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4 text-center">
                        <p className="text-gray-500 dark:text-gray-400">
                          {t("noQSOsHavingCallsign")} {callsign}
                        </p>
                      </div>
                    )}
                  </section>
                )
              )}
            </div>
          )}

          {loaded ? (
            <section className="mt-8">
              <h2 className="text-xl md:text-2xl font-bold mb-4">
                {t("profilePostsHeading")}
              </h2>
              {user?.posts?.length > 0 ? (
                <ul className="grid grid-cols-3 gap-0.5 sm:gap-1 md:gap-3 -mx-4 md:mx-0">
                  {user.posts.map((p) => (
                    <PostTile key={p._id} post={p} />
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">
                  {t("profileNoPosts")}
                </p>
              )}
            </section>
          ) : (
            <ul className="mt-8 grid grid-cols-3 gap-0.5 sm:gap-1 md:gap-3 -mx-4 md:mx-0">
              {[...Array(9).keys()].map((e) => (
                <li
                  key={e}
                  className="aspect-square animate-pulse bg-gray-200 dark:bg-gray-700 md:rounded-lg"
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

export default ViewPublished;
