import type { InsuranceCopy } from ".";

const es: InsuranceCopy = {
  illustrative: "Ilustrativo",
  whyE2Label: "Por qué esto importa para la E-2:",
  requestFdd: "Solicitar el FDD",

  hero: {
    eyebrow: "Seguros",
    title: "Una agencia de seguros con ingresos recurrentes.",
    titleSoft: "Usted la dirige. Nuestro equipo con licencia la implementa.",
    subtitle:
      "Una agencia de seguros real y en operación en EE. UU., construida en torno a una cartera de pólizas que se renueva. Está estructurada para que usted sea dueño y dirija la empresa —administrando la cuenta bancaria, realizando los pagos y tomando las decisiones clave— mientras el equipo con licencia de New Dawn implementa las operaciones diarias bajo su dirección, tal como lo exige la visa E-2.",
    seeHow: "Vea cómo funciona",
    talkFirst: { before: "¿Prefiere conversar primero? ", link: "Agende una llamada introductoria", after: "" },
  },

  glance: {
    eyebrow: "De un vistazo",
    title: "Una agencia de seguros.",
    soft: "Basada en ingresos recurrentes por comisiones.",
    lead: "La franquicia de Seguros de New Dawn opera como una agencia de seguros: vende y administra pólizas en nombre de aseguradoras establecidas y obtiene ingresos por comisiones sobre las pólizas que coloca y mantiene en vigor. Es una empresa en operación genuina, con sistemas documentados, personal con licencia, control de supervisión e informes listos para las renovaciones.",
    stats: [
      { value: "Desde $225,000", label: "Inversión en la franquicia" },
      {
        value: "En cada renovación",
        label: "Cada póliza vuelve a generar comisión en cada renovación, mientras el cliente siga asegurado",
      },
      { value: "Equipo con licencia", label: "Las actividades reguladas las realizan productores con licencia" },
    ],
    tiles: {
      recurring: {
        title: "Ingresos recurrentes, no ventas únicas",
        desc: "Cada póliza que coloca su agencia vuelve a generar comisión en cada renovación mientras el cliente siga asegurado: ingresos que se acumulan en lugar de reiniciarse desde cero cada año.",
      },
      systems: {
        title: "Sistemas documentados y supervisados",
        desc: "Productores con licencia, sistemas operativos documentados, supervisión conforme a la normativa y paneles de informes para el dueño dan a la empresa la estructura que respalda un negocio E-2 creíble.",
      },
      retention: {
        title: "Una cartera estable y de alta retención",
        desc: "La alta retención de clientes produce ingresos por comisiones predecibles y acumulativos año tras año: una cartera de pólizas que se renueva, en lugar de altibajos estacionales.",
      },
    },
  },

  contracts: {
    eyebrow: "Ingresos",
    title: "Dos niveles de contratos,",
    soft: "que trabajan en conjunto.",
    lead: "La vertical de Seguros genera ingresos mediante nombramientos con aseguradoras aguas arriba y pólizas de clientes aguas abajo: la combinación que convierte cada venta en ingresos renovables y acumulativos.",
    upstream: {
      tag: "Aguas arriba",
      title: "Nombramientos con aseguradoras",
      body: "New Dawn mantiene las relaciones de agencia y los nombramientos con aseguradoras que permiten a la franquicia representar y vender productos de seguros. Su franquicia vende bajo estos nombramientos establecidos, de modo que usted comienza con productos confiables y opciones competitivas, en lugar de construir desde cero las relaciones con las aseguradoras.",
    },
    downstream: {
      tag: "Aguas abajo",
      title: "Pólizas de clientes",
      body: "Cada póliza que coloca su agencia genera ingresos por comisiones —al emitirse y de nuevo en cada renovación— mientras el cliente siga asegurado.",
    },
    commissions: {
      "new-business": {
        title: "Comisión por nuevo negocio",
        desc: "Se obtiene cuando una póliza se emite por primera vez; por lo general, es un porcentaje de la prima del primer año.",
      },
      renewal: {
        title: "Comisión recurrente por renovación",
        desc: "Se obtiene cada vez que la póliza se renueva, mientras el cliente siga asegurado. Es el núcleo acumulativo del modelo.",
      },
      contingent: {
        title: "Comisiones contingentes / bonificaciones",
        desc: "Cuando corresponda, las aseguradoras pueden pagar comisiones adicionales según el volumen o el desempeño en retención.",
      },
    },
    book: {
      eyebrow: "La métrica de crecimiento",
      title: "La cartera de pólizas",
      body: "En seguros, el activo que genera valor es la «cartera de pólizas»: las pólizas en vigor y los clientes que las respaldan. Como las comisiones por renovación se repiten y la alta retención se acumula, la agencia construye una base de ingresos anuales predecibles que crece a medida que crece la cartera, en lugar de reiniciarse desde cero cada año. La tasa de retención es el principal impulsor del valor.",
      panelTitle: "Cartera de pólizas",
      panelRows: [
        ["Póliza 1", "En vigor"],
        ["Póliza 2", "Renovada"],
        ["Póliza 3", "En vigor"],
        ["Póliza 4", "Nuevo negocio"],
      ],
    },
    e2Note:
      "Los ingresos recurrentes por comisiones de una cartera de pólizas que se renueva demuestran que la empresa es real, activa y capaz de generar más que un sustento marginal, y producen un registro limpio y auditable de actividad comercial continua que respalda las renovaciones de la visa.",
  },

  operations: {
    eyebrow: "Quién hace qué",
    title: "Usted dirige el negocio.",
    soft: "El equipo con licencia de New Dawn implementa las operaciones diarias.",
    lead: "Usted es el dueño y director. New Dawn implementa las operaciones diarias bajo su dirección para que usted mantenga el control ejecutivo sin perderse en los detalles cotidianos. Usted fija el rumbo, revisa el desempeño, aprueba las decisiones clave, administra la cuenta bancaria y realiza los pagos, mientras el equipo con licencia implementa el trabajo diario regulado. Esta es la estructura de «ser dueño y dirigir» sobre la que se basa la visa E-2. New Dawn no es dueña de su negocio, ni lo controla ni lo dirige.",
    owner: {
      eyebrow: "Dueño",
      title: "Usted dirige",
      items: [
        "Fijar el rumbo y la estrategia",
        "Aprobar las decisiones clave y los gastos importantes",
        "Administrar la cuenta bancaria y realizar los pagos",
        "Dirigir la contratación",
        "Supervisar el desempeño a través de su panel de dueño",
      ],
    },
    newDawn: {
      eyebrow: "New Dawn",
      title: "Nuestro equipo con licencia gestiona, bajo su dirección",
      items: [
        "Cotizaciones y ventas",
        "Gestión de cuentas y atención al cliente",
        "Procesamiento de pólizas",
        "Relaciones con aseguradoras, cumplimiento de licencias e informes",
      ],
    },
    tiles: {
      teams: {
        title: "Equipos locales con licencia",
        desc: "La ejecución diaria —cotizaciones, ventas, gestión de cuentas, atención al cliente y procesamiento de pólizas— está a cargo de productores con licencia y personal de apoyo en su mercado.",
      },
      technology: {
        title: "Tecnología propia",
        desc: "Flujos de cotización y ventas, comunicación con clientes, servicio de pólizas, renovaciones, marketing y generación de prospectos que funcionan las 24 horas.",
      },
      dashboards: {
        title: "Paneles para el dueño",
        desc: "Visibilidad en tiempo real de las pólizas en vigor, el nuevo negocio, las renovaciones, la retención, los ingresos por comisiones y el personal: la información que usted usa para supervisar y decidir.",
      },
      "back-office": {
        title: "Supervisión conforme a la normativa y back-office",
        desc: "Relaciones coordinadas con aseguradoras, cumplimiento de licencias e informes, para que usted mantenga el control ejecutivo sin perderse en los detalles cotidianos.",
      },
    },
    licensing: {
      title: "Nos ocupamos de las licencias.",
      body: "La venta de seguros está regulada por cada estado y la realizan productores con licencia. New Dawn estructura cada agencia para que las actividades reguladas se lleven a cabo con las licencias de productor y de agencia correspondientes, de modo que usted pueda concentrarse en dirigir el negocio.",
    },
  },

  jobs: {
    eyebrow: "Empleos en EE. UU.",
    title: "Cómo el negocio crea empleos en EE. UU.",
    soft: "A medida que crece la cartera de pólizas, el equipo crece con ella.",
    lead: "Una franquicia de Seguros de New Dawn cuenta con el personal necesario para operar como un negocio real y regulado, lo que significa que emplea a personas en Estados Unidos. A medida que crece la cartera de pólizas, el equipo crece con ella. Una operación típica incluye puestos como:",
    tiles: {
      producers: {
        title: "Productores / agentes de seguros con licencia",
        desc: "Cotizan, venden y asesoran a los clientes: la primera línea regulada que genera ingresos.",
      },
      "account-managers": {
        title: "Gerentes de cuentas",
        desc: "Gestionan las relaciones con los clientes e impulsan las renovaciones que hacen crecer la cartera.",
      },
      service: {
        title: "Representantes de atención al cliente",
        desc: "Servicio de pólizas y apoyo diario a los clientes que mantiene alta la retención.",
      },
      admin: {
        title: "Personal administrativo y de procesamiento",
        desc: "Procesamiento de pólizas, documentación y el back-office diario.",
      },
    },
    e2Note:
      "Uno de los requisitos centrales de la E-2 es que el negocio no sea «marginal»: debe hacer más que proporcionar un sustento mínimo a la familia del inversionista. Una agencia de seguros que emplea a trabajadores en EE. UU. (incluidos productores con licencia) y genera ingresos recurrentes por comisiones responde directamente a este requisito, contribuye a la economía local y demuestra el impacto económico real de la empresa.",
  },

  why: {
    eyebrow: "Encaje con la E-2",
    title: "Por qué los seguros funcionan para los inversionistas E-2.",
    soft: "Un negocio real, en operación y dirigido por su dueño.",
    lead: {
      before: "Esta vertical se ajusta a lo que ",
      link: "el proceso de la visa E-2",
      after:
        " realmente exige: un negocio real, en operación y dirigido por su dueño, que sea sustancial y no marginal. Cuenta con el respaldo de profesionales internos de inmigración E-2, finanzas y derecho, y forma parte de New Dawn Franchising Group of Companies™.",
    },
    tiles: {
      "own-direct": {
        title: "Usted es dueño y dirige un negocio real en operación",
        desc: "La base de una petición E-2 sólida: una empresa genuina, activa y regulada bajo su dirección.",
      },
      recurring: {
        title: "Ingresos recurrentes, no ventas únicas",
        desc: "Comisiones por renovación que se acumulan a medida que su cartera crece y retiene clientes.",
      },
      retention: {
        title: "Ingresos estables y de alta retención",
        desc: "Una vez emitida, una póliza bien atendida se renueva año tras año.",
      },
      jobs: {
        title: "Crea empleos en EE. UU.",
        desc: "Incluidos productores con licencia: ayuda a demostrar que la empresa no es marginal y contribuye a la economía local.",
      },
      auditable: {
        title: "Registro de gestión auditable",
        desc: "Los paneles e informes para el dueño crean un registro claro de su supervisión activa, lo que respalda las renovaciones de la visa.",
      },
      direct: {
        title: "Usted dirige; los equipos con licencia ejecutan",
        desc: "Los equipos locales con licencia se encargan de la ejecución diaria regulada mientras usted fija la estrategia, aprueba las decisiones clave y supervisa el desempeño a través de su panel de dueño: control ejecutivo sin los detalles cotidianos.",
      },
      technology: {
        title: "Tecnología propia incluida",
        desc: "Diseñada para la supervisión del inversionista E-2, no un software genérico.",
      },
      control: {
        title: "Usted mantiene el control financiero",
        desc: "Usted controla las cuentas bancarias de la agencia, aprueba los gastos importantes y dirige la contratación y la estrategia: el rol sustantivo de «desarrollar y dirigir» que exige la visa E-2.",
      },
      capital: {
        title: "Estructurada para cumplir los requisitos de capital de la E-2",
        desc: "Inversión en la franquicia desde $225,000, con el respaldo de profesionales internos de inmigración E-2, finanzas y derecho.",
      },
    },
    compliance:
      "La compra de una franquicia no garantiza la aprobación de la E-2. La elegibilidad y la aprobación las determinan únicamente los oficiales consulares de EE. UU. y USCIS según cada petición individual. La vertical de Seguros está estructurada para respaldar —nunca para garantizar— un caso E-2 sólido.",
  },

  how: {
    eyebrow: "Cómo funciona",
    title: "De la inversión",
    soft: "a una cartera de pólizas en crecimiento.",
    steps: [
      {
        tag: "Invertir",
        title: "Invierta en su franquicia de seguros",
        desc: "Adquiera su franquicia de Seguros de New Dawn desde $225,000. La inversión estructurada está diseñada para cumplir los requisitos de capital de la visa E-2 y le brinda un negocio real y en operación.",
        panel: {
          title: "Qué cubre",
          rows: [
            ["Licencia de franquicia", "Cubierto"],
            ["Capacitación", "Cubierto"],
            ["Acceso a la plataforma tecnológica", "Cubierto"],
            ["Puesta en marcha operativa", "Cubierto"],
          ],
        },
      },
      {
        tag: "Solicitar",
        title: "Solicite su visa E-2",
        desc: "Nuestros abogados de inmigración asociados le acompañan durante la solicitud. Usted es dueño y dirige una agencia de seguros legítima en EE. UU., la base de su petición.",
        panel: {
          title: "Solicitud E-2",
          rows: [
            ["Su rol", "Dueño y director"],
            ["Orientación para la solicitud", "Abogados asociados"],
            ["Decisión", "Oficiales consulares y USCIS"],
          ],
        },
      },
      {
        tag: "Lanzar",
        title: "Los equipos locales inician las operaciones",
        desc: "Equipos operativos aprobados y con licencia se encargan de las cotizaciones, las ventas y el servicio de pólizas, mientras usted supervisa el desempeño a través de su panel de dueño.",
        panel: {
          title: "Día a día",
          rows: [
            ["Cotizaciones", "Equipo con licencia"],
            ["Ventas", "Equipo con licencia"],
            ["Servicio de pólizas", "Equipo con licencia"],
            ["Supervisión del desempeño", "Usted"],
          ],
        },
      },
      {
        tag: "Crecer",
        title: "Haga crecer su cartera de pólizas",
        desc: "A medida que crecen sus pólizas en vigor y sus ingresos por comisiones de renovación, usted amplía el equipo, genera patrimonio y mantiene el control ejecutivo.",
        panel: {
          title: "Panel del dueño",
          rows: [
            ["Pólizas en vigor", "En tiempo real"],
            ["Nuevo negocio", "En tiempo real"],
            ["Renovaciones", "En tiempo real"],
            ["Ingresos por comisiones", "En tiempo real"],
          ],
        },
      },
    ],
  },

  investment: {
    eyebrow: "Inversión",
    title: "Una inversión sustancial y en riesgo.",
    soft: "Estructurada para la E-2.",
    amountLabel: "Inversión en la franquicia desde",
    coversLabel: "Qué cubre",
    coversBody:
      "Su licencia de franquicia, la capacitación, el acceso a la plataforma tecnológica y la puesta en marcha operativa. Hay opciones de financiamiento disponibles a través de entidades crediticias afiliadas.",
    requirementLabel: "Requisito de la E-2",
    requirementBody:
      "La visa E-2 exige una inversión sustancial y en riesgo en un negocio de EE. UU. La vertical de Seguros está estructurada específicamente para cumplir este requisito. Los detalles completos se encuentran en el Documento de Divulgación de la Franquicia (FDD).",
  },

  fit: {
    eyebrow: "Encaje",
    title: "¿Es esta la vertical adecuada para usted?",
    soft: "Comparamos las tres durante el proceso de descubrimiento.",
    likely: {
      eyebrow: "Probablemente adecuada",
      title: "Los seguros suelen ser adecuados para inversionistas que…",
      items: [
        "Buscan un negocio de ingresos recurrentes, con ingresos estables y de alta retención",
        "Se sienten cómodos dirigiendo una operación de ventas y servicio con un equipo con licencia",
        "Valoran una categoría de negocio regulada y consolidada, con demanda duradera",
      ],
    },
    notSure: {
      eyebrow: "Una de las tres verticales de New Dawn",
      title: "¿Aún no está seguro?",
      body: "Durante el proceso de descubrimiento, comparamos Seguros con Administración de Propiedades y Telecomunicaciones según sus objetivos, el encaje con el mercado, sus preferencias de inversión y su estrategia E-2, y le explicamos cuál es la opción más adecuada.",
    },
  },

  faq: {
    eyebrow: "Preguntas frecuentes",
    title: "Seguros:",
    soft: "sus preguntas, respondidas.",
    items: [
      {
        q: "¿Qué vende realmente la franquicia de Seguros?",
        a: "La agencia vende y administra pólizas de seguros en nombre de aseguradoras establecidas, bajo los nombramientos de agencia de New Dawn. Los ramos de seguro específicos se detallan durante el proceso de descubrimiento y en el Documento de Divulgación de la Franquicia.",
      },
      {
        q: "¿De dónde provienen los ingresos recurrentes?",
        a: "Cada póliza genera una comisión cuando se emite y una comisión por renovación cada vez que se renueva. Como las pólizas bien atendidas tienen altas tasas de retención, la cartera genera ingresos anuales acumulativos a medida que crece.",
      },
      {
        q: "¿Tengo que ser agente de seguros con licencia?",
        a: "Los seguros son un negocio regulado que requiere licencia, y las actividades reguladas las realizan productores con licencia. Usted dirige el negocio y supervisa el desempeño; los miembros del equipo con licencia son quienes tienen la licencia de productor. New Dawn estructura cada agencia para que las operaciones se realicen de conformidad con los requisitos de licencia estatales aplicables.",
      },
      {
        q: "¿Tengo que manejar la operación diaria yo mismo?",
        a: "No. Usted es el dueño y director. El equipo local con licencia de New Dawn implementa las operaciones diarias bajo su dirección mientras usted mantiene el control como dueño, administra la cuenta bancaria, realiza los pagos y supervisa al equipo a través de su panel de dueño.",
      },
      {
        q: "¿Cómo respalda esto mi visa E-2?",
        a: "Es un negocio real y en operación que usted posee y dirige, que genera ingresos recurrentes y emplea a trabajadores en EE. UU.: características que respaldan una petición E-2 creíble y producen un registro auditable para las renovaciones. New Dawn no brinda asesoría legal ni migratoria y no garantiza ningún resultado de visa.",
      },
      {
        q: "¿Tengo que vivir en El Paso?",
        a: "No. New Dawn tiene su sede en El Paso, Texas, pero los dueños E-2 que reúnan los requisitos pueden vivir en otro lugar de Estados Unidos mientras mantienen la supervisión ejecutiva.",
      },
      {
        q: "¿Cuánto tengo que invertir?",
        a: "La inversión en la franquicia de Seguros comienza en $225,000. La visa E-2 no tiene un mínimo fijo, pero la inversión debe ser sustancial en relación con el costo total del negocio.",
      },
    ],
  },

  cta: {
    eyebrow: "Siguiente paso",
    title: "Dirija una agencia de seguros con ingresos recurrentes en EE. UU.",
    soft: "Comience con el FDD y una llamada introductoria.",
    lead: "Solicite el FDD y agende una llamada introductoria para ver si la vertical de Seguros se ajusta a sus objetivos E-2.",
    call: (phone: string) => `Llamar al ${phone}`,
  },

  disclaimer: {
    heading: "Aviso importante",
    body: "Esta página tiene fines exclusivamente informativos y no constituye una oferta de venta ni la solicitud de una oferta de compra de una franquicia. Las franquicias se ofrecen únicamente mediante un Documento de Divulgación de la Franquicia, de conformidad con la Regla de Franquicias de la FTC y la legislación estatal aplicable, y solo en los estados donde New Dawn Franchising esté registrada, exenta o autorizada de otro modo. New Dawn Franchising no brinda asesoría legal, migratoria ni de seguros, y no garantiza la aprobación de ninguna visa E-2 ni ningún resultado financiero. Los productos de seguros se ofrecen únicamente a través de entidades y productores con la licencia correspondiente. Los posibles inversionistas deben consultar a asesores legales, migratorios y financieros independientes.",
  },
};

export default es;
