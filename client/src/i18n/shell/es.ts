import type { ShellCopy } from ".";

const es: ShellCopy = {
  common: {
    language: "Idioma",
    bookDiscoveryCall: "Agendar una llamada informativa",
  },
  brand: {
    logoAlt: "Logotipo de New Dawn Franchising",
    homeLabel: "Inicio de New Dawn Franchising",
    tagline: "Un nuevo capítulo. Un negocio propio.",
  },
  header: {
    mainNavLabel: "Navegación principal",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
  },
  menus: {
    overview: "Resumen",
    groups: {
      franchise: "Franquicia",
      about: "Nosotros",
      more: "Más",
    },
    sections: {
      businesses: "Negocios",
      services: "Servicios",
    },
    links: {
      home: "Inicio",
      "e2-visa-franchise": "Franquicia con visa E-2",
      e2: "¿Por qué la E-2?",
      "e2-process": "Proceso de la visa E-2",
      process: "Proceso de franquicia",
      territories: "Territorios",
      "property-management": "Administración de propiedades",
      "pool-service": "Servicio de piscinas",
      "eb-5": "Cartera EB-5",
      "other-businesses": "Comparar modelos de franquicia",
      marketing: "Marketing",
      "real-estate": "Bienes raíces",
      "request-fdd": "Solicitar el FDD",
      about: "Quiénes somos",
      team: "Conozca al equipo",
      "why-new-dawn": "Qué nos distingue",
      blog: "Blog",
      contact: "Contacto",
      attorneys: "Para abogados",
      partners: "Para corredores",
      quiz: "Cuestionario",
      legal: "Aviso legal",
      login: "Iniciar sesión",
    },
  },
  mobileDrawer: {
    title: "Menú",
    emailUs: "Escríbanos",
  },
  footer: {
    companyHeading: "Empresa",
    partnersHeading: "Aliados",
    homeNote:
      "Las imágenes de Nueva York expresan la llegada a Estados Unidos y no representan un territorio de franquicia disponible. Los resultados anteriores no garantizan la aprobación de visas en el futuro, y los plazos varían según el país y el consulado.",
    rightsReserved: "Todos los derechos reservados.",
    privacy: "Política de Privacidad",
    terms: "Términos y Condiciones",
    legal: "Aviso Legal",
    facebookLabel: "New Dawn Franchising en Facebook",
  },
  newsletter: {
    title: "Manténgase informado",
    description:
      "Reciba las últimas noticias sobre franquicias, novedades de la visa E-2 e información del sector directamente en su correo.",
    placeholder: "Ingrese su correo electrónico",
    subscribe: "Suscribirse",
    success: "¡Listo! Le mantendremos informado con las últimas noticias.",
    invalidEmail: "Ingrese una dirección de correo electrónico válida",
    error: "Algo salió mal. Inténtelo de nuevo.",
  },
  legal: {
    heading: "Aviso legal",
    readFull: "Leer el aviso legal completo",
    hideFull: "Ocultar el aviso legal completo",
    lead: "Este sitio web es solo de carácter informativo general — no es una oferta para vender una franquicia ni constituye asesoría legal, migratoria, fiscal o financiera.",
    paragraphs: [
      "La información de este sitio se proporciona únicamente con fines informativos y educativos de carácter general y no es una oferta para vender, ni una solicitud de oferta para comprar, una franquicia. Una franquicia se ofrece y se vende solo mediante un Documento de Divulgación de la Franquicia (FDD) que cumple con la Regla de Franquicias de la FTC (16 CFR Parte 436) y las leyes estatales de franquicias aplicables. Algunos estados regulan la oferta y venta de franquicias y exigen registro o presentación; New Dawn Franchising ofrecerá o venderá una franquicia solo en los estados donde estemos registrados o exentos, y únicamente después de cumplir los requisitos de registro, presentación y divulgación previos a la venta y de entregar el FDD según lo exige la ley.",
      "New Dawn Franchising LLC es un franquiciante, no un bufete de abogados. Nada en este sitio constituye asesoría legal, migratoria, fiscal o financiera, y el uso del sitio o el contacto con nosotros no crea ninguna relación abogado-cliente ni profesional. No prestamos servicios migratorios ni constituimos su entidad legal — eso lo hace su propio abogado. La información sobre la visa de inversionista por tratado E-2 es general y educativa; las leyes migratorias y los países con tratado cambian con el tiempo. La elegibilidad y aprobación de la visa E-2 las determina únicamente el gobierno de EE. UU. (los oficiales consulares del Departamento de Estado y USCIS para cambio o extensión de estatus), nunca nosotros, y una visa nunca está garantizada.",
      "Antes de tomar cualquier decisión de inversión o migratoria, debe contratar a su propio abogado de inmigración con licencia en EE. UU. y a asesores fiscales y financieros calificados, y realizar su propia diligencia debida independiente. La información se proporciona «tal cual», puede estar incompleta o desactualizada, y no ofrecemos ninguna garantía sobre su exactitud o integridad. Cualquier cifra de ingresos, ganancias, resultados o desempeño es solo ilustrativa y no constituye una garantía de resultados futuros; los resultados individuales varían.",
    ],
    seeFull: {
      before: "Consulte nuestros ",
      link: "Términos y Condiciones",
      after: " completos para ver todas las divulgaciones.",
    },
  },
  chat: {
    greeting: "¡Hola! 👋 Soy Dylan. ¿En qué puedo ayudarle hoy?",
    techError:
      "Vaya, parece que tengo un pequeño problema técnico 😅 Pruebe por WhatsApp o déjeme un mensaje abajo.",
    bookCallWithDylan: "📅 Agendar una llamada con Dylan →",
    repliesInstantly: "Suele responder al instante",
    closeChat: "Cerrar chat",
    typing: "Dylan está escribiendo…",
    messagePlaceholder: "Escriba a Dylan…",
    messageLabel: "Escriba a Dylan",
    send: "Enviar",
    continueOnWhatsApp: "Continuar en WhatsApp",
    leaveMessage: "Dejar un mensaje",
    namePlaceholder: "Su nombre *",
    emailPlaceholder: "Correo electrónico *",
    phonePlaceholder: "Teléfono (opcional)",
    briefMessagePlaceholder: "Mensaje breve… *",
    leaveError: "No se pudo enviar tu mensaje. Vuelve a intentarlo.",
    sendMessage: "Enviar mensaje",
    thanks: "¡Gracias! Dylan le devolverá la llamada en breve. 😊",
    chatWithUs: "Chatee con nosotros",
    whatsappAbout: (message: string) => `¡Hola, Dylan! Estaba conversando sobre: «${message}»`,
    whatsappDefault: "¡Hola! Me interesa la oportunidad de franquicia de New Dawn.",
  },
  layout: {
    skipToContent: "Saltar al contenido",
    talkWithTeam: "Hable con nuestro equipo",
  },
  discoveryCall: {
    chooseTimeWithDylan: "Elija un horario con Dylan",
  },
};

export default es;
