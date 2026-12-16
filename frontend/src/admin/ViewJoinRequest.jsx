import axios from "axios";
import { it } from "date-fns/locale";
import { Button } from "flowbite-react";
import PropTypes from "prop-types";
import ReactHTMLTableToExcel from "react-html-table-to-excel";
import {
  FaBan,
  FaDownload,
  FaEnvelope,
  FaPhone,
  FaStamp,
  FaTrash,
} from "react-icons/fa";
import { Link } from "react-router";
import { getErrorStr } from "../shared";
import { formatInTimeZone } from "../shared/formatInTimeZone";

const formatDate = (date) =>
  formatInTimeZone(new Date(date), "Europe/Rome", "d MMM yyyy, HH:mm", {
    locale: it,
  });

const ViewJoinRequest = ({
  disabled,
  setDisabled,
  joinRequests,
  setJoinRequests,
  setAlert,
  showEvent,
}) => {
  async function approveJoinRequests(j) {
    if (
      !window.confirm(
        j.isApproved
          ? `Annullare l'approvazione di ${j.fromUser.callsign}?`
          : `Approvare ${j.fromUser.callsign}? Riceverà un'email di conferma.`,
      )
    ) {
      return;
    }
    setDisabled(true);
    try {
      await axios.post(`/api/joinrequest/${j._id}`);
      console.log("approved joinRequest", j);
      const _joinRequests = [
        ...joinRequests.filter((_j) => _j._id !== j._id),
        { ...j, isApproved: !j.isApproved, updatedAt: new Date() },
      ];
      _joinRequests.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      );
      setJoinRequests(_joinRequests);
    } catch (err) {
      console.log(err?.response?.data || err);
      setAlert({
        color: "failure",
        msg: getErrorStr(err?.response?.data?.err),
      });
    } finally {
      setDisabled(false);
    }
  }

  async function deleteJoinRequests(j) {
    if (
      !window.confirm(
        `Eliminare la richiesta di ${j.fromUser.callsign}? Non si può recuperare.`,
      )
    ) {
      return;
    }

    setDisabled(true);
    try {
      await axios.delete(`/api/joinrequest/${j._id}`);
      console.log("deleted joinRequest", j);
      setJoinRequests([...joinRequests.filter((_j) => _j._id !== j._id)]);
    } catch (err) {
      console.log(err?.response?.data || err);
      setAlert({
        color: "failure",
        msg: getErrorStr(err?.response?.data?.err),
      });
    } finally {
      setDisabled(false);
    }
  }

  const tableId = `join-requests-list-${joinRequests?.length}`;
  const groups = [
    {
      title: "Da approvare",
      items: joinRequests?.filter((j) => !j.isApproved) || [],
    },
    {
      title: "Approvate",
      items: joinRequests?.filter((j) => j.isApproved) || [],
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="text-gray-700 dark:text-gray-300">
      {groups.map((group) => (
        <section key={group.title} className="mb-6">
          <h5 className="flex items-baseline justify-between border-b-2 border-gray-900 pb-1 text-base font-bold text-gray-900 dark:border-gray-300 dark:text-white">
            {group.title}
            <span className="tabular-nums">{group.items.length}</span>
          </h5>
          <ul className="divide-y divide-gray-200 dark:divide-gray-600">
            {group.items.map((j) => (
              <li
                key={j._id}
                className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-start md:gap-6"
              >
                <div className="min-w-0">
                  <Link
                    to={`/u/${j.fromUser.callsign}`}
                    className="text-2xl font-bold tracking-wide text-gray-900 hover:underline dark:text-white"
                  >
                    {j.fromUser.callsign}
                  </Link>
                  <p>{j.fromUser.name}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
                    {j.fromUser.phoneNumber && (
                      <a
                        href={`tel:${j.fromUser.phoneNumber}`}
                        className="flex items-center gap-1.5 py-1 underline underline-offset-2"
                      >
                        <FaPhone aria-hidden />
                        {j.fromUser.phoneNumber}
                      </a>
                    )}
                    {j.fromUser.email && (
                      <a
                        href={`mailto:${j.fromUser.email}`}
                        className="flex min-w-0 items-center gap-1.5 py-1 underline underline-offset-2"
                      >
                        <FaEnvelope aria-hidden className="shrink-0" />
                        <span className="truncate">{j.fromUser.email}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  {showEvent && (
                    <Link
                      to={`/event/${j.forEvent._id}`}
                      className="font-semibold text-gray-900 underline underline-offset-2 dark:text-white"
                    >
                      {j.forEvent.name}
                    </Link>
                  )}
                  <p className="whitespace-pre-line break-words">{j.antenna}</p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Richiesta del {formatDate(j.createdAt)}
                  </p>
                </div>

                <div className="flex gap-2 md:w-52">
                  <Button
                    className="flex-1"
                    color={j.isApproved ? "light" : "success"}
                    onClick={() => approveJoinRequests(j)}
                    disabled={disabled}
                  >
                    {j.isApproved ? (
                      <FaBan aria-hidden className="mr-2" />
                    ) : (
                      <FaStamp aria-hidden className="mr-2" />
                    )}
                    {j.isApproved ? "Annulla" : "Approva"}
                  </Button>
                  <Button
                    color="light"
                    onClick={() => deleteJoinRequests(j)}
                    disabled={disabled}
                    aria-label={`Elimina la richiesta di ${j.fromUser.callsign}`}
                    title="Elimina richiesta"
                  >
                    <FaTrash aria-hidden className="text-red-600" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {joinRequests?.length > 0 ? (
        <div className="flex items-center gap-2 text-sm font-medium">
          <FaDownload aria-hidden />
          <ReactHTMLTableToExcel
            className="download-table-xls-button underline underline-offset-2"
            table={tableId}
            filename="lista-richieste"
            sheet="lista"
            buttonText="Scarica come Excel"
          />
        </div>
      ) : (
        <p>Nessuna richiesta</p>
      )}

      {/* only read by the Excel export */}
      <table id={tableId} className="hidden">
        <thead>
          <tr>
            <th>Nominativo</th>
            <th>Nome</th>
            <th>Telefono</th>
            <th>Email</th>
            <th>Stato richiesta</th>
            <th>Data creazione</th>
            <th>Antenna</th>
            {showEvent && <th>Evento</th>}
          </tr>
        </thead>
        <tbody>
          {joinRequests?.map((j) => (
            <tr key={j._id}>
              <td>{j.fromUser.callsign}</td>
              <td>{j.fromUser.name}</td>
              <td>{j.fromUser.phoneNumber}</td>
              <td>{j.fromUser.email}</td>
              <td>{j.isApproved ? "Approvata" : "In attesa"}</td>
              <td>{formatDate(j.createdAt)}</td>
              <td>{j.antenna}</td>
              {showEvent && <td>{j.forEvent.name}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

ViewJoinRequest.propTypes = {
  disabled: PropTypes.bool,
  setDisabled: PropTypes.func,
  joinRequests: PropTypes.array,
  setJoinRequests: PropTypes.func,
  setAlert: PropTypes.func,
  showEvent: PropTypes.bool,
};

ViewJoinRequest.displayName = "ViewJoinRequest";

export default ViewJoinRequest;
