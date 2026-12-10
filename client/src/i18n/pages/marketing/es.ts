import type { MarketingCopy } from ".";

const es: MarketingCopy = {
  illustrative: "Ilustrativo",
  hero: {
    eyebrow: "Incluido con su franquicia",
    title: "Su motor de marketing.",
    titleSoft: "Creado para los franquiciados de New Dawn.",
    subtitle:
      "Un departamento de marketing en un solo portal, impulsado por tecnología propia creada exclusivamente para los franquiciados de New Dawn. Nuestros sistemas automatizan campañas, generan contenido y optimizan su prospección —con un toque humano— para que pueda hacer crecer su cartera de administración de propiedades sin tener que convertirse en experto en marketing.",
    howCta: "Ver cómo funciona",
    loginCta: "Abrir la academia de marketing",
    phonePrompt: "¿Prefiere hablar por teléfono?",
    call: (phone: string) => `Llamar al ${phone}`,
  },
  portal: {
    eyebrow: "El portal",
    title: "Un solo portal.",
    titleSoft: "Todos los canales de marketing.",
    lead: "Su academia de marketing exclusiva para la franquicia es su centro de mando para hacer crecer su negocio. Nuestra tecnología funciona en todos los canales —desde campañas de correo electrónico hasta contenido para redes sociales— y está creada exclusivamente para los franquiciados de New Dawn. Acceda a través de la página de inicio de sesión o de la app de Apple: todo se sincroniza en tiempo real.",
  },
  channels: {
    scraping: {
      title: "Extracción de datos de propietarios",
      desc: "Encuentre clientes potenciales extrayendo datos de propietarios de viviendas dentro de su territorio asignado. Cree listas de prospectos segmentadas desde su portal.",
    },
    "email-drip": {
      title: "Campañas automatizadas de correo por goteo",
      desc: "Lance campañas de correo en frío por goteo que nutren a los prospectos propietarios a lo largo del tiempo con seguimientos automáticos, todo gestionado desde su portal.",
    },
    sms: {
      title: "Prospección por SMS y mensajes de texto",
      desc: "Llegue directamente a los propietarios mediante campañas de texto automatizadas. Mensajes personalizados a gran escala, con seguimiento completo y cumplimiento normativo integrado.",
    },
    social: {
      title: "Contenido con IA para redes sociales",
      desc: "Nuestra IA genera y publica contenido atractivo en Facebook, X (Twitter) y YouTube, y mantiene su marca activa y visible con un esfuerzo mínimo de su parte.",
    },
    mailers: {
      title: "Correo físico",
      desc: "Coordine campañas de correo directo dirigidas a los propietarios de su territorio. El portal gestiona el diseño, la impresión y la distribución.",
    },
    ppc: {
      title: "Publicidad de pago por clic",
      desc: "Ejecute campañas PPC segmentadas para llegar tanto a propietarios como a agentes inmobiliarios. Las pujas y la segmentación optimizadas se gestionan desde el portal.",
    },
  },
  features: {
    eyebrow: "Pensado para usted",
    title: "Más que un software.",
    titleSoft: "Un equipo de marketing completo.",
    lead: "El portal no solo le da herramientas: le da inteligencia, estrategia y apoyo las 24 horas.",
  },
  featureItems: {
    "ai-recs": {
      title: "Recomendaciones inteligentes de campañas",
      desc: "El portal sugiere de forma activa nuevas campañas para lanzar y recomienda optimizaciones para mejorar sus campañas actuales con base en datos reales de rendimiento.",
    },
    analytics: {
      title: "Panel de análisis completo",
      desc: "Haga seguimiento de cada prospecto, campaña y conversión. Vea exactamente qué funciona y dónde conviene invertir más, todo en un solo lugar.",
    },
    "mobile-app": {
      title: "App de Apple para usar en cualquier lugar",
      desc: "Revise prospectos, responda consultas y gestione campañas desde cualquier lugar con nuestra app de Apple dedicada.",
    },
    "agent-referral": {
      title: "Programa de referidos para agentes inmobiliarios",
      desc: "Los agentes ganan una comisión por referido por cada propietario que le envían. Todo se registra y gestiona automáticamente dentro de su portal.",
    },
    "ai-human": {
      title: "IA + toque humano",
      desc: "No solo automatizamos: combinamos la eficiencia de la IA con profesionales de marketing experimentados que garantizan la calidad y la estrategia en cada paso.",
    },
    "support-247": {
      title: "Apoyo estratégico 24/7",
      desc: "Nuestro equipo está disponible a toda hora para asesorarle sobre estrategias de campaña, resolver problemas y ayudarle a planificar su siguiente paso.",
    },
  },
  panels: {
    recommendations: {
      title: "Recomendaciones",
      rows: [
        { label: "Lanzar una nueva campaña", chip: "Sugerida" },
        { label: "Optimizar una campaña existente", chip: "Sugerida" },
        { label: "Campaña de correo por goteo", chip: "En curso" },
      ],
    },
    dashboard: {
      title: "Panel",
      rows: [
        { label: "Prospectos", chip: "Con seguimiento" },
        { label: "Campañas", chip: "Con seguimiento" },
        { label: "Conversiones", chip: "Con seguimiento" },
      ],
    },
  },
  how: {
    eyebrow: "Cómo funciona",
    title: "Del portal",
    titleSoft: "al contrato firmado.",
  },
  steps: {
    "step-login": {
      tag: "Ingresar",
      title: "Inicie sesión en su academia de marketing",
      desc: "Acceda a su panel desde el inicio de sesión del sitio web o desde la app de Apple.",
    },
    "step-choose": {
      tag: "Elegir",
      title: "Elija su campaña",
      desc: "Elija entre correos por goteo, SMS, redes sociales, correo físico, PPC o referidos de agentes, o deje que la IA le recomiende la mejor combinación para su territorio.",
    },
    "step-launch": {
      tag: "Lanzar",
      title: "Lance y automatice",
      desc: "Active sus campañas. La IA se encarga de la programación, los seguimientos y la generación de contenido mientras usted se concentra en su negocio.",
    },
    "step-track": {
      tag: "Medir",
      title: "Mida y optimice",
      desc: "Supervise prospectos, conversiones y retorno de la inversión (ROI) en tiempo real. El portal sugiere ajustes para maximizar sus resultados.",
    },
    "step-close": {
      tag: "Cerrar",
      title: "Cierre nuevos contratos",
      desc: "Convierta los prospectos entrantes en contratos firmados de administración de propiedades, con el apoyo de nuestro equipo siempre que lo necesite.",
    },
  },
  realEstate: {
    eyebrow: "Ventas inmobiliarias",
    title: "Genere también prospectos inmobiliarios.",
    titleSoft: "La misma academia, para compradores y vendedores.",
    lead: "La misma academia de marketing sirve para encontrar compradores y vendedores, no solo clientes de administración de propiedades. Puede obtener ingresos adicionales a través de nuestra correduría inmobiliaria.",
    cta: "Más información sobre ventas inmobiliarias",
  },
  realEstateItems: {
    "re-find": {
      title: "Encuentre compradores y vendedores",
      desc: "Use las mismas herramientas de generación de prospectos para encontrar personas que buscan comprar o vender vivienda en El Paso y sus alrededores.",
    },
    "re-drip": {
      title: "Campañas inmobiliarias por goteo",
      desc: "Lance campañas automatizadas de correo y mensajes de texto dirigidas a posibles compradores y vendedores de vivienda en su mercado.",
    },
    "re-ppc": {
      title: "PPC para bienes raíces",
      desc: "Ejecute campañas de pago por clic dirigidas a compradores y vendedores de vivienda. El portal se encarga de la segmentación y la optimización.",
    },
  },
  cta: {
    eyebrow: "Siguiente paso",
    title: "Véalo en acción.",
    titleSoft: "Inicie sesión o pídanos una demostración.",
    lead: "La academia de marketing está incluida con cada franquicia. Inicie sesión para explorarla o contáctenos para una demostración guiada.",
    login: "Iniciar sesión en el portal",
    walkthrough: "Solicitar una demostración",
  },
};

export default es;
