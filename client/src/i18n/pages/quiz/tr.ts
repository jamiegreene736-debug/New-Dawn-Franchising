import type { QuizCopy } from ".";

const tr: QuizCopy = {
  eyebrow: "Hazırlık testi",
  title: "Franchise hazırlık testi.",
  titleSoft: "Nerede durduğunuzu görün.",
  lead: (count: number) =>
    `New Dawn franchise modeline ne kadar uyduğunuzu görmek için ${count} soruyu yanıtlayın.`,

  results: "Sonuçlar",
  questionOf: (n: number, total: number) => `Soru ${n} / ${total}`,
  progressLabel: "Test ilerlemesi",

  questions: {
    investment: {
      question: "ABD'deki bir işletmeye ne kadar sermaye yatırmaya hazırsınız?",
      subtitle: "Bu, durumunuza hangi franchise seviyesinin uyduğunu anlamamıza yardımcı olur.",
      answers: ["$100,000'ın altında", "$100,000 – $200,000", "$200,000 – $400,000", "$400,000'ın üzerinde"],
    },
    timeline: {
      question: "ABD'deki işinize ne zaman başlamak istiyorsunuz?",
      subtitle: "",
      answers: ["Önümüzdeki 3 ay içinde", "3 ila 6 ay içinde", "6 ila 12 ay içinde", "12 aydan daha sonra"],
    },
    visa: {
      question: "ABD'deki mevcut göçmenlik statünüz nedir?",
      subtitle: "Durumunuzu en iyi tanımlayan seçeneği seçin.",
      answers: [
        "ABD'ye girmek veya ABD'de kalmak için E-2 vizesine ihtiyacım var",
        "Farklı bir vizem var ve E-2'ye geçmek istiyorum",
        "ABD vatandaşıyım veya daimi oturum iznim var",
        "Henüz emin değilim",
      ],
    },
    involvement: {
      question: "Günlük operasyonlara ne kadar dahil olmak istiyorsunuz?",
      subtitle: "",
      answers: [
        "Yönetici olarak — uygulamayı uzman bir ekibin yürütmesini istiyorum",
        "Yalnızca gözetim — raporları inceler ve önemli kararları veririm",
        "Kısmen dahil — bazı görevlerde yardımcı olurum",
        "Tamamen uygulamalı — her şeyi kendim yapmak istiyorum",
      ],
    },
    experience: {
      question: "Mülk yönetimi veya gayrimenkul alanında deneyiminiz var mı?",
      subtitle: "",
      answers: [
        "Evet, önemli düzeyde deneyimim var",
        "Biraz deneyimim var veya ilgili bir sektörden geliyorum",
        "Hayır, ama öğrenmeye çok istekliyim",
        "Hayır ve öğrenmek istemiyorum — işin benim için yürütülmesini istiyorum",
      ],
    },
    location: {
      question: "Teksas'ta bir franchise bölgesine açık mısınız?",
      subtitle: "",
      answers: [
        "Evet, Teksas ilk tercihim",
        "Evet, Teksas'a açığım",
        "Düşünebilirim ama diğer eyaletleri tercih ederim",
        "Hayır, yalnızca diğer eyaletlerle ilgileniyorum",
      ],
    },
    goal: {
      question: "Bu yatırımdaki temel hedefiniz nedir?",
      subtitle: "",
      answers: [
        "E-2 vizesine uygun bir işletme kurmak",
        "Mülk yönetimi yoluyla istikrarlı gelir elde etmek",
        "Yatırımlarımı ABD pazarına çeşitlendirmek",
        "Hâlâ seçenekleri araştırıyorum",
      ],
    },
  },

  tiers: {
    strong: {
      title: "Güçlü uyum",
      subtitle: "Yanıtlarınıza göre New Dawn franchise modeli için güçlü bir aday gibi görünüyorsunuz.",
      details: [
        "Yatırım aralığınız ve zaman planınız franchise gerekliliklerimizle iyi örtüşüyor.",
        "Yönetimi sizin üstlendiğiniz, uygulamanın ise profesyonellerce yürütüldüğü bir işletme tercihiniz, bölge temsilcisi modelimizle örtüşüyor.",
        "Teksas, uzun vadeli kiralık mülk yönetimi için harika bir pazar — ve siz de buna açıksınız.",
        "Tanıtım sunumunu talep etmenizi ve bir tanışma görüşmesi planlamanızı öneririz.",
      ],
    },
    good: {
      title: "Olası uyum",
      subtitle:
        "İdeal franchise yatırımcılarımızla birçok ortak özelliğe sahipsiniz. Bazı konuların daha ayrıntılı konuşulması gerekebilir.",
      details: [
        "Bazı tercihlerinizin veya koşullarınızın modelimizle uyumlu hale getirilmesi gerekebilir.",
        "Ekibimizle bir görüşme, bunun doğru yol olup olmadığını netleştirmenize yardımcı olabilir.",
        "Size işletme modelini anlatmaktan ve sorularınızı yanıtlamaktan memnuniyet duyarız.",
        "Franchise'ın nasıl işlediğini daha iyi anlamak için tanıtım sunumunu talep edin.",
      ],
    },
    early: {
      title: "Erken aşama",
      subtitle: "Franchise seçeneklerini araştırmanın erken aşamalarında olabilirsiniz. Bu tamamen normal.",
      details: [
        "Franchise'ımız anlamlı bir sermaye taahhüdü ve Teksas pazarına açıklık gerektirir.",
        "Model, profesyonelce işletilen bir işi yönetmek isteyen yatırımcılar için tasarlanmıştır.",
        "Koşullarınız değişirse sizden haber almaktan memnuniyet duyarız.",
        "Bu arada vize ve model hakkında daha fazla bilgi için \"Neden E-2?\" sayfamıza göz atın.",
      ],
    },
  },

  retake: "Testi yeniden çözün",
  cta: "Tanıtım sunumunu talep edin",
  back: "Geri",
  next: "İleri",
  seeResults: "Sonuçları görün",
  disclaimer:
    "Bu test, franchise modeline uyum konusunda genel bir rehberdir. Hukuki veya göçmenlik danışmanlığı değildir.",
};

export default tr;
