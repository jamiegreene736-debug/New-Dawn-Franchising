import type { LoginCopy } from ".";

const tr: LoginCopy = {
  title: "Giriş yap",
  subtitle: "Portalınızı seçin, ardından hesabınızın e-posta adresiyle giriş yapın.",
  portalLegend: "Portal",
  portals: {
    broker: {
      tab: "Broker",
      name: "Broker portalı",
      description: "Müşterilerinizi kaydedin, sözleşmenizi imzalayın ve yönlendirmelerinizi takip edin.",
      helpBefore: "Yeni broker misiniz? ",
      helpLink: "Broker hesabı oluşturun",
    },
    franchisee: {
      tab: "Franchise alan",
      name: "Franchise alan akademisi",
      description: "Açılış kontrol listeniz, eğitim programlarınız ve Marketing Academy.",
      helpBefore: "Bir franchise mı düşünüyorsunuz? ",
      helpLink: "Tanışma görüşmesi planlayın",
    },
    staff: {
      tab: "Personel",
      name: "New Dawn CRM",
      description: "New Dawn ekibi için potansiyel müşteriler, satış hattı ve iletişim çalışmaları.",
      help: "Personel hesapları bir New Dawn yöneticisi tarafından oluşturulur.",
    },
  },
  emailLabel: "E-posta",
  emailPlaceholder: "ornek@eposta.com",
  passwordLabel: "Şifre",
  showPassword: "Şifreyi göster",
  hidePassword: "Şifreyi gizle",
  submit: "Giriş yap",
  submitting: "Giriş yapılıyor…",
  recovery: {
    forgot: "Parolanızı mı unuttunuz?",
    requestTitle: "Parola sıfırlama bağlantısı isteyin",
    resetTitle: "Yeni bir parola seçin",
    requestHelp: "Size ait New Dawn personel e-posta adresini girin. Ortak yönetici hesabı ayrı olarak yönetilir.",
    send: "Sıfırlama bağlantısı gönder",
    requested: "Bu adrese bağlı kişisel bir personel hesabı varsa iş e-postanıza bir sıfırlama bağlantısı gelir. Gelen kutunuzu doğrudan, örneğin Gmail üzerinden açın. Bağlantı 20 dakika geçerlidir.",
    newPassword: "Yeni parola",
    confirm: "Yeni parolayı doğrulayın",
    passwordRule: "En az 12 karakter kullanın. Parola UTF-8 ile en fazla 72 bayt olabilir.",
    mismatch: "Parolalar eşleşmelidir.",
    save: "Yeni parolayı kaydet",
    changed: "Personel parolanız güncellendi. Yeni parolanızla giriş yapın.",
    invalid: "Bu bağlantı geçersiz, süresi dolmuş veya daha önce kullanılmış.",
    newLink: "Yeni bağlantı iste",
    wait: "Çok fazla deneme yaptınız. Daha sonra tekrar deneyin.",
    back: "Personel girişine dön",
  },
  errors: {
    invalidCredentials: "E-posta veya şifre hatalı. Hesabınız başka bir portala aitse yukarıdan o portala geçin.",
    generic: "Bir sorun oluştu. Lütfen tekrar deneyin.",
  },
};

export default tr;
