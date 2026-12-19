import type { E2VisaFranchiseCopy } from ".";

const tr: E2VisaFranchiseCopy = {
  hero: {
    // Avoids the word "franchise": the eyebrow is uppercased, and under lang="tr" that renders "FRANCHİSE".
    eyebrow: "E-2 yatırımcıları için",
    title: "E-2 vizesi için kurulmuş franchise veren.",
    titleSoft: "Gerçek bir ABD işletmesine sahip olun ve onu yönetin.",
    lead: "Yönetim sözleşmeleri size aittir. Bütçeyi ve önemli kararları siz belirlersiniz. New Dawn işletme sözleşmesi kapsamında kiralama, kiracı talepleri ve bakımı yönetir.",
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
        desc: "Franchise yatırımı $295,000 ile başlar; bu, E-2'nin önemli miktar ölçütünü karşılayacak şekilde belirlenmiş, yapılandırılmış bir tutardır.",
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
        title: "Mülk yönetimi",
        desc: "Uygun konut ve havuz rotalarını sorun. Mülk yönetimi ekibimiz El Paso, Teksas’ta çalışır.",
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
    eyebrow: "New Dawn",
    title: "Franchise modellerini karşılaştırın",
    titleSoft: "",
    lead: "Günlük işleri kim yürütür?",
    items: {
      "property-management": {
        title: "Mülk Yönetimi",
        desc: "Yerel uygulama ekipleri ve mülk sahibi düzeyinde raporlama ile uzun vadeli kiralama yönetimi operasyonları.",
        explore: "Mülk Yönetimi'ni keşfedin",
      },
      poolService: {
        title: "Havuz bakımı",
        desc: "50 sözleşmeli havuzun bakımını siz yaparsınız. New Dawn uygulamalı eğitim verir. Başlamadan önce havuz bakım ruhsatı gerekir.",
        explore: "Havuz bakımı",
      },
      eb5: {
        title: "EB-5 portföyü",
        desc: "El Paso projesinde 10 kira yönetimi sözleşmesi ve 260 havuz hesabı planlanıyor. New Dawn günlük işleri sizin yönetiminizde yürütür.",
        explore: "EB-5 portföyü",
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
        a: "Mülk yönetimi · Havuz bakımı · EB-5 portföyü",
      },
      invest: {
        q: "Ne kadar yatırım yapmam gerekiyor?",
        a: "FDD talep edin · Bize ulaşın",
      },
      "who-directs": {
        q: "İşletmeyi kim yönetir: franchise alan mı, New Dawn mı?",
        a: "Yönetim sözleşmeleri size aittir. Bütçeyi ve önemli kararları siz belirlersiniz. New Dawn işletme sözleşmesi kapsamında kiralama, kiracı talepleri ve bakımı yönetir.",
      },
      "director-led": {
        q: "İşletmeyi günlük olarak ben mi yürütmek zorundayım?",
        a: "Yönetim sözleşmeleri size aittir. Bütçeyi ve önemli kararları siz belirlersiniz. New Dawn işletme sözleşmesi kapsamında kiralama, kiracı talepleri ve bakımı yönetir. 50 sözleşmeli havuzun bakımını siz yaparsınız. New Dawn uygulamalı eğitim verir. Başlamadan önce havuz bakım ruhsatı gerekir.",
      },
      live: {
        q: "İşletmeyi uzaktan denetleyebilir miyim?",
        a: "New Dawn'ın merkezi El Paso, Teksas'tadır. Şartları karşılayan E-2 sahipleri, franchise üzerindeki üst düzey denetimi uzaktan sürdürebilir. Nerede bulunmayı planladığınızı ve E-2 kapsamındaki sorumluluklarınızı avukatınızla gözden geçirin.",
      },
    },
  },
  cta: {
    title: "Franchise modellerini karşılaştırın",
    titleSoft: "",
    lead: "Mülk yönetimi · Havuz bakımı · EB-5 portföyü",
    process: "E-2 sürecini görün",
    fdd: "FDD'yi talep edin",
  },
};

export default tr;
