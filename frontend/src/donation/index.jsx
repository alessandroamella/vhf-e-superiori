import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Alert, Button, Card } from "flowbite-react";
import PropTypes from "prop-types";
import { useState } from "react";
import ReactGA from "react-ga4";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import {
  FaCheck,
  FaCopy,
  FaHeart,
  FaPaypal,
  FaUniversity,
} from "react-icons/fa";
import ReactPlaceholder from "react-placeholder";
import { getErrorStr } from "../shared";

const formatIban = (iban) => iban.replace(/(.{4})/g, "$1 ").trim();

const formatAmount = (n) =>
  new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);

const CopyField = ({ label, value, display }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Clipboard error", err);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-700">
      <div className="min-w-0">
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        <p className="break-all font-mono text-lg font-semibold text-gray-900 dark:text-white">
          {display || value}
        </p>
      </div>
      <Button
        size="sm"
        color={copied ? "success" : "light"}
        onClick={copy}
        className="shrink-0"
      >
        {copied ? (
          <FaCheck className="mr-1 mt-[2px]" />
        ) : (
          <FaCopy className="mr-1 mt-[2px]" />
        )}
        {copied ? t("donateCopied") : t("donateCopy")}
      </Button>
    </div>
  );
};

CopyField.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  display: PropTypes.string,
};

const trackPaypal = (amount) =>
  ReactGA.event({
    category: "Donation",
    action: "PayPal",
    label: amount ? String(amount) : "free",
  });

const Donation = () => {
  const { t } = useTranslation();

  const {
    data: settings,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["donation"],
    queryFn: async () => {
      const { data } = await axios.get("/api/donation");
      return data;
    },
  });

  const paypalBase = settings?.paypalMeUser
    ? `https://www.paypal.me/${encodeURIComponent(settings.paypalMeUser)}`
    : null;
  const showPaypal = settings?.paypalEnabled && paypalBase;
  const showBank = settings?.bankEnabled && settings?.iban;
  const supporters = settings?.supporters || [];

  return (
    <>
      <Helmet>
        <title>{t("donatePageTitle")} - VHF e Superiori</title>
      </Helmet>

      <div className="w-full h-full pb-24 dark:text-white dark:bg-gray-900">
        <div className="mx-auto px-4 w-full max-w-5xl py-12">
          <h1 className="mb-6 flex items-center gap-3 text-3xl font-bold md:text-4xl">
            <FaHeart className="text-red-500" />
            {t("donatePageTitle")}
          </h1>

          {error && (
            <Alert color="failure" className="mb-6 dark:text-black">
              {getErrorStr(error?.response?.data?.err)}
            </Alert>
          )}

          <ReactPlaceholder
            type="text"
            rows={8}
            showLoadingAnimation
            ready={!isLoading}
          >
            {settings && (
              <>
                <p className="mb-8 whitespace-pre-line text-lg text-gray-700 dark:text-gray-300">
                  {settings.description}
                </p>

                {!showPaypal && !showBank && (
                  <Alert color="info" className="mb-6 dark:text-black">
                    {t("donateNoMethods")}
                  </Alert>
                )}

                <div
                  className={`grid gap-6 ${
                    showPaypal && showBank ? "md:grid-cols-2" : ""
                  }`}
                >
                  {showPaypal && (
                    <Card>
                      <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                        <FaPaypal className="text-[#003087] dark:text-blue-400" />
                        PayPal
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        {t("donatePaypalDesc")}
                      </p>
                      {settings.suggestedAmounts?.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-3">
                          {settings.suggestedAmounts.map((amount) => (
                            <Button
                              key={amount}
                              as="a"
                              href={`${paypalBase}/${amount}EUR`}
                              target="_blank"
                              rel="noopener noreferrer"
                              color="warning"
                              size="lg"
                              className="min-w-24 font-bold"
                              onClick={() => trackPaypal(amount)}
                            >
                              {formatAmount(amount)}
                            </Button>
                          ))}
                        </div>
                      )}
                      {/* "other amount" only makes sense next to suggested ones */}
                      <Button
                        as="a"
                        href={paypalBase}
                        target="_blank"
                        rel="noopener noreferrer"
                        color={
                          settings.suggestedAmounts?.length
                            ? "light"
                            : "warning"
                        }
                        size={settings.suggestedAmounts?.length ? "md" : "lg"}
                        className={
                          settings.suggestedAmounts?.length ? "" : "font-bold"
                        }
                        onClick={() => trackPaypal(null)}
                      >
                        {settings.suggestedAmounts?.length ? (
                          t("donateOtherAmount")
                        ) : (
                          <span className="flex items-center gap-2">
                            <FaPaypal />
                            {t("donateWithPaypal")}
                          </span>
                        )}
                      </Button>
                    </Card>
                  )}

                  {showBank && (
                    <Card>
                      <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                        <FaUniversity className="text-gray-700 dark:text-gray-300" />
                        {t("donateBankTransfer")}
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        {t("donateBankDesc")}
                      </p>
                      <div className="flex flex-col gap-3">
                        {settings.bankHolder && (
                          <CopyField
                            label={t("donateHolder")}
                            value={settings.bankHolder}
                          />
                        )}
                        <CopyField
                          label="IBAN"
                          value={settings.iban}
                          display={formatIban(settings.iban)}
                        />
                        {settings.transferReason && (
                          <CopyField
                            label={t("donateReason")}
                            value={settings.transferReason}
                          />
                        )}
                        {settings.bankName && (
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t("donateBank")}: {settings.bankName}
                          </p>
                        )}
                      </div>
                    </Card>
                  )}
                </div>

                {supporters.length > 0 && (
                  <section className="mt-12">
                    <h2 className="mb-2 text-2xl font-bold">
                      {t("donateSupportersTitle")}
                    </h2>
                    <p className="mb-4 text-gray-600 dark:text-gray-400">
                      {t("donateSupportersDesc")}
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {supporters.map((s, i) => (
                        <li
                          // biome-ignore lint/suspicious/noArrayIndexKey: static list, names may repeat
                          key={i}
                          className="rounded-full bg-yellow-100 px-4 py-1 text-gray-900 dark:bg-yellow-900 dark:text-yellow-100"
                          title={s.note || undefined}
                        >
                          <span className="font-semibold">{s.name}</span>
                          {s.note && (
                            <span className="ml-1 text-sm opacity-75">
                              · {s.note}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </ReactPlaceholder>
        </div>
      </div>
    </>
  );
};

export default Donation;
