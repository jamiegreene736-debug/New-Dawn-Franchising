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
  recovery: {
    gmailLink: "Recevoir un lien via mon compte Gmail professionnel",
    gmailTitle: "Définissez votre mot de passe du portail avec Gmail",
    gmailHelp: "New Dawn utilise une seule fois un mot de passe d’application Google pour envoyer un lien privé de configuration depuis votre compte Gmail professionnel vers cette même boîte. New Dawn ne conserve pas ce mot de passe d’application.",
    gmailInstructions: "Connectez-vous à Google avec votre adresse professionnelle personnelle New Dawn, activez la validation en deux étapes, puis créez un mot de passe d’application.",
    gmailRequested: "Consultez votre Gmail professionnel. Si cette adresse est autorisée et que Google accepte le mot de passe d’application, vous y recevrez le lien. Il expire au bout de 20 minutes.",
    gmailCreate: "Créer un mot de passe d’application Google",
    gmailPassword: "Mot de passe d’application Google",
    gmailPasswordRule: "Saisissez les 16 caractères fournis par Google pour le mot de passe d’application.",
    forgot: "Mot de passe oublié ?",
    requestTitle: "Demander un lien de réinitialisation",
    resetTitle: "Choisissez un nouveau mot de passe",
    requestHelp: "Saisissez votre adresse professionnelle personnelle New Dawn. Le compte administrateur partagé est géré séparément.",
    send: "Envoyer le lien",
    requested: "Si un compte personnel est associé à cette adresse, vous recevrez un lien dans votre boîte professionnelle. Ouvrez votre messagerie directement, par exemple dans Gmail. Le lien expire après 20 minutes.",
    newPassword: "Nouveau mot de passe",
    confirm: "Confirmez le nouveau mot de passe",
    passwordRule: "Utilisez au moins 12 caractères et au plus 72 octets UTF-8.",
    mismatch: "Les mots de passe doivent être identiques.",
    save: "Enregistrer le mot de passe",
    changed: "Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.",
    invalid: "Ce lien est invalide, a expiré ou a déjà été utilisé.",
    newLink: "Demander un nouveau lien",
    wait: "Trop de tentatives. Réessayez plus tard.",
    back: "Revenir à la connexion du personnel",
  },
  errors: {
    invalidCredentials:
      "Adresse e-mail ou mot de passe incorrect. Si votre compte relève d’un autre portail, sélectionnez-le ci-dessus.",
    generic: "Une erreur s’est produite. Veuillez réessayer.",
  },
};

export default fr;
