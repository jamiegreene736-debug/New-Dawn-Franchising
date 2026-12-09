import type { ProcessCopy } from ".";

const tr: ProcessCopy = {
  hero: {
    eyebrow: "Adım adım",
    title: "İlk başvurudan E-2 kararınıza.",
    titleSoft: "Gerçekleştikleri sırayla on iki adım.",
    subtitle:
      "İlerlemeye karar verdiğiniz andan itibaren neler olduğunu burada bulabilirsiniz. Neyle karşılaşacağınızı bilmeniz için her adım ayrıntılı olarak açıklanmıştır.",
    e2Process: "E-2 sürecini görün",
    requestFdd: "FDD'yi isteyin",
  },
  stepsHeading: "On iki adım",
  steps: [
    {
      tag: "Açıklama",
      title: "Franchise Açıklama Belgesi (FDD)",
      desc: "Size FDD'yi göndeririz; bu, ücretler, yükümlülükler ve finansal performans dahil olmak üzere franchise'ın tüm ayrıntılarını içeren, yasal olarak zorunlu bir belgedir. Belgeyi kendi hızınızda incelersiniz.",
      detail: "",
    },
    {
      tag: "Alındı belgesi",
      title: "FDD alındı belgesini imzalayın",
      desc: "FDD'yi aldıktan sonra, aldığınızı onaylayan bir alındı belgesini elektronik olarak imzalarsınız. Bu, herhangi bir sözleşme imzalayabilmenizden önce federal franchise yasasının gerektirdiği 14 günlük bekleme süresini başlatır.",
      detail: "",
    },
    {
      tag: "Bekleme süresi",
      title: "14 günlük bekleme süresi",
      desc: "Federal yasa, FDD'yi aldıktan sonra en az 14 günlük bir düşünme süresi öngörür. Bu süre, taahhütte bulunmadan önce her şeyi incelemeniz, danışmanlarınıza danışmanız ve bize sorularınızı sormanız için zaman tanır.",
      detail: "Bu federal bir gerekliliktir; hiçbir franchise bu adımı atlayamaz.",
    },
    {
      tag: "Sözleşme",
      title: "Franchise sözleşmesini imzalayın",
      desc: "Bekleme süresinin ardından franchise paketinizi hazırlarız. Satın almayı evrak açısından tamamlayan franchise sözleşmesini imzalarsınız.",
      detail: "İmzalandığında franchise satın alımı kâğıt üzerinde tamamlanmış olur.",
    },
    {
      tag: "Emanet hesabı",
      title: "Fonları emanet hesabına havale edin",
      desc: "Yatırım fonlarını, belirlenen emanet (escrow) avukatının banka hesabına havale edersiniz. Fonları tutması için kendi avukatınızı seçebilir veya bizden öneri alabilirsiniz; fonlar E-2 vizeniz onaylanana kadar emanet hesabında kalır.",
      detail: "Fonlarınız emanet hesabında güvenle tutulur ve vizeniz onaylanana kadar serbest bırakılmaz.",
    },
    {
      tag: "Şirket",
      title: "Şirketinizi kurun",
      desc: "Franchise'ın sahibi olacak yeni bir tüzel kişilik (genellikle bir LLC) kurmanız gerekir. İşi yürütecek olan şirket budur ve E-2 vizesi başvurunuzun bir parçasıdır.",
      detail: "",
    },
    {
      tag: "Lisans ve sigorta",
      title: "İşletme lisansı ve sigorta",
      desc: "İşletme lisansınızın eyalete başvurusunu biz yaparız ve her franchise'ın sahip olması gereken zorunlu $1 milyonluk sorumluluk sigortası poliçesini yaptırmanıza yardımcı oluruz.",
      detail: "Tüm franchise alanlar için $1M sorumluluk sigortası zorunludur.",
    },
    {
      tag: "Eğitim",
      title: "Franchise eğitimi",
      desc: "Zorunlu franchise eğitim programını tamamlarsınız. Eğitim 2 hafta sürer ve tamamen çevrim içi yapılır; böylece dünyanın her yerinden tamamlayabilirsiniz.",
      detail: "2 hafta, tamamen çevrim içi; seyahat gerekmez.",
    },
    {
      tag: "Operasyonlar",
      title: "Günlük operasyonlar başlar",
      desc: "Franchise portföyünüz, bölge temsilcimizin günlük rehberliğinde faaliyete başlar. Temsilcimiz günlük operasyonları sizin yönlendirmeniz doğrultusunda yürütürken siz mülkiyeti ve finansal kontrolü elinizde tutarsınız.",
      detail: "",
    },
    {
      tag: "Geçmiş performans",
      title: "4 aylık operasyon",
      desc: "Franchise, bir performans geçmişi oluşturmak için yaklaşık 4 ay faaliyet gösterir. Bu süre içinde gelir elde edilir, giderler ödenir ve 1099 yüklenici bildirimleriyle istihdam yaratıldığı gösterilir; bunların tümü E-2 vizesi başvurunuzu güçlendirir.",
      detail: "Bu operasyon geçmişi, göçmenlik makamlarına işinizin gerçek ve faal olduğunu gösterir.",
    },
    {
      tag: "İş planı",
      title: "İş planı ve E-2 başvurusu",
      desc: "E-2 iş planınızı hazırlamak için onaylı iş planı yazarımız Joorney ile koordineli çalışırsınız. Zaten bir iş planı yazarınız veya göçmenlik avukatınız varsa onlarla çalışmayı da tercih edebilirsiniz. İş planı, operasyon kayıtlarınızla birlikte E-2 vizesi dilekçenizin bir parçası olur.",
      detail: "Önerdiğimiz profesyonellerle çalışın ya da kendi profesyonellerinizi getirin; seçim sizin.",
    },
    {
      tag: "Fonların serbest bırakılması",
      title: "E-2 vizesi onayı ve fonların serbest bırakılması",
      desc: "E-2 vizeniz onaylandığında emanet avukatı fonları emanet hesabından hesabımıza aktarır. Franchise'ınız artık tamamen faaliyettedir ve E-2 vizeniz onaylanmıştır; siz ve aileniz Amerika Birleşik Devletleri'nde yaşayabilir ve çalışabilirsiniz.",
      detail: "Fonlar yalnızca vizeniz onaylandıktan sonra serbest bırakılır.",
    },
  ],
  cta: {
    title: "FDD ile başlayın.",
    titleSoft: "Kendi hızınızda inceleyin.",
    lead: "Bize ulaşın, her şeyi inceleyebilmeniz için size FDD'yi gönderelim. Baskı yok, yükümlülük yok.",
    requestFdd: "FDD'yi isteyin",
  },
};

export default tr;
