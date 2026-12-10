import type { RealEstateCopy } from ".";

const es: RealEstateCopy = {
  hero: {
    eyebrow: "Para propietarios de franquicias",
    title: "Ventas de bienes raíces, a través de nuestra correduría.",
    titleSoft: "Obtenga su licencia de agente o refiera prospectos.",
    subtitle: {
      beforeNewDawn: "Como propietario de una franquicia ",
      beforeRealty: ", usted puede obtener ingresos adicionales mediante la venta de bienes raíces con ",
      beforeGroup: ", la división de correduría inmobiliaria de ",
      afterGroup:
        ". Obtenga su licencia de agente o simplemente refiera prospectos de compradores y vendedores, y gane una comisión por cada operación cerrada.",
    },
    howItWorks: "Ver cómo funciona",
    contact: "Contacte a nuestro equipo",
    preferPhone: "¿Prefiere hablar por teléfono?",
  },
  call: (phone: string) => `Llamar al ${phone}`,
  paths: {
    eyebrow: "Dos caminos",
    title: "Elija cómo participar.",
    titleSoft: "Obtenga su licencia o refiera prospectos.",
    lead: "Ya sea que quiera convertirse en agente con licencia o simplemente referir prospectos, hay un camino que se ajusta a sus objetivos.",
    items: {
      "become-agent": {
        tag: "Agente",
        title: "Conviértase en agente inmobiliario con licencia",
        desc: "Únase a nuestra correduría y obtenga su licencia de bienes raíces con nuestro apoyo. Tendrá acceso a mentores con experiencia, herramientas de marketing y un sistema probado para empezar a ganar comisiones por la venta de viviendas en la zona de El Paso y más allá.",
      },
      "refer-leads": {
        tag: "Referidos",
        title: "Refiera prospectos y gane comisiones",
        desc: "¿No le interesa obtener una licencia? Simplemente refiera compradores y vendedores a nuestra correduría y gane una comisión por referido en cada operación cerrada. Nuestra academia de marketing puede ayudarle a encontrar prospectos; usted solo tiene que enviárnoslos.",
      },
    },
    licensingChip: "Le ayudamos a obtener su licencia",
  },
  brokerage: {
    eyebrow: "Nuestra correduría",
    title: "Únase a una correduría consolidada.",
    titleSoft: "Star Spangled Banner Realty.",
    lead: {
      beforeRealty: "",
      afterRealty:
        " aporta más de una década de experiencia, decenas de agentes experimentados y las herramientas propias que necesita para tener éxito en el mercado inmobiliario de Texas.",
    },
    stats: [
      { value: "Más de 10 años", label: "De experiencia en el mercado inmobiliario de Texas" },
      { value: "Decenas", label: "De agentes experimentados en el equipo" },
      { value: "Dos caminos", label: "Obtenga su licencia de agente o refiera prospectos" },
    ],
    benefits: {
      experience: {
        title: "Star Spangled Banner Realty",
        desc: "Nuestra correduría, Star Spangled Banner Realty, tiene más de 10 años de experiencia en el mercado inmobiliario de Texas y una trayectoria comprobada de transacciones exitosas.",
      },
      agents: {
        title: "Decenas de agentes experimentados",
        desc: "Únase a un equipo de profesionales con trayectoria que pueden ser sus mentores, compartir estrategias y ayudarle a desarrollar su carrera inmobiliaria desde el primer día.",
      },
      licensing: {
        title: "Apoyo para obtener la licencia",
        desc: "¿Quiere convertirse en agente con licencia? Le brindamos orientación y apoyo durante todo el proceso de obtención de la licencia para que pueda empezar lo antes posible.",
      },
      marketing: {
        title: "Acceso a la academia de marketing",
        desc: "Use la misma potente academia de marketing incluida con su franquicia para generar prospectos inmobiliarios: compradores y vendedores en El Paso y sus alrededores.",
      },
      revenue: {
        title: "Fuente de ingresos adicional",
        desc: "Las ventas de bienes raíces crean una segunda fuente de ingresos junto a su franquicia de administración de propiedades. Diversifique sus ganancias y haga crecer su negocio.",
      },
      "referral-commission": {
        title: "Comisiones por referidos",
        desc: "Incluso sin licencia, usted gana una comisión por referido cada vez que un prospecto que aporta termina en una transacción cerrada.",
      },
    },
  },
  how: {
    eyebrow: "Primeros pasos",
    title: "Cómo funciona,",
    titleSoft: "en cualquiera de los dos caminos.",
    steps: {
      "step-choose": {
        tag: "Elegir",
        title: "Elija su camino",
        desc: "Decida si quiere convertirse en agente con licencia a través de nuestra correduría o simplemente referir prospectos a cambio de una comisión.",
      },
      "step-setup": {
        tag: "Prepararse",
        title: "Póngase en marcha",
        desc: "Si elige el camino de agente, le ayudamos con el proceso de obtención de la licencia. Si elige los referidos, puede empezar de inmediato.",
      },
      "step-portal": {
        tag: "Promocionar",
        title: "Use la academia de marketing",
        desc: "Genere prospectos de compradores y vendedores en la zona de El Paso y los mercados cercanos con la academia de marketing de su franquicia.",
      },
      "step-earn": {
        tag: "Cerrar o referir",
        title: "Cierre operaciones o refiera prospectos",
        desc: "Como agente, gestione las transacciones y gane comisiones completas. Como socio de referidos, envíe prospectos a nuestra correduría y gane un honorario por referido en cada operación cerrada.",
      },
    },
  },
  marketing: {
    eyebrow: "Academia de marketing",
    title: "Su academia de marketing",
    titleSoft: "también funciona para bienes raíces.",
    body: "La misma academia de marketing de la franquicia que le ayuda a encontrar clientes de administración de propiedades también puede generar prospectos entre personas que buscan comprar o vender vivienda en El Paso y sus alrededores. Use campañas de correo electrónico automatizadas, anuncios PPC, redes sociales y más para encontrar compradores y vendedores motivados, todo desde el mismo panel.",
    cta: "Explorar la academia de marketing",
    panelTitle: "Campañas",
    illustrative: "Ilustrativo",
    panelRows: [
      { label: "Campaña de correo automatizada", chip: "En curso" },
      { label: "Anuncios PPC", chip: "En curso" },
      { label: "Redes sociales", chip: "Programado" },
    ],
  },
  cta: {
    eyebrow: "Siguiente paso",
    title: "Agregue bienes raíces a su franquicia.",
    titleSoft: "Como agente o refiriendo prospectos.",
    lead: "Ya sea que quiera convertirse en agente o referir prospectos a cambio de una comisión, nuestro equipo le ayudará a empezar.",
    getStarted: "Comenzar",
  },
};

export default es;
