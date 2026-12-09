import type { RealEstateCopy } from ".";

const tr: RealEstateCopy = {
  hero: {
    eyebrow: "Franchise sahipleri için",
    title: "Aracılık şirketimiz üzerinden gayrimenkul satışı.",
    titleSoft: "Lisanslı danışman olun ya da potansiyel müşteri yönlendirin.",
    subtitle: {
      beforeNewDawn: "Bir ",
      beforeRealty: " franchise sahibi olarak, ",
      beforeGroup: " (",
      afterGroup:
        " bünyesindeki emlak aracılık şirketi) ile gayrimenkul satışlarından ek gelir elde edebilirsiniz. Lisanslı bir emlak danışmanı olun ya da yalnızca alıcı ve satıcı adaylarını yönlendirin; kapanan her işlemden komisyon kazanın.",
    },
    howItWorks: "Nasıl işlediğini görün",
    contact: "Ekibimizle iletişime geçin",
    preferPhone: "Telefonla görüşmeyi mi tercih edersiniz?",
  },
  call: (phone: string) => `${phone} numarasını arayın`,
  paths: {
    eyebrow: "İki yol",
    title: "Nasıl katılacağınızı seçin.",
    titleSoft: "Lisans alın ya da potansiyel müşteri yönlendirin.",
    lead: "İster lisanslı bir danışman olmak, ister yalnızca potansiyel müşteri yönlendirmek isteyin, hedeflerinize uygun bir yol var.",
    items: {
      "become-agent": {
        tag: "Danışman",
        title: "Lisanslı bir emlak danışmanı olun",
        desc: "Aracılık şirketimize katılın ve desteğimizle emlak lisansınızı alın. Deneyimli mentorlara, pazarlama araçlarına ve El Paso bölgesinde ve ötesinde konut satışlarından komisyon kazanmaya başlamanızı sağlayacak kanıtlanmış bir sisteme erişebileceksiniz.",
      },
      "refer-leads": {
        tag: "Yönlendirme",
        title: "Potansiyel müşteri yönlendirin, komisyon kazanın",
        desc: "Lisans almakla ilgilenmiyor musunuz? Alıcıları ve satıcıları aracılık şirketimize yönlendirin, kapanan her işlemden yönlendirme komisyonu kazanın. Pazarlama akademimiz potansiyel müşteri bulmanıza yardımcı olabilir; sizin yapmanız gereken yalnızca onları bize yönlendirmek.",
      },
    },
    licensingChip: "Lisans almanıza yardımcı oluyoruz",
  },
  brokerage: {
    eyebrow: "Aracılık şirketimiz",
    title: "Köklü bir aracılık şirketine katılın.",
    titleSoft: "Star Spangled Banner Realty.",
    lead: {
      beforeRealty: "",
      afterRealty:
        ", on yılı aşkın deneyimi, onlarca deneyimli danışmanı ve Teksas gayrimenkul piyasasında başarılı olmanız için gereken özel araçları bir araya getirir.",
    },
    stats: [
      { value: "10 yılı aşkın", label: "Teksas gayrimenkul piyasasında deneyim" },
      { value: "Onlarca", label: "Ekipte deneyimli danışman" },
      { value: "İki yol", label: "Lisanslı danışman olun ya da potansiyel müşteri yönlendirin" },
    ],
    benefits: {
      experience: {
        title: "Star Spangled Banner Realty",
        desc: "Aracılık şirketimiz Star Spangled Banner Realty, Teksas gayrimenkul piyasasında 10 yılı aşkın deneyime ve başarılı işlemlerden oluşan kanıtlanmış bir geçmişe sahiptir.",
      },
      agents: {
        title: "Onlarca deneyimli danışman",
        desc: "Size mentorluk yapabilecek, stratejilerini paylaşabilecek ve ilk günden itibaren gayrimenkul kariyerinizi geliştirmenize yardımcı olabilecek deneyimli profesyonellerden oluşan bir ekibe katılın.",
      },
      licensing: {
        title: "Lisans desteği",
        desc: "Lisanslı bir danışman olmak mı istiyorsunuz? Mümkün olan en kısa sürede başlayabilmeniz için lisans süreci boyunca rehberlik ve destek sağlıyoruz.",
      },
      marketing: {
        title: "Pazarlama akademisine erişim",
        desc: "Franchise'ınıza dahil olan aynı güçlü pazarlama akademisini kullanarak gayrimenkul alanında potansiyel müşteri bulun: El Paso ve çevresindeki alıcılar ve satıcılar.",
      },
      revenue: {
        title: "Ek gelir kaynağı",
        desc: "Gayrimenkul satışları, mülk yönetimi franchise'ınızın yanında ikinci bir gelir kaynağı yaratır. Kazançlarınızı çeşitlendirin ve işinizi büyütün.",
      },
      "referral-commission": {
        title: "Yönlendirme komisyonları",
        desc: "Lisansınız olmasa bile, sağladığınız bir potansiyel müşteri kapanan bir işlemle sonuçlandığında her seferinde yönlendirme komisyonu kazanırsınız.",
      },
    },
  },
  how: {
    eyebrow: "Başlarken",
    title: "Nasıl işler,",
    titleSoft: "her iki yolda da.",
    steps: {
      "step-choose": {
        tag: "Seçin",
        title: "Yolunuzu seçin",
        desc: "Aracılık şirketimiz üzerinden lisanslı bir danışman mı olmak istediğinize, yoksa komisyon karşılığında yalnızca potansiyel müşteri mi yönlendirmek istediğinize karar verin.",
      },
      "step-setup": {
        tag: "Hazırlanın",
        title: "Hazırlığınızı yapın",
        desc: "Danışmanlık yolunu seçerseniz lisans sürecinde size yardımcı oluruz. Yönlendirmeyi seçerseniz hemen başlayabilirsiniz.",
      },
      "step-portal": {
        tag: "Pazarlayın",
        title: "Pazarlama akademisini kullanın",
        desc: "Franchise pazarlama akademinizi kullanarak El Paso bölgesinde ve çevre pazarlarda alıcı ve satıcı adayları bulun.",
      },
      "step-earn": {
        tag: "Kapatın ya da yönlendirin",
        title: "İşlemleri kapatın ya da müşteri yönlendirin",
        desc: "Danışman olarak işlemleri yürütür ve komisyonun tamamını kazanırsınız. Yönlendirme ortağı olarak potansiyel müşterileri aracılık şirketimize yönlendirir ve kapanan her işlemden yönlendirme ücreti kazanırsınız.",
      },
    },
  },
  marketing: {
    eyebrow: "Pazarlama akademisi",
    title: "Pazarlama akademiniz",
    titleSoft: "gayrimenkulde de işe yarar.",
    body: "Mülk yönetimi müşterileri bulmanıza yardımcı olan aynı franchise pazarlama akademisi, El Paso ve çevresinde ev almak veya satmak isteyen kişilerden potansiyel müşteri de bulabilir. İstekli alıcıları ve satıcıları bulmak için otomatik e-posta kampanyalarını, PPC reklamlarını, sosyal medyayı ve daha fazlasını kullanın; hepsi aynı panelden.",
    cta: "Pazarlama akademisini keşfedin",
    panelTitle: "Kampanyalar",
    illustrative: "Örnek",
    panelRows: [
      { label: "Otomatik e-posta kampanyası", chip: "Yayında" },
      { label: "PPC reklamları", chip: "Yayında" },
      { label: "Sosyal medya", chip: "Planlandı" },
    ],
  },
  cta: {
    eyebrow: "Sonraki adım",
    title: "Franchise'ınıza gayrimenkulü ekleyin.",
    titleSoft: "Danışman olarak ya da müşteri yönlendirerek.",
    lead: "İster danışman olmak, ister komisyon karşılığında potansiyel müşteri yönlendirmek isteyin, ekibimiz başlamanıza yardımcı olur.",
    getStarted: "Başlayın",
  },
};

export default tr;
