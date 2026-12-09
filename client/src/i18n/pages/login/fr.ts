import type { LoginCopy } from ".";

const fr: LoginCopy = {
  title: "Connexion",
  subtitle: "Choisissez votre portail, puis connectez-vous avec l’adresse e-mail de votre compte.",
  portalLegend: "Portail",
  portals: {
    broker: {
      tab: "Courtier",
      name: "Portail courtiers",
      description: "Inscrivez vos clients, signez votre contrat et suivez vos recommandations.",
      helpBefore: "Nouveau courtier ? ",
      helpLink: "Créer un compte courtier",
    },
    franchisee: {
      tab: "Franchisé",
      name: "Académie des franchisés",
      description: "Votre liste de lancement, vos parcours de formation et la Marketing Academy.",
      helpBefore: "Vous envisagez une franchise ? ",
      helpLink: "Planifier un appel découverte",
    },
    staff: {
      tab: "Équipe",
      name: "New Dawn CRM",
      description: "Prospects, pipeline et prospection pour l’équipe New Dawn.",
      help: "Les comptes de l’équipe sont créés par un administrateur New Dawn.",
    },
  },
  emailLabel: "Adresse e-mail",
  emailPlaceholder: "vous@exemple.com",
  passwordLabel: "Mot de passe",
  showPassword: "Afficher le mot de passe",
  hidePassword: "Masquer le mot de passe",
  submit: "Se connecter",
  submitting: "Connexion…",
  errors: {
    invalidCredentials:
      "Adresse e-mail ou mot de passe incorrect. Si votre compte relève d’un autre portail, sélectionnez-le ci-dessus.",
    generic: "Une erreur s’est produite. Veuillez réessayer.",
  },
};

export default fr;
