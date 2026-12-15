import type { PropertyManagementCopy } from ".";

const es: PropertyManagementCopy = {
  illustrative: "Ilustrativo",
  whyE2Label: "Por qué esto importa para la E-2:",
  requestFdd: "Solicitar el FDD",

  hero: {
    eyebrow: "Administración de propiedades",
    title: "Administración de propiedades con ingresos recurrentes.",
    titleSoft: "Usted la dirige. Nosotros la implementamos.",
    subtitle:
      "Un negocio real y en operación de administración de propiedades en EE. UU., construido en torno a contratos de alquiler a largo plazo. Está estructurado para que usted sea dueño y dirija la empresa — manejando la cuenta bancaria, realizando los pagos y tomando las decisiones clave — mientras New Dawn implementa las operaciones diarias bajo su dirección, tal como lo requiere la visa E-2.",
    seeHow: "Vea cómo funciona",
    talkFirst: "¿Prefiere conversar primero?",
    scheduleCall: "Agende una llamada introductoria",
  },

  glance: {
    eyebrow: "A simple vista",
    title: "Administración de alquileres a largo plazo.",
    titleSoft: "Basada en ingresos recurrentes.",
    lead: "La franquicia de Administración de Propiedades de New Dawn administra propiedades residenciales en alquiler en nombre de los propietarios, bajo acuerdos de administración continuos — gestionando contratos de arrendamiento, cobro de rentas, relación con inquilinos, coordinación de mantenimiento y reportería al propietario. Es una empresa genuina y en operación, con sistemas documentados, personal, control de supervisión y reportería lista para las renovaciones.",
    stats: [
      { value: "Desde $295,000", label: "Inversión en la franquicia" },
      {
        value: "Mensual",
        label: "Un honorario de administración por cada propiedad administrada, mientras el propietario siga siendo cliente",
      },
      {
        value: "Contratos anuales",
        label: "Alquileres a largo plazo con inquilinos establecidos — no alquileres vacacionales ni de corto plazo",
      },
    ],
    tiles: {
      recurring: {
        title: "Ingresos recurrentes, no ventas únicas",
        desc: "Cada propiedad bajo administración genera un honorario mensual de administración mientras el propietario siga siendo cliente — ingresos que se acumulan en lugar de reiniciar desde cero cada mes.",
      },
      systems: {
        title: "Sistemas operativos documentados",
        desc: "Equipos locales de ejecución, procedimientos operativos documentados y paneles de reportería para el dueño dan a la empresa la estructura, el personal y el control de supervisión que respaldan un negocio E-2 creíble.",
      },
      stability: {
        title: "Estabilidad del alquiler a largo plazo",
        desc: "Los contratos anuales significan honorarios mensuales predecibles, inquilinos establecidos y un flujo de caja constante — en lugar de las fluctuaciones de temporada de los alquileres vacacionales o de corto plazo.",
      },
    },
  },

  contracts: {
    eyebrow: "Ingresos",
    title: "Los contratos detrás de los ingresos recurrentes.",
    titleSoft: "Un acuerdo, varios honorarios.",
    lead: "Cada propietario firma un acuerdo continuo de administración de propiedades que designa a su franquicia para administrar su alquiler. Este es el motor del negocio y la fuente de los ingresos recurrentes — y conlleva varios honorarios.",
    fees: {
      "management-fee": {
        title: "Honorario de administración recurrente",
        desc: "Se percibe cada mes que una propiedad está bajo administración — normalmente con base en la renta mensual cobrada. Es el núcleo acumulativo del modelo.",
      },
      "leasing-fee": {
        title: "Honorario de arrendamiento / colocación de inquilinos",
        desc: "Se percibe cuando se coloca a un nuevo inquilino en una propiedad administrada.",
      },
      "renewal-fee": {
        title: "Honorario por renovación de contrato",
        desc: "Se percibe, cuando corresponda, cuando un inquilino actual renueva su contrato de arrendamiento.",
      },
      "ancillary-fee": {
        title: "Honorarios complementarios",
        desc: "Pueden aplicarse honorarios adicionales, como la coordinación de mantenimiento y las cuotas de solicitud, donde se ofrezcan.",
      },
    },
    doors: {
      eyebrow: "La métrica de crecimiento",
      title: "Puertas bajo administración",
      body: "En la administración de propiedades, el activo que genera valor es el número de “puertas” (unidades) bajo administración. Cada puerta que se suma aumenta los ingresos mensuales recurrentes por honorarios, de modo que el negocio se acumula a medida que crece la cartera y los clientes renuevan — en lugar de reiniciar desde cero cada mes.",
      panelTitle: "Cartera",
      panelRows: [
        { label: "Unidad 1", chip: "Bajo administración" },
        { label: "Unidad 2", chip: "Bajo administración" },
        { label: "Unidad 3", chip: "Inquilino colocado" },
        { label: "Unidad 4", chip: "Contrato renovado" },
      ],
    },
    e2Note:
      "Los ingresos contractuales recurrentes de una cartera de propiedades administradas demuestran que la empresa es real, está activa y es capaz de generar más que un sustento marginal — y producen un registro limpio y auditable de actividad comercial continua que respalda las renovaciones de la visa.",
  },

  operations: {
    eyebrow: "Quién hace qué",
    title: "Usted dirige el negocio.",
    titleSoft: "New Dawn implementa las operaciones diarias.",
    lead: "Usted es el dueño y director. New Dawn implementa las operaciones diarias bajo su dirección para que usted mantenga el control ejecutivo sin quedar absorbido por los detalles del día a día. Usted fija el rumbo, revisa el desempeño, aprueba las decisiones clave, maneja la cuenta bancaria y realiza los pagos — la estructura de “ser dueño y dirigir” en torno a la cual está construida la visa E-2. New Dawn no es dueño de su negocio, ni lo controla ni lo dirige.",
    ownerEyebrow: "Dueño",
    ownerTitle: "Usted dirige",
    youDirect: [
      "Fija el rumbo y la estrategia",
      "Aprueba las decisiones clave y los gastos importantes",
      "Maneja la cuenta bancaria y realiza los pagos",
      "Dirige las contrataciones",
      "Supervisa el desempeño a través de su panel de dueño",
    ],
    newDawnEyebrow: "New Dawn",
    newDawnTitle: "Nosotros nos encargamos, bajo su dirección",
    weHandle: [
      "Arrendamiento y relación con inquilinos",
      "Cobro de rentas",
      "Coordinación de mantenimiento e inspecciones",
      "Cumplimiento normativo, contabilidad y reportería coordinados",
    ],
    tiles: {
      teams: {
        title: "Equipos locales aprobados",
        desc: "La ejecución diaria — arrendamiento, relación con inquilinos, cobro de rentas, coordinación de mantenimiento e inspecciones — está a cargo de equipos operativos aprobados en su mercado.",
      },
      technology: {
        title: "Tecnología propia",
        desc: "Flujos de trabajo de arrendamiento, comunicación con inquilinos y propietarios, cobro de rentas, solicitudes de mantenimiento, marketing y generación de prospectos que funcionan las 24 horas.",
      },
      dashboards: {
        title: "Paneles para el dueño",
        desc: "Visibilidad en tiempo real de las puertas bajo administración, la ocupación, las rentas cobradas, los ingresos por honorarios de administración, la morosidad y el personal — la información que usted utiliza para supervisar y decidir.",
      },
      reporting: {
        title: "Reportes para clientes (propietarios)",
        desc: "Su franquicia entrega estados de cuenta mensuales a los propietarios a quienes atiende — una expectativa estándar en la industria y un factor clave para retener clientes.",
      },
      "back-office": {
        title: "Soporte administrativo centralizado",
        desc: "Cumplimiento normativo, contabilidad y reportería coordinados para que usted conserve el control ejecutivo sin quedar absorbido por los detalles del día a día.",
      },
    },
    licensingTitle: "Nos encargamos de las licencias.",
    licensingBody:
      "En muchos estados de EE. UU., la administración de propiedades residenciales se realiza bajo un corredor de bienes raíces con licencia. New Dawn estructura cada mercado para que las operaciones se lleven a cabo conforme a los requisitos estatales de licencias aplicables — para que usted pueda concentrarse en dirigir el negocio.",
  },

  jobs: {
    eyebrow: "Empleos en EE. UU.",
    title: "Cómo el negocio crea empleos en Estados Unidos.",
    titleSoft: "A medida que crece la cartera, crece el equipo.",
    lead: "Una franquicia de Administración de Propiedades de New Dawn cuenta con el personal necesario para operar como un negocio real, lo que significa que emplea a personas en Estados Unidos. A medida que crece la cartera de puertas bajo administración, el equipo crece con ella. Una operación típica incluye puestos como:",
    tiles: {
      "portfolio-managers": {
        title: "Administradores de propiedades / de cartera",
        desc: "Supervisan la cartera administrada y las relaciones con los propietarios que la respaldan.",
      },
      "leasing-agents": {
        title: "Agentes de arrendamiento",
        desc: "Promocionan las unidades disponibles, evalúan a los solicitantes y colocan a inquilinos calificados.",
      },
      maintenance: {
        title: "Coordinadores de mantenimiento",
        desc: "Priorizan y coordinan las reparaciones y el trabajo de proveedores en las propiedades administradas.",
      },
      admin: {
        title: "Personal administrativo y contable",
        desc: "Estados de cuenta para propietarios, conciliación de rentas y la operación administrativa diaria.",
      },
    },
    e2Note:
      "Uno de los requisitos centrales de la E-2 es que el negocio no sea “marginal” — debe hacer algo más que proporcionar un sustento mínimo a la familia del inversionista. Una operación de administración de propiedades que emplea a trabajadores en EE. UU. y genera ingresos recurrentes responde directamente a este requisito, contribuye a la economía local y demuestra el impacto económico real de la empresa.",
  },

  why: {
    eyebrow: "Ajuste con la E-2",
    title: "Por qué la administración de propiedades funciona para los inversionistas E-2.",
    titleSoft: "Un negocio real, en operación y dirigido por su dueño.",
    leadBefore: "El sector se alinea con lo que ",
    leadLink: "el proceso de la visa E-2",
    leadAfter:
      " realmente requiere: un negocio real, en operación, dirigido por su dueño, que sea sustancial y no marginal. Cuenta con el respaldo de profesionales internos en inmigración E-2, finanzas, bienes raíces y asuntos legales, y forma parte del New Dawn Franchising Group of Companies™.",
    tiles: {
      "own-direct": {
        title: "Usted es dueño y dirige un negocio real en operación",
        desc: "La base de una petición E-2 sólida — una empresa genuina y activa bajo su dirección.",
      },
      recurring: {
        title: "Ingresos recurrentes, no ventas únicas",
        desc: "Honorarios mensuales de administración predecibles que se acumulan a medida que crece su cartera y los clientes renuevan.",
      },
      stability: {
        title: "Estabilidad del alquiler a largo plazo",
        desc: "Los contratos anuales significan un flujo de caja constante y menor rotación que los alquileres de corto plazo.",
      },
      jobs: {
        title: "Crea empleos en EE. UU.",
        desc: "Ayuda a demostrar que la empresa no es marginal y contribuye a la economía local.",
      },
      auditable: {
        title: "Un registro de gestión auditable",
        desc: "Los paneles para el dueño y la reportería crean un registro limpio de su supervisión activa, lo que respalda las renovaciones de la visa.",
      },
      direct: {
        title: "Usted dirige; los equipos locales ejecutan",
        desc: "New Dawn implementa las operaciones diarias bajo su dirección mientras usted fija la estrategia, aprueba las decisiones clave, maneja la cuenta bancaria, realiza los pagos y supervisa el desempeño a través de su panel de dueño — control ejecutivo sin los detalles del día a día.",
      },
      technology: {
        title: "Tecnología propia incluida",
        desc: "Diseñada para la supervisión del inversionista E-2 — no es software genérico.",
      },
      control: {
        title: "Usted tiene el control financiero",
        desc: "Usted controla las cuentas bancarias de la franquicia, aprueba los gastos importantes y dirige las contrataciones y la estrategia — el rol sustantivo de “desarrollar y dirigir” que exige la visa E-2.",
      },
      capital: {
        title: "Estructurada para cumplir los requisitos de capital de la E-2",
        desc: "Inversión en la franquicia desde $295,000, con el respaldo de profesionales internos en inmigración E-2, finanzas, bienes raíces y asuntos legales.",
      },
    },
    complianceNote:
      "Adquirir una franquicia no garantiza la aprobación de la visa E-2. La elegibilidad y la aprobación las determinan únicamente los oficiales consulares de EE. UU. y USCIS, con base en cada petición individual. El sector de Administración de Propiedades está estructurado para respaldar — nunca para garantizar — un caso E-2 sólido.",
  },

  how: {
    eyebrow: "Cómo funciona",
    title: "De la inversión",
    titleSoft: "a una cartera en crecimiento.",
    steps: [
      {
        tag: "Invierta",
        title: "Invierta en su franquicia de administración de propiedades",
        desc: "Adquiera su franquicia de Administración de Propiedades de New Dawn desde $295,000. La inversión estructurada está diseñada para cumplir los requisitos de capital de la visa E-2 y le brinda un negocio real y en operación.",
        panelTitle: "Qué cubre",
        panelRows: [
          { label: "Licencia de franquicia", chip: "Incluido" },
          { label: "Capacitación", chip: "Incluido" },
          { label: "Acceso a la plataforma tecnológica", chip: "Incluido" },
          { label: "Configuración operativa", chip: "Incluido" },
        ],
      },
      {
        tag: "Solicite",
        title: "Solicite su visa E-2",
        desc: "Nuestros abogados de inmigración asociados lo guían durante la solicitud. Usted es dueño y dirige una empresa legítima de administración de propiedades en EE. UU. — la base de su petición.",
        panelTitle: "Solicitud E-2",
        panelRows: [
          { label: "Su rol", chip: "Dueño y director" },
          { label: "Orientación en la solicitud", chip: "Abogados asociados" },
          { label: "Decisión", chip: "Oficiales consulares y USCIS" },
        ],
      },
      {
        tag: "Lance",
        title: "Los equipos locales ponen en marcha las operaciones",
        desc: "Equipos operativos aprobados se encargan del arrendamiento, la relación con inquilinos y el mantenimiento, mientras usted supervisa el desempeño a través de su panel de dueño.",
        panelTitle: "Día a día",
        panelRows: [
          { label: "Arrendamiento", chip: "Equipo local" },
          { label: "Relación con inquilinos", chip: "Equipo local" },
          { label: "Mantenimiento", chip: "Equipo local" },
          { label: "Supervisión del desempeño", chip: "Usted" },
        ],
      },
      {
        tag: "Crezca",
        title: "Haga crecer su cartera",
        desc: "A medida que crecen sus puertas bajo administración y sus ingresos recurrentes por honorarios, usted amplía el equipo, construye patrimonio y mantiene el control ejecutivo.",
        panelTitle: "Panel de dueño",
        panelRows: [
          { label: "Puertas bajo administración", chip: "En tiempo real" },
          { label: "Ocupación", chip: "En tiempo real" },
          { label: "Rentas cobradas", chip: "En tiempo real" },
          { label: "Ingresos por honorarios de administración", chip: "En tiempo real" },
        ],
      },
    ],
  },

  investment: {
    eyebrow: "Inversión",
    title: "Una inversión sustancial y en riesgo.",
    titleSoft: "Estructurada para la E-2.",
    amountLabel: "Inversión en la franquicia desde",
    coversLabel: "Qué cubre",
    coversBody: "Diez contratos de administración a $26,000 cada uno suman $260,000. Con la cuota inicial de franquicia de $35,000, el precio es de $295,000. Los gastos de apertura y el capital de trabajo son adicionales. Consulte los puntos 5 y 7 del FDD.",
    e2Label: "Requisito de la E-2",
    e2Body:
      "La visa E-2 requiere una inversión sustancial y en riesgo en un negocio en EE. UU. El sector de Administración de Propiedades está estructurado específicamente para cumplir este requisito. Los detalles completos se entregan en el Documento de Divulgación de la Franquicia (FDD).",
  },

  fit: {
    eyebrow: "Afinidad",
    title: "¿Es este el sector adecuado para usted?",
    titleSoft: "Comparamos los tres durante la etapa de evaluación.",
    likelyEyebrow: "Probablemente encaja",
    likelyTitle: "La Administración de Propiedades suele encajar con inversionistas que…",
    items: [
      "Buscan un negocio de ingresos recurrentes con ingresos mensuales estables y acumulativos",
      "Se sienten cómodos dirigiendo una operación de servicios local con un equipo práctico",
      "Valoran los bienes raíces como una categoría de negocio conocida y tangible",
    ],
    otherEyebrow: "Uno de los tres sectores de New Dawn",
    otherTitle: "¿Aún no está seguro?",
    otherBody:
      "Durante la etapa de evaluación, comparamos la Administración de Propiedades con Telecomunicaciones y Seguros según sus objetivos, el mercado, sus preferencias de inversión y su estrategia E-2, y le mostramos la opción que mejor encaja.",
  },

  faq: {
    eyebrow: "Preguntas frecuentes",
    title: "Administración de propiedades,",
    titleSoft: "respondida.",
    items: [
      {
        q: "¿Qué hace realmente la franquicia de Administración de Propiedades?",
        a: "Administra alquileres residenciales a largo plazo en nombre de los propietarios — gestionando contratos de arrendamiento, cobro de rentas, relación con inquilinos, coordinación de mantenimiento y reportería al propietario — bajo acuerdos de administración continuos.",
      },
      {
        q: "¿De dónde provienen los ingresos recurrentes?",
        a: "Cada propietario firma un acuerdo de administración. La franquicia percibe un honorario mensual de administración recurrente por cada propiedad administrada, además de honorarios de arrendamiento cuando se colocan inquilinos, de modo que los ingresos crecen a medida que crece la cartera y los clientes renuevan.",
      },
      {
        q: "¿Tengo que manejar la operación diaria yo mismo?",
        a: "No. Usted es el dueño y director. New Dawn implementa las operaciones diarias bajo su dirección mientras usted mantiene el control de la propiedad, maneja la cuenta bancaria, realiza los pagos y supervisa al equipo a través de su panel de dueño.",
      },
      {
        q: "¿Se trata de alquileres a largo plazo o de alquileres vacacionales o de corto plazo?",
        a: "Alquileres a largo plazo — contratos anuales con inquilinos establecidos. Esto ofrece ingresos mensuales más estables y menor rotación que los alquileres vacacionales o de corto plazo.",
      },
      {
        q: "¿Cómo respalda esto mi visa E-2?",
        a: "Es un negocio real y en operación que usted posee y dirige, genera ingresos recurrentes y emplea a trabajadores en EE. UU. — características que respaldan una petición E-2 creíble y producen un registro auditable para las renovaciones. New Dawn no brinda asesoría legal ni migratoria y no garantiza ningún resultado de visa.",
      },
      {
        q: "¿Tengo que vivir en El Paso?",
        a: "No. New Dawn tiene su sede en El Paso, Texas, pero los dueños E-2 calificados pueden vivir en otro lugar de Estados Unidos mientras mantienen la supervisión ejecutiva.",
      },
      {
        q: "¿Cuánto debo invertir?",
        a: "La inversión en la franquicia de Administración de Propiedades comienza desde $295,000. La visa E-2 no tiene un mínimo fijo, pero la inversión debe ser sustancial en relación con el costo total del negocio.",
      },
    ],
  },

  cta: {
    eyebrow: "Siguiente paso",
    title: "Dirija un negocio de administración de propiedades con ingresos recurrentes en EE. UU.",
    titleSoft: "Comience con el FDD y una llamada introductoria.",
    lead: "Solicite el FDD y agende una llamada introductoria para ver si el sector de Administración de Propiedades encaja con sus objetivos de la visa E-2.",
    call: (phone: string) => `Llame al ${phone}`,
  },

  disclaimer: {
    heading: "Aviso importante",
    body: "Esta página es solo de carácter informativo y no constituye una oferta para vender ni la solicitud de una oferta para comprar una franquicia. Las franquicias se ofrecen únicamente mediante un Documento de Divulgación de la Franquicia conforme a la Regla de Franquicias de la FTC y la ley estatal aplicable, y solo en los estados donde New Dawn Franchising esté registrada, exenta o autorizada de otro modo. New Dawn Franchising no brinda asesoría legal ni migratoria y no garantiza la aprobación de ninguna visa E-2 ni ningún resultado financiero. Los posibles inversionistas deben consultar a asesores legales, migratorios y financieros independientes.",
  },
};

export default es;
