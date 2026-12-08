import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  Alert,
  Button,
  Checkbox,
  Label,
  Spinner,
  Textarea,
  TextInput,
} from "flowbite-react";
import { useEffect, useState } from "react";
import { FaPlusCircle, FaTrash } from "react-icons/fa";
import { Link } from "react-router";
import { getErrorStr } from "../shared";

const toForm = (s) => ({
  description: s.description || "",
  paypalEnabled: !!s.paypalEnabled,
  paypalMeUser: s.paypalMeUser || "",
  suggestedAmounts: (s.suggestedAmounts || []).join(", "),
  bankEnabled: !!s.bankEnabled,
  iban: s.iban || "",
  bankHolder: s.bankHolder || "",
  bankName: s.bankName || "",
  transferReason: s.transferReason || "",
  supporters: (s.supporters || []).map(({ name, note }) => ({
    name,
    note: note || "",
  })),
});

const DonationSettings = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["donation"],
    queryFn: async () => (await axios.get("/api/donation")).data,
  });

  useEffect(() => {
    if (data) setForm(toForm(data));
  }, [data]);

  const set = (key) => (e) =>
    setForm((f) => ({
      ...f,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const setSupporter = (i, key, value) =>
    setForm((f) => ({
      ...f,
      supporters: f.supporters.map((s, j) =>
        j === i ? { ...s, [key]: value } : s,
      ),
    }));

  const save = async (e) => {
    e.preventDefault();
    setAlert(null);

    const amounts = form.suggestedAmounts
      .split(/[,;\s]+/)
      .filter(Boolean)
      .map((a) => Number(a.replace(",", ".")));
    if (amounts.some((a) => !Number.isFinite(a) || a <= 0)) {
      setAlert({ color: "failure", msg: "Importi suggeriti non validi" });
      return;
    }

    setSaving(true);
    try {
      const { data: saved } = await axios.put("/api/donation", {
        ...form,
        suggestedAmounts: amounts,
        supporters: form.supporters
          .filter((s) => s.name.trim())
          .map((s) => ({ name: s.name.trim(), note: s.note.trim() })),
      });
      queryClient.setQueryData(["donation"], saved);
      setForm(toForm(saved));
      setAlert({ color: "success", msg: "Impostazioni donazioni salvate" });
    } catch (err) {
      console.error("Error saving donation settings", err);
      const res = err?.response?.data;
      // validation errors are spread into the response as { 0: { msg }, ... }
      const details = res
        ? Object.values(res)
            .filter((v) => v && typeof v === "object" && v.msg)
            .map((v) => v.msg)
            .join(", ")
        : null;
      setAlert({
        color: "failure",
        msg: details || getErrorStr(res?.err),
      });
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <Alert color="failure" className="dark:text-black">
        {getErrorStr(error?.response?.data?.err)}
      </Alert>
    );
  }
  if (isLoading || !form) return <Spinner />;

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <p>
        Queste impostazioni determinano cosa appare nella pagina{" "}
        <Link to="/donazioni" className="underline" target="_blank">
          /donazioni
        </Link>
        . Per le campagne condividi il link{" "}
        <code>https://www.vhfesuperiori.eu/donazioni</code>, così se cambia il
        conto basta aggiornarlo qui.
      </p>

      {alert && (
        <Alert
          color={alert.color}
          onDismiss={() => setAlert(null)}
          className="dark:text-black"
        >
          {alert.msg}
        </Alert>
      )}

      <div>
        <Label htmlFor="donation-description">Testo introduttivo</Label>
        <Textarea
          id="donation-description"
          rows={4}
          maxLength={3000}
          value={form.description}
          onChange={set("description")}
        />
      </div>

      <fieldset className="flex flex-col gap-3 rounded-lg border p-4 dark:border-gray-600">
        <legend className="px-2 font-bold">PayPal</legend>
        <div className="flex items-center gap-2">
          <Checkbox
            id="donation-paypal-enabled"
            checked={form.paypalEnabled}
            onChange={set("paypalEnabled")}
          />
          <Label htmlFor="donation-paypal-enabled">Mostra PayPal</Label>
        </div>
        <div>
          <Label htmlFor="donation-paypal-user">
            Link o nome utente PayPal.me
          </Label>
          <TextInput
            id="donation-paypal-user"
            placeholder="https://www.paypal.me/NomeUtente"
            value={form.paypalMeUser}
            onChange={set("paypalMeUser")}
          />
        </div>
        <div>
          <Label htmlFor="donation-amounts">
            Importi suggeriti in € (separati da virgola, max 8)
          </Label>
          <TextInput
            id="donation-amounts"
            placeholder="5, 10, 20, 50"
            value={form.suggestedAmounts}
            onChange={set("suggestedAmounts")}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border p-4 dark:border-gray-600">
        <legend className="px-2 font-bold">Bonifico bancario</legend>
        <div className="flex items-center gap-2">
          <Checkbox
            id="donation-bank-enabled"
            checked={form.bankEnabled}
            onChange={set("bankEnabled")}
          />
          <Label htmlFor="donation-bank-enabled">Mostra bonifico</Label>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label htmlFor="donation-iban">IBAN</Label>
            <TextInput
              id="donation-iban"
              placeholder="IT60 X054 2811 1010 0000 0123 456"
              value={form.iban}
              onChange={set("iban")}
            />
          </div>
          <div>
            <Label htmlFor="donation-holder">Intestatario</Label>
            <TextInput
              id="donation-holder"
              maxLength={100}
              value={form.bankHolder}
              onChange={set("bankHolder")}
            />
          </div>
          <div>
            <Label htmlFor="donation-bankname">Banca (facoltativo)</Label>
            <TextInput
              id="donation-bankname"
              maxLength={100}
              value={form.bankName}
              onChange={set("bankName")}
            />
          </div>
          <div>
            <Label htmlFor="donation-reason">Causale suggerita</Label>
            <TextInput
              id="donation-reason"
              maxLength={140}
              value={form.transferReason}
              onChange={set("transferReason")}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-lg border p-4 dark:border-gray-600">
        <legend className="px-2 font-bold">
          Sostenitori ({form.supporters.length})
        </legend>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Mostrati pubblicamente nella pagina. Inserisci solo chi ha dato il
          consenso.
        </p>
        {form.supporters.map((s, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: editable list without ids
          <div key={i} className="flex items-center gap-2">
            <TextInput
              className="flex-1"
              placeholder="Nominativo o nome"
              maxLength={100}
              value={s.name}
              onChange={(e) => setSupporter(i, "name", e.target.value)}
            />
            <TextInput
              className="flex-1"
              placeholder="Nota (facoltativa)"
              maxLength={200}
              value={s.note}
              onChange={(e) => setSupporter(i, "note", e.target.value)}
            />
            <Button
              color="failure"
              size="sm"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  supporters: f.supporters.filter((_, j) => j !== i),
                }))
              }
            >
              <FaTrash />
            </Button>
          </div>
        ))}
        <div>
          <Button
            color="light"
            size="sm"
            onClick={() =>
              setForm((f) => ({
                ...f,
                supporters: [...f.supporters, { name: "", note: "" }],
              }))
            }
          >
            <FaPlusCircle className="mr-1 mt-[2px]" />
            Aggiungi sostenitore
          </Button>
        </div>
      </fieldset>

      <div>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner size="sm" className="mr-2" />}
          Salva impostazioni donazioni
        </Button>
      </div>
    </form>
  );
};

export default DonationSettings;
