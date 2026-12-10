import type { PrivacyPolicyCopy } from ".";

const tr: PrivacyPolicyCopy = {
  translationNotice:
    "Bu çeviri yalnızca kolaylık sağlamak amacıyla sunulmaktadır. Bu çeviri ile İngilizce sürüm arasında herhangi bir farklılık olması hâlinde İngilizce sürüm geçerlidir. ",
  readInEnglish: "İngilizce sürümü okuyun",
  title: "Gizlilik Politikası",
  effectiveDate: (date: string) => `Yürürlük tarihi: ${date}`,
  intro: {
    before: "New Dawn Franchising LLC (“New Dawn Franchising” veya “biz”), ",
    after:
      " adresindeki web sitemizin ziyaretçilerinin ve franchise fırsatımız hakkında bizimle iletişime geçen kişilerin gizliliğini korumayı taahhüt eder. Bu Gizlilik Politikası, hangi bilgileri topladığımızı, bunları nasıl kullandığımızı ve bu bilgilerle ilgili haklarınızı açıklar.",
    consent:
      "Web sitemizi kullanarak veya bize herhangi bir bilgi göndererek bu Gizlilik Politikası'nın şartlarını kabul etmiş olursunuz.",
  },
  collect: {
    heading: "1. Topladığımız Bilgiler",
    lead: "Aşağıdaki kişisel bilgi kategorilerini toplayabiliriz:",
    items: [
      {
        term: "İletişim bilgileri",
        text: " — iletişim veya bilgi talep formlarımız aracılığıyla gönderilen ad, e-posta adresi, telefon numarası ve ikamet edilen ülke.",
      },
      {
        term: "Yatırım bilgileri",
        text: " — bilgi talep formlarımız veya testimiz aracılığıyla gönüllü olarak sağlanan tahmini sermaye aralığı ve yatırım zaman çizelgesi.",
      },
      {
        term: "Yazışmalar",
        text: " — bize e-posta, form veya telefon yoluyla gönderdiğiniz mesajlar, sorular ve yazışmalar.",
      },
      {
        term: "Kullanım verileri",
        text: " — analiz araçları (Google Analytics gibi) aracılığıyla otomatik olarak toplanan ziyaret edilen sayfalar, sitede geçirilen süre, tarayıcı türü, cihaz türü ve yönlendiren URL.",
      },
      {
        term: "Çerezler",
        text: " — yetkili portal kullanıcılarının oturumlarını güvenli şekilde açık tutmak için kullanılan oturum çerezleri. Reklam amacıyla izleme çerezleri kullanmayız.",
      },
    ],
  },
  use: {
    heading: "2. Bilgilerinizi Nasıl Kullanıyoruz",
    lead: "Topladığımız bilgileri şu amaçlarla kullanırız:",
    items: [
      "Franchise taleplerini yanıtlamak ve size New Dawn Franchising fırsatı hakkında bilgi vermek.",
      "Franchise modelimizin E-2 vizesi yatırım hedeflerinize uygun olup olamayacağını belirlemek.",
      "Franchise teklifimizle ilgili takip iletişimleri, güncellemeler ve eğitici içerikler göndermek (istediğiniz zaman abonelikten çıkabilirsiniz).",
      "Web sitemizi ve hizmetlerimizi geliştirmek ve sürdürmek.",
      "Geçerli yasal yükümlülüklere uymak.",
    ],
    noSale:
      "Kişisel bilgilerinizi bağlı olmayan üçüncü taraflara kendi pazarlama amaçları için satmaz, kiralamaz veya onlarla paylaşmayız.",
  },
  partners: {
    heading: "3. Yönlendiren Brokerlar ve Ortaklar",
    body: "Bize lisanslı bir göçmenlik avukatı, bir işletme brokeri veya Yönlendirme Ortağı Portalımıza kayıtlı bir yönlendirme ortağı tarafından yönlendirildiyseniz, bu ortak yalnızca yönlendirme takibi amacıyla talebinizin durumuna sınırlı erişime sahip olabilir. Tam profilinizi veya hassas bilgilerinizi izniniz olmadan yönlendiren ortaklarla paylaşmayız.",
  },
  retention: {
    heading: "4. Verilerin Saklanması",
    body: "Kişisel bilgilerinizi bu politikada açıklanan amaçları yerine getirmek, yasaların gerektirdiği kayıtları tutmak veya operasyonel ihtiyaçlarımızın başka şekilde gerektirdiği süre boyunca saklarız. Bilgilerinizin silinmesini istiyorsanız lütfen aşağıdaki adresten bizimle iletişime geçin; 30 gün içinde yanıt vereceğiz.",
  },
  thirdParty: {
    heading: "5. Üçüncü Taraf Hizmetleri",
    lead: "Web sitemiz, bizim adımıza veri işleyebilecek aşağıdaki üçüncü taraf hizmetlerini kullanır:",
    analytics: {
      term: "Google Analytics",
      before: " — web sitesi trafik analizi. Google'ın gizlilik politikasına ",
      after: " adresinden ulaşabilirsiniz.",
    },
    items: [
      {
        term: "OpenAI",
        text: " — blog içeriği oluşturmak için kullanılır. Formlarımız aracılığıyla gönderilen hiçbir kişisel veri OpenAI ile paylaşılmaz.",
      },
      {
        term: "E-posta gönderim sağlayıcıları",
        text: " — talep yanıtlarını ve bilgilendirme e-postalarını göndermek için kullanılır.",
      },
    ],
    confidentiality:
      "Bu sağlayıcılar sözleşme gereği bilgilerinizi gizli tutmakla yükümlüdür ve bunları bize hizmet sağlamak dışında hiçbir amaçla kullanamaz.",
  },
  international: {
    heading: "6. Uluslararası Kullanıcılar",
    paragraphs: [
      "New Dawn Franchising dünyanın her yerinden yatırımcılara hizmet verir. Amerika Birleşik Devletleri dışında bulunuyorsanız, sağladığınız tüm bilgilerin Amerika Birleşik Devletleri'ne aktarılacağını ve orada işleneceğini lütfen unutmayın. Bilgilerinizi göndererek bu aktarıma onay vermiş olursunuz.",
      "Avrupa Ekonomik Alanı (AEA), Birleşik Krallık veya özel veri koruma haklarının tanındığı başka bir yargı bölgesinde ikamet ediyorsanız, geçerli yasalar kapsamında kişisel verilerinize erişme, bunları düzeltme veya silme hakkı da dahil olmak üzere ek haklara sahip olabilirsiniz. Bu haklarınızı kullanmak için lütfen bizimle iletişime geçin.",
    ],
  },
  security: {
    heading: "7. Veri Güvenliği",
    body: "Bize sağladığınız kişisel bilgileri yetkisiz erişime, ifşaya, değiştirilmeye veya imhaya karşı korumak için ticari açıdan makul güvenlik önlemleri uygularız. Ancak internet üzerinden hiçbir aktarım veya elektronik depolama yöntemi %100 güvenli değildir ve mutlak güvenliği garanti edemeyiz.",
  },
  rights: {
    heading: "8. Haklarınız ve Seçimleriniz",
    items: [
      {
        term: "E-posta iletişimlerinden çıkma",
        text: " — Size gönderdiğimiz herhangi bir e-postadaki “Abonelikten çık” (Unsubscribe) bağlantısına tıklayın veya doğrudan bizimle iletişime geçin.",
      },
      {
        term: "Bilgilerinize erişme veya bunları düzeltme",
        text: " — Hakkınızda tuttuğumuz kişisel bilgilere erişim veya bunların düzeltilmesini talep etmek için aşağıdaki adresten bizimle iletişime geçin.",
      },
      {
        term: "Silme talebi",
        text: " — Kişisel bilgilerinizi silmemizi talep edebilirsiniz. Yasalar gereği veya meşru iş amaçlarıyla saklamamız gerekmedikçe talebinizi yerine getiririz.",
      },
    ],
  },
  children: {
    heading: "9. Çocukların Gizliliği",
    body: "Web sitemiz ve hizmetlerimiz 18 yaşın altındaki çocuklara yönelik değildir. Çocuklardan bilerek kişisel bilgi toplamayız. Bir çocuktan yanlışlıkla bilgi topladığımızı düşünüyorsanız lütfen derhal bizimle iletişime geçin.",
  },
  changes: {
    heading: "10. Bu Politikadaki Değişiklikler",
    body: "Bu Gizlilik Politikası'nı zaman zaman güncelleyebiliriz. Güncellediğimizde bu sayfanın üst kısmındaki yürürlük tarihini değiştiririz. Herhangi bir değişiklikten sonra web sitemizi kullanmaya devam etmeniz, revize edilmiş politikayı kabul ettiğiniz anlamına gelir. Bu sayfayı düzenli olarak gözden geçirmenizi öneririz.",
  },
  contact: {
    heading: "11. Bize Ulaşın",
    body: "Bu Gizlilik Politikası veya bilgilerinizi nasıl işlediğimiz hakkında sorularınız varsa lütfen bizimle iletişime geçin:",
  },
};

export default tr;
