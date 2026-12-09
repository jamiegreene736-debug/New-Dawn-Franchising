import type { E2VisaFranchiseCopy } from ".";

const tr: E2VisaFranchiseCopy = {
  hero: {
    // Avoids the word "franchise": the eyebrow is uppercased, and under lang="tr" that renders "FRANCHİSE".
    eyebrow: "E-2 yatırımcıları için",
    title: "E-2 vizesi için kurulmuş franchise veren.",
    titleSoft: "Gerçek bir ABD işletmesine sahip olun ve onu yönetin.",
    lead:
      "New Dawn Franchising, E-2 anlaşmalı yatırımcı vizesiyle yatırım yapanlar için tasarlanmış, çok sektörlü bir franchise verendir. Yinelenen gelir sağlayan üç franchise'tan birini seçin: Mülk Yönetimi, Telekom veya Sigorta. Banka hesabını siz idare eder, ödemeleri siz yapar ve kilit kararları siz verirsiniz. New Dawn, günlük operasyonları sizin yönetiminiz altında uygular.",
    why: "Neden E-2 vizesi?",
    fdd: "FDD'yi talep edin",
  },
  builtFor: {
    eyebrow: "E-2 için tasarlandı",
    title: "E-2 şartları etrafında tasarlandı.",
    titleSoft: "Yapı, işletme modeli ve teknoloji.",
    lead:
      "Hukuki yapımız, işletme modelimiz ve kendi geliştirdiğimiz teknoloji, güvenilir bir E-2 başvurusunun ihtiyaç duyduğu unsurları yansıtır; böylece sağlam bir temelden başlarsınız. (Bu bilgiler yalnızca bilgilendirme amaçlıdır; hukuki veya göçmenlik danışmanlığı değildir.)",
    requirements: {
      substantial: {
        title: "Önemli miktarda yatırım",
        desc: "Franchise yatırımı $225,000 ile başlar; bu, E-2'nin önemli miktar ölçütünü karşılayacak şekilde belirlenmiş, yapılandırılmış bir tutardır.",
      },
      "at-risk": {
        title: "Gerçekten risk altındaki sermaye",
        desc: "Yatırımınız gerçek, faal bir ABD işletmesini finanse eder ve E-2'nin \"risk altında olma\" şartını karşılar.",
      },
      direct: {
        title: "İşletmeyi siz yönetir ve geliştirirsiniz",
        desc: "Franchise'ın sahibi sizsiniz; banka hesabını idare eder, ödemeleri yapar, işe alımları onaylar ve kilit kararları verirsiniz. New Dawn, günlük operasyonları sizin yönetiminiz altında uygular.",
      },
      marginal: {
        title: "Marjinal bir işletmeden fazlası",
        desc: "Üç sektör de pasif varlıklar değil, gerçek ve sürekli faaliyet yaratmak üzere kurulmuş, yinelenen gelir sağlayan işletmelerdir.",
      },
      treaty: {
        title: "Anlaşmalı ülke vatandaşlarına açık",
        desc: "E-2 vizesi 80'den fazla anlaşmalı ülkenin vatandaşlarına açıktır. Uygunluğunuzu teyit etmenize yardımcı oluyoruz.",
      },
    },
    roles: {
      heading: "Kim ne yapar",
      rows: {
        bank: { label: "Banka hesabı", who: "Siz" },
        payments: { label: "Ödemeler", who: "Siz" },
        hiring: { label: "İşe alım onayları", who: "Siz" },
        decisions: { label: "Kilit kararlar", who: "Siz" },
        operations: { label: "Günlük operasyonlar", who: "New Dawn, sizin yönetiminizde" },
      },
    },
  },
  verticals: {
    eyebrow: "Üç sektör",
    title: "Franchise sektörünüzü seçin.",
    titleSoft: "Yinelenen gelir sağlayan üç sektör.",
    lead:
      "Yinelenen gelire, belgelenmiş işletme sistemlerine, denetim kontrolüne, personel istihdamına ve yenilemeye hazır raporlamaya elverişli üç sektör seçtik; bunlar güvenilir bir E-2 işletmesini destekleyen özelliklerdir.",
    items: {
      "property-management": {
        title: "Mülk Yönetimi",
        desc: "Yerel uygulama ekipleri ve mülk sahibi düzeyinde raporlama ile uzun vadeli kiralama yönetimi operasyonları.",
        explore: "Mülk Yönetimi'ni keşfedin",
      },
      telecom: {
        title: "Telekom",
        desc: "Merkezi sistemler, satış iş akışları ve denetim panolarıyla desteklenen, yinelenen hizmete dayalı telekom operasyonları.",
        explore: "Telekom'u keşfedin",
      },
      insurance: {
        title: "Sigorta",
        desc: "Mevzuata uygun denetim, müşteri hizmeti ve yinelenen gelir etrafında tasarlanmış sigorta sektörü franchise operasyonları.",
        explore: "Sigorta'yı keşfedin",
      },
    },
  },
  faq: {
    eyebrow: "SSS",
    title: "Sık sorulan sorular.",
    titleSoft: "Net yanıtlar.",
    items: {
      what: {
        q: "\"E-2 vizesi için kurulmuş franchise veren\" ne demektir?",
        a: "Çoğu franchise, E-2 vizesine uygun düşen genel amaçlı işletmelerdir. New Dawn Franchising ise en baştan E-2 şartları etrafında tasarlandı: sahip olup yöneteceğiniz gerçek ve faal bir işletmeye önemli miktarda ve risk altında yapılan bir yatırım; sahibin denetimine ve düzenli belgelemeye uygun şekilde yapılandırılmıştır.",
      },
      verticals: {
        q: "New Dawn hangi franchise sektörlerini sunuyor?",
        a: "E-2'ye uygunlukları nedeniyle seçilmiş, yinelenen gelir sağlayan üç sektör: Mülk Yönetimi, Telekom ve Sigorta. Keşif sürecinde hedeflerinize en uygun olanı seçersiniz.",
      },
      invest: {
        q: "Ne kadar yatırım yapmam gerekiyor?",
        a: "Franchise yatırımı $225,000 ile başlar ve E-2'nin önemli miktarda yatırım şartını karşılayacak şekilde yapılandırılmıştır. Finansman seçenekleri mevcuttur.",
      },
      "who-directs": {
        q: "İşletmeyi kim yönetir: franchise alan mı, New Dawn mı?",
        a: "İşletmeyi franchise alan yönetir. Banka hesabını siz kontrol eder, tüm ödemeleri yapar, işe alımları ve önemli kararları onaylar ve stratejiyi belirlersiniz. New Dawn, günlük operasyonları sizin yönetiminiz altında uygular ve size rapor verir; işletmenize sahip olmaz, onu kontrol etmez veya yönetmez.",
      },
      "director-led": {
        q: "İşletmeyi günlük olarak ben mi yürütmek zorundayım?",
        a: "Hayır. Her sektör, işletmenin yöneticisi ve karar vericisi siz olacak şekilde yapılandırılmıştır. Sahip olarak kontrolü elinizde tutar, banka hesabını idare eder ve ödemeleri yaparsınız; New Dawn'ın eğitimli yerel ekibi ise günlük işleri sizin yönetiminiz altında yürütür.",
      },
      live: {
        q: "İşletmeyi uzaktan denetleyebilir miyim?",
        a: "New Dawn'ın merkezi El Paso, Teksas'tadır. Şartları karşılayan E-2 sahipleri, franchise üzerindeki üst düzey denetimi uzaktan sürdürebilir. Nerede bulunmayı planladığınızı ve E-2 kapsamındaki sorumluluklarınızı avukatınızla gözden geçirin.",
      },
    },
  },
  cta: {
    title: "Üç sektörü karşılaştırın.",
    titleSoft: "FDD ile başlayın.",
    lead:
      "Franchise Açıklama Belgesi'ni (FDD) talep edin ve bir tanışma görüşmesi planlayın. Üç sektörü karşılaştırmanıza ve E-2 stratejinize en uygun olanı bulmanıza yardımcı olacağız.",
    process: "E-2 sürecini görün",
    fdd: "FDD'yi talep edin",
  },
};

export default tr;
