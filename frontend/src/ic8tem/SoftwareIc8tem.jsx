import { useState } from "react";
import { Helmet } from "react-helmet";
import { useTranslation } from "react-i18next";
import { FaFacebook, FaGithub, FaYoutube } from "react-icons/fa";
import { FiDownload, FiExternalLink, FiImage } from "react-icons/fi";
import { SiKofi } from "react-icons/si";
import { IC8TEM_LINKS, IC8TEM_PROGRAMS } from "./programs";

const EXT = { target: "_blank", rel: "noopener noreferrer" };

const BTN_BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600";

const ProgramCard = ({ program, lang }) => {
  const { t } = useTranslation();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
      <a
        href={program.detailsUrl}
        {...EXT}
        className="group relative block aspect-[8/5] w-full overflow-hidden bg-gray-100 dark:bg-gray-700"
        aria-label={t("ic8tem.openDetails", { name: program.name })}
      >
        {imgFailed ? (
          <span className="flex h-full w-full items-center justify-center text-gray-400 dark:text-gray-500">
            <FiImage className="h-10 w-10" aria-hidden="true" />
          </span>
        ) : (
          <img
            src={program.image}
            alt={t("ic8tem.screenshotAlt", { name: program.name })}
            loading="lazy"
            decoding="async"
            width="960"
            height="600"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        )}
      </a>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {program.name}
          </h3>
          <p className="mt-0.5 font-medium text-cyan-800 dark:text-cyan-300">
            {program.tagline[lang]}
          </p>
        </div>
        <p>
          <span className="inline-block rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-900 dark:bg-cyan-900/50 dark:text-cyan-200">
            {program.bands}
          </span>
        </p>
        <p className="flex-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          {program.description[lang]}
        </p>

        <div className="mt-1 grid grid-cols-2 gap-2">
          <a
            href={program.downloadUrl}
            {...EXT}
            className={`${BTN_BASE} col-span-2 bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500`}
          >
            <FiDownload aria-hidden="true" />
            {t("ic8tem.download")}
          </a>
          <a
            href={program.detailsUrl}
            {...EXT}
            className={`${BTN_BASE} border border-gray-300 text-gray-800 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700`}
          >
            <FiExternalLink aria-hidden="true" />
            {t("ic8tem.details")}
          </a>
          <a
            href={program.githubUrl}
            {...EXT}
            className={`${BTN_BASE} border border-gray-300 text-gray-800 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700`}
          >
            <FaGithub aria-hidden="true" />
            GitHub
          </a>
        </div>
      </div>
    </article>
  );
};

const Section = ({ title, subtitle, programs, lang }) => (
  <section className="mb-12">
    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
      {title}
    </h2>
    <p className="mb-5 mt-1 max-w-3xl text-gray-600 dark:text-gray-400">
      {subtitle}
    </p>
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {programs.map((p) => (
        <ProgramCard key={p.id} program={p} lang={lang} />
      ))}
    </div>
  </section>
);

const SoftwareIc8tem = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("it") ? "it" : "en";

  const vhf = IC8TEM_PROGRAMS.filter((p) => p.group === "vhf");
  const other = IC8TEM_PROGRAMS.filter((p) => p.group !== "vhf");

  const links = [
    {
      href: IC8TEM_LINKS.site,
      label: t("ic8tem.linkSite"),
      Icon: FiExternalLink,
    },
    {
      href: IC8TEM_LINKS.facebook,
      label: t("ic8tem.linkFacebook"),
      Icon: FaFacebook,
    },
    { href: IC8TEM_LINKS.youtube, label: "YouTube", Icon: FaYoutube },
    { href: IC8TEM_LINKS.kofi, label: "Ko-fi", Icon: SiKofi },
  ];

  return (
    <>
      <Helmet>
        <title>{t("ic8tem.pageTitle")} - VHF e Superiori</title>
        <meta name="description" content={t("ic8tem.metaDescription")} />
      </Helmet>

      <div className="min-h-screen bg-gray-50 py-6 dark:bg-gray-900 sm:py-8">
        <div className="mx-auto max-w-7xl px-4">
          <header className="mb-10 rounded-xl bg-white p-5 shadow-lg dark:bg-gray-800 sm:p-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t("ic8tem.title")}
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-700 dark:text-gray-300">
              {t("ic8tem.intro")}
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[
                "ic8tem.badgeFree",
                "ic8tem.badgePlatforms",
                "ic8tem.badgeLanguages",
                "ic8tem.badgeUpdate",
              ].map((k) => (
                <li
                  key={k}
                  className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-100"
                >
                  {t(k)}
                </li>
              ))}
            </ul>
            <a
              href={IC8TEM_LINKS.site}
              {...EXT}
              className={`${BTN_BASE} mt-5 w-full bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 sm:w-auto`}
            >
              <FiExternalLink aria-hidden="true" />
              {t("ic8tem.visitSite")}
            </a>
          </header>

          <Section
            title={t("ic8tem.sectionVhf")}
            subtitle={t("ic8tem.sectionVhfDesc")}
            programs={vhf}
            lang={lang}
          />
          <Section
            title={t("ic8tem.sectionOther")}
            subtitle={t("ic8tem.sectionOtherDesc")}
            programs={other}
            lang={lang}
          />

          <footer className="rounded-xl bg-white p-5 shadow-lg dark:bg-gray-800 sm:p-8">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {t("ic8tem.followTitle")}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {links.map(({ href, label, Icon }) => (
                <li key={href}>
                  <a
                    href={href}
                    {...EXT}
                    className={`${BTN_BASE} w-full border border-gray-300 text-gray-800 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700`}
                  >
                    <Icon aria-hidden="true" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-3xl text-gray-700 dark:text-gray-300">
              {t("ic8tem.thanks")}
            </p>
          </footer>
        </div>
      </div>
    </>
  );
};

export default SoftwareIc8tem;
