import type { PrivacyPolicyCopy } from ".";

const fr: PrivacyPolicyCopy = {
  translationNotice:
    "Cette traduction est fournie uniquement pour votre commodité. En cas de divergence entre cette version et la version anglaise, la version anglaise prévaut. ",
  readInEnglish: "Lire la version anglaise",
  title: "Politique de confidentialité",
  effectiveDate: (date: string) => `Date d’entrée en vigueur : ${date}`,
  intro: {
    before:
      "New Dawn Franchising LLC (« New Dawn Franchising », « nous » ou « notre ») s’engage à protéger la vie privée des visiteurs de notre site web ",
    after:
      " et des personnes qui nous contactent au sujet de notre opportunité de franchise. La présente Politique de confidentialité explique quelles informations nous collectons, comment nous les utilisons et quels sont vos droits à l’égard de ces informations.",
    consent:
      "En utilisant notre site web ou en nous transmettant des informations, vous acceptez les termes de la présente Politique de confidentialité.",
  },
  collect: {
    heading: "1. Informations que nous collectons",
    lead: "Nous pouvons collecter les catégories d’informations personnelles suivantes :",
    items: [
      {
        term: "Coordonnées",
        text: " — nom, adresse e-mail, numéro de téléphone et pays de résidence transmis au moyen de nos formulaires de contact ou de demande.",
      },
      {
        term: "Informations sur l’investissement",
        text: " — fourchette de capital estimée et calendrier d’investissement fournis volontairement au moyen de nos formulaires de demande ou de notre questionnaire.",
      },
      {
        term: "Communications",
        text: " — messages, questions et correspondance que vous nous adressez par e-mail, par formulaire ou par téléphone.",
      },
      {
        term: "Données d’utilisation",
        text: " — pages consultées, temps passé sur le site, type de navigateur, type d’appareil et URL de provenance, collectés automatiquement au moyen d’outils d’analyse (tels que Google Analytics).",
      },
      {
        term: "Cookies",
        text: " — cookies de session utilisés pour maintenir de manière sécurisée la connexion des utilisateurs autorisés des portails. Nous n’utilisons pas de cookies de suivi à des fins publicitaires.",
      },
    ],
  },
  use: {
    heading: "2. Utilisation de vos informations",
    lead: "Nous utilisons les informations que nous collectons pour :",
    items: [
      "Répondre aux demandes concernant la franchise et vous fournir des informations sur l’opportunité New Dawn Franchising.",
      "Déterminer si notre modèle de franchise peut correspondre à vos objectifs d’investissement dans le cadre du visa E-2.",
      "Vous envoyer des communications de suivi, des actualités et du contenu éducatif liés à notre offre de franchise (vous pouvez vous désinscrire à tout moment).",
      "Améliorer et maintenir notre site web et nos services.",
      "Respecter les obligations légales applicables.",
    ],
    noSale:
      "Nous ne vendons, ne louons ni ne partageons vos informations personnelles avec des tiers non affiliés à des fins de marketing qui leur sont propres.",
  },
  partners: {
    heading: "3. Courtiers et partenaires apporteurs d’affaires",
    body: "Si vous nous avez été recommandé par un avocat spécialisé en immigration habilité, un courtier en entreprises ou un partenaire apporteur d’affaires inscrit sur notre Portail des partenaires de recommandation, ce partenaire peut avoir un accès limité au statut de votre demande, uniquement à des fins de suivi des recommandations. Nous ne partageons pas votre profil complet ni vos données sensibles avec les partenaires apporteurs d’affaires sans votre consentement.",
  },
  retention: {
    heading: "4. Conservation des données",
    body: "Nous conservons vos informations personnelles aussi longtemps que nécessaire pour atteindre les finalités décrites dans la présente politique, tenir les registres exigés par la loi ou répondre autrement à nos besoins opérationnels. Si vous souhaitez que vos informations soient supprimées, veuillez nous contacter à l’adresse ci-dessous ; nous vous répondrons dans un délai de 30 jours.",
  },
  thirdParty: {
    heading: "5. Services tiers",
    lead: "Notre site web utilise les services tiers suivants, qui peuvent traiter des données pour notre compte :",
    analytics: {
      term: "Google Analytics",
      before: " — analyse du trafic du site web. Consultez la politique de confidentialité de Google à l’adresse ",
      after: ".",
    },
    items: [
      {
        term: "OpenAI",
        text: " — utilisé pour générer le contenu du blog. Aucune donnée personnelle transmise au moyen de nos formulaires n’est envoyée à OpenAI.",
      },
      {
        term: "Prestataires d’envoi d’e-mails",
        text: " — utilisés pour envoyer les réponses aux demandes et les e-mails d’information.",
      },
    ],
    confidentiality:
      "Ces prestataires sont contractuellement tenus de préserver la confidentialité de vos informations et ne peuvent les utiliser à aucune autre fin que la fourniture de services pour notre compte.",
  },
  international: {
    heading: "6. Utilisateurs internationaux",
    paragraphs: [
      "New Dawn Franchising accompagne des investisseurs du monde entier. Si vous vous trouvez en dehors des États-Unis, sachez que toute information que vous fournissez sera transférée et traitée aux États-Unis. En transmettant vos informations, vous consentez à ce transfert.",
      "Si vous résidez dans l’Espace économique européen (EEE), au Royaume-Uni ou dans une autre juridiction accordant des droits spécifiques en matière de protection des données, vous pouvez disposer de droits supplémentaires en vertu de la loi applicable, notamment le droit d’accéder à vos données personnelles, de les rectifier ou de les supprimer. Veuillez nous contacter pour exercer ces droits.",
    ],
  },
  security: {
    heading: "7. Sécurité des données",
    body: "Nous mettons en œuvre des mesures de sécurité commercialement raisonnables pour protéger les informations personnelles que vous nous fournissez contre tout accès, divulgation, altération ou destruction non autorisés. Toutefois, aucune méthode de transmission sur Internet ni de stockage électronique n’est sûre à 100 %, et nous ne pouvons garantir une sécurité absolue.",
  },
  rights: {
    heading: "8. Vos droits et vos choix",
    items: [
      {
        term: "Vous désinscrire des communications par e-mail",
        text: " — Cliquez sur « Se désabonner » (Unsubscribe) dans tout e-mail que nous vous envoyons, ou contactez-nous directement.",
      },
      {
        term: "Accéder à vos informations ou les rectifier",
        text: " — Contactez-nous à l’adresse ci-dessous pour demander l’accès aux informations personnelles que nous détenons à votre sujet ou leur rectification.",
      },
      {
        term: "Demander la suppression",
        text: " — Vous pouvez nous demander de supprimer vos informations personnelles. Nous donnerons suite à votre demande, sauf si nous sommes tenus de les conserver en vertu de la loi ou pour des finalités commerciales légitimes.",
      },
    ],
  },
  children: {
    heading: "9. Protection de la vie privée des enfants",
    body: "Notre site web et nos services ne s’adressent pas aux enfants de moins de 18 ans. Nous ne collectons pas sciemment d’informations personnelles auprès d’enfants. Si vous pensez que nous avons collecté par inadvertance des informations concernant un enfant, veuillez nous contacter immédiatement.",
  },
  changes: {
    heading: "10. Modifications de la présente politique",
    body: "Nous pouvons mettre à jour la présente Politique de confidentialité de temps à autre. Le cas échéant, nous mettrons à jour la date d’entrée en vigueur indiquée en haut de cette page. Si vous continuez à utiliser notre site web après une modification, vous acceptez la politique révisée. Nous vous encourageons à consulter régulièrement cette page.",
  },
  contact: {
    heading: "11. Nous contacter",
    body: "Pour toute question concernant la présente Politique de confidentialité ou la manière dont nous traitons vos informations, veuillez nous contacter :",
  },
};

export default fr;
