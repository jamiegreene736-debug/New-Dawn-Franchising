import type { E2FitCopy } from ".";

const tr: E2FitCopy = {
  hero: {
    eyebrow: "E-2 vizesi",
    title: "Neden E-2?",
    titleSoft: "Bir ABD işletmesine sahip olmanın pratik yolu.",
    subtitle:
      "E-2 anlaşmalı yatırımcı vizesinin diğer ABD vizeleriyle karşılaştırması ve neden franchise yatırımcılarına uygun olduğu.",
    process: "E-2 sürecini görün",
    fdd: "FDD'yi talep edin",
    cards: {
      control: {
        title: "Sahibin kontrolü",
        body: "Operasyonlar onaylı bir bölge temsilcisi tarafından yürütülürken işletmenin denetimi ve mali kontrolü sizde kalır.",
      },
      roles: {
        title: "Net operasyonel roller",
        body: "Yapılandırılmış sorumluluklar karışıklığı azaltır: sahipler denetimi, bölge temsilcisi ise uygulamayı yönetir.",
      },
      portfolio: {
        title: "Portföy operasyonları",
        body: "Franchise, Teksas'taki müstakil evler için uzun vadeli kiralama yönetimi sözleşmelerine odaklanır.",
      },
    },
  },
  comparison: {
    eyebrow: "Vize karşılaştırması",
    title: "E-2 nasıl karşılaştırılır?",
    titleSoft: "Yaygın altı vize, yan yana.",
    lead:
      "En yaygın ABD yatırımcı ve çalışma vizelerine yan yana bir bakış. Bu bilgiler yalnızca bilgilendirme amaçlıdır; kendi durumunuz için bir göçmenlik avukatına danışın.",
    columns: {
      visa: "Vize türü",
      investment: "Yatırım",
      processing: "İşlem süresi",
      duration: "Geçerlilik süresi",
      pathToGreen: "Yeşil kart yolu",
      spouseWork: "Eşin çalışması",
      ownerControl: "Sahibin kontrolü",
    },
    rows: {
      e2: {
        visa: "E-2 Anlaşmalı Yatırımcı",
        investment: "$100K–$300K+",
        processing: "2–4 ay",
        duration: "2–5 yıl (yenilenebilir)",
        pathToGreen: "Doğrudan yol yok",
        spouseWork: "Evet",
        ownerControl: "Tam kontrol",
      },
      eb5: {
        visa: "EB-5 Göçmen Yatırımcı",
        investment: "$800K–$1.05M",
        processing: "18–36+ ay",
        duration: "Kalıcı (yeşil kart)",
        pathToGreen: "Doğrudan yol",
        spouseWork: "Evet",
        ownerControl: "Değişken (genellikle pasif)",
      },
      l1: {
        visa: "L-1 Şirket İçi Transfer",
        investment: "Mevcut bir şirket gerekir",
        processing: "2–6 ay",
        duration: "1–7 yıl",
        pathToGreen: "EB-1C ile mümkün",
        spouseWork: "Evet (L-2 EAD)",
        ownerControl: "Önceden bir şirket gerekir",
      },
      h1b: {
        visa: "H-1B Uzmanlık Mesleği",
        investment: "Yok (işveren sponsorluğunda)",
        processing: "3–6 ay + kura",
        duration: "3 yıl (en fazla 6)",
        pathToGreen: "İşveren aracılığıyla mümkün",
        spouseWork: "Sınırlı",
        ownerControl: "Yok (çalışan rolü)",
      },
      o1: {
        visa: "O-1 Olağanüstü Yetenek",
        investment: "Yok",
        processing: "1–3 ay",
        duration: "3 yıl (yenilenebilir)",
        pathToGreen: "EB-1A ile mümkün",
        spouseWork: "Hayır",
        ownerControl: "Kendi başvurusu mümkün",
      },
      e1: {
        visa: "E-1 Anlaşmalı Tüccar",
        investment: "Aktif ticaret gerekir",
        processing: "2–4 ay",
        duration: "2–5 yıl (yenilenebilir)",
        pathToGreen: "Doğrudan yol yok",
        spouseWork: "Evet",
        ownerControl: "Tam kontrol",
      },
    },
    scrollHint: "Tüm sütunları görmek için yana kaydırın.",
  },
  why: {
    eyebrow: "E-2'nin avantajı",
    title: "E-2'yi öne çıkaran beş neden.",
    titleSoft: "Sermaye, kontrol, hız, yenileme ve aile.",
    items: {
      capital: {
        title: "EB-5'ten daha düşük sermaye eşiği",
        desc: "E-2 yatırımları genellikle yaklaşık $100K–$300K seviyesinden başlar; EB-5 için ise $800K–$1M+ gerekir. Bu sayede servetinizin büyük kısmını bağlamadan işletme sahibi olabilirsiniz.",
      },
      control: {
        title: "İşletmenin sahibi ve kontrolü sizsiniz",
        desc: "Başkası için çalıştığınız H-1B veya L-1 vizelerinin aksine, E-2 işletmenin sahibi olmanızı sağlar. Operasyonları yönetir, finansmanı idare eder ve stratejik kararları verirsiniz.",
      },
      speed: {
        title: "Hızlı işlem, kura yok",
        desc: "E-2 başvuruları genellikle 2–4 ay içinde sonuçlanır; yıllık kota veya kura sistemi yoktur. Rastgele seçim süreci ve sınırlı kontenjanı olan H-1B'den farklıdır.",
      },
      renewable: {
        title: "Süresiz yenilenebilir",
        desc: "İşletmeniz faal olduğu ve E-2 şartlarını karşıladığı sürece vize 2–5 yıllık dönemlerle süresiz olarak yenilenebilir; bu da size sabit bir bitiş tarihi olmayan uzun vadeli istikrar sağlar.",
      },
      spouse: {
        title: "Eşiniz ABD'de çalışabilir",
        desc: "E-2 sahiplerinin bağımlı eşleri otomatik olarak çalışma izni alır; böylece aileniz ilk günden itibaren ABD'de kariyer ve gelir oluşturabilir. Bu, diğer pek çok vize türünde bulunmayan bir avantajdır.",
      },
    },
  },
  timeline: {
    eyebrow: "Yolculuğunuz",
    title: "E-2 başvuru zaman çizelgesi.",
    titleSoft: "Sırasıyla beş aşama.",
    lead: "İlk görüşmenizden itibaren her aşamada sizi neler bekliyor. Ayrıntıları görmek için bir aşama seçin.",
    steps: {
      discovery: {
        title: "Keşif ve danışma",
        duration: "1–2 hafta",
        details: [
          "Franchise fırsatını konuşmak için ekibimizle bir görüşme planlayın",
          "Item 19 finansal projeksiyonları dahil Franchise Açıklama Belgesi'ni (FDD) inceleyin",
          "Bölgeleri değerlendirin ve işletme modeli hakkında sorularınızı sorun",
          "Franchise'ın hedeflerinize uygun olup olmadığına karar verin",
        ],
      },
      agreement: {
        title: "Franchise sözleşmesi ve yatırım",
        duration: "2–4 hafta",
        details: [
          "Franchise sözleşmesini imzalayın ve yatırımınızı tamamlayın",
          "Şirket kuruluşu ve banka hesabının açılması",
          "İş planının hazırlanması için Joorney ile veya seçtiğiniz göçmenlik firmasıyla anlaşın",
          "Uyum süreci başlar: bölge tahsisi ve yönetici seçimi",
        ],
      },
      bizplan: {
        title: "İş planı ve vize hazırlığı",
        duration: "4–6 hafta",
        details: [
          "Göçmenlik avukatınızla birlikte kapsamlı bir E-2 iş planı hazırlanır",
          "Destekleyici belgeleri toplayın: mali belgeler, yeterlilikler, yatırım kanıtı",
          "Franchise operasyon el kitabı ve eğitim materyalleri sağlanır",
          "Avukat, eksiksiz vize başvuru dosyasını derler ve inceler",
        ],
      },
      filing: {
        title: "E-2 vize başvurusu ve işlem süreci",
        duration: "2–4 ay",
        details: [
          "Vize başvurusu ABD konsolosluğuna veya statü değişikliği yoluyla (ABD'deyseniz) yapılır",
          "Konsolosluk mülakatı planlanır (yurt dışından başvuruyorsanız)",
          "İşlem süresi konsolosluğa göre değişir; genellikle 2 ila 4 ay",
          "Statü değişikliği başvurusu yapanlar için hızlandırılmış işlem (premium processing) mümkün olabilir",
        ],
      },
      approval: {
        title: "Vize onayı ve faaliyete başlama",
        duration: "Hemen",
        details: [
          "E-2 vizesi onaylanır; ABD'ye giriş yapma veya ABD'de kalma yetkisi alırsınız",
          "Bölge onaylı yöneticiniz günlük operasyonlara başlar veya devam eder",
          "Portföyünüzü korumak için 90 günlük sözleşme ikame garantisi devreye girer",
          "Franchise'ınız El Paso, Teksas'ta faaliyet gösterirken işletmenizi uzaktan denetleyin",
        ],
      },
    },
    previous: "Önceki adım",
    next: "Sonraki adım",
    contact: "Ekibimizle iletişime geçin",
    note:
      "Tahmini toplam süre: ilk görüşmeden vize onayına kadar 4–7 ay. Süreler konsolosluğa ve kişisel koşullara göre değişir. Bu bilgiler yalnızca bilgilendirme amaçlıdır; hukuki veya göçmenlik danışmanlığı değildir.",
  },
  advantages: {
    eyebrow: "New Dawn'ın avantajları",
    title: "New Dawn'ın kattıkları.",
    titleSoft: "Vizenin ötesinde üç şey.",
    remote: {
      title: "İşletmenizi uzaktan denetleyin",
      body: "Franchise'ınız Teksas'ta faaliyet gösterir. Bölgenize taşınmanız gerekmez; işletmeyi uzaktan denetleyebilirsiniz. Nerede bulunmayı planladığınızı ve E-2 kapsamındaki sorumluluklarınızı avukatınızla gözden geçirin.",
    },
    guarantee: {
      title: "90 günlük sözleşme ikame garantisi",
      body: "Sözleşme kaybetme riski, franchise'ı ilk devraldığınız dönemde en yüksektir. İlk 90 gün içinde, hangi nedenle olursa olsun kaybedilen her sözleşmeyi ücretsiz olarak yenisiyle değiştiririz. E-2 vizeniz reddedilirse paranızı iade ederiz.",
    },
    eb5: {
      title: "E-2'den EB-5'e geçiş yolu",
      body: "E-2 franchise'ınız daimi oturma iznine giden bir basamak olabilir. İşletmeniz büyüyüp EB-5 eşiklerini karşıladığında yeşil karta geçebilirsiniz; bu çoğu zaman sıfırdan başlamaya kıyasla daha kısa sürer.",
    },
  },
  fit: {
    eyebrow: "Uygunluk kontrolü",
    title: "Size uygun mu?",
    titleSoft: "Değilse bunu size açıkça söyleriz.",
    goodTitle: "Şu durumlarda size uygun olabilir:",
    good: {
      g1: "Günlük işle uğraşmadan operasyonel kontrol istiyorsanız",
      g2: "Net sistemleri olan bir hizmet işletmesini tercih ediyorsanız",
      g3: "Şeffaflığa, raporlamaya ve denetime önem veriyorsanız",
      g4: "Teksas pazarına odaklanan bir model istiyorsanız",
    },
    notTitle: "Şu durumlarda size uygun olmayabilir:",
    not: {
      n1: "Hiçbir denetim gerektirmeyen pasif bir yatırım istiyorsanız",
      n2: "Yalnızca kısa süreli kiralamaları veya çok aileli konutları tercih ediyorsanız",
      n3: "Hukuki/vize temsili arıyorsanız",
      n4: "ABD'de hiçbir varlık göstermeyen, tamamen uzaktan bir model istiyorsanız",
    },
  },
  cta: {
    title: "Rakamları görmek ister misiniz?",
    titleSoft: "FDD ile başlayın.",
    lead: "Beklenen gelir ve giderleri gösteren ayrıntılı finansal projeksiyonları içeren Item 19'u incelemek için FDD'mizi talep edin ve ekibimizle bir görüşme planlayın.",
    franchise: "E-2 franchise'ını görün",
    fdd: "FDD'yi talep edin",
  },
};

export default tr;
