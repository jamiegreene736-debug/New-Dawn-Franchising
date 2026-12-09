import type { MarketingCopy } from ".";

const fr: MarketingCopy = {
  illustrative: "Exemple",
  hero: {
    eyebrow: "Inclus avec votre franchise",
    title: "Votre moteur marketing.",
    titleSoft: "Conçu pour les franchisés New Dawn.",
    subtitle:
      "Un service marketing réuni dans un seul portail, propulsé par une technologie propriétaire conçue exclusivement pour les franchisés New Dawn. Nos systèmes automatisent les campagnes, génèrent du contenu et optimisent votre prospection — avec une touche humaine — pour que vous puissiez développer votre portefeuille de gestion immobilière sans devenir un expert en marketing.",
    howCta: "Découvrir le fonctionnement",
    loginCta: "Ouvrir l'académie marketing",
    phonePrompt: "Vous préférez le téléphone ?",
    call: (phone: string) => `Appeler le ${phone}`,
  },
  portal: {
    eyebrow: "Le portail",
    title: "Un seul portail.",
    titleSoft: "Tous les canaux marketing.",
    lead: "Votre académie marketing exclusive de franchise est votre centre de commande pour développer votre entreprise. Notre technologie couvre tous les canaux — des campagnes e-mail au contenu pour les réseaux sociaux — et est conçue exclusivement pour les franchisés New Dawn. Accédez-y via la page de connexion ou l'application Apple : tout se synchronise en temps réel.",
  },
  channels: {
    scraping: {
      title: "Collecte de données sur les propriétaires",
      desc: "Trouvez des clients potentiels en collectant des données sur les propriétaires de votre territoire attribué. Constituez des listes de prospects ciblées depuis votre portail.",
    },
    "email-drip": {
      title: "Campagnes d'e-mails automatisées",
      desc: "Lancez des séquences d'e-mails de prospection qui entretiennent l'intérêt des propriétaires dans la durée grâce à des relances automatiques, le tout géré depuis votre portail.",
    },
    sms: {
      title: "Prospection par SMS",
      desc: "Touchez directement les propriétaires grâce à des campagnes SMS automatisées. Des messages personnalisés à grande échelle, avec un suivi complet et la conformité intégrée.",
    },
    social: {
      title: "Contenu IA pour les réseaux sociaux",
      desc: "Notre IA génère et publie du contenu engageant sur Facebook, X (Twitter) et YouTube — pour que votre marque reste active et visible avec un minimum d'effort de votre part.",
    },
    mailers: {
      title: "Courriers physiques",
      desc: "Coordonnez des campagnes de publipostage ciblant les propriétaires de votre territoire. Le portail gère la conception, l'impression et la distribution.",
    },
    ppc: {
      title: "Publicité au paiement par clic",
      desc: "Lancez des campagnes PPC ciblées pour atteindre à la fois les propriétaires et les agents immobiliers. Les enchères et le ciblage optimisés sont gérés via le portail.",
    },
  },
  features: {
    eyebrow: "Conçu pour vous",
    title: "Plus qu'un logiciel.",
    titleSoft: "Une équipe marketing complète.",
    lead: "Le portail ne vous donne pas seulement des outils : il vous apporte de l'intelligence, de la stratégie et un accompagnement 24 h/24.",
  },
  featureItems: {
    "ai-recs": {
      title: "Recommandations de campagnes intelligentes",
      desc: "Le portail suggère activement de nouvelles campagnes à lancer et recommande des optimisations pour améliorer vos campagnes existantes, sur la base de données de performance réelles.",
    },
    analytics: {
      title: "Tableau de bord analytique complet",
      desc: "Suivez chaque prospect, chaque campagne et chaque conversion. Voyez exactement ce qui fonctionne et où investir davantage — le tout au même endroit.",
    },
    "mobile-app": {
      title: "Application Apple pour la mobilité",
      desc: "Consultez vos prospects, répondez aux demandes et gérez vos campagnes en déplacement grâce à notre application Apple dédiée.",
    },
    "agent-referral": {
      title: "Programme de recommandation pour agents immobiliers",
      desc: "Les agents perçoivent une commission de recommandation pour chaque propriétaire qu'ils vous adressent. Tout est suivi et géré automatiquement dans votre portail.",
    },
    "ai-human": {
      title: "IA + touche humaine",
      desc: "Nous ne nous contentons pas d'automatiser : nous associons l'efficacité de l'IA à des professionnels du marketing expérimentés qui garantissent la qualité et la stratégie à chaque étape.",
    },
    "support-247": {
      title: "Accompagnement stratégique 24 h/24, 7 j/7",
      desc: "Notre équipe est disponible à toute heure pour vous conseiller sur vos stratégies de campagne, résoudre les problèmes et vous aider à planifier la suite.",
    },
  },
  panels: {
    recommendations: {
      title: "Recommandations",
      rows: [
        { label: "Lancer une nouvelle campagne", chip: "Suggérée" },
        { label: "Optimiser une campagne existante", chip: "Suggérée" },
        { label: "Campagne d'e-mails automatisée", chip: "En cours" },
      ],
    },
    dashboard: {
      title: "Tableau de bord",
      rows: [
        { label: "Prospects", chip: "Suivis" },
        { label: "Campagnes", chip: "Suivies" },
        { label: "Conversions", chip: "Suivies" },
      ],
    },
  },
  how: {
    eyebrow: "Fonctionnement",
    title: "Du portail",
    titleSoft: "au contrat signé.",
  },
  steps: {
    "step-login": {
      tag: "Connexion",
      title: "Connectez-vous à votre académie marketing",
      desc: "Accédez à votre tableau de bord via la page de connexion du site ou l'application Apple.",
    },
    "step-choose": {
      tag: "Choix",
      title: "Choisissez votre campagne",
      desc: "Choisissez parmi les séquences d'e-mails, les SMS, les réseaux sociaux, les courriers, le PPC ou les recommandations d'agents — ou laissez l'IA vous recommander la meilleure combinaison pour votre territoire.",
    },
    "step-launch": {
      tag: "Lancement",
      title: "Lancez et automatisez",
      desc: "Mettez vos campagnes en ligne. L'IA gère la planification, les relances et la création de contenu pendant que vous vous concentrez sur votre entreprise.",
    },
    "step-track": {
      tag: "Suivi",
      title: "Suivez et optimisez",
      desc: "Suivez vos prospects, vos conversions et votre retour sur investissement (ROI) en temps réel. Le portail suggère des ajustements pour maximiser vos résultats.",
    },
    "step-close": {
      tag: "Signature",
      title: "Signez de nouveaux contrats",
      desc: "Transformez les prospects entrants en contrats de gestion immobilière signés, avec le soutien de notre équipe chaque fois que vous en avez besoin.",
    },
  },
  realEstate: {
    eyebrow: "Transactions immobilières",
    title: "Générez aussi des prospects immobiliers.",
    titleSoft: "La même académie, pour les acheteurs et les vendeurs.",
    lead: "La même académie marketing permet de trouver des acheteurs et des vendeurs — et pas seulement des clients en gestion immobilière. Vous pouvez percevoir des revenus supplémentaires par l'intermédiaire de notre agence immobilière.",
    cta: "En savoir plus sur les transactions immobilières",
  },
  realEstateItems: {
    "re-find": {
      title: "Trouvez des acheteurs et des vendeurs",
      desc: "Utilisez les mêmes outils de génération de prospects pour trouver des personnes qui cherchent à acheter ou à vendre un logement à El Paso et dans les environs.",
    },
    "re-drip": {
      title: "Campagnes immobilières automatisées",
      desc: "Lancez des campagnes automatisées par e-mail et SMS ciblant les acheteurs et vendeurs potentiels de votre marché.",
    },
    "re-ppc": {
      title: "PPC pour l'immobilier",
      desc: "Lancez des campagnes au paiement par clic ciblant les acheteurs et les vendeurs de logements. Le portail gère le ciblage et l'optimisation.",
    },
  },
  cta: {
    eyebrow: "Prochaine étape",
    title: "Découvrez-le en action.",
    titleSoft: "Connectez-vous ou demandez-nous une démonstration.",
    lead: "L'académie marketing est incluse avec chaque franchise. Connectez-vous pour l'explorer ou contactez-nous pour une démonstration.",
    login: "Se connecter au portail",
    walkthrough: "Demander une démonstration",
  },
};

export default fr;
