import type { RealEstateCopy } from ".";

const fr: RealEstateCopy = {
  hero: {
    eyebrow: "Pour les franchisés",
    title: "La vente immobilière, via notre agence.",
    titleSoft: "Devenez agent agréé ou recommandez des prospects.",
    subtitle: {
      beforeNewDawn: "En tant que franchisé ",
      beforeRealty: ", vous pouvez générer des revenus supplémentaires grâce à la vente immobilière avec ",
      beforeGroup: ", la branche de courtage immobilier de ",
      afterGroup:
        ". Devenez agent agréé ou recommandez simplement des prospects acheteurs et vendeurs, et touchez une commission sur chaque transaction conclue.",
    },
    howItWorks: "Découvrir le fonctionnement",
    contact: "Contacter notre équipe",
    preferPhone: "Vous préférez le téléphone ?",
  },
  call: (phone: string) => `Appeler le ${phone}`,
  paths: {
    eyebrow: "Deux options",
    title: "Choisissez votre façon de participer.",
    titleSoft: "Obtenez votre licence ou recommandez des prospects.",
    lead: "Que vous souhaitiez devenir agent agréé ou simplement recommander des prospects, il existe une option adaptée à vos objectifs.",
    items: {
      "become-agent": {
        tag: "Agent",
        title: "Devenez agent immobilier agréé",
        desc: "Rejoignez notre agence et obtenez votre licence d’agent immobilier avec notre soutien. Vous aurez accès à des mentors expérimentés, à des outils marketing et à un système éprouvé pour commencer à percevoir des commissions sur les ventes de logements dans la région d’El Paso et au-delà.",
      },
      "refer-leads": {
        tag: "Recommandation",
        title: "Recommandez des prospects et touchez des commissions",
        desc: "Vous ne souhaitez pas obtenir de licence ? Recommandez simplement des acheteurs et des vendeurs à notre agence et touchez une commission d’apport d’affaires sur chaque transaction conclue. Notre académie marketing peut vous aider à trouver des prospects : il vous suffit de nous les transmettre.",
      },
    },
    licensingChip: "Nous vous aidons à obtenir votre licence",
  },
  brokerage: {
    eyebrow: "Notre agence",
    title: "Rejoignez une agence établie.",
    titleSoft: "Star Spangled Banner Realty.",
    lead: {
      beforeRealty: "",
      afterRealty:
        " apporte plus de dix ans d’expérience, des dizaines d’agents expérimentés et les outils exclusifs dont vous avez besoin pour réussir dans l’immobilier au Texas.",
    },
    stats: [
      { value: "Plus de 10 ans", label: "D’expérience sur le marché immobilier texan" },
      { value: "Des dizaines", label: "D’agents expérimentés dans l’équipe" },
      { value: "Deux options", label: "Devenir agent agréé ou recommander des prospects" },
    ],
    benefits: {
      experience: {
        title: "Star Spangled Banner Realty",
        desc: "Notre agence, Star Spangled Banner Realty, possède plus de 10 ans d’expérience sur le marché immobilier texan et un historique éprouvé de transactions réussies.",
      },
      agents: {
        title: "Des dizaines d’agents expérimentés",
        desc: "Rejoignez une équipe de professionnels chevronnés qui peuvent vous accompagner, partager leurs stratégies et vous aider à développer votre carrière immobilière dès le premier jour.",
      },
      licensing: {
        title: "Accompagnement vers la licence",
        desc: "Vous souhaitez devenir agent agréé ? Nous vous guidons et vous accompagnons tout au long du processus d’obtention de la licence pour que vous puissiez démarrer le plus rapidement possible.",
      },
      marketing: {
        title: "Accès à l’académie marketing",
        desc: "Utilisez la même académie marketing performante incluse avec votre franchise pour générer des prospects immobiliers : acheteurs et vendeurs à El Paso et dans les environs.",
      },
      revenue: {
        title: "Une source de revenus supplémentaire",
        desc: "La vente immobilière crée une deuxième source de revenus en complément de votre franchise de gestion immobilière. Diversifiez vos gains et développez votre entreprise.",
      },
      "referral-commission": {
        title: "Commissions d’apport d’affaires",
        desc: "Même sans licence, vous touchez une commission d’apport d’affaires chaque fois qu’un prospect que vous transmettez aboutit à une transaction conclue.",
      },
    },
  },
  how: {
    eyebrow: "Pour commencer",
    title: "Comment ça fonctionne,",
    titleSoft: "quelle que soit l’option choisie.",
    steps: {
      "step-choose": {
        tag: "Choisir",
        title: "Choisissez votre option",
        desc: "Décidez si vous souhaitez devenir agent agréé au sein de notre agence ou simplement recommander des prospects contre une commission.",
      },
      "step-setup": {
        tag: "Se lancer",
        title: "Préparez-vous",
        desc: "Si vous choisissez la voie d’agent, nous vous accompagnons dans le processus d’obtention de la licence. Si vous choisissez les recommandations, vous pouvez commencer immédiatement.",
      },
      "step-portal": {
        tag: "Prospecter",
        title: "Utilisez l’académie marketing",
        desc: "Générez des prospects acheteurs et vendeurs dans la région d’El Paso et sur les marchés voisins grâce à l’académie marketing de votre franchise.",
      },
      "step-earn": {
        tag: "Conclure ou recommander",
        title: "Concluez des ventes ou recommandez des prospects",
        desc: "En tant qu’agent, gérez les transactions et percevez l’intégralité des commissions. En tant que partenaire apporteur d’affaires, transmettez des prospects à notre agence et touchez une commission d’apport sur chaque transaction conclue.",
      },
    },
  },
  marketing: {
    eyebrow: "Académie marketing",
    title: "Votre académie marketing",
    titleSoft: "fonctionne aussi pour l’immobilier.",
    body: "La même académie marketing de la franchise qui vous aide à trouver des clients en gestion immobilière peut aussi générer des prospects parmi les personnes qui souhaitent acheter ou vendre un logement à El Paso et dans les environs. Utilisez des campagnes d’e-mails automatisées, des annonces PPC, les réseaux sociaux et bien plus pour trouver des acheteurs et des vendeurs motivés, le tout depuis le même tableau de bord.",
    cta: "Découvrir l’académie marketing",
    panelTitle: "Campagnes",
    illustrative: "Illustratif",
    panelRows: [
      { label: "Campagne d’e-mails automatisée", chip: "En cours" },
      { label: "Annonces PPC", chip: "En cours" },
      { label: "Réseaux sociaux", chip: "À venir" },
    ],
  },
  cta: {
    eyebrow: "Prochaine étape",
    title: "Ajoutez l’immobilier à votre franchise.",
    titleSoft: "En tant qu’agent ou en recommandant des prospects.",
    lead: "Que vous souhaitiez devenir agent ou recommander des prospects contre une commission, notre équipe vous aidera à démarrer.",
    getStarted: "Commencer",
  },
};

export default fr;
