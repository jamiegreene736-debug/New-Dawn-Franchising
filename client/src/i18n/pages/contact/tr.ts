import type { ContactCopy } from ".";
import countryNames from "./countries/tr";

const tr: ContactCopy = {
  eyebrow: "İletişim",
  title: "Bilgi isteyin.",
  titleSoft: "Başlamak için birkaç bilgi yeterli.",
  subtitle: "Birkaç bilgi paylaşın; size tanıtım sunumumuzu ve sonraki adımları gönderelim.",
  alsoSpanish: "İspanyolca da konuşuyoruz.",

  success: {
    title: "Onaylandı — talebinizi aldık",
    body: (firstName: string) =>
      `Teşekkür ederiz, ${firstName}. Ekibimizden biri kısa süre içinde sizinle iletişime geçecek.`,
  },

  form: {
    visitorTypeLabel: "Profiliniz *",
    selectOne: "Birini seçin…",
    fullNameLabel: "Ad soyad *",
    fullNamePlaceholder: "Adınız",
    emailLabel: "E-posta *",
    phoneLabel: "Telefon (isteğe bağlı)",
    countryLabel: "İkamet ettiğiniz ülke",
    selectCountry: "Ülke seçin…",
    timelineLabel: "Yatırım zaman planı",
    timelinePlaceholder: "ör. 3–6 ay",
    capitalLabel: "Yatırım aralığı",
    capitalPlaceholder: "ör. $225k–$350k",
    messageLabel: "Notlar (isteğe bağlı)",
    messageLabelAttorney: "Müvekkilinize nasıl yardımcı olabiliriz?",
    messagePlaceholder: "Bir franchise'ta ne arıyorsunuz?",
    messagePlaceholderAttorney: "Müvekkilinizin durumunu veya tercih ettiğiniz iş birliği şeklini bize anlatın…",
    submit: "Talebi gönder",
    submitting: "Gönderiliyor…",
    note: "Bu formu göndererek franchise hakkında bilgi talep etmiş olursunuz. Bu, hukuki veya göçmenlik danışmanlığı değildir.",
  },

  visitorTypes: {
    investor: "E-2 vizesini araştıran bir yatırımcıyım",
    attorney: "Göçmenlik avukatıyım",
    broker: "Müşteri yönlendiren bir aracı / danışmanım",
    other: "Diğer",
  },

  countryNames,

  toasts: {
    missingTitle: "Eksik bilgi",
    missingDescription: "Lütfen adınızı ve e-posta adresinizi ekleyin.",
    successTitle: "Talebiniz alındı",
    successDescription: "Tanıtım sunumumuzla kısa süre içinde sizinle iletişime geçeceğiz.",
    errorTitle: "Gönderilemedi",
    errorFallback: "Bir sorun oluştu",
    errorDescription: "Lütfen tekrar deneyin veya bize doğrudan e-posta gönderin.",
  },

  nextTitle: "Sonraki adımlar",
  nextStepsAttorney: [
    "Size avukatlara yönelik iş ortaklığı tanıtımımızı göndeririz",
    "Müvekkilinizin ülkesini ve zaman planını teyit ederiz",
    "Kısa bir tanışma görüşmesi planlarız",
    "Franchise Açıklama Belgesi'ni (FDD) ve gerekli belgeleri sağlarız",
  ],
  nextStepsInvestor: [
    "Tanıtım sunumunu ve işletme modelini göndeririz",
    "Zaman planınızı ve ilgilendiğiniz bölgeyi teyit ederiz",
    "Kısa bir tanışma görüşmesi planlarız",
    "Sonraki adımları ve gerekli belgeleri paylaşırız",
  ],

  call: { title: "Bizi arayın", before: "Telefon: ", after: "" },
  email: { title: "E-postayı mı tercih edersiniz?", before: "Şu adrese yazın: ", after: "" },
  office: { title: "Ofisimizi ziyaret edin" },
};

export default tr;
