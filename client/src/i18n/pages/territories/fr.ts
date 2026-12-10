import type { TerritoriesCopy } from ".";

const fr: TerritoriesCopy = {
  hero: {
    eyebrow: "Territoires",
    title: "Où vous exercez.",
    titleSoft: "Chaque secteur a sa propre empreinte.",
    subtitle:
      "La gestion immobilière est une activité locale, de terrain, qui s’exerce dans des territoires définis, actuellement à El Paso, au Texas. Les télécommunications et l’assurance sont des activités à revenus récurrents qui ne sont pas liées à une seule ville. Elles servent des clients dans l’ensemble des États-Unis.",
    call: "Planifier un appel de découverte",
    requestFdd: "Demander le FDD",
  },
  models: {
    eyebrow: "Deux modèles",
    title: "L’un est local.",
    titleSoft: "Les deux autres sont nationaux.",
    lead: "Le marché de la gestion immobilière est un lieu : des logements physiques dans une agglomération définie. Le marché des télécommunications et de l’assurance, c’est tout le pays : des abonnements et des polices récurrents qui ne dépendent pas de l’emplacement d’un bureau.",
    local: "Local",
    nationwide: "National",
    localTitle: "Territoire local — Gestion immobilière",
    localBody:
      "S’exerce dans une zone géographique définie, là où se trouvent physiquement les logements. Les opérations sont établies à El Paso, au Texas, avec plus de 300 contrats de gestion actifs.",
    nationalTitle: "National — Télécommunications et assurance",
    nationalBody:
      "Des activités à revenus récurrents fournies à distance. Les clients et les assurés peuvent se trouver n’importe où aux États-Unis : le marché est donc le pays tout entier — pas une seule agglomération.",
  },
  byVertical: {
    eyebrow: "Par secteur",
    title: "Où chaque activité s’exerce.",
    titleSoft: "Secteur par secteur.",
  },
  verticals: {
    propertyManagement: {
      eyebrow: "Modèle de territoire local",
      title: "Gestion immobilière",
      scope: "El Paso, Texas — territoires définis",
      desc: "La gestion immobilière est une activité de services de terrain : vous gérez des logements physiques, coordonnez des prestataires locaux et servez des propriétaires sur un marché précis. Elle s’exerce dans des territoires géographiques définis, et nos opérations sont établies à El Paso, au Texas, avec plus de 300 contrats de gestion actifs dans le réseau.",
      points: [
        "Liée à une agglomération : la location, les inspections et l’entretien se font sur place.",
        "Des territoires définis favorisent la concentration, la responsabilité et des opérations homogènes.",
        "Une activité établie à El Paso, avec plus de 300 contrats déjà en gestion.",
      ],
      explore: "Découvrir la gestion immobilière",
    },
    telecom: {
      eyebrow: "Modèle national",
      title: "Télécommunications (VoIP)",
      scope: "Sert des clients dans tous les États-Unis",
      desc: "Les télécommunications sont une activité d’abonnements récurrents fournie via Internet et les réseaux téléphoniques — elle n’est liée ni à une boutique ni à une seule agglomération. Les clients peuvent se trouver n’importe où aux États-Unis : le marché est donc national plutôt qu’un territoire fixe. Vous dirigez l’entreprise ; des systèmes et des équipes centralisés gèrent la mise en service, la facturation et l’assistance.",
      points: [
        "Aucun territoire géographique — les abonnés peuvent se trouver partout dans le pays.",
        "Le service est fourni à distance : la croissance n’est donc pas plafonnée par la taille d’une ville.",
        "Les abonnements mensuels récurrents constituent un portefeuille de revenus à l’échelle nationale.",
      ],
      explore: "Découvrir les télécommunications (VoIP)",
    },
    insurance: {
      eyebrow: "Modèle national",
      title: "Assurance",
      scope: "Un portefeuille de clients dans tout le pays",
      desc: "L’assurance est une activité portée par les renouvellements, fondée sur un portefeuille de clients et des primes récurrentes. Comme les télécommunications, elle n’est pas cantonnée à une seule agglomération — vous constituez un portefeuille de clients à l’échelle nationale, sous réserve des licences d’État applicables. Du personnel titulaire des licences requises exerce les activités réglementées sous une supervision appropriée, pendant que vous dirigez l’exploitation.",
      points: [
        "Pas limitée à un seul marché — les clients sont servis dans tout le pays.",
        "Les renouvellements se répètent année après année, où que vivent les clients.",
        "Exercée sous les licences d’État applicables, gérées dans le cadre du modèle.",
      ],
      explore: "Découvrir l’assurance",
    },
  },
  e2: {
    eyebrow: "Propriétaires E-2",
    title: "Où qu’elle s’exerce,",
    titleSoft: "c’est vous qui la dirigez.",
    bodyBefore:
      "New Dawn a son siège à El Paso, au Texas, où est exploitée l’activité de gestion immobilière. Les propriétaires E-2 qualifiés peuvent superviser l’entreprise à distance tout en conservant la propriété, le contrôle financier et la supervision de direction. Les télécommunications et l’assurance ajoutent une portée nationale. Votre avocat examine avec vous vos projets d’implantation et vos responsabilités au titre du visa E-2. Découvrez comment cela s’articule avec le visa sur notre page consacrée au ",
    bodyLink: "processus du visa E-2",
    bodyAfter: ".",
  },
  cta: {
    title: "Local ou national.",
    titleSoft: "Nous vous expliquerons lequel vous convient.",
    lead: "Parlez-nous de vos objectifs et de votre calendrier, et nous vous expliquerons si un territoire local de gestion immobilière ou une activité nationale de télécommunications ou d’assurance vous convient le mieux — puis nous vous enverrons le Document d’information sur la franchise (FDD).",
    call: (phone: string) => `Appeler le ${phone}`,
    requestFdd: "Demander le FDD",
  },
};

export default fr;
