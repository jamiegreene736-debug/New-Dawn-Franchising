import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// server/page-shells.ts has no /privacy-policy entry, so English is written from the page heading.
const meta: PageMetaSet = {
  en: {
    title: "Privacy Policy | New Dawn Franchising",
    description:
      "How New Dawn Franchising collects, uses and protects the personal information of website visitors and franchise inquirers, and the rights and choices you have.",
  },
  es: {
    title: "Política de Privacidad | New Dawn Franchising",
    description:
      "Cómo New Dawn Franchising recopila, utiliza y protege la información personal de los visitantes del sitio web y de las personas que consultan sobre la franquicia, y los derechos y opciones que usted tiene.",
  },
  fr: {
    title: "Politique de confidentialité | New Dawn Franchising",
    description:
      "Comment New Dawn Franchising collecte, utilise et protège les informations personnelles des visiteurs du site et des personnes qui s’informent sur la franchise, et les droits et choix dont vous disposez.",
  },
  zh: {
    title: "隐私政策 | New Dawn Franchising",
    description: "New Dawn Franchising 如何收集、使用和保护网站访问者及特许经营咨询者的个人信息，以及您享有的权利和选择。",
  },
  ja: {
    title: "プライバシーポリシー | New Dawn Franchising",
    description:
      "New Dawn Franchising がウェブサイト訪問者およびフランチャイズに関するお問い合わせをいただいた方の個人情報をどのように収集・利用・保護するか、またお客様の権利と選択肢についてご説明します。",
  },
  ko: {
    title: "개인정보 처리방침 | New Dawn Franchising",
    description:
      "New Dawn Franchising이 웹사이트 방문자 및 프랜차이즈 문의자의 개인정보를 수집·이용·보호하는 방법과 귀하의 권리 및 선택 사항을 안내합니다.",
  },
  tr: {
    title: "Gizlilik Politikası | New Dawn Franchising",
    description:
      "New Dawn Franchising'in web sitesi ziyaretçilerinin ve franchise hakkında bilgi talep edenlerin kişisel bilgilerini nasıl topladığı, kullandığı ve koruduğu ile sahip olduğunuz haklar ve seçenekler.",
  },
};

export default meta;
