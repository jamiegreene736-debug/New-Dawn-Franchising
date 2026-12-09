import type { BrochureDownloadCopy } from ".";

const fr: BrochureDownloadCopy = {
  kinds: {
    investor: {
      title: "Télécharger la brochure investisseurs",
      description:
        "Un aperçu rapide de l’opportunité de franchise E-2 de New Dawn. La brochure est un résumé, et non une offre — les franchises sont proposées uniquement au moyen du Document d’information sur la franchise (FDD).",
    },
    partner: {
      title: "Télécharger la fiche partenaire",
      description:
        "Une présentation du programme de partenaires apporteurs d’affaires de New Dawn, destiné aux courtiers, avocats et conseillers qui présentent des investisseurs E-2 qualifiés.",
    },
  },

  nameLabel: "Nom (facultatif)",
  namePlaceholder: "Votre nom",
  emailLabel: "E-mail *",
  emailPlaceholder: "nom@exemple.com",
  emailInvalid: "Veuillez saisir une adresse e-mail valide.",
  countryLabel: "Pays (facultatif)",
  countryPlaceholder: "Sélectionnez un pays…",
  countries: {
    Mexico: "Mexique",
    Canada: "Canada",
    Colombia: "Colombie",
    Argentina: "Argentine",
    Brazil: "Brésil",
    Chile: "Chili",
    Peru: "Pérou",
    Venezuela: "Venezuela",
    Spain: "Espagne",
    Germany: "Allemagne",
    France: "France",
    "United Kingdom": "Royaume-Uni",
    Italy: "Italie",
    Portugal: "Portugal",
    Netherlands: "Pays-Bas",
    Belgium: "Belgique",
    Turkey: "Turquie",
    "South Korea": "Corée du Sud",
    Japan: "Japon",
    China: "Chine",
    India: "Inde",
    Pakistan: "Pakistan",
    Australia: "Australie",
    "New Zealand": "Nouvelle-Zélande",
    "South Africa": "Afrique du Sud",
    Nigeria: "Nigeria",
    Kenya: "Kenya",
    UAE: "Émirats arabes unis",
    "Saudi Arabia": "Arabie saoudite",
    Israel: "Israël",
    Other: "Autre",
  },
  companyLabel: "Société / cabinet de courtage (facultatif)",
  companyPlaceholder: "Votre cabinet",
  languageLabel: "Langue",
  languageGroupLabel: "Langue de la brochure",
  submit: "Recevoir la brochure",
  submitting: "Préparation…",
  viewInBrowser: "Vous préférez ne pas communiquer vos coordonnées ? Consultez la brochure dans votre navigateur",

  ready: "Votre brochure est prête",
  openBrochure: {
    en: "Ouvrir la brochure en anglais",
    es: "Ouvrir la brochure en espagnol",
    "zh-TW": "Ouvrir la brochure en chinois traditionnel",
  },
  fddNext:
    "La brochure est une présentation générale. L’offre complète et les données financières figurent dans le FDD (rubrique 19).",
  requestFdd: "Demander le FDD",

  errorTitle: "Envoi impossible",
  errorFallback: "Une erreur s’est produite",
  errorRetry: "Veuillez réessayer, ou utilisez le lien ci-dessous pour consulter la brochure dans votre navigateur.",
};

export default fr;
