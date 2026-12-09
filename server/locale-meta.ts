// Translated <title>/description for every localized public page, read by the SEO
// shell injection for /es/…, /fr/…, etc. The same meta.ts files drive the client's
// usePageMeta, so the first server-rendered title and the client title always agree.

import type { PageMeta, PageMetaSet } from "../client/src/i18n";
import type { LocaleCode, LocalizedPath } from "../client/src/i18n/locales";
import about from "../client/src/i18n/pages/about/meta";
import blog from "../client/src/i18n/pages/blog/meta";
import contact from "../client/src/i18n/pages/contact/meta";
import e2VisaProcess from "../client/src/i18n/pages/e2-visa-process/meta";
import e2Fit from "../client/src/i18n/pages/e2-fit/meta";
import e2VisaFranchise from "../client/src/i18n/pages/e2-visa-franchise/meta";
import home from "../client/src/i18n/pages/home/meta";
import insurance from "../client/src/i18n/pages/insurance/meta";
import legal from "../client/src/i18n/pages/legal/meta";
import login from "../client/src/i18n/pages/login/meta";
import marketing from "../client/src/i18n/pages/marketing/meta";
import otherBusinesses from "../client/src/i18n/pages/other-businesses/meta";
import partnerReview from "../client/src/i18n/pages/partner-review/meta";
import partners from "../client/src/i18n/pages/partners/meta";
import privacyPolicy from "../client/src/i18n/pages/privacy-policy/meta";
import process from "../client/src/i18n/pages/process/meta";
import propertyManagement from "../client/src/i18n/pages/property-management/meta";
import quiz from "../client/src/i18n/pages/quiz/meta";
import realEstate from "../client/src/i18n/pages/real-estate/meta";
import requestFdd from "../client/src/i18n/pages/request-fdd/meta";
import team from "../client/src/i18n/pages/team/meta";
import telecom from "../client/src/i18n/pages/telecom/meta";
import terms from "../client/src/i18n/pages/terms/meta";
import territories from "../client/src/i18n/pages/territories/meta";
import whyNewDawn from "../client/src/i18n/pages/why-new-dawn/meta";

// Typed as a full Record, so adding a path to LOCALIZED_PATHS without its meta fails the type-check.
const META_BY_PATH: Record<LocalizedPath, PageMetaSet> = {
  "/": home,
  "/about": about,
  "/blog": blog,
  "/contact": contact,
  "/e-2-visa-process": e2VisaProcess,
  "/e2-fit": e2Fit,
  "/e2-visa-franchise": e2VisaFranchise,
  "/insurance": insurance,
  "/legal": legal,
  "/login": login,
  "/marketing": marketing,
  "/other-businesses": otherBusinesses,
  "/partner-review": partnerReview,
  "/partners": partners,
  "/privacy-policy": privacyPolicy,
  "/process": process,
  "/property-management": propertyManagement,
  "/quiz": quiz,
  "/real-estate": realEstate,
  "/request-fdd": requestFdd,
  "/team": team,
  "/telecom": telecom,
  "/terms": terms,
  "/territories": territories,
  "/why-new-dawn": whyNewDawn,
};

/** Title and description for an English path in a locale, or null if the page isn't localized. */
export function localizedPageMeta(path: string, locale: LocaleCode): PageMeta | null {
  const set = (META_BY_PATH as Record<string, PageMetaSet | undefined>)[path];
  return set ? set[locale] : null;
}
