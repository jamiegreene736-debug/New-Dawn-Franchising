import type { TeamCopy } from ".";

const fr: TeamCopy = {
  hero: {
    eyebrow: "Notre équipe",
    title: "Les personnes derrière New Dawn.",
    titleSoft: "Sachez avec qui vous travaillez.",
    lead: "Une plateforme de franchise multisectorielle conçue pour les candidats au visa d’investisseur par traité E-2, avec des modèles d’exploitation en gestion immobilière, télécommunications et assurance.",
  },
  leadership: {
    eyebrow: "Direction",
    title: "Direction et associés fondateurs",
    body: "Notre équipe de direction apporte une solide expertise en exploitation à revenus récurrents, en droit américain de la franchise, en infrastructure technologique, en marchés de capitaux et en conformité des entreprises au regard du visa E-2. New Dawn a été conçue pour les investisseurs qui ont besoin d’une véritable entreprise en activité, avec une supervision de direction claire et une exécution quotidienne professionnelle.",
  },
  advisors: {
    eyebrow: "Conseillers",
    title: "Investisseurs stratégiques et conseillers",
  },
  readBio: "Lire la biographie",
  website: "Site web",
  members: {
    chris: {
      badge: "Directeur général",
      org: "Obtuse Ventures · Altbanc",
      bio: "Chris est un entrepreneur de la fintech formé à l’université Columbia, solidement ancré dans le financement alternatif, les acquisitions immobilières et l’investissement en capital-risque. En tant que fondateur d’Altbanc, il a créé une plateforme de prêt alternatif qui a aidé des centaines de petites et moyennes entreprises à refinancer des dettes coûteuses d’avances de trésorerie sur ventes (merchant cash advance) — un modèle directement applicable à l’écosystème de franchise économe en capital que New Dawn construit. Son parcours couvre les acquisitions et la gestion d’actifs chez The Bascom Group ainsi que l’analyse financière chez Eastdil Secured, ce qui lui confère une rare combinaison d’expertise en immobilier et en marchés de capitaux.",
      tags: ["Finance alternative", "Capital-risque", "Immobilier", "Marchés de capitaux", "Prêts aux PME"],
    },
    tom: {
      badge: "Membre fondateur",
      org: "Grizzly Peak Ventures · Brightpoint Law",
      bio: "Tom est entrepreneur, investisseur et avocat, et intervient à la croisée des marchés de capitaux et de la technologie financière. Après avoir débuté sa carrière chez Wilson Sonsini et Goodwin Procter, il a occupé des fonctions de direction dans trois prêteurs en ligne soutenus par du capital-risque — dont Funding Circle, NepFin et Zilch —, dont deux ont atteint le statut de licorne. Il dirige aujourd’hui Grizzly Peak Ventures, un venture studio spécialisé dans la fintech et la finance spécialisée, et a cofondé Brightpoint Law, LLP. Ses compétences en capital-risque et en planification stratégique sont précieuses pour structurer les investissements et assurer la stabilité financière du réseau de franchises.",
      tags: ["Fintech", "Finance spécialisée", "Venture studio", "Droit des sociétés"],
    },
    kamal: {
      badge: "Membre fondateur",
      org: "Nebula Genomics · Forbes 30 Under 30",
      bio: "Kamal est diplômé de Harvard et boursier Gates-Cambridge ; il a cofondé Nebula Genomics, une plateforme de données génomiques soutenue par Khosla Ventures, Arch Venture Partners et Mayfield. Auparavant chef de produit chez Google, au sein de Google Research et de ChromeOS, il a figuré au classement Forbes 30 Under 30 dans la catégorie Santé. Son expérience dans la création et le développement d’entreprises technologiques axées sur les données apporte à l’infrastructure opérationnelle de New Dawn crédibilité auprès des investisseurs et sophistication technologique.",
      tags: ["Biotech et données", "Google", "Forbes 30U30", "Fondateur soutenu par du capital-risque"],
    },
    zachary: {
      badge: "Membre fondateur",
      org: "Brightpoint Law · Charta Ventures",
      bio: "Zachary est avocat et entrepreneur, formé à UC Berkeley. Son parcours comprend Wilson Sonsini Goodrich & Rosati (fusions-acquisitions pour Twitter et Astex), le droit du divertissement chez King Holmes Paterno & Soriano et la fondation de deux entreprises : Charta Ventures, une plateforme legal tech destinée aux créateurs, et Brightpoint Law, LLP. Sa double expertise en droit transactionnel et en création d’entreprises donne à New Dawn accès à une structuration juridique de premier ordre pour les documents d’information sur la franchise, les contrats de franchise et la conformité dans plusieurs États.",
      tags: ["Droit de la franchise", "Fusions-acquisitions / Droit des sociétés", "PI et conformité", "Legal tech"],
    },
    dylan: {
      badge: "Membre fondateur",
      org: "Investisseur · Marchés du Texas",
      bio: "Dylan apporte une expérience de terrain des marchés à forte croissance du Texas, avec un parcours à Houston et à Austin dans la vente, le développement commercial et l’investissement. Sa connaissance directe du tissu des PME texanes — l’un des principaux marchés cibles de New Dawn pour l’implantation de franchisés titulaires du visa E-2 — lui confère un regard opérationnel qui complète l’expertise financière et juridique de l’ensemble du groupe d’investisseurs.",
      tags: ["Marchés du Texas", "Développement commercial", "Opérations des PME"],
    },
    kevin: {
      badge: "Infrastructure technologique",
      org: "Google · Nebula Genomics",
      bio: "Kevin dirige la stratégie d’infrastructure technologique de New Dawn. Titulaire d’un Master of Engineering de l’University of Washington, ancien chef de produit chez Google et cofondateur et CTO de Nebula Genomics, il met son expérience de haut niveau en produit et en architecture de systèmes au service des tableaux de bord, de l’automatisation et des outils opérationnels qui accompagnent les propriétaires de franchises New Dawn.",
      tags: ["Google", "Architecture de systèmes", "Direction produit", "Nebula Genomics"],
    },
    jeffrey: {
      badge: "Membre fondateur",
      org: "Opérations des PME · Capital-investissement",
      bio: "Jeffrey est un opérateur du capital-investissement, cofondateur et associé de CPS Capital, où il accompagne des petites et moyennes entreprises sur la croissance, l’exécution et la discipline opérationnelle. Son expérience du capital-investissement, de la supervision au sein de conseils d’administration et des partenariats avec les équipes de direction renforce la capacité de New Dawn à standardiser l’exécution locale, tandis que les propriétaires de franchises conservent le contrôle exécutif et la supervision de leur entreprise.",
      tags: ["Opérations des PME", "Capital-investissement", "Supervision de conseils d’administration", "Montée en charge opérationnelle"],
    },
  },
  cta: {
    eyebrow: "Prochaine étape",
    title: "Parlez à l’équipe.",
    titleSoft: "Nous vous dirons franchement si cela ne vous convient pas.",
    lead: "Notre équipe est là pour répondre à vos questions et vous aider à déterminer si New Dawn vous convient.",
    call: (phone: string) => `Appeler le ${phone}`,
    requestInfo: "Demander des informations",
  },
};

export default fr;
