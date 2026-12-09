import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/fr";

const fr: RequestFddCopy = {
  partnerBanner: {
    before: "Vous étudiez des options pour un client ? ",
    link: "Commencez par le guide d’examen professionnel",
    after: ".",
  },

  eyebrow: "Document d’information sur la franchise",
  title: "Demandez le Document d’information sur la franchise.",
  titleSoft: "Examinez-le avec vos propres conseillers.",
  subtitle: "Consultez l’intégralité du FDD, y compris notre déclaration de performance financière (Item 19).",

  success: {
    title: "Merci — nous vous enverrons votre FDD et reviendrons vers vous rapidement.",
    body: "En attendant, téléchargez notre brochure investisseurs pour un aperçu rapide de l’opportunité.",
    brochureLabel: "Télécharger la brochure investisseurs",
  },

  form: {
    fullNameLabel: "Nom complet *",
    fullNamePlaceholder: "Votre nom",
    emailLabel: "E-mail *",
    phoneLabel: "Téléphone (facultatif)",
    countryLabel: "Pays de nationalité *",
    selectCountry: "Sélectionnez un pays…",
    submit: "Demander le FDD",
    submitting: "Envoi en cours…",
    note: "L’envoi de ce formulaire constitue une demande d’informations sur la franchise ; il ne s’agit pas d’un conseil juridique ou en matière d’immigration.",
  },

  countryNames,

  errors: {
    fullName: "Veuillez saisir votre nom complet.",
    emailRequired: "Veuillez saisir votre adresse e-mail.",
    emailInvalid: "Veuillez saisir une adresse e-mail valide.",
    country: "Veuillez sélectionner votre pays de nationalité.",
  },

  toasts: {
    checkTitle: "Veuillez vérifier le formulaire",
    checkDescription: "Certains champs nécessitent votre attention.",
    errorTitle: "Envoi impossible",
    errorFallback: "Une erreur s’est produite",
    errorDescription: "Veuillez réessayer ou nous écrire directement par e-mail.",
  },

  intro: {
    title: "Qu’est-ce que le FDD ?",
    body: "Le Document d’information sur la franchise (FDD) est le document d’information officiel qu’un franchiseur remet en vertu de la règle de la FTC sur les franchises. Il couvre l’investissement, les redevances, les obligations, la relation entre vous et New Dawn Franchising, ainsi que notre déclaration de performance financière (Item 19) — les informations détaillées dont vous avez besoin pour évaluer l’opportunité avec vos propres conseillers.",
  },

  nextTitle: "Les prochaines étapes",
  nextSteps: [
    "Nous vous envoyons le FDD ainsi qu’une présentation de la franchise",
    "Nous confirmons votre pays signataire d’un traité et votre calendrier d’investissement",
    "Nous planifions un court appel de présentation pour répondre à vos questions",
  ],

  call: { title: "Vous préférez appeler ?", before: "Joignez-nous au ", after: "" },
  office: { title: "Nos bureaux" },

  disclaimer: {
    title: "Avertissement important",
    body: "Cette page est fournie à titre informatif uniquement et ne constitue ni une offre de vente ni la sollicitation d’une offre d’achat d’une franchise. Les franchises sont proposées uniquement au moyen d’un Document d’information sur la franchise, conformément à la règle de la FTC sur les franchises et à la législation étatique applicable, et uniquement dans les États où New Dawn Franchising est enregistrée, exemptée ou autrement autorisée. New Dawn Franchising ne fournit pas de conseils juridiques ou en matière d’immigration et ne garantit ni l’approbation d’un visa E-2 ni un quelconque résultat financier. Les investisseurs potentiels doivent consulter des conseillers juridiques, en immigration et financiers indépendants.",
  },
};

export default fr;
