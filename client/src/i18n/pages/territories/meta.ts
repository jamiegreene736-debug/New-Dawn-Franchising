import type { PageMetaSet } from "@/i18n";

// <title> and meta description per locale. The server's SEO shell reads these too.
// en is the page's own SEO copy (formerly set by hand in territories.tsx).
const meta: PageMetaSet = {
  en: {
    title: "Where You Operate | Territories & Nationwide Verticals | New Dawn Franchising",
    description:
      "Each New Dawn vertical has its own footprint: Property Management runs in defined local territories (El Paso, TX), while Telecom and Insurance are recurring-revenue businesses that serve clients across the United States. Investment from $225,000.",
  },
  es: {
    title: "Dónde opera | Territorios y sectores a nivel nacional | New Dawn Franchising",
    description:
      "Cada sector de New Dawn tiene su propio alcance: Administración de Propiedades opera en territorios locales definidos (El Paso, TX), mientras que Telecomunicaciones y Seguros son negocios de ingresos recurrentes que atienden a clientes en todo Estados Unidos. Inversión desde $225,000.",
  },
  fr: {
    title: "Où vous exercez | Territoires et secteurs nationaux | New Dawn Franchising",
    description:
      "Chaque secteur de New Dawn a sa propre empreinte : la gestion immobilière s’exerce dans des territoires locaux définis (El Paso, TX), tandis que les télécommunications et l’assurance sont des activités à revenus récurrents qui servent des clients partout aux États-Unis. Investissement à partir de $225,000.",
  },
  zh: {
    title: "经营范围 | 经营区域与全国性业务 | New Dawn Franchising",
    description:
      "New Dawn 的每个行业都有各自的经营范围：物业管理在划定的本地区域内运营（德克萨斯州埃尔帕索），而电信和保险是服务全美客户的经常性收入业务。投资额 $225,000 起。",
  },
  ja: {
    title: "事業エリア | テリトリーと全米展開の業種 | New Dawn Franchising",
    description:
      "New Dawnの各業種には、それぞれの事業エリアがあります。不動産管理は定められた地域テリトリー（テキサス州エルパソ）で運営され、テレコムと保険は全米の顧客にサービスを提供する継続収益型の事業です。投資額は$225,000から。",
  },
  ko: {
    title: "사업 지역 | 지역 및 전국 단위 업종 | New Dawn Franchising",
    description:
      "New Dawn의 각 업종은 고유한 사업 범위를 갖습니다. 부동산 관리는 지정된 지역(텍사스주 엘패소)에서 운영되며, 통신과 보험은 미국 전역의 고객에게 서비스를 제공하는 반복 수익 사업입니다. 투자 금액은 $225,000부터입니다.",
  },
  tr: {
    title: "Nerede faaliyet gösterirsiniz | Bölgeler ve ülke çapındaki sektörler | New Dawn Franchising",
    description:
      "New Dawn'ın her sektörünün kendi faaliyet alanı vardır: Mülk Yönetimi tanımlı yerel bölgelerde (El Paso, TX) faaliyet gösterirken Telekom ve Sigorta, Amerika Birleşik Devletleri genelinde müşterilere hizmet veren yinelenen gelir işleridir. Yatırım $225,000'dan başlar.",
  },
};

export default meta;
