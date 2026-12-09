import type { ContactCopy } from ".";
import countryNames from "./countries/fr";

const fr: ContactCopy = {
  eyebrow: "Contact",
  title: "Demandez des informations.",
  titleSoft: "Quelques informations suffisent pour commencer.",
  subtitle:
    "Communiquez-nous quelques informations et nous vous enverrons notre présentation ainsi que les prochaines étapes.",
  alsoSpanish: "Nous parlons également espagnol.",

  success: {
    title: "C’est confirmé : nous avons bien reçu votre demande",
    body: (firstName: string) =>
      `Merci, ${firstName}. Un membre de notre équipe vous contactera très prochainement.`,
  },

  form: {
    visitorTypeLabel: "Je suis… *",
    selectOne: "Sélectionnez une option…",
    fullNameLabel: "Nom complet *",
    fullNamePlaceholder: "Votre nom",
    emailLabel: "E-mail *",
    phoneLabel: "Téléphone (facultatif)",
    countryLabel: "Pays de résidence",
    selectCountry: "Sélectionnez un pays…",
    timelineLabel: "Calendrier d’investissement",
    timelinePlaceholder: "ex. : 3 à 6 mois",
    capitalLabel: "Montant d’investissement",
    capitalPlaceholder: "ex. : $225k–$350k",
    messageLabel: "Remarques (facultatif)",
    messageLabelAttorney: "Comment pouvons-nous aider votre client ?",
    messagePlaceholder: "Que recherchez-vous dans une franchise ?",
    messagePlaceholderAttorney:
      "Décrivez-nous la situation de votre client ou la façon dont vous préférez collaborer…",
    submit: "Envoyer la demande",
    submitting: "Envoi en cours…",
    note: "En soumettant ce formulaire, vous demandez des informations sur la franchise. Il ne s’agit pas d’un conseil juridique ou en matière d’immigration.",
  },

  visitorTypes: {
    investor: "Je suis un investisseur intéressé par le visa E-2",
    attorney: "Je suis avocat en droit de l’immigration",
    broker: "Je suis un courtier / conseiller apporteur d’affaires",
    other: "Autre",
  },

  countryNames,

  toasts: {
    missingTitle: "Informations manquantes",
    missingDescription: "Veuillez indiquer votre nom et votre adresse e-mail.",
    successTitle: "Demande reçue",
    successDescription: "Nous vous contacterons très prochainement avec notre présentation.",
    errorTitle: "Envoi impossible",
    errorFallback: "Une erreur s’est produite",
    errorDescription: "Veuillez réessayer ou nous écrire directement par e-mail.",
  },

  nextTitle: "Les prochaines étapes",
  nextStepsAttorney: [
    "Nous vous envoyons la présentation de notre partenariat avec les avocats",
    "Nous confirmons le pays et le calendrier de votre client",
    "Nous planifions un bref appel de présentation",
    "Nous vous remettons le Document d’information sur la franchise (FDD) et les documents requis",
  ],
  nextStepsInvestor: [
    "Nous vous envoyons la présentation et le modèle opérationnel",
    "Nous confirmons votre calendrier et le territoire qui vous intéresse",
    "Nous planifions un court appel de présentation",
    "Nous vous indiquons les prochaines étapes et les documents requis",
  ],

  call: { title: "Appelez-nous", before: "Joignez-nous au ", after: "" },
  email: { title: "Vous préférez l’e-mail ?", before: "Écrivez-nous à ", after: "" },
  office: { title: "Rendez-nous visite" },
};

export default fr;
