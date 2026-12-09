import type { MarketingCopy } from ".";

const tr: MarketingCopy = {
  illustrative: "Örnek",
  hero: {
    // No "franchise" in eyebrows: they are uppercased, and under lang="tr" that dots the i ("FRANCHİSE").
    eyebrow: "Paketinize dahil",
    title: "Pazarlama motorunuz.",
    titleSoft: "New Dawn franchise sahipleri için tasarlandı.",
    subtitle:
      "Tek bir portalda bütün bir pazarlama departmanı; yalnızca New Dawn franchise sahipleri için geliştirilmiş, şirketimize özel teknolojiyle çalışır. Sistemlerimiz kampanyaları otomatikleştirir, içerik üretir ve müşteri erişiminizi optimize eder — insan dokunuşuyla — böylece pazarlama uzmanı olmanıza gerek kalmadan mülk yönetimi portföyünüzü büyütebilirsiniz.",
    howCta: "Nasıl çalıştığını görün",
    loginCta: "Pazarlama akademisini açın",
    phonePrompt: "Telefonla görüşmeyi mi tercih edersiniz?",
    call: (phone: string) => `Arayın: ${phone}`,
  },
  portal: {
    eyebrow: "Portal",
    title: "Tek portal.",
    titleSoft: "Tüm pazarlama kanalları.",
    lead: "Size özel franchise pazarlama akademiniz, işinizi büyütmek için komuta merkezinizdir. Teknolojimiz e-posta kampanyalarından sosyal medya içeriğine kadar her kanalda çalışır ve yalnızca New Dawn franchise sahipleri için geliştirilmiştir. Giriş sayfasından veya Apple uygulamasından erişin — her şey gerçek zamanlı olarak senkronize edilir.",
  },
  channels: {
    scraping: {
      title: "Ev sahibi verisi toplama",
      desc: "Size atanan bölgedeki ev sahiplerine ait verileri toplayarak potansiyel müşteriler bulun. Portalınızdan hedefli potansiyel müşteri listeleri oluşturun.",
    },
    "email-drip": {
      title: "Otomatik e-posta damla kampanyaları",
      desc: "Ev sahibi potansiyel müşterileri otomatik takip mesajlarıyla zaman içinde besleyen soğuk e-posta damla kampanyaları başlatın; hepsi portalınızdan yönetilir.",
    },
    sms: {
      title: "SMS ve kısa mesajla erişim",
      desc: "Otomatik kısa mesaj kampanyalarıyla ev sahiplerine doğrudan ulaşın. Tam takip ve yerleşik mevzuat uyumuyla, geniş ölçekte kişiselleştirilmiş mesajlaşma.",
    },
    social: {
      title: "Sosyal medya için yapay zekâ içeriği",
      desc: "Yapay zekâmız Facebook, X (Twitter) ve YouTube'da ilgi çekici içerikler üretip paylaşır — markanızı çok az çabayla aktif ve görünür tutar.",
    },
    mailers: {
      title: "Fiziksel posta gönderileri",
      desc: "Bölgenizdeki ev sahiplerini hedefleyen doğrudan posta kampanyalarını koordine edin. Tasarım, baskı ve dağıtımı portal yönetir.",
    },
    ppc: {
      title: "Tıklama başına ödemeli reklamlar",
      desc: "Hem ev sahiplerine hem de emlak danışmanlarına ulaşmak için hedefli PPC kampanyaları yürütün. Optimize edilmiş teklif verme ve hedefleme portal üzerinden yönetilir.",
    },
  },
  features: {
    eyebrow: "Sizin için tasarlandı",
    title: "Bir yazılımdan fazlası.",
    titleSoft: "Eksiksiz bir pazarlama ekibi.",
    lead: "Portal size yalnızca araçlar vermez — günün her saatinde akıllı analiz, strateji ve destek de sunar.",
  },
  featureItems: {
    "ai-recs": {
      title: "Akıllı kampanya önerileri",
      desc: "Portal, gerçek performans verilerine dayanarak başlatılacak yeni kampanyaları aktif olarak önerir ve mevcut kampanyalarınızı iyileştirmek için optimizasyonlar tavsiye eder.",
    },
    analytics: {
      title: "Kapsamlı analiz paneli",
      desc: "Her potansiyel müşteriyi, kampanyayı ve dönüşümü takip edin. Neyin işe yaradığını ve nereye daha fazla yatırım yapmanız gerektiğini tam olarak görün — hepsi tek bir yerde.",
    },
    "mobile-app": {
      title: "Hareket halindeyken Apple uygulaması",
      desc: "Özel Apple uygulamamızla hareket halindeyken potansiyel müşterileri inceleyin, sorulara yanıt verin ve kampanyaları yönetin.",
    },
    "agent-referral": {
      title: "Emlak danışmanı yönlendirme programı",
      desc: "Danışmanlar size yönlendirdikleri her ev sahibi için yönlendirme ücreti kazanır. Her şey portalınızda otomatik olarak takip edilir ve yönetilir.",
    },
    "ai-human": {
      title: "Yapay zekâ + insan dokunuşu",
      desc: "Yalnızca otomasyon yapmıyoruz — yapay zekânın verimliliğini, her adımda kaliteyi ve stratejiyi güvence altına alan deneyimli pazarlama profesyonelleriyle birleştiriyoruz.",
    },
    "support-247": {
      title: "7/24 strateji desteği",
      desc: "Ekibimiz kampanya stratejileri konusunda tavsiye vermek, sorunları gidermek ve bir sonraki adımınızı planlamanıza yardımcı olmak için günün her saatinde hizmetinizdedir.",
    },
  },
  panels: {
    recommendations: {
      title: "Öneriler",
      rows: [
        { label: "Yeni bir kampanya başlatın", chip: "Önerilen" },
        { label: "Mevcut bir kampanyayı optimize edin", chip: "Önerilen" },
        { label: "E-posta damla kampanyası", chip: "Yayında" },
      ],
    },
    dashboard: {
      title: "Panel",
      rows: [
        { label: "Potansiyel müşteriler", chip: "Takipte" },
        { label: "Kampanyalar", chip: "Takipte" },
        { label: "Dönüşümler", chip: "Takipte" },
      ],
    },
  },
  how: {
    eyebrow: "Nasıl çalışır",
    title: "Portaldan",
    titleSoft: "imzalı sözleşmeye.",
  },
  steps: {
    "step-login": {
      tag: "Giriş",
      title: "Pazarlama akademinize giriş yapın",
      desc: "Panelinize web sitesindeki giriş sayfasından veya Apple uygulamasından erişin.",
    },
    "step-choose": {
      tag: "Seçim",
      title: "Kampanyanızı seçin",
      desc: "E-posta damla kampanyaları, SMS, sosyal medya, posta gönderileri, PPC veya danışman yönlendirmeleri arasından seçim yapın — ya da bölgeniz için en iyi karışımı yapay zekânın önermesine izin verin.",
    },
    "step-launch": {
      tag: "Başlatma",
      title: "Başlatın ve otomatikleştirin",
      desc: "Kampanyalarınızı yayına alın. Siz işinize odaklanırken planlama, takip mesajları ve içerik üretimini yapay zekâ üstlenir.",
    },
    "step-track": {
      tag: "Takip",
      title: "Takip edin ve optimize edin",
      desc: "Potansiyel müşterileri, dönüşümleri ve yatırım getirisini (ROI) gerçek zamanlı izleyin. Portal, sonuçlarınızı en üst düzeye çıkarmak için ince ayarlar önerir.",
    },
    "step-close": {
      tag: "Kapanış",
      title: "Yeni sözleşmeler imzalayın",
      desc: "Gelen potansiyel müşterileri, ihtiyaç duyduğunuz her an ekibimizin desteğiyle imzalı mülk yönetimi sözleşmelerine dönüştürün.",
    },
  },
  realEstate: {
    eyebrow: "Emlak satışı",
    title: "Emlak alanında da potansiyel müşteri bulun.",
    titleSoft: "Aynı akademi, alıcılar ve satıcılar için.",
    lead: "Aynı pazarlama akademisi yalnızca mülk yönetimi müşterileri değil, alıcı ve satıcı bulmak için de işe yarar. Emlak aracılık şirketimiz aracılığıyla ek gelir elde edebilirsiniz.",
    cta: "Emlak satışı hakkında bilgi edinin",
  },
  realEstateItems: {
    "re-find": {
      title: "Alıcı ve satıcı bulun",
      desc: "El Paso ve çevresinde ev almak veya satmak isteyen kişileri bulmak için aynı potansiyel müşteri bulma araçlarını kullanın.",
    },
    "re-drip": {
      title: "Emlak damla kampanyaları",
      desc: "Pazarınızdaki potansiyel ev alıcılarını ve satıcılarını hedefleyen otomatik e-posta ve kısa mesaj kampanyaları başlatın.",
    },
    "re-ppc": {
      title: "Emlak için PPC",
      desc: "Ev alıcılarını ve satıcılarını hedefleyen tıklama başına ödemeli kampanyalar yürütün. Hedefleme ve optimizasyonu portal üstlenir.",
    },
  },
  cta: {
    eyebrow: "Sonraki adım",
    title: "Uygulamada görün.",
    titleSoft: "Giriş yapın veya bizden bir tanıtım isteyin.",
    lead: "Pazarlama akademisi her franchise'a dahildir. Keşfetmek için giriş yapın veya bir tanıtım için bizimle iletişime geçin.",
    login: "Portala giriş yapın",
    walkthrough: "Tanıtım isteyin",
  },
};

export default tr;
