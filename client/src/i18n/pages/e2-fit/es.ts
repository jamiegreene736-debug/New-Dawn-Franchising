import type { E2FitCopy } from ".";

const es: E2FitCopy = {
  hero: {
    eyebrow: "La visa E-2",
    title: "¿Por qué la E-2?",
    titleSoft: "Un camino práctico para ser dueño de un negocio en EE. UU.",
    subtitle:
      "Así se compara la visa de inversionista por tratado E-2 con otras visas de EE. UU., y por eso se adapta a los inversionistas en franquicias.",
    process: "Ver el proceso E-2",
    fdd: "Solicitar el FDD",
    cards: {
      control: {
        title: "Control del propietario",
        body: "Usted conserva la supervisión del negocio y el control financiero, mientras un representante territorial aprobado ejecuta las operaciones.",
      },
      roles: {
        title: "Funciones operativas claras",
        body: "Las responsabilidades estructuradas ayudan a evitar confusiones: los propietarios se encargan de la supervisión; el representante territorial, de la ejecución.",
      },
      portfolio: {
        title: "Operaciones de cartera",
        body: "La franquicia se centra en contratos de administración de alquileres a largo plazo de viviendas unifamiliares en Texas.",
      },
    },
  },
  comparison: {
    eyebrow: "Comparación de visas",
    title: "Cómo se compara la E-2.",
    titleSoft: "Seis visas comunes, una al lado de la otra.",
    lead:
      "Una comparación directa de las visas de inversión y de trabajo más comunes de EE. UU. Esta información es solo orientativa: consulte a un abogado de inmigración sobre su situación concreta.",
    columns: {
      visa: "Tipo de visa",
      investment: "Inversión",
      processing: "Tramitación",
      duration: "Duración",
      pathToGreen: "Vía a la green card",
      spouseWork: "Trabajo del cónyuge",
      ownerControl: "Control del propietario",
    },
    rows: {
      e2: {
        visa: "E-2 Inversionista por Tratado",
        investment: "$100K–$300K+",
        processing: "2–4 meses",
        duration: "2–5 años (renovable)",
        pathToGreen: "Sin vía directa",
        spouseWork: "Sí",
        ownerControl: "Control total",
      },
      eb5: {
        visa: "EB-5 Inversionista Inmigrante",
        investment: "$800K–$1.05M",
        processing: "18–36+ meses",
        duration: "Permanente (green card)",
        pathToGreen: "Vía directa",
        spouseWork: "Sí",
        ownerControl: "Variable (a menudo pasivo)",
      },
      l1: {
        visa: "L-1 Traslado Intraempresarial",
        investment: "Requiere una empresa existente",
        processing: "2–6 meses",
        duration: "1–7 años",
        pathToGreen: "Posible mediante EB-1C",
        spouseWork: "Sí (EAD L-2)",
        ownerControl: "Requiere una empresa previa",
      },
      h1b: {
        visa: "H-1B Ocupación Especializada",
        investment: "Ninguna (patrocinada por el empleador)",
        processing: "3–6 meses + sorteo",
        duration: "3 años (máx. 6)",
        pathToGreen: "Posible mediante el empleador",
        spouseWork: "Limitado",
        ownerControl: "Ninguno (rol de empleado)",
      },
      o1: {
        visa: "O-1 Habilidad Extraordinaria",
        investment: "Ninguna",
        processing: "1–3 meses",
        duration: "3 años (renovable)",
        pathToGreen: "Posible mediante EB-1A",
        spouseWork: "No",
        ownerControl: "Autopetición posible",
      },
      e1: {
        visa: "E-1 Comerciante por Tratado",
        investment: "Requiere comercio activo",
        processing: "2–4 meses",
        duration: "2–5 años (renovable)",
        pathToGreen: "Sin vía directa",
        spouseWork: "Sí",
        ownerControl: "Control total",
      },
    },
    scrollHint: "Desplácese horizontalmente para ver todas las columnas.",
  },
  why: {
    eyebrow: "La ventaja de la E-2",
    title: "Cinco razones por las que destaca la E-2.",
    titleSoft: "Capital, control, rapidez, renovación y familia.",
    items: {
      capital: {
        title: "Un umbral de capital menor que el de la EB-5",
        desc: "Las inversiones E-2 suelen comenzar en torno a $100K–$300K, frente a los $800K–$1M+ que exige la EB-5. Esto hace que ser dueño de un negocio sea accesible sin comprometer la mayor parte de su patrimonio.",
      },
      control: {
        title: "Usted es propietario y controla el negocio",
        desc: "A diferencia de las visas H-1B o L-1, con las que usted trabaja para otra persona, la E-2 le permite ser el dueño del negocio. Usted dirige las operaciones, administra las finanzas y toma las decisiones estratégicas.",
      },
      speed: {
        title: "Tramitación rápida, sin sorteo",
        desc: "Las solicitudes E-2 suelen tramitarse en 2–4 meses, sin cupo anual ni sistema de sorteo, a diferencia de la H-1B, que tiene un proceso de selección aleatoria y plazas limitadas.",
      },
      renewable: {
        title: "Renovable indefinidamente",
        desc: "Mientras su negocio esté activo y cumpla los requisitos de la E-2, la visa puede renovarse indefinidamente por períodos de 2–5 años, lo que le da estabilidad a largo plazo sin una fecha de término fija.",
      },
      spouse: {
        title: "Su cónyuge puede trabajar en EE. UU.",
        desc: "Los cónyuges dependientes de titulares de la E-2 reciben autorización de trabajo automática, lo que permite a su familia desarrollar carreras e ingresos en EE. UU. desde el primer día, una ventaja que no ofrecen muchos otros tipos de visa.",
      },
    },
  },
  timeline: {
    eyebrow: "Su recorrido",
    title: "El calendario de la solicitud E-2.",
    titleSoft: "Cinco fases, en orden.",
    lead: "Esto es lo que puede esperar en cada etapa, desde su primera llamada. Seleccione una fase para ver los detalles.",
    steps: {
      discovery: {
        title: "Descubrimiento y consulta",
        duration: "1–2 semanas",
        details: [
          "Agende una llamada con nuestro equipo para hablar sobre la oportunidad de franquicia",
          "Revise el Documento de Divulgación de la Franquicia (FDD), incluidas las proyecciones financieras del Item 19",
          "Evalúe los territorios y haga preguntas sobre el modelo operativo",
          "Determine si la franquicia es adecuada para sus objetivos",
        ],
      },
      agreement: {
        title: "Contrato de franquicia e inversión",
        duration: "2–4 semanas",
        details: [
          "Firme el contrato de franquicia y complete su inversión",
          "Constitución de la entidad comercial y apertura de la cuenta bancaria",
          "Contrate a Joorney o a la firma de inmigración que elija para preparar el plan de negocios",
          "Comienza la incorporación: asignación del territorio y selección del gerente",
        ],
      },
      bizplan: {
        title: "Plan de negocios y preparación de la visa",
        duration: "4–6 semanas",
        details: [
          "Plan de negocios E-2 completo, elaborado con su abogado de inmigración",
          "Reúna los documentos de respaldo: información financiera, credenciales y prueba de la inversión",
          "Se le entregan el manual de operaciones de la franquicia y los materiales de capacitación",
          "El abogado prepara y revisa el expediente completo de la solicitud de visa",
        ],
      },
      filing: {
        title: "Presentación y tramitación de la visa E-2",
        duration: "2–4 meses",
        details: [
          "Solicitud de visa presentada en el consulado de EE. UU. o mediante cambio de estatus (si está en EE. UU.)",
          "Se programa la entrevista consular (si presenta la solicitud desde el extranjero)",
          "El tiempo de tramitación varía según el consulado: normalmente de 2 a 4 meses",
          "Es posible que haya tramitación prioritaria (premium processing) para quienes solicitan un cambio de estatus",
        ],
      },
      approval: {
        title: "Aprobación de la visa y lanzamiento",
        duration: "Inmediato",
        details: [
          "Visa E-2 aprobada: usted está autorizado a ingresar o permanecer en EE. UU.",
          "Su gerente aprobado para el territorio inicia o continúa las operaciones diarias",
          "Se activa la garantía de reemplazo de contratos de 90 días para proteger su cartera",
          "Supervise su negocio a distancia mientras su franquicia opera en El Paso, Texas",
        ],
      },
    },
    previous: "Paso anterior",
    next: "Paso siguiente",
    contact: "Contactar a nuestro equipo",
    note:
      "Plazo total estimado: de 4 a 7 meses desde la consulta inicial hasta la aprobación de la visa. Los plazos varían según el consulado y las circunstancias individuales. Esta información es solo orientativa; no constituye asesoría legal ni migratoria.",
  },
  advantages: {
    eyebrow: "Ventajas de New Dawn",
    title: "Lo que aporta New Dawn.",
    titleSoft: "Tres ventajas más allá de la visa.",
    remote: {
      title: "Supervise su negocio a distancia",
      body: "Su franquicia opera en Texas. No es necesario que se mude a su territorio: puede supervisar el negocio a distancia. Revise con su abogado dónde planea ubicarse y sus responsabilidades bajo la E-2.",
    },
    guarantee: {
      title: "Garantía de reemplazo de contratos de 90 días",
      body: "El mayor riesgo de perder contratos se da al principio, cuando usted adquiere la franquicia. Reemplazamos sin costo cualquier contrato perdido, por cualquier motivo, por uno nuevo durante los primeros 90 días. Si su visa E-2 es denegada, le reembolsamos su dinero.",
    },
    eb5: {
      title: "De la E-2 a la EB-5",
      body: "Su franquicia E-2 puede ser un paso hacia la residencia permanente. A medida que su negocio crezca y alcance los umbrales de la EB-5, podrá hacer la transición a una green card, a menudo en un plazo más corto que si empezara desde cero.",
    },
  },
  fit: {
    eyebrow: "Evaluación de compatibilidad",
    title: "¿Es adecuado para usted?",
    titleSoft: "Si no lo es, se lo diremos con franqueza.",
    goodTitle: "Puede encajar si usted…",
    good: {
      g1: "Quiere control operativo sin trabajo diario",
      g2: "Prefiere un negocio de servicios con sistemas claros",
      g3: "Valora la transparencia, los informes y la supervisión",
      g4: "Quiere un modelo centrado en el mercado de Texas",
    },
    notTitle: "Puede no encajar si usted…",
    not: {
      n1: "Busca una inversión pasiva sin ninguna supervisión",
      n2: "Prefiere solo alquileres de corta duración o multifamiliares",
      n3: "Busca representación legal o para su visa",
      n4: "Quiere un modelo totalmente remoto, sin presencia en EE. UU.",
    },
  },
  cta: {
    title: "¿Quiere ver las cifras?",
    titleSoft: "Empiece por el FDD.",
    lead: "Solicite nuestro FDD para revisar el Item 19 —proyecciones financieras detalladas de los ingresos y gastos previstos— y agende una llamada con nuestro equipo.",
    franchise: "Ver la franquicia E-2",
    fdd: "Solicitar el FDD",
  },
};

export default es;
