import type { PartnersCopy } from ".";

const tr: PartnersCopy = {
  hero: {
    eyebrow: "Brokerlar için",
    titleLead: "E-2 işletmesine ihtiyaç duyan",
    titleSoft: "müşterileri yönlendirin.",
    subtitle:
      "Bazı alıcıların bir işletmeye olduğu kadar bir vizeye de ihtiyacı vardır. Onları mülk yönetimi franchise'ımızla tanıştırın, gerisini biz devralalım. Programa katılan brokerlara yazılı bir sözleşme kapsamında yönlendirme ücreti ödüyoruz.",
    requestTerms: "Yönlendirme koşullarını isteyin",
    talkFirst: "Önce Dylan ile konuşun",
    alreadyPartner: "Zaten iş ortağımız mısınız?",
    portalLink: "Broker portalını açın",
  },
  offer: {
    eyebrow: "Franchise",
    titleLead: "Müşterinizin",
    titleSoft: "satın aldığı şey.",
    cards: [
      {
        title: "Bir mülk yönetimi işletmesi.",
        body: "Yinelenen aylık yönetim ücretleri üzerine kuruludur. Toplam yatırım, ücretler ve yükümlülükler Franchise Açıklama Belgesi'nde (FDD) belirtilir.",
      },
      {
        title: "Sahibi müşterinizdir. Günlük işleri yerel bir ekip yürütür.",
        body: "İşletmenin sahibi müşterinizdir ve önemli kararları o verir. Günlük işleri ekibimiz, sağladığımız bir ofisten yürütür.",
      },
      {
        title: "Fonlar emanet hesabında. Onaylanmazsa tam iade.",
        body: "Tüm franchise yatırım fonları emanet (escrow) hesabında tutulur. E-2 vizesi onaylanmazsa, yazılı emanet sözleşmesi uyarınca tamamı iade edilir.",
      },
    ],
  },
  fit: {
    eyebrow: "Müşteri",
    title: "Kimleri yönlendirmelisiniz?",
    items: [
      "E-2 anlaşmalı bir ülkenin vatandaşı",
      "Yatırım yapacak fonu var ve ABD'de bir işletme sahibi olmak istiyor",
      "Henüz belirlenmiş bir işletmesi yok",
      "Günlük işler için bir ekiple birlikte işletmeyi yönetmek istiyor",
    ],
    fine: "Bir müşterinin E-2 vizesine uygun olup olmadığını siz ya da biz değil, müşterinin kendi göçmenlik avukatı değerlendirir.",
  },
  process: {
    eyebrow: "Yönlendirme nasıl işler",
    titleLead: "Üç adım,",
    titleSoft: "bu sırayla.",
    terms: {
      tag: "Koşullar",
      title: "Önce sözleşmeyi alın.",
      body: "Bize e-posta gönderin; kimseyi tanıştırmadan önce yazılı yönlendirme sözleşmesini size iletelim.",
      cardName: "Yönlendirme sözleşmesi",
      chip: "Yazılı",
      checksLabel: "Neleri belirler",
      checks: ["Kimlerin uygun olduğu", "Ücretin nasıl hesaplandığı", "Ödeme koşulları", "Zamanlama"],
    },
    disclosure: {
      tag: "Bilgilendirme",
      title: "Müşterinize ücret aldığınızı söyleyin.",
      body: "Bir müşteriyi tanıştırmadan önce New Dawn'ın size ödeme yapabileceğini ve ücretinizin nasıl hesaplandığını açıklayın. Müşterinin bu konudaki sorularını doğru şekilde yanıtlayın.",
      exampleLabel: "Örneğin",
      example: "“Bu franchise'ı satın alırsanız New Dawn, şirketime bir yönlendirme ücreti ödeyebilir.”",
      exampleNote: "Ardından ücretin nasıl hesaplandığını ve hangi koşulların geçerli olduğunu söyleyin.",
    },
    introduction: {
      tag: "Tanıştırma",
      title: "İzinlerini alarak tanıştırın.",
      body: "Müşterinin bilgilerini paylaşmadan önce izin isteyin. Franchise görüşmesini New Dawn yürütür; hukuki danışmanlığı ise müşterinin bağımsız olarak tuttuğu avukat sağlar.",
      dylanRole: "Franchise Geliştirme Direktörü",
      callTitle: "Tanışma görüşmesi · 30 dakika",
      callNote: "Müşteriniz kabul ederse siz de katılabilirsiniz.",
    },
    fine: "Uygunluk, komisyon esası, oran, ödeme koşulları ve zamanlama yazılı sözleşmeye ve geçerli mevzuata tabidir. Yalnızca tanıştırma, ücret hakkı doğurmaz.",
  },
  call: {
    eyebrow: "Başlayın",
    titleLead: "Kimseyi yönlendirmeden önce",
    titleSoft: "Dylan ile konuşun.",
    body: "Franchise'ı ve yönlendirme sözleşmesini gözden geçirmek ve aklınıza takılan her şeyi sormak için otuz dakika.",
    checks: [
      "Franchise'ın nasıl işlediği ve hangi müşterilere uygun olduğu",
      "Yönlendirme sözleşmesi ve ücretlerin nasıl hesaplandığı",
      "Hangi bölgelerin müsait olduğu",
    ],
    fine: "Lütfen ilk mesajınızda gizli müşteri bilgilerine yer vermeyin.",
    dylanRole: "Franchise Geliştirme Direktörü",
    callChip: "Broker görüşmesi",
    durationChip: "30 dakika",
    callBody: "Dylan'ın takviminden bir zaman seçin. Sorularınızı yanınızda getirin.",
    bookLabel: "Broker görüşmesi planlayın",
    calendlyNote: "Zaman seçmek için Calendly açılır.",
  },
  attorneyNote: {
    before: "Göçmenlik avukatı mısınız? ",
    link: "Avukat iş birliğini inceleyin",
    after: ". Bu yol yönlendirme ücreti sunmaz.",
  },
  disclaimer:
    "New Dawn Franchising LLC bir franchise verendir, hukuk bürosu değildir. Bu sayfa bir broker ilişkisini açıklar ve bir franchise satış teklifi değildir. Franchise teklifleri, geçerli Franchise Açıklama Belgesi aracılığıyla ve geçerli mevzuata tabi olarak yapılır. Hiçbir vize veya finansal sonuç garanti edilmez. Müşteriler toplam yatırımı, yönlendirmeyle ilgili tüm ücretleri ve ayrıca ödenecek profesyonel ücretleri yazılı belgelerinde danışmanlarıyla birlikte incelemelidir.",
};

export default tr;
