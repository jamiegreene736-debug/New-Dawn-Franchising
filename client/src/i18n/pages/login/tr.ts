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
  errors: {
    invalidCredentials: "E-posta veya şifre hatalı. Hesabınız başka bir portala aitse yukarıdan o portala geçin.",
    generic: "Bir sorun oluştu. Lütfen tekrar deneyin.",
  },
};

export default tr;
