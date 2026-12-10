import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// server/page-shells.ts has no /login entry, so English is written from the page heading.
const meta: PageMetaSet = {
  en: {
    title: "Log in | New Dawn Franchising",
    description: "Sign in to the New Dawn Franchising broker portal, franchisee academy or CRM.",
  },
  es: {
    title: "Iniciar sesión | New Dawn Franchising",
    description: "Inicie sesión en el portal de brókers, la academia del franquiciado o el CRM de New Dawn Franchising.",
  },
  fr: {
    title: "Connexion | New Dawn Franchising",
    description: "Connectez-vous au portail courtiers, à l’académie des franchisés ou au CRM de New Dawn Franchising.",
  },
  zh: {
    title: "登录 | New Dawn Franchising",
    description: "登录 New Dawn Franchising 经纪人门户、加盟商学院或 CRM。",
  },
  ja: {
    title: "ログイン | New Dawn Franchising",
    description: "New Dawn Franchising のブローカーポータル、フランチャイジー・アカデミー、または CRM にログインします。",
  },
  ko: {
    title: "로그인 | New Dawn Franchising",
    description: "New Dawn Franchising 브로커 포털, 가맹점주 아카데미 또는 CRM에 로그인합니다.",
  },
  tr: {
    title: "Giriş yap | New Dawn Franchising",
    description: "New Dawn Franchising broker portalına, franchise alan akademisine veya CRM'e giriş yapın.",
  },
};

export default meta;
