import type { QuizCopy } from ".";

const fr: QuizCopy = {
  eyebrow: "Quiz de préparation",
  title: "Quiz de préparation à la franchise.",
  titleSoft: "Faites le point sur votre situation.",
  lead: (count: number) =>
    `Répondez à ${count} questions pour voir dans quelle mesure vous correspondez au modèle de franchise New Dawn.`,

  results: "Résultats",
  questionOf: (n: number, total: number) => `Question ${n} sur ${total}`,
  progressLabel: "Progression du quiz",

  questions: {
    investment: {
      question: "Quel montant envisagez-vous d’investir dans une entreprise aux États-Unis ?",
      subtitle: "Cela nous aide à déterminer quel niveau de franchise correspond à votre situation.",
      answers: ["Moins de $100,000", "$100,000 – $200,000", "$200,000 – $400,000", "Plus de $400,000"],
    },
    timeline: {
      question: "Quand souhaitez-vous lancer votre entreprise aux États-Unis ?",
      subtitle: "",
      answers: ["Dans les 3 prochains mois", "Dans 3 à 6 mois", "Dans 6 à 12 mois", "Dans plus de 12 mois"],
    },
    visa: {
      question: "Quel est votre statut d’immigration actuel aux États-Unis ?",
      subtitle: "Sélectionnez l’option qui décrit le mieux votre situation.",
      answers: [
        "J’ai besoin d’un visa E-2 pour entrer ou rester aux États-Unis",
        "J’ai un autre visa et je souhaite passer au E-2",
        "J’ai la citoyenneté américaine ou la résidence permanente",
        "Je ne sais pas encore",
      ],
    },
    involvement: {
      question: "Dans quelle mesure souhaitez-vous participer aux opérations quotidiennes ?",
      subtitle: "",
      answers: [
        "Je dirige — je veux qu’une équipe d’experts se charge de l’exécution",
        "Supervision uniquement — j’examinerai les rapports et prendrai les décisions clés",
        "Participation partielle — j’aiderais pour certaines tâches",
        "Implication totale — je veux tout faire moi-même",
      ],
    },
    experience: {
      question: "Avez-vous de l’expérience en gestion immobilière ou dans l’immobilier ?",
      subtitle: "",
      answers: [
        "Oui, une expérience significative",
        "Une certaine expérience ou un secteur connexe",
        "Non, mais j’ai très envie d’apprendre",
        "Non, et je préfère ne pas apprendre — je veux que ce soit pris en charge pour moi",
      ],
    },
    location: {
      question: "Un territoire de franchise au Texas vous intéresse-t-il ?",
      subtitle: "",
      answers: [
        "Oui, le Texas est mon premier choix",
        "Oui, le Texas me convient",
        "Je l’envisagerais, mais je préfère d’autres États",
        "Non, seuls d’autres États m’intéressent",
      ],
    },
    goal: {
      question: "Quel est votre objectif principal avec cet investissement ?",
      subtitle: "",
      answers: [
        "Créer une entreprise admissible au visa E-2",
        "Générer un revenu régulier grâce à la gestion immobilière",
        "Diversifier mes investissements sur le marché américain",
        "J’explore encore les options",
      ],
    },
  },

  tiers: {
    strong: {
      title: "Très bonne adéquation",
      subtitle: "D’après vos réponses, votre profil semble très bien correspondre au modèle de franchise New Dawn.",
      details: [
        "Votre montant d’investissement et votre calendrier correspondent bien aux exigences de notre franchise.",
        "Votre préférence pour une entreprise que vous dirigez, avec une exécution professionnelle, correspond à notre modèle de représentant territorial.",
        "Le Texas est un excellent marché pour la gestion locative de longue durée — et il vous intéresse.",
        "Nous vous recommandons de demander notre présentation et de planifier un appel de présentation.",
      ],
    },
    good: {
      title: "Adéquation possible",
      subtitle:
        "Vous partagez plusieurs qualités avec nos investisseurs idéaux. Quelques points méritent d’être approfondis.",
      details: [
        "Certaines de vos préférences ou de vos circonstances devront peut-être être alignées sur notre modèle.",
        "Un échange avec notre équipe peut vous aider à déterminer si c’est la bonne voie.",
        "Nous serons heureux de vous présenter le modèle opérationnel et de répondre à vos questions.",
        "Demandez notre présentation pour en savoir plus sur le fonctionnement de la franchise.",
      ],
    },
    early: {
      title: "Phase exploratoire",
      subtitle:
        "Vous semblez en être aux premières étapes de l’exploration des options de franchise. C’est tout à fait normal.",
      details: [
        "Notre franchise exige un engagement financier important et une ouverture au marché texan.",
        "Le modèle est conçu pour les investisseurs qui souhaitent diriger une entreprise exploitée de manière professionnelle.",
        "Si votre situation évolue, nous serons ravis d’avoir de vos nouvelles.",
        "En attendant, consultez notre page « Pourquoi l’E-2 ? » pour en savoir plus sur le visa et le modèle.",
      ],
    },
  },

  retake: "Refaire le quiz",
  cta: "Demander la présentation",
  back: "Retour",
  next: "Suivant",
  seeResults: "Voir les résultats",
  disclaimer:
    "Ce quiz est un guide général sur l’adéquation au modèle de franchise. Il ne s’agit pas d’un conseil juridique ou en matière d’immigration.",
};

export default fr;
