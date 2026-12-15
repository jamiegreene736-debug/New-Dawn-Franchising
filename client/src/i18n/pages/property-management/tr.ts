import type { PropertyManagementCopy } from ".";

// Eyebrows, panel titles, step tags and the disclaimer heading are uppercased by CSS. Under
// lang="tr" that dots every i, which is right for Turkish words but would turn the loanword
// "franchise" into "FRANCHİSE", so those labels avoid it.
const tr: PropertyManagementCopy = {
  illustrative: "Örnek",
  whyE2Label: "E-2 açısından neden önemli:",
  requestFdd: "FDD'yi talep edin",

  hero: {
    eyebrow: "Mülk yönetimi",
    title: "Yinelenen gelir sağlayan mülk yönetimi.",
    titleSoft: "Siz yönlendirirsiniz. Biz uygularız.",
    subtitle:
      "Uzun vadeli kira sözleşmeleri üzerine kurulu, ABD'de gerçekten faaliyet gösteren bir mülk yönetimi işletmesi. İşletmenin sahibi ve yöneticisi siz olacak şekilde yapılandırılmıştır — banka hesabını yönetir, ödemeleri yapar ve kilit kararları alırsınız — New Dawn ise günlük operasyonları sizin yönlendirmeniz altında, tam da E-2 vizesinin gerektirdiği şekilde yürütür.",
    seeHow: "Nasıl işlediğini görün",
    talkFirst: "Önce konuşmayı mı tercih edersiniz?",
    scheduleCall: "Tanışma görüşmesi planlayın",
  },

  glance: {
    eyebrow: "Bir bakışta",
    title: "Uzun vadeli kiralık mülk yönetimi.",
    titleSoft: "Yinelenen gelir üzerine kurulu.",
    lead: "New Dawn Mülk Yönetimi franchise'ı, süregelen yönetim sözleşmeleri kapsamında mülk sahipleri adına konut amaçlı kiralık mülkleri yönetir — kiralama, kira tahsilatı, kiracı ilişkileri, bakım koordinasyonu ve mülk sahiplerine raporlama işlerini üstlenir. Belgelenmiş sistemlere, personele, denetim kontrolüne ve vize yenilemelerine hazır raporlamaya sahip, gerçekten faaliyet gösteren bir işletmedir.",
    stats: [
      { value: "$295,000'den başlayan", label: "Franchise yatırımı" },
      {
        value: "Aylık",
        label: "Yönetilen her mülk için, mülk sahibi müşteri olarak kaldığı sürece alınan yönetim ücreti",
      },
      {
        value: "Yıllık kira sözleşmeleri",
        label: "Yerleşik kiracılarla uzun vadeli kiralama — kısa vadeli veya tatil amaçlı kiralama değil",
      },
    ],
    tiles: {
      recurring: {
        title: "Tek seferlik satış değil, yinelenen gelir",
        desc: "Yönetilen her mülk, mülk sahibi müşteri olarak kaldığı sürece aylık yönetim ücreti getirir — her ay sıfırdan başlamak yerine birikerek büyüyen bir gelir.",
      },
      systems: {
        title: "Belgelenmiş işletme sistemleri",
        desc: "Yerel uygulama ekipleri, belgelenmiş standart prosedürler ve işletme sahibine yönelik raporlama panelleri, işletmeye güvenilir bir E-2 işini destekleyen yapıyı, personeli ve denetim kontrolünü kazandırır.",
      },
      stability: {
        title: "Uzun vadeli kiralamanın istikrarı",
        desc: "Yıllık kira sözleşmeleri; öngörülebilir aylık ücretler, yerleşik kiracılar ve istikrarlı nakit akışı demektir — kısa vadeli veya tatil amaçlı kiralamalardaki mevsimsel dalgalanmalar yerine.",
      },
    },
  },

  contracts: {
    eyebrow: "Gelir",
    title: "Yinelenen gelirin arkasındaki sözleşmeler.",
    titleSoft: "Tek sözleşme, birden fazla ücret.",
    lead: "Her mülk sahibi, kiralık mülkünü yönetmesi için franchise'ınızı yetkilendiren süregelen bir mülk yönetimi sözleşmesi imzalar. Bu, işin motoru ve yinelenen gelirin kaynağıdır — ve birden fazla ücret içerir.",
    fees: {
      "management-fee": {
        title: "Yinelenen yönetim ücreti",
        desc: "Bir mülk yönetim altında olduğu her ay kazanılır — genellikle tahsil edilen aylık kiraya göre belirlenir. Modelin birikerek büyüyen çekirdeği budur.",
      },
      "leasing-fee": {
        title: "Kiralama / kiracı yerleştirme ücreti",
        desc: "Yönetilen bir mülke yeni bir kiracı yerleştirildiğinde kazanılır.",
      },
      "renewal-fee": {
        title: "Kira sözleşmesi yenileme ücreti",
        desc: "Uygulanabildiği durumlarda, mevcut bir kiracı kira sözleşmesini yenilediğinde kazanılır.",
      },
      "ancillary-fee": {
        title: "Ek ücretler",
        desc: "Sunulduğu durumlarda bakım koordinasyonu ve başvuru ücretleri gibi ek ücretler uygulanabilir.",
      },
    },
    doors: {
      eyebrow: "Büyüme ölçütü",
      title: "Yönetimdeki birim sayısı",
      body: "Mülk yönetiminde değer yaratan varlık, yönetim altındaki “kapı” (birim) sayısıdır. Eklenen her birim, yinelenen aylık ücret gelirini artırır; böylece portföy büyüdükçe ve müşteriler sözleşmelerini yeniledikçe iş birikerek büyür — her ay sıfırdan başlamak yerine.",
      panelTitle: "Portföy",
      panelRows: [
        { label: "Birim 1", chip: "Yönetimde" },
        { label: "Birim 2", chip: "Yönetimde" },
        { label: "Birim 3", chip: "Kiracı yerleştirildi" },
        { label: "Birim 4", chip: "Sözleşme yenilendi" },
      ],
    },
    e2Note:
      "Yönetilen mülklerden oluşan bir portföyden elde edilen yinelenen sözleşmeli gelir, işletmenin gerçek ve aktif olduğunu ve asgari geçimden fazlasını sağlayabildiğini gösterir — ayrıca vize yenilemelerini destekleyen, süregelen ticari faaliyete ilişkin temiz ve denetlenebilir bir kayıt oluşturur.",
  },

  operations: {
    eyebrow: "Kim ne yapar",
    title: "İşi siz yönlendirirsiniz.",
    titleSoft: "Günlük operasyonları New Dawn yürütür.",
    lead: "İşletmenin sahibi ve yöneticisi sizsiniz. New Dawn, günlük operasyonları sizin yönlendirmeniz altında yürütür; böylece günlük ayrıntılara gömülmeden üst düzey kontrolü elinizde tutarsınız. Yönü belirler, performansı değerlendirir, kilit kararları onaylar, banka hesabını yönetir ve ödemeleri yaparsınız — E-2 vizesinin dayandığı “sahip ol ve yönet” yapısı budur. New Dawn işletmenize sahip olmaz, onu kontrol etmez veya yönetmez.",
    ownerEyebrow: "İşletme sahibi",
    ownerTitle: "Siz yönlendirirsiniz",
    youDirect: [
      "Yönü ve stratejiyi belirlemek",
      "Kilit kararları ve büyük harcamaları onaylamak",
      "Banka hesabını yönetmek ve ödemeleri yapmak",
      "İşe alımları yönlendirmek",
      "Performansı işletme sahibi paneliniz üzerinden denetlemek",
    ],
    newDawnEyebrow: "New Dawn",
    newDawnTitle: "Sizin yönlendirmenizle biz yürütürüz",
    weHandle: [
      "Kiralama ve kiracı ilişkileri",
      "Kira tahsilatı",
      "Bakım koordinasyonu ve denetimler",
      "Koordineli uyum, muhasebe ve raporlama",
    ],
    tiles: {
      teams: {
        title: "Onaylı yerel ekipler",
        desc: "Günlük uygulama — kiralama, kiracı ilişkileri, kira tahsilatı, bakım koordinasyonu ve denetimler — pazarınızdaki onaylı operasyon ekipleri tarafından yürütülür.",
      },
      technology: {
        title: "Özel teknoloji",
        desc: "Kiralama iş akışları, kiracı ve mülk sahibi iletişimi, kira tahsilatı, bakım talebi takibi, pazarlama ve potansiyel müşteri kazanımı — hepsi günün her saati çalışır.",
      },
      dashboards: {
        title: "İşletme sahibi panelleri",
        desc: "Yönetimdeki birimler, doluluk, tahsil edilen kira, yönetim ücreti geliri, gecikmiş ödemeler ve personel hakkında gerçek zamanlı görünürlük — denetlemek ve karar vermek için kullandığınız bilgiler.",
      },
      reporting: {
        title: "Müşteri (mülk sahibi) raporlaması",
        desc: "Franchise'ınız, hizmet verdiğiniz mülk sahiplerine aylık hesap özetleri sunar — sektörün standart bir beklentisi ve müşteriyi elde tutmanın önemli bir etkenidir.",
      },
      "back-office": {
        title: "Merkezi arka ofis desteği",
        desc: "Koordineli uyum, muhasebe ve raporlama sayesinde günlük ayrıntılara gömülmeden üst düzey kontrolü elinizde tutarsınız.",
      },
    },
    licensingTitle: "Lisans işleri sizin için hallediliyor.",
    licensingBody:
      "ABD'nin birçok eyaletinde konut amaçlı mülk yönetimi, lisanslı bir emlak brokerinin bünyesinde yürütülür. New Dawn, her pazarı operasyonların geçerli eyalet lisans gerekliliklerine uygun şekilde yürütülmesi için yapılandırır — böylece siz işi yönlendirmeye odaklanabilirsiniz.",
  },

  jobs: {
    eyebrow: "ABD'de istihdam",
    title: "İşletme Amerikan istihdamını nasıl yaratır?",
    titleSoft: "Portföy büyüdükçe ekip de büyür.",
    lead: "Bir New Dawn Mülk Yönetimi franchise'ı gerçek bir işletme olarak faaliyet gösterecek şekilde personel istihdam eder; bu da ABD'de insanlara iş sağladığı anlamına gelir. Yönetimdeki birim portföyü büyüdükçe ekip de büyür. Tipik bir operasyon şu gibi pozisyonları kapsar:",
    tiles: {
      "portfolio-managers": {
        title: "Mülk / portföy yöneticileri",
        desc: "Yönetilen portföyü ve arkasındaki mülk sahibi ilişkilerini denetler.",
      },
      "leasing-agents": {
        title: "Kiralama temsilcileri",
        desc: "Boş birimleri pazarlar, başvuru sahiplerini değerlendirir ve nitelikli kiracıları yerleştirir.",
      },
      maintenance: {
        title: "Bakım koordinatörleri",
        desc: "Yönetilen mülklerdeki onarımları ve tedarikçi işlerini önceliklendirir ve koordine eder.",
      },
      admin: {
        title: "İdari ve muhasebe personeli",
        desc: "Mülk sahibi hesap özetleri, kira mutabakatı ve günlük arka ofis işleri.",
      },
    },
    e2Note:
      "E-2'nin temel gerekliliklerinden biri, işletmenin “marjinal” olmamasıdır — yatırımcının ailesine asgari geçimden fazlasını sağlamalıdır. ABD'li çalışanlar istihdam eden ve yinelenen gelir elde eden bir mülk yönetimi işletmesi bu gerekliliği doğrudan karşılar; yerel ekonomiye katkıda bulunur ve işletmenin gerçek ekonomik etkisini gösterir.",
  },

  why: {
    eyebrow: "E-2 uyumu",
    title: "Mülk yönetimi E-2 yatırımcıları için neden uygundur?",
    titleSoft: "Gerçek, faal ve sahibi tarafından yönetilen bir işletme.",
    leadBefore: "Bu sektör, ",
    leadLink: "E-2 vize sürecinin",
    leadAfter:
      " gerçekte gerektirdiği şeyle örtüşür: önemli ölçekte ve marjinal olmayan, gerçek, faal ve sahibi tarafından yönetilen bir işletme. Şirket içi E-2 göçmenlik, finans, gayrimenkul ve hukuk uzmanlarıyla desteklenir ve New Dawn Franchising Group of Companies™ çatısı altındadır.",
    tiles: {
      "own-direct": {
        title: "Gerçek, faal bir işletmenin sahibi ve yöneticisi siz olursunuz",
        desc: "Güçlü bir E-2 başvurusunun temeli — sizin yönetiminiz altında gerçek ve aktif bir işletme.",
      },
      recurring: {
        title: "Tek seferlik satış değil, yinelenen gelir",
        desc: "Portföyünüz büyüdükçe ve müşteriler sözleşmelerini yeniledikçe birikerek artan, öngörülebilir aylık yönetim ücretleri.",
      },
      stability: {
        title: "Uzun vadeli kiralamanın istikrarı",
        desc: "Yıllık kira sözleşmeleri, istikrarlı nakit akışı ve kısa vadeli kiralamalara göre daha düşük kiracı devri demektir.",
      },
      jobs: {
        title: "ABD'de istihdam yaratır",
        desc: "İşletmenin marjinal olmadığını göstermeye yardımcı olur ve yerel ekonomiye katkıda bulunur.",
      },
      auditable: {
        title: "Denetlenebilir yönetim kaydı",
        desc: "İşletme sahibi panelleri ve raporlar, aktif denetiminizin temiz bir kaydını oluşturarak vize yenilemelerini destekler.",
      },
      direct: {
        title: "Siz yönlendirirsiniz; yerel ekipler uygular",
        desc: "Siz stratejiyi belirler, kilit kararları onaylar, banka hesabını yönetir, ödemeleri yapar ve performansı işletme sahibi paneliniz üzerinden denetlerken, New Dawn günlük operasyonları sizin yönlendirmeniz altında yürütür — günlük ayrıntılar olmadan üst düzey kontrol.",
      },
      technology: {
        title: "Özel teknoloji dahil",
        desc: "E-2 yatırımcısının denetimi için geliştirildi — hazır bir yazılım değil.",
      },
      control: {
        title: "Mali kontrol sizde",
        desc: "Franchise'ın banka hesaplarını kontrol eder, büyük harcamaları onaylar, işe alımları ve stratejiyi yönlendirirsiniz — E-2 vizesinin gerektirdiği esaslı “geliştirme ve yönetme” rolü.",
      },
      capital: {
        title: "E-2 sermaye gerekliliklerini karşılayacak şekilde yapılandırıldı",
        desc: "$295,000'den başlayan franchise yatırımı; şirket içi E-2 göçmenlik, finans, gayrimenkul ve hukuk uzmanlarının desteğiyle.",
      },
    },
    complianceNote:
      "Bir franchise satın almak E-2 onayını garanti etmez. Uygunluk ve onay, her bir başvuruya göre yalnızca ABD konsolosluk memurları ve USCIS tarafından belirlenir. Mülk Yönetimi sektörü, güçlü bir E-2 başvurusunu desteklemek — asla garanti etmek değil — üzere yapılandırılmıştır.",
  },

  how: {
    eyebrow: "Nasıl işler",
    title: "Yatırımdan",
    titleSoft: "büyüyen bir portföye.",
    steps: [
      {
        tag: "Yatırım",
        title: "Mülk yönetimi franchise'ınıza yatırım yapın",
        desc: "New Dawn Mülk Yönetimi franchise'ınızı $295,000'den başlayan bir yatırımla edinin. Yapılandırılmış bu yatırım, E-2 vizesinin sermaye gerekliliklerini karşılayacak şekilde tasarlanmıştır ve size gerçek, faal bir işletme kazandırır.",
        panelTitle: "Kapsadıkları",
        panelRows: [
          { label: "Franchise lisansı", chip: "Dahil" },
          { label: "Eğitim", chip: "Dahil" },
          { label: "Teknoloji platformuna erişim", chip: "Dahil" },
          { label: "Operasyonel kurulum", chip: "Dahil" },
        ],
      },
      {
        tag: "Başvuru",
        title: "E-2 vizenize başvurun",
        desc: "Partner göçmenlik avukatlarımız başvuru sürecinde size rehberlik eder. Yasal bir ABD mülk yönetimi işletmesinin sahibi ve yöneticisi siz olursunuz — başvurunuzun temeli budur.",
        panelTitle: "E-2 başvurusu",
        panelRows: [
          { label: "Rolünüz", chip: "Sahip ve yönetici" },
          { label: "Başvuru rehberliği", chip: "Partner avukatlar" },
          { label: "Karar", chip: "Konsolosluk memurları ve USCIS" },
        ],
      },
      {
        tag: "Açılış",
        title: "Yerel ekipler operasyonları başlatır",
        desc: "Onaylı operasyon ekipleri kiralama, kiracı ilişkileri ve bakımı yürütürken siz performansı işletme sahibi paneliniz üzerinden denetlersiniz.",
        panelTitle: "Günlük işler",
        panelRows: [
          { label: "Kiralama", chip: "Yerel ekip" },
          { label: "Kiracı ilişkileri", chip: "Yerel ekip" },
          { label: "Bakım", chip: "Yerel ekip" },
          { label: "Performans denetimi", chip: "Siz" },
        ],
      },
      {
        tag: "Büyüme",
        title: "Portföyünüzü büyütün",
        desc: "Yönetimdeki birimleriniz ve yinelenen ücret geliriniz arttıkça ekibi büyütür, öz varlık oluşturur ve üst düzey kontrolü korursunuz.",
        panelTitle: "Sahip paneli",
        panelRows: [
          { label: "Yönetimdeki birimler", chip: "Gerçek zamanlı" },
          { label: "Doluluk", chip: "Gerçek zamanlı" },
          { label: "Tahsil edilen kira", chip: "Gerçek zamanlı" },
          { label: "Yönetim ücreti geliri", chip: "Gerçek zamanlı" },
        ],
      },
    ],
  },

  investment: {
    eyebrow: "Yatırım",
    title: "Önemli ölçekte, risk taşıyan bir yatırım.",
    titleSoft: "E-2 için yapılandırıldı.",
    amountLabel: "Başlangıç franchise yatırımı",
    coversLabel: "Kapsadıkları",
    coversBody: "Her biri $26,000 olan 10 yönetim sözleşmesinin toplamı $260,000 tutar. Tek seferlik $35,000 başlangıç bedeli dahil satış fiyatı $295,000 olur. Açılış giderleri ve işletme sermayesi ayrıca hesaplanır. FDD madde 5 ve 7’ye bakın.",
    e2Label: "E-2 gerekliliği",
    e2Body:
      "E-2 vizesi, bir ABD işletmesine önemli ölçekte ve risk taşıyan bir yatırım yapılmasını gerektirir. Mülk Yönetimi sektörü bu gerekliliği karşılamak üzere özel olarak yapılandırılmıştır. Tüm ayrıntılar Franchise Açıklama Belgesi'nde (FDD) yer alır.",
  },

  fit: {
    eyebrow: "Uygunluk",
    title: "Bu sektör size uygun mu?",
    titleSoft: "Tanışma sürecinde üç sektörü de karşılaştırıyoruz.",
    likelyEyebrow: "Muhtemelen uygun",
    likelyTitle: "Mülk Yönetimi genellikle şu yatırımcılara uygundur:",
    items: [
      "İstikrarlı ve birikerek artan aylık gelir sağlayan, yinelenen gelirli bir iş isteyenler",
      "Sahada çalışan bir ekiple yerel bir hizmet operasyonunu yönlendirmekten çekinmeyenler",
      "Gayrimenkulü tanıdık ve somut bir iş kategorisi olarak değerli bulanlar",
    ],
    otherEyebrow: "New Dawn'ın üç sektöründen biri",
    otherTitle: "Henüz emin değil misiniz?",
    otherBody:
      "Tanışma sürecinde Mülk Yönetimi'ni; hedefleriniz, pazar uyumu, yatırım tercihleriniz ve E-2 stratejinize göre Telekom ve Sigorta ile karşılaştırır ve size en uygun seçeneği adım adım açıklarız.",
  },

  faq: {
    eyebrow: "SSS",
    title: "Mülk yönetimi hakkında",
    titleSoft: "sorularınızın yanıtları.",
    items: [
      {
        q: "Mülk Yönetimi franchise'ı tam olarak ne yapar?",
        a: "Süregelen yönetim sözleşmeleri kapsamında mülk sahipleri adına uzun vadeli konut kiralamalarını yönetir — kiralama, kira tahsilatı, kiracı ilişkileri, bakım koordinasyonu ve mülk sahiplerine raporlama işlerini üstlenir.",
      },
      {
        q: "Yinelenen gelir nereden gelir?",
        a: "Her mülk sahibi bir yönetim sözleşmesi imzalar. Franchise, yönetilen her mülk için yinelenen aylık yönetim ücreti, kiracı yerleştirildiğinde ise kiralama ücreti kazanır; böylece portföy büyüdükçe ve müşteriler sözleşmelerini yeniledikçe gelir artar.",
      },
      {
        q: "Günlük işleri kendim mi yürütmem gerekiyor?",
        a: "Hayır. İşletmenin sahibi ve yöneticisi sizsiniz. New Dawn günlük operasyonları sizin yönlendirmeniz altında yürütürken siz sahiplik kontrolünü korur, banka hesabını yönetir, ödemeleri yapar ve ekibi işletme sahibi paneliniz üzerinden denetlersiniz.",
      },
      {
        q: "Bu uzun vadeli kiralama mı, yoksa kısa vadeli / tatil amaçlı kiralama mı?",
        a: "Uzun vadeli kiralama — yerleşik kiracılarla yıllık kira sözleşmeleri. Bu, kısa vadeli veya tatil amaçlı kiralamalara göre daha istikrarlı aylık gelir ve daha düşük kiracı devri sağlar.",
      },
      {
        q: "Bu, E-2 vizemi nasıl destekler?",
        a: "Sahibi ve yöneticisi olduğunuz, yinelenen gelir elde eden ve ABD'li çalışanlar istihdam eden gerçek, faal bir işletmedir — bunlar güvenilir bir E-2 başvurusunu destekleyen ve yenilemeler için denetlenebilir bir kayıt oluşturan özelliklerdir. New Dawn hukuki veya göçmenlik danışmanlığı sağlamaz ve herhangi bir vize sonucunu garanti etmez.",
      },
      {
        q: "El Paso'da yaşamam gerekiyor mu?",
        a: "Hayır. New Dawn'ın merkezi El Paso, Teksas'tadır; ancak nitelikli E-2 sahipleri üst düzey denetimi sürdürürken ABD'nin başka bir yerinde yaşayabilir.",
      },
      {
        q: "Ne kadar yatırım yapmam gerekiyor?",
        a: "Mülk Yönetimi franchise yatırımı $295,000'den başlar. E-2 vizesinin sabit bir alt sınırı yoktur, ancak yatırımın işletmenin toplam maliyetine göre önemli ölçekte olması gerekir.",
      },
    ],
  },

  cta: {
    eyebrow: "Sonraki adım",
    title: "ABD'de yinelenen gelir sağlayan bir mülk yönetimi işletmesini yönetin.",
    titleSoft: "FDD ve bir tanışma görüşmesiyle başlayın.",
    lead: "Mülk Yönetimi sektörünün E-2 hedeflerinize uyup uymadığını görmek için FDD'yi talep edin ve bir tanışma görüşmesi planlayın.",
    call: (phone: string) => `Arayın: ${phone}`,
  },

  disclaimer: {
    heading: "Önemli uyarı",
    body: "Bu sayfa yalnızca bilgilendirme amaçlıdır ve bir franchise satış teklifi ya da satın alma teklifi daveti değildir. Franchise'lar yalnızca FTC Franchise Kuralı'na ve geçerli eyalet yasalarına uygun bir Franchise Açıklama Belgesi aracılığıyla ve yalnızca New Dawn Franchising'in kayıtlı, muaf veya başka şekilde yetkili olduğu eyaletlerde sunulur. New Dawn Franchising hukuki veya göçmenlik danışmanlığı sağlamaz ve herhangi bir E-2 vizesi onayını ya da herhangi bir mali sonucu garanti etmez. Potansiyel yatırımcılar bağımsız hukuk, göçmenlik ve mali danışmanlara başvurmalıdır.",
  },
};

export default tr;
