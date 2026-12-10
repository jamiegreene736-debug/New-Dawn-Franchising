import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/tr";

const tr: RequestFddCopy = {
  partnerBanner: {
    before: "Bir müvekkil için seçenekleri mi değerlendiriyorsunuz? ",
    link: "Profesyonel inceleme rehberiyle başlayın",
    after: ".",
  },

  eyebrow: "Franchise Açıklama Belgesi",
  title: "Franchise Açıklama Belgesi'ni talep edin.",
  titleSoft: "Kendi danışmanlarınızla inceleyin.",
  subtitle: "Madde 19 Finansal Performans Beyanımız dahil FDD'nin tamamını inceleyin.",

  success: {
    title: "Teşekkür ederiz — FDD'nizi göndereceğiz ve kısa süre içinde sizinle iletişime geçeceğiz.",
    body: "Beklerken, fırsata hızlı bir genel bakış için yatırımcı broşürümüzü indirin.",
    brochureLabel: "Yatırımcı broşürünü indirin",
  },

  form: {
    fullNameLabel: "Ad soyad *",
    fullNamePlaceholder: "Adınız",
    emailLabel: "E-posta *",
    phoneLabel: "Telefon (isteğe bağlı)",
    countryLabel: "Vatandaşı olduğunuz ülke *",
    selectCountry: "Ülke seçin…",
    submit: "FDD'yi talep edin",
    submitting: "Gönderiliyor…",
    note: "Bu formu göndermek franchise bilgisi talep etmek anlamına gelir; hukuki veya göçmenlik danışmanlığı değildir.",
  },

  countryNames,

  errors: {
    fullName: "Lütfen adınızı ve soyadınızı girin.",
    emailRequired: "Lütfen e-posta adresinizi girin.",
    emailInvalid: "Lütfen geçerli bir e-posta adresi girin.",
    country: "Lütfen vatandaşı olduğunuz ülkeyi seçin.",
  },

  toasts: {
    checkTitle: "Lütfen formu kontrol edin",
    checkDescription: "Bazı alanlar dikkatinizi gerektiriyor.",
    errorTitle: "Gönderilemedi",
    errorFallback: "Bir sorun oluştu",
    errorDescription: "Lütfen tekrar deneyin veya bize doğrudan e-posta gönderin.",
  },

  intro: {
    title: "FDD nedir?",
    body: "Franchise Açıklama Belgesi (FDD), bir franchise verenin FTC Franchise Kuralı uyarınca sunduğu resmi açıklama belgesidir. Yatırımı, ücretleri, yükümlülükleri, sizinle New Dawn Franchising arasındaki ilişkiyi ve Madde 19 Finansal Performans Beyanımızı kapsar — fırsatı kendi danışmanlarınızla değerlendirmek için ihtiyaç duyduğunuz ayrıntılı bilgiler.",
  },

  nextTitle: "Sonraki adımlar",
  nextSteps: [
    "Size FDD'yi ve bir franchise tanıtımını göndeririz",
    "Anlaşmalı ülkenizi ve yatırım zaman planınızı teyit ederiz",
    "Sorularınızı yanıtlamak için kısa bir tanışma görüşmesi planlarız",
  ],

  call: { title: "Aramayı mı tercih edersiniz?", before: "Telefon: ", after: "" },
  office: { title: "Ofisimiz" },

  disclaimer: {
    title: "Önemli uyarı",
    body: "Bu sayfa yalnızca bilgilendirme amaçlıdır ve bir franchise satış teklifi veya satın alma teklifi daveti değildir. Franchise'lar yalnızca FTC Franchise Kuralı'na ve geçerli eyalet yasalarına uygun bir Franchise Açıklama Belgesi aracılığıyla ve yalnızca New Dawn Franchising'in kayıtlı, muaf veya başka şekilde yetkili olduğu eyaletlerde sunulur. New Dawn Franchising hukuki veya göçmenlik danışmanlığı sağlamaz ve herhangi bir E-2 vizesi onayını veya herhangi bir mali sonucu garanti etmez. Potansiyel yatırımcılar bağımsız hukuk, göçmenlik ve mali danışmanlara başvurmalıdır.",
  },
};

export default tr;
