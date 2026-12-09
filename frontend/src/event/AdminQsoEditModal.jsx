import axios from "axios";
import {
  Alert,
  Button,
  Label,
  Modal,
  Spinner,
  TextInput,
} from "flowbite-react";
import { useEffect, useState } from "react";
import { getErrorStr } from "../shared";

const LOCATOR_RE = /^[A-R]{2}[0-9]{2}([A-X]{2})?$/i;

// "YYYY-MM-DDTHH:mm" in UTC, for <input type="datetime-local">
const toUtcInput = (d) => (d ? new Date(d).toISOString().slice(0, 16) : "");

/**
 * Admin-only modal to edit any QSO by id (used e.g. from the ODX table to
 * fix wrong locators). Only changed fields are sent, so untouched locators
 * don't trigger a re-geocode of the station's city.
 */
const AdminQsoEditModal = ({ qsoId, onClose, onSaved }) => {
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!qsoId) {
      setOriginal(null);
      setForm(null);
      setError(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.get(`/api/qso/${qsoId}`);
        if (cancelled) return;
        const f = {
          fromStationCallsignOverride: data.fromStationCallsignOverride || "",
          callsign: data.callsign || "",
          email: data.email || "",
          band: data.band || "",
          mode: data.mode || "",
          frequency: data.frequency ?? "",
          rst: data.rst ?? 59,
          qsoDate: toUtcInput(data.qsoDate),
          locator: data.locator || data.fromLocator || "",
          toLocator: data.toLocator || "",
          notes: data.notes || "",
        };
        setOriginal({ ...data, _form: f });
        setForm(f);
      } catch (err) {
        if (!cancelled) setError(getErrorStr(err?.response?.data?.err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [qsoId]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError(null);

    for (const key of ["locator", "toLocator"]) {
      const v = form[key].trim();
      if (v && !LOCATOR_RE.test(v)) {
        setError(`Locatore non valido: ${v}`);
        return;
      }
    }

    const prev = original._form;
    // fields required by the backend validator
    const payload = {
      event:
        typeof original.event === "object"
          ? original.event._id
          : original.event,
      callsign: form.callsign.trim(),
      band: form.band.trim(),
      mode: form.mode.trim(),
      qsoDate: new Date(`${form.qsoDate}:00Z`).toISOString(),
    };
    const changed = (k) => String(form[k]).trim() !== String(prev[k]).trim();
    if (
      changed("fromStationCallsignOverride") &&
      form.fromStationCallsignOverride.trim()
    )
      payload.fromStationCallsignOverride =
        form.fromStationCallsignOverride.trim();
    if (changed("email") && form.email.trim())
      payload.email = form.email.trim();
    if (changed("frequency") && form.frequency !== "")
      payload.frequency = Number(form.frequency);
    if (changed("rst")) payload.rst = Number(form.rst);
    if (changed("notes")) payload.notes = form.notes;
    if (changed("locator") && form.locator.trim())
      payload.locator = form.locator.trim().toUpperCase();
    if (changed("toLocator") && form.toLocator.trim())
      payload.toLocator = form.toLocator.trim().toUpperCase();

    try {
      setSaving(true);
      await axios.put(`/api/qso/${qsoId}`, payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(getErrorStr(err?.response?.data?.err));
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, props = {}) => (
    <div>
      <Label htmlFor={`aqe-${key}`} value={label} />
      <TextInput
        id={`aqe-${key}`}
        value={form[key]}
        onChange={set(key)}
        {...props}
      />
    </div>
  );

  return (
    <Modal show={!!qsoId} onClose={onClose} size="2xl">
      <Modal.Header>
        Modifica QSO
        {original &&
          ` — ${original.fromStationCallsignOverride || original.fromStation?.callsign || ""} ↔ ${original.callsign}`}
      </Modal.Header>
      <Modal.Body>
        {error && (
          <Alert color="failure" className="mb-4">
            {error}
          </Alert>
        )}
        {!form ? (
          !error && (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          )
        ) : (
          <form
            id="admin-qso-edit-form"
            onSubmit={save}
            className="flex flex-col gap-4 dark:text-white"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {field("locator", "Locatore attivatore (DA)", {
                placeholder: "es. JN54MM",
                maxLength: 6,
              })}
              {field("toLocator", "Locatore stazione collegata (A)", {
                placeholder: "es. JN66PB",
                maxLength: 6,
              })}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {field(
                "fromStationCallsignOverride",
                "Nominativo attivatore (override)",
                { placeholder: original.fromStation?.callsign || "" },
              )}
              {field("callsign", "Nominativo collegato", { required: true })}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {field("band", "Banda", { required: true })}
              {field("mode", "Modo", { required: true })}
              {field("frequency", "Frequenza (MHz)", {
                type: "number",
                step: "any",
              })}
              {field("rst", "RST", { type: "number" })}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {field("qsoDate", "Data e ora (UTC)", {
                type: "datetime-local",
                required: true,
              })}
              {field("email", "Email stazione collegata", { type: "email" })}
            </div>
            {field("notes", "Note")}
          </form>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button
          form="admin-qso-edit-form"
          type="submit"
          disabled={!form || saving}
        >
          {saving ? <Spinner size="sm" /> : "Salva"}
        </Button>
        <Button color="gray" onClick={onClose} disabled={saving}>
          Annulla
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default AdminQsoEditModal;
