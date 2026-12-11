import axios from "axios";
import { isAfter, isBefore } from "date-fns";
import { it } from "date-fns/locale";
import {
  Alert,
  Button,
  ListGroup,
  Modal,
  Spinner,
  Table,
  Tabs,
} from "flowbite-react";
import { orderBy } from "lodash-es";
import { useEffect, useMemo, useState } from "react";
import ReactGA from "react-ga4";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import { FaExclamationTriangle } from "react-icons/fa";
import ReactPlaceholder from "react-placeholder";
import {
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
import { frequencyLabel } from "../shared/bands";
import { formatInTimeZone } from "../shared/formatInTimeZone";
import useUserStore from "../stores/userStore";
import AdminQsoEditModal from "./AdminQsoEditModal";
import ShareMapBtn from "./ShareMapBtn";

// tab key of a yearly ODX bucket (null frequency = "unassigned")
const odxKey = (b) => (b.frequencyMhz ? String(b.label) : "none");

const EventList = () => {
  const [events, setEvents] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [alertEvents, setAlertEvents] = useState(null);
  const navigate = useNavigate();

  const { t } = useTranslation();

  useEffect(() => {
    async function fetchEvents() {
      try {
        const { data } = await axios.get("/api/event");
        console.log("events:", data);
        setEvents(
          orderBy(
            // only past events
            data.filter(
              (e) =>
                isBefore(new Date(e.date), new Date()) &&
                isAfter(new Date(e.date), new Date("2024-01-01")),
            ),
            ["date"],
            ["desc"],
          ),
        );
      } catch (err) {
        setAlertEvents({
          color: "failure",
          msg: getErrorStr(err?.response?.data?.err),
        });
      } finally {
        setLoadingEvents(false);
      }
    }
    fetchEvents();
  }, []);

  if (alertEvents) {
    return (
      <Alert
        className="mb-4 dark:text-black"
        color={alertEvents.color}
        onDismiss={() => setAlertEvents(null)}
      >
        <span>{alertEvents.msg}</span>
      </Alert>
    );
  }

  if (loadingEvents) {
    return <Spinner />;
  }

  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold mb-4 dark:text-white">
        {t("rankings.filterByEvent")}
      </h2>
      <ListGroup className="max-h-56 overflow-auto">
        {Array.from(
          { length: new Date().getFullYear() - 2024 + 1 },
          (_, i) => new Date().getFullYear() - i,
        ).map((year) => (
          <ListGroup.Item
            key={year}
            onClick={() =>
              navigate(
                year === new Date().getFullYear()
                  ? "/rankings"
                  : `/rankings?year=${year}`,
              )
            }
            className="uppercase font-bold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 dark:border-gray-700 text-red-500 dark:text-red-400"
          >
            <span className="uppercase">
              {t("rankings.annualRankings", { year })}
            </span>
          </ListGroup.Item>
        ))}
        {events?.map((event) => (
          <ListGroup.Item
            key={event._id}
            onClick={() => navigate(`/rankings/${event._id}`)}
            className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 dark:border-gray-700 dark:text-white"
          >
            {event.name} -{" "}
            {formatInTimeZone(
              new Date(event.date),
              "Europe/Rome",
              "dd/MM/yyyy",
            )}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </div>
  );
};

const Rankings = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const yearParam = searchParams.get("year");

  const [event, setEvent] = useState(null);
  const [stationRankings, setStationRankings] = useState(null);
  const [userRankings, setUserRankings] = useState(null);
  const [odx, setOdx] = useState([]);
  // yearly only: ODX split by event frequency
  const [odxBuckets, setOdxBuckets] = useState([]);
  const [odxBucketKey, setOdxBucketKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [editQsoId, setEditQsoId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { t } = useTranslation();

  useEffect(() => {
    async function getData() {
      try {
        if (reloadKey === 0) setLoading(true);

        const url = id
          ? `/api/rankings/${id}`
          : yearParam
            ? `/api/rankings?year=${yearParam}`
            : "/api/rankings";

        const { data } = await axios.get(url);
        console.log("event and rankings:", data);
        const { event, rankings } = data;
        if (event) {
          setEvent(event);
        } else {
          setEvent(null);
        }
        setStationRankings(rankings.stationRankings);
        setUserRankings(rankings.userRankings);
        setOdx(Array.isArray(rankings.odx) ? rankings.odx : []);
        const buckets = Array.isArray(rankings.odxByFrequency)
          ? rankings.odxByFrequency.filter((b) => b.entries?.length > 0)
          : [];
        setOdxBuckets(buckets);
        setOdxBucketKey((prev) => {
          if (buckets.some((b) => odxKey(b) === prev)) return prev;
          const biggest = buckets.reduce(
            (best, b) => (!best || b.qsoCount > best.qsoCount ? b : best),
            null,
          );
          return biggest ? odxKey(biggest) : null;
        });
      } catch (err) {
        setAlert({
          color: "failure",
          msg: getErrorStr(err?.response?.data?.err),
        });
      } finally {
        setLoading(false);
      }
    }
    getData();
  }, [id, yearParam, reloadKey]);

  const navigate = useNavigate();

  const selectedOdxBucket = odxBuckets.find((b) => odxKey(b) === odxBucketKey);
  const odxShown =
    !event && odxBuckets.length > 0 ? selectedOdxBucket?.entries || [] : odx;

  const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();

  const socialTitle = t("rankings.social.title", {
    context: event ? "event" : "year",
    name: event?.name,
    year,
  });
  const socialBody = event
    ? t("rankings.social.bodyEvent", {
        name: event.name,
        date: formatInTimeZone(
          new Date(event.date),
          "Europe/Rome",
          "dd MMMM yyyy",
          { locale: it },
        ),
      })
    : t("rankings.social.bodyYear", { year });

  const [showRankings, setShowRankings] = useState(null);

  const user = useUserStore((store) => store.user);
  const canEditQsos = !!(user?.isAdmin || user?.isDev);

  const [qsos, setQsos] = useState(null);

  useEffect(() => {
    async function getQsos() {
      if (!event || !user) return;
      try {
        const { data } = await axios.get("/api/qso", {
          params: {
            event: event._id,
            callsignAnywhere: user.callsign,
          },
        });
        console.log("QSOs", data);
        data.sort((b, a) => new Date(a.qsoDate) - new Date(b.qsoDate));
        setQsos(data);
      } catch (err) {
        console.log(t("rankings.qsoLoadError"), err);
        setAlert({
          color: "failure",
          msg: getErrorStr(err?.response?.data?.err),
        });

        setQsos(null);
      }
    }
    getQsos();
  }, [event, user, t]);

  const { pathname } = useLocation();
  const curUrl = useMemo(() => {
    return `${window.location.origin}${pathname}`;
  }, [pathname]);

  const pageTitle = event
    ? t("rankings.pageTitle.event", { name: event.name })
    : t("rankings.pageTitle.year", { year });

  const trackShare = (platform) => {
    ReactGA.event({
      category: "Social",
      action: "Share",
      label: `${platform} - ${event ? event.name : year} Rankings`,
    });
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
      </Helmet>
      {canEditQsos && (
        <AdminQsoEditModal
          qsoId={editQsoId}
          onClose={() => setEditQsoId(null)}
          onSaved={() => setReloadKey((k) => k + 1)}
        />
      )}
      <Modal
        position="center"
        show={!!showRankings}
        onClose={() => setShowRankings(null)}
        size="6xl"
      >
        <Modal.Header>
          {t("rankings.qsoModal.title")} <strong>{showRankings}</strong>
        </Modal.Header>
        <Modal.Body>
          <div className="w-full flex flex-col gap-4 max-h-[60vh]">
            {stationRankings &&
              userRankings &&
              [...stationRankings, ...userRankings]
                .filter(
                  (r) =>
                    r.callsign === showRankings ||
                    (r.fromStationCallsignOverride ||
                      r.fromStation?.callsign) === showRankings,
                )
                .map((r) => (
                  <Table striped key={r.callsign}>
                    <Table.Head>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.activator")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.callsign")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.date")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.frequency")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.mode")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.locator")}
                      </Table.HeadCell>
                      <Table.HeadCell>
                        {t("rankings.qsoModal.table.rst")}
                      </Table.HeadCell>
                    </Table.Head>
                    <Table.Body>
                      {r.qsos.map((qso) => (
                        <Table.Row
                          key={qso._id}
                          onClick={() => navigate(`/qso/${qso._id}`)}
                          className="dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        >
                          <Table.Cell>
                            {qso.fromStation?.callsign ||
                              t("rankings.qsoModal.table.error")}
                          </Table.Cell>
                          <Table.Cell className="font-semibold">
                            {qso.callsign}
                          </Table.Cell>
                          <Table.Cell>
                            {formatInTimeZone(
                              new Date(qso.qsoDate),
                              "Europe/Rome",
                              "dd/MM/yyyy HH:mm",
                            )}
                          </Table.Cell>
                          <Table.Cell>
                            {qso.frequency ? `${qso.frequency} MHz` : qso.band}
                          </Table.Cell>
                          <Table.Cell>{qso.mode}</Table.Cell>
                          <Table.Cell>{qso.locator}</Table.Cell>
                          <Table.Cell>{qso.rst}</Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table>
                ))}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <div className="w-full flex justify-center gap-2">
            <Button
              color="gray"
              type="button"
              onClick={() => setShowRankings(null)}
            >
              {t("rankings.qsoModal.close")}
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      <div className="w-full h-full pb-4 dark:text-white dark:bg-gray-900">
        <div className="mx-auto px-4 w-full md:w-5/6 py-12">
          {alert && (
            <Alert
              className="mb-6 dark:text-black"
              color={alert.color}
              onDismiss={() =>
                stationRankings || userRankings ? setAlert(null) : navigate("/")
              }
            >
              <span>{alert.msg}</span>
            </Alert>
          )}
          <EventList />
          {/* visualizza classifiche */}

          <ReactPlaceholder
            showLoadingAnimation
            type="text"
            rows={10}
            ready={!loading}
          >
            {stationRankings && userRankings && (
              <div className="w-full flex flex-col gap-4">
                <h1 className="text-3xl md:text-4xl">
                  {t("rankings.mainTitle", {
                    context: event ? "event" : "year",
                  })}{" "}
                  <span className="font-bold">{event ? event.name : year}</span>
                  {event && (
                    <>
                      {" - "}
                      {formatInTimeZone(
                        new Date(event.date),
                        "Europe/Rome",
                        "dd/MM/yyyy",
                      )}
                    </>
                  )}
                </h1>

                <div className="w-fit mt-2 mx-auto -mb-4">
                  <ShareMapBtn
                    event={event}
                    user={user}
                    setAlert={setAlert}
                    qsos={qsos}
                  />
                </div>

                {/* <Tabs.Group> */}
                {[
                  t("rankings.tabs.hunters"),
                  t("rankings.tabs.activators"),
                ].map((tab, i) => (
                  <Tabs.Item title={tab} key={tab}>
                    <h1 className="text-4xl md:text-5xl uppercase text-red-500 font-bold text-center mt-8 mb-8 animate-pulse">
                      {t("rankings.rankingTitle", { type: tab })}
                    </h1>
                    {(i === 1 ? stationRankings : userRankings).length > 0 ? (
                      <div className="max-h-[60vh] md:max-h-[80vh] overflow-y-auto">
                        <Table striped className="text-2xl">
                          <Table.Head>
                            <Table.HeadCell>
                              {t("rankings.table.position")}
                            </Table.HeadCell>
                            <Table.HeadCell>
                              {t("rankings.table.callsign")}
                            </Table.HeadCell>
                            <Table.HeadCell>
                              {t("rankings.table.points")}
                            </Table.HeadCell>
                          </Table.Head>
                          <Table.Body>
                            {(i === 1 ? stationRankings : userRankings).map(
                              (r) => (
                                <Table.Row
                                  key={r.callsign}
                                  onClick={() => setShowRankings(r.callsign)}
                                  className="dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                >
                                  <Table.Cell>
                                    {["🥇", "🥈", "🥉"][r.position - 1] ||
                                      r.position}
                                  </Table.Cell>
                                  <Table.Cell className="font-semibold">
                                    {r.callsign}
                                  </Table.Cell>
                                  <Table.Cell>{r.points}</Table.Cell>
                                </Table.Row>
                              ),
                            )}
                          </Table.Body>
                        </Table>
                      </div>
                    ) : (
                      <Alert color="gray" className="text-center">
                        <FaExclamationTriangle className="inline-block mr-1 mb-1" />
                        {t("rankings.noQsosFound")}
                      </Alert>
                    )}
                  </Tabs.Item>
                ))}
                {/* </Tabs.Group> */}
                {(odxShown.length > 0 || odxBuckets.length > 0) && (
                  <div className="mt-8">
                    <h2 className="text-2xl md:text-3xl font-bold text-center mb-4">
                      {t("rankings.odx.title")}
                    </h2>
                    {!event && odxBuckets.length > 0 && (
                      <div
                        className="flex flex-wrap justify-center gap-2 mb-4"
                        role="tablist"
                        aria-label={t("rankings.odx.frequencyTabs")}
                      >
                        {odxBuckets.map((b) => {
                          const key = odxKey(b);
                          const active = key === odxBucketKey;
                          return (
                            <button
                              key={key}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setOdxBucketKey(key)}
                              className={`px-4 py-2 rounded-full border font-semibold transition-colors ${
                                active
                                  ? "bg-blue-600 text-white border-blue-600"
                                  : "border-gray-300 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                              }`}
                            >
                              {b.frequencyMhz
                                ? frequencyLabel(b.frequencyMhz)
                                : t("rankings.odx.unassignedFrequency")}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <Table striped>
                        <Table.Head>
                          <Table.HeadCell>
                            {t("rankings.odx.position")}
                          </Table.HeadCell>
                          <Table.HeadCell>
                            {t("rankings.odx.activator")}
                          </Table.HeadCell>
                          <Table.HeadCell>
                            {t("rankings.odx.callsign")}
                          </Table.HeadCell>
                          <Table.HeadCell>
                            {t("rankings.odx.distance")}
                          </Table.HeadCell>
                          <Table.HeadCell>
                            {t("rankings.odx.band")}
                          </Table.HeadCell>
                          <Table.HeadCell>
                            {t("rankings.odx.date")}
                          </Table.HeadCell>
                          {canEditQsos && (
                            <Table.HeadCell>
                              <span className="sr-only">Modifica</span>
                            </Table.HeadCell>
                          )}
                        </Table.Head>
                        <Table.Body>
                          {odxShown.map((r, idx) => (
                            <Table.Row
                              key={r.qsoId}
                              onClick={() => navigate(`/qso/${r.qsoId}`)}
                              className="dark:text-white cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            >
                              <Table.Cell>{idx + 1}</Table.Cell>
                              <Table.Cell>{r.fromCallsign}</Table.Cell>
                              <Table.Cell className="font-semibold">
                                {r.toCallsign}
                              </Table.Cell>
                              <Table.Cell>
                                {Number(r.distanceKm).toFixed(1)} km
                              </Table.Cell>
                              <Table.Cell>{r.band}</Table.Cell>
                              <Table.Cell>
                                {formatInTimeZone(
                                  new Date(r.qsoDate),
                                  "Europe/Rome",
                                  "dd/MM/yyyy HH:mm",
                                )}
                              </Table.Cell>
                              {canEditQsos && (
                                <Table.Cell>
                                  <Button
                                    size="xs"
                                    color="light"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditQsoId(r.qsoId);
                                    }}
                                  >
                                    Modifica
                                  </Button>
                                </Table.Cell>
                              )}
                            </Table.Row>
                          ))}
                        </Table.Body>
                      </Table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ReactPlaceholder>

          {/* visualizza immagine QSO */}
          {event !== null && (
            <div className="flex justify-end items-center mt-4 gap-1">
              {socialTitle && socialBody && (
                <>
                  <FacebookShareButton
                    onClick={() => trackShare("Facebook")}
                    url={curUrl}
                    quote={socialTitle}
                    hashtag="#vhfesuperiori"
                  >
                    <FacebookIcon size={32} round />
                  </FacebookShareButton>
                  <TwitterShareButton
                    onClick={() => trackShare("Twitter")}
                    url={curUrl}
                    title={socialTitle}
                    hashtags={["vhfesuperiori"]}
                  >
                    <TwitterIcon size={32} round />
                  </TwitterShareButton>
                  <WhatsappShareButton
                    onClick={() => trackShare("WhatsApp")}
                    url={curUrl}
                    title={socialTitle}
                  >
                    <WhatsappIcon size={32} round />
                  </WhatsappShareButton>
                  <TelegramShareButton
                    onClick={() => trackShare("Telegram")}
                    url={curUrl}
                    title={socialTitle}
                  >
                    <TelegramIcon size={32} round />
                  </TelegramShareButton>
                  <EmailShareButton
                    onClick={() => trackShare("Email")}
                    url={curUrl}
                    subject={socialTitle}
                    body={socialBody}
                  >
                    <EmailIcon size={32} round />
                  </EmailShareButton>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Rankings;
