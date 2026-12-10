import type { InsuranceCopy } from ".";

const tr: InsuranceCopy = {
  illustrative: "Örnek",
  whyE2Label: "E-2 için neden önemli:",
  requestFdd: "FDD'yi talep edin",

  hero: {
    eyebrow: "Sigorta",
    title: "Yinelenen gelir sağlayan bir sigorta acentesi.",
    titleSoft: "Siz yönetirsiniz. Lisanslı ekibimiz uygular.",
    subtitle:
      "Yenilenen bir poliçe portföyü etrafında kurulmuş, gerçek ve faaliyette olan bir ABD sigorta acentesi. Yapısı, işletmenin sahibi ve yöneticisi olmanızı sağlar: banka hesabını yönetir, ödemeleri yapar ve kilit kararları verirsiniz; New Dawn'ın lisanslı ekibi ise günlük operasyonları sizin yönetiminiz altında yürütür. Tam da E-2 vizesinin gerektirdiği gibi.",
    seeHow: "Nasıl işlediğini görün",
    talkFirst: { before: "Önce görüşmeyi mi tercih edersiniz? ", link: "Tanışma görüşmesi planlayın", after: "" },
  },

  glance: {
    eyebrow: "Bir bakışta",
    title: "Bir sigorta acentesi.",
    soft: "Yinelenen komisyon gelirine dayalı.",
    lead: "New Dawn Sigorta franchise'ı bir sigorta acentesi olarak faaliyet gösterir: köklü sigorta şirketleri adına poliçe satar ve bu poliçelere hizmet verir; aracılık ettiği ve yürürlükte tuttuğu poliçelerden komisyon geliri elde eder. Belgelenmiş sistemlere, lisanslı personele, denetim kontrolüne ve yenilemelere hazır raporlamaya sahip gerçek bir işletmedir.",
    stats: [
      { value: "$225,000'dan itibaren", label: "Franchise yatırımı" },
      {
        value: "Her yenilemede",
        label: "Müşteri sigortalı kaldığı sürece her poliçe, her yenilemede yeniden komisyon kazandırır",
      },
      { value: "Lisanslı ekip", label: "Düzenlemeye tabi faaliyetler lisanslı sigorta temsilcileri tarafından yürütülür" },
    ],
    tiles: {
      recurring: {
        title: "Tek seferlik satış değil, yinelenen gelir",
        desc: "Acentenizin aracılık ettiği her poliçe, müşteri sigortalı kaldığı sürece her yenilemede yeniden komisyon kazandırır; gelir her yıl sıfırdan başlamak yerine birikerek büyür.",
      },
      systems: {
        title: "Belgelenmiş ve denetlenen sistemler",
        desc: "Lisanslı sigorta temsilcileri, belgelenmiş operasyon sistemleri, mevzuata uygun denetim ve işletme sahibine yönelik raporlama panoları, işletmeye güvenilir bir E-2 işini destekleyen yapıyı kazandırır.",
      },
      retention: {
        title: "Kalıcı, yüksek elde tutma oranına sahip bir portföy",
        desc: "Yüksek müşteri elde tutma oranı, yıldan yıla öngörülebilir ve birikerek artan komisyon geliri sağlar; mevsimsel dalgalanmalar yerine sürekli yenilenen bir poliçe portföyü.",
      },
    },
  },

  contracts: {
    eyebrow: "Gelir",
    title: "İki katmanlı sözleşmeler,",
    soft: "birlikte çalışır.",
    lead: "Sigorta iş kolu, yukarı akışta sigorta şirketi acentelikleri ve aşağı akışta müşteri poliçeleri aracılığıyla gelir elde eder; bu birleşim her satışı birikerek büyüyen, yenilenebilir bir gelire dönüştürür.",
    upstream: {
      tag: "Yukarı akış",
      title: "Sigorta şirketi acentelikleri",
      body: "New Dawn, franchise'ın sigorta ürünlerini temsil edip satabilmesini sağlayan acentelik ilişkilerini ve sigorta şirketi yetkilendirmelerini sürdürür. Franchise'ınız bu yerleşik yetkilendirmeler altında satış yapar; böylece sigorta şirketleriyle ilişkileri sıfırdan kurmak yerine güvenilir ürünler ve rekabetçi seçeneklerle başlarsınız.",
    },
    downstream: {
      tag: "Aşağı akış",
      title: "Müşteri poliçeleri",
      body: "Acentenizin aracılık ettiği her poliçe, müşteri sigortalı kaldığı sürece hem düzenlendiğinde hem de her yenilemede komisyon geliri sağlar.",
    },
    commissions: {
      "new-business": {
        title: "Yeni iş komisyonu",
        desc: "Bir poliçe ilk kez düzenlendiğinde kazanılır; genellikle ilk yıl priminin belirli bir yüzdesidir.",
      },
      renewal: {
        title: "Yinelenen yenileme komisyonu",
        desc: "Müşteri sigortalı kaldığı sürece poliçe her yenilendiğinde kazanılır. Modelin birikerek büyüyen özü budur.",
      },
      contingent: {
        title: "Koşullu / performans komisyonları",
        desc: "Uygun olduğu durumlarda sigorta şirketleri, hacme veya elde tutma performansına bağlı olarak ek komisyon ödeyebilir.",
      },
    },
    book: {
      eyebrow: "Büyüme ölçütü",
      title: "Poliçe portföyü",
      body: "Sigortacılıkta değer yaratan varlık “poliçe portföyü”dür: yürürlükteki poliçeler ve bunların arkasındaki müşteriler. Yenileme komisyonları tekrarlandığı ve yüksek elde tutma oranı birikerek etki ettiği için acente, her yıl sıfırdan başlamak yerine portföy büyüdükçe büyüyen, öngörülebilir bir yıllık gelir tabanı oluşturur. Elde tutma oranı, değerin temel belirleyicisidir.",
      panelTitle: "Poliçe portföyü",
      panelRows: [
        ["Poliçe 1", "Yürürlükte"],
        ["Poliçe 2", "Yenilendi"],
        ["Poliçe 3", "Yürürlükte"],
        ["Poliçe 4", "Yeni iş"],
      ],
    },
    e2Note:
      "Yenilenen bir poliçe portföyünden elde edilen yinelenen komisyon geliri, işletmenin gerçek, aktif ve marjinal bir geçimden fazlasını sağlayabilecek nitelikte olduğunu gösterir; ayrıca vize yenilemelerini destekleyen, süregelen ticari faaliyetin temiz ve denetlenebilir bir kaydını oluşturur.",
  },

  operations: {
    eyebrow: "Kim ne yapar",
    title: "İşi siz yönetirsiniz.",
    soft: "Günlük operasyonları New Dawn'ın lisanslı ekibi yürütür.",
    lead: "İşletmenin sahibi ve yöneticisi sizsiniz. New Dawn, günlük operasyonları sizin yönetiminiz altında yürütür; böylece günlük ayrıntılara gömülmeden yönetim kontrolünü elinizde tutarsınız. Yönü belirler, performansı gözden geçirir, kilit kararları onaylar, banka hesabını yönetir ve ödemeleri yaparsınız; lisanslı ekip ise düzenlemeye tabi günlük işleri yürütür. Bu, E-2 vizesinin temelini oluşturan “sahip ol ve yönet” yapısıdır. New Dawn işletmenizin sahibi değildir; işletmenizi kontrol etmez veya yönetmez.",
    owner: {
      eyebrow: "İşletme sahibi",
      title: "Siz yönetirsiniz",
      items: [
        "Yönü ve stratejiyi belirlemek",
        "Kilit kararları ve büyük harcamaları onaylamak",
        "Banka hesabını yönetmek ve ödemeleri yapmak",
        "İşe alımları yönlendirmek",
        "Performansı işletme sahibi panonuz üzerinden denetlemek",
      ],
    },
    newDawn: {
      eyebrow: "New Dawn",
      title: "Lisanslı ekibimizin sizin yönetiminizde üstlendikleri",
      items: [
        "Teklif hazırlama ve satış",
        "Müşteri hesabı yönetimi ve müşteri hizmetleri",
        "Poliçe işlemleri",
        "Sigorta şirketi ilişkileri, lisans uyumu ve raporlama",
      ],
    },
    tiles: {
      teams: {
        title: "Lisanslı yerel ekipler",
        desc: "Teklif hazırlama, satış, müşteri hesabı yönetimi, müşteri hizmetleri ve poliçe işlemleri gibi günlük uygulama, pazarınızdaki lisanslı sigorta temsilcileri ve destek personeli tarafından yürütülür.",
      },
      technology: {
        title: "Şirkete özel teknoloji",
        desc: "Günün her saati çalışan teklif ve satış iş akışları, müşteri iletişimi, poliçe hizmetleri, yenilemeler, pazarlama ve potansiyel müşteri kazanımı.",
      },
      dashboards: {
        title: "İşletme sahibi panoları",
        desc: "Yürürlükteki poliçeler, yeni iş, yenilemeler, elde tutma, komisyon geliri ve personel durumu hakkında gerçek zamanlı görünürlük: denetim ve karar için kullandığınız bilgiler.",
      },
      "back-office": {
        title: "Mevzuata uygun denetim ve arka ofis",
        desc: "Sigorta şirketleriyle koordineli ilişkiler, lisans uyumu ve raporlama sayesinde günlük ayrıntılara gömülmeden yönetim kontrolünü elinizde tutarsınız.",
      },
    },
    licensing: {
      title: "Lisans süreçleri sizin için yürütülür.",
      body: "Sigorta satışları eyaletler tarafından düzenlenir ve lisanslı sigorta temsilcileri tarafından yapılır. New Dawn, düzenlemeye tabi faaliyetlerin uygun temsilci ve acente lisansları altında yürütülmesi için her acenteyi yapılandırır; böylece siz işi yönetmeye odaklanabilirsiniz.",
    },
  },

  jobs: {
    eyebrow: "ABD'de istihdam",
    title: "İşletme ABD'de nasıl istihdam yaratır.",
    soft: "Poliçe portföyü büyüdükçe ekip de onunla birlikte büyür.",
    lead: "Bir New Dawn Sigorta franchise'ı, gerçek ve düzenlemeye tabi bir işletme olarak faaliyet gösterecek şekilde personel istihdam eder; bu da Amerika Birleşik Devletleri'nde insanlara iş sağladığı anlamına gelir. Poliçe portföyü büyüdükçe ekip de onunla birlikte büyür. Tipik bir operasyon aşağıdaki gibi rolleri destekler:",
    tiles: {
      producers: {
        title: "Lisanslı sigorta temsilcileri / aracıları",
        desc: "Müşterilere teklif verir, satış yapar ve danışmanlık sağlar; düzenlemeye tabi, gelir yaratan ön saf.",
      },
      "account-managers": {
        title: "Müşteri hesap yöneticileri",
        desc: "Müşteri ilişkilerini üstlenir ve portföyü büyüten yenilemeleri yönlendirir.",
      },
      service: {
        title: "Müşteri hizmetleri temsilcileri",
        desc: "Elde tutma oranını yüksek tutan poliçe hizmetleri ve günlük müşteri desteği.",
      },
      admin: {
        title: "İdari ve işlem personeli",
        desc: "Poliçe işlemleri, dokümantasyon ve günlük arka ofis işleri.",
      },
    },
    e2Note:
      "E-2'nin temel gerekliliklerinden biri, işletmenin “marjinal” olmamasıdır: yatırımcının ailesine asgari bir geçimden fazlasını sağlamalıdır. ABD'li çalışanlar (lisanslı sigorta temsilcileri dahil) istihdam eden ve yinelenen komisyon geliri elde eden bir sigorta acentesi bu gerekliliği doğrudan karşılar; yerel ekonomiye katkıda bulunur ve işletmenin gerçek ekonomik etkisini ortaya koyar.",
  },

  why: {
    eyebrow: "E-2 uyumu",
    title: "Sigorta neden E-2 yatırımcıları için uygundur.",
    soft: "Gerçek, faaliyette olan ve sahibi tarafından yönetilen bir işletme.",
    lead: {
      before: "Bu iş kolu, ",
      link: "E-2 vizesi sürecinin",
      after:
        " gerçekte gerektirdiği şeyle örtüşür: önemli ölçekte ve marjinal olmayan, gerçek, faaliyette olan ve sahibi tarafından yönetilen bir işletme. Şirket bünyesindeki E-2 göçmenlik, finans ve hukuk uzmanlarınca desteklenir ve New Dawn Franchising Group of Companies™ bünyesinde yer alır.",
    },
    tiles: {
      "own-direct": {
        title: "Gerçek, faaliyette olan bir işletmenin sahibi ve yöneticisisiniz",
        desc: "Güçlü bir E-2 başvurusunun temeli: sizin yönetiminizde gerçek, aktif ve düzenlemeye tabi bir işletme.",
      },
      recurring: {
        title: "Tek seferlik satış değil, yinelenen gelir",
        desc: "Poliçe portföyünüz büyüdükçe ve müşterilerini elde tuttukça birikerek artan yenileme komisyonları.",
      },
      retention: {
        title: "Kalıcı, yüksek elde tutma oranlı gelir",
        desc: "Bir kez düzenlenen ve iyi hizmet verilen bir poliçe, yıldan yıla yenilenir.",
      },
      jobs: {
        title: "ABD'de istihdam yaratır",
        desc: "Lisanslı sigorta temsilcileri dahil; işletmenin marjinal olmadığını göstermeye yardımcı olur ve yerel ekonomiye katkıda bulunur.",
      },
      auditable: {
        title: "Denetlenebilir yönetim kaydı",
        desc: "İşletme sahibi panoları ve raporlama, aktif gözetiminizin temiz bir kaydını oluşturarak vize yenilemelerini destekler.",
      },
      direct: {
        title: "Siz yönetirsiniz; lisanslı ekipler uygular",
        desc: "Lisanslı yerel ekipler düzenlemeye tabi günlük uygulamayı üstlenirken siz stratejiyi belirler, kilit kararları onaylar ve performansı işletme sahibi panonuz üzerinden denetlersiniz: günlük ayrıntılar olmadan yönetim kontrolü.",
      },
      technology: {
        title: "Şirkete özel teknoloji dahil",
        desc: "Hazır bir yazılım değil; E-2 yatırımcısının gözetimi için geliştirildi.",
      },
      control: {
        title: "Finansal kontrol sizdedir",
        desc: "Acentenin banka hesaplarını kontrol eder, büyük harcamaları onaylar, işe alımları ve stratejiyi yönlendirirsiniz: E-2 vizesinin gerektirdiği esaslı “geliştirme ve yönetme” rolü.",
      },
      capital: {
        title: "E-2 sermaye gerekliliklerini karşılayacak şekilde yapılandırılmıştır",
        desc: "$225,000'dan başlayan franchise yatırımı; şirket bünyesindeki E-2 göçmenlik, finans ve hukuk uzmanlarınca desteklenir.",
      },
    },
    compliance:
      "Bir franchise satın almak E-2 onayını garanti etmez. Uygunluk ve onay, her bir başvuruya göre yalnızca ABD konsolosluk memurları ve USCIS tarafından belirlenir. Sigorta iş kolu, güçlü bir E-2 başvurusunu desteklemek için yapılandırılmıştır; asla garanti etmez.",
  },

  how: {
    eyebrow: "Nasıl işler",
    title: "Yatırımdan",
    soft: "büyüyen bir poliçe portföyüne.",
    steps: [
      {
        tag: "Yatırım",
        title: "Sigorta franchise'ınıza yatırım yapın",
        desc: "New Dawn Sigorta franchise'ınızı $225,000'dan başlayan bir yatırımla edinin. Yapılandırılmış yatırım, E-2 vizesinin sermaye gerekliliklerini karşılayacak şekilde tasarlanmıştır ve size gerçek, faaliyette olan bir işletme kazandırır.",
        panel: {
          title: "Neleri kapsar",
          rows: [
            ["Franchise lisansı", "Dahil"],
            ["Eğitim", "Dahil"],
            ["Teknoloji platformuna erişim", "Dahil"],
            ["Operasyonel kurulum", "Dahil"],
          ],
        },
      },
      {
        tag: "Başvuru",
        title: "E-2 vizenize başvurun",
        desc: "Partner göçmenlik avukatlarımız başvuru sürecinde size rehberlik eder. Meşru bir ABD sigorta acentesinin sahibi ve yöneticisi olursunuz; bu da başvurunuzun temelini oluşturur.",
        panel: {
          title: "E-2 başvurusu",
          rows: [
            ["Rolünüz", "İşletme sahibi ve yönetici"],
            ["Başvuru rehberliği", "Partner avukatlar"],
            ["Karar", "Konsolosluk memurları ve USCIS"],
          ],
        },
      },
      {
        tag: "Açılış",
        title: "Yerel ekipler operasyonları başlatır",
        desc: "Onaylı, lisanslı operasyon ekipleri teklif hazırlama, satış ve poliçe hizmetlerini yürütürken siz performansı işletme sahibi panonuz üzerinden denetlersiniz.",
        panel: {
          title: "Günlük işler",
          rows: [
            ["Teklif hazırlama", "Lisanslı ekip"],
            ["Satış", "Lisanslı ekip"],
            ["Poliçe hizmetleri", "Lisanslı ekip"],
            ["Performans denetimi", "Siz"],
          ],
        },
      },
      {
        tag: "Büyüme",
        title: "Poliçe portföyünüzü büyütün",
        desc: "Yürürlükteki poliçeleriniz ve yenileme komisyonu geliriniz arttıkça ekibi büyütür, öz sermaye oluşturur ve yönetim kontrolünü korursunuz.",
        panel: {
          title: "İşletme sahibi panosu",
          rows: [
            ["Yürürlükteki poliçeler", "Gerçek zamanlı"],
            ["Yeni iş", "Gerçek zamanlı"],
            ["Yenilemeler", "Gerçek zamanlı"],
            ["Komisyon geliri", "Gerçek zamanlı"],
          ],
        },
      },
    ],
  },

  investment: {
    eyebrow: "Yatırım",
    title: "Önemli ölçekte, risk altındaki bir yatırım.",
    soft: "E-2 için yapılandırılmıştır.",
    amountLabel: "Başlangıç franchise yatırımı",
    coversLabel: "Neleri kapsar",
    coversBody:
      "Franchise lisansınız, eğitim, teknoloji platformuna erişim ve operasyonel kurulum. Bağlı kredi ortakları aracılığıyla finansman seçenekleri mevcuttur.",
    requirementLabel: "E-2 gerekliliği",
    requirementBody:
      "E-2 vizesi, bir ABD işletmesine önemli ölçekte ve risk altında bir yatırım yapılmasını gerektirir. Sigorta iş kolu bu gerekliliği karşılamak üzere özel olarak yapılandırılmıştır. Tüm ayrıntılar Franchise Açıklama Belgesi'nde (FDD) yer alır.",
  },

  fit: {
    eyebrow: "Uygunluk",
    title: "Bu iş kolu size uygun mu?",
    soft: "Keşif sürecinde üçünü de karşılaştırıyoruz.",
    likely: {
      eyebrow: "Muhtemelen uygun",
      title: "Sigorta genellikle şu yatırımcılara uygundur…",
      items: [
        "Kalıcı ve yüksek elde tutma oranlı gelire sahip, yinelenen gelirli bir iş isteyenler",
        "Lisanslı bir ekiple satış ve hizmet operasyonunu yönetmekten çekinmeyenler",
        "Kalıcı talebe sahip, düzenlemeye tabi ve köklü bir iş kategorisine değer verenler",
      ],
    },
    notSure: {
      eyebrow: "New Dawn'ın üç iş kolundan biri",
      title: "Henüz emin değil misiniz?",
      body: "Keşif sürecinde Sigorta iş kolunu; hedeflerinize, pazar uyumuna, yatırım tercihlerinize ve E-2 stratejinize göre Mülk Yönetimi ve Telekom ile karşılaştırır, size en uygun seçeneği adım adım anlatırız.",
    },
  },

  faq: {
    eyebrow: "SSS",
    title: "Sigorta:",
    soft: "sorularınız yanıtlandı.",
    items: [
      {
        q: "Sigorta franchise'ı tam olarak ne satar?",
        a: "Acente, New Dawn'ın acentelik yetkileri altında köklü sigorta şirketleri adına sigorta poliçeleri satar ve bunlara hizmet verir. Belirli sigorta branşları keşif sürecinde ve Franchise Açıklama Belgesi'nde ayrıntılı olarak açıklanır.",
      },
      {
        q: "Yinelenen gelir nereden gelir?",
        a: "Her poliçe düzenlendiğinde bir komisyon, her yenilendiğinde de bir yenileme komisyonu kazandırır. İyi hizmet verilen poliçeler yüksek oranda elde tutulduğu için poliçe portföyü büyüdükçe birikerek artan yıllık gelir sağlar.",
      },
      {
        q: "Benim de lisanslı bir sigorta temsilcisi olmam gerekir mi?",
        a: "Sigortacılık düzenlemeye tabi, lisans gerektiren bir iştir ve düzenlemeye tabi faaliyetler lisanslı sigorta temsilcileri tarafından yürütülür. Siz işi yönetir ve performansı denetlersiniz; temsilci lisansları lisanslı ekip üyelerine aittir. New Dawn, her acenteyi operasyonların geçerli eyalet lisans gerekliliklerine uygun şekilde yürütülmesi için yapılandırır.",
      },
      {
        q: "Günlük işleri kendim mi yürütmem gerekiyor?",
        a: "Hayır. İşletmenin sahibi ve yöneticisi sizsiniz. New Dawn'ın lisanslı yerel ekibi günlük operasyonları sizin yönetiminiz altında yürütür; siz ise sahip olarak kontrolü elinizde tutar, banka hesabını yönetir, ödemeleri yapar ve ekibi işletme sahibi panonuz üzerinden denetlersiniz.",
      },
      {
        q: "Bu, E-2 vizemi nasıl destekler?",
        a: "Sahibi ve yöneticisi olduğunuz, yinelenen gelir elde eden ve ABD'li çalışanlar istihdam eden gerçek, faaliyette olan bir işletmedir. Bu özellikler güvenilir bir E-2 başvurusunu destekler ve yenilemeler için denetlenebilir bir kayıt oluşturur. New Dawn hukuki veya göçmenlik danışmanlığı sağlamaz ve herhangi bir vize sonucunu garanti etmez.",
      },
      {
        q: "El Paso'da yaşamam gerekir mi?",
        a: "Hayır. New Dawn'ın merkezi El Paso, Teksas'tadır; ancak nitelikli E-2 işletme sahipleri, yönetim gözetimini sürdürürken Amerika Birleşik Devletleri'nin başka bir yerinde yaşayabilir.",
      },
      {
        q: "Ne kadar yatırım yapmam gerekir?",
        a: "Sigorta franchise yatırımı $225,000'dan başlar. E-2 vizesinin sabit bir asgari tutarı yoktur, ancak yatırımın işletmenin toplam maliyetine göre önemli ölçekte olması gerekir.",
      },
    ],
  },

  cta: {
    eyebrow: "Sonraki adım",
    title: "ABD'de yinelenen gelir sağlayan bir sigorta acentesini yönetin.",
    soft: "FDD ve bir tanışma görüşmesiyle başlayın.",
    lead: "Sigorta iş kolunun E-2 hedeflerinize uyup uymadığını görmek için FDD'yi talep edin ve bir tanışma görüşmesi planlayın.",
    call: (phone: string) => `Arayın: ${phone}`,
  },

  disclaimer: {
    heading: "Önemli yasal uyarı",
    body: "Bu sayfa yalnızca bilgilendirme amaçlıdır ve bir franchise satış teklifi veya satın alma teklifi daveti değildir. Franchise'lar yalnızca FTC Franchise Kuralı'na ve geçerli eyalet yasalarına uygun bir Franchise Açıklama Belgesi aracılığıyla ve yalnızca New Dawn Franchising'in kayıtlı, muaf veya başka şekilde yetkili olduğu eyaletlerde sunulur. New Dawn Franchising hukuki, göçmenlik veya sigorta danışmanlığı sağlamaz ve herhangi bir E-2 vizesi onayını ya da herhangi bir mali sonucu garanti etmez. Sigorta ürünleri yalnızca uygun lisansa sahip kuruluşlar ve sigorta temsilcileri aracılığıyla sunulur. Potansiyel yatırımcılar bağımsız hukuk, göçmenlik ve mali danışmanlara başvurmalıdır.",
  },
};

export default tr;
