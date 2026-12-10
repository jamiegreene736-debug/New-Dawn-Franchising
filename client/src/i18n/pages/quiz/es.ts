import type { QuizCopy } from ".";

const es: QuizCopy = {
  eyebrow: "Cuestionario de preparación",
  title: "Cuestionario de preparación para la franquicia.",
  titleSoft: "Descubra en qué punto se encuentra.",
  lead: (count: number) =>
    `Responda ${count} preguntas para ver qué tan bien se ajusta al modelo de franquicia de New Dawn.`,

  results: "Resultados",
  questionOf: (n: number, total: number) => `Pregunta ${n} de ${total}`,
  progressLabel: "Progreso del cuestionario",

  questions: {
    investment: {
      question: "¿Cuánto capital está dispuesto a invertir en un negocio en EE. UU.?",
      subtitle: "Esto nos ayuda a entender qué nivel de franquicia se adapta a su situación.",
      answers: ["Menos de $100,000", "$100,000 – $200,000", "$200,000 – $400,000", "Más de $400,000"],
    },
    timeline: {
      question: "¿Cuándo desea poner en marcha su negocio en EE. UU.?",
      subtitle: "",
      answers: ["En los próximos 3 meses", "De 3 a 6 meses", "De 6 a 12 meses", "En más de 12 meses"],
    },
    visa: {
      question: "¿Cuál es su situación migratoria actual en EE. UU.?",
      subtitle: "Seleccione la opción que mejor describa su situación.",
      answers: [
        "Necesito una visa E-2 para ingresar o permanecer en EE. UU.",
        "Tengo otra visa y quiero cambiarme a la E-2",
        "Tengo ciudadanía estadounidense o residencia permanente",
        "Aún no lo sé",
      ],
    },
    involvement: {
      question: "¿Qué grado de participación desea tener en las operaciones diarias?",
      subtitle: "",
      answers: [
        "Bajo mi dirección: quiero que un equipo experto se encargue de la ejecución",
        "Solo supervisión: revisaré informes y tomaré las decisiones clave",
        "Participación parcial: ayudaría con algunas tareas",
        "Participación total: quiero hacerlo todo personalmente",
      ],
    },
    experience: {
      question: "¿Tiene experiencia en administración de propiedades o bienes raíces?",
      subtitle: "",
      answers: [
        "Sí, experiencia significativa",
        "Algo de experiencia o en un sector relacionado",
        "No, pero tengo muchas ganas de aprender",
        "No, y prefiero no aprender: quiero que se encarguen por mí",
      ],
    },
    location: {
      question: "¿Consideraría un territorio de franquicia en Texas?",
      subtitle: "",
      answers: [
        "Sí, Texas es mi primera opción",
        "Sí, Texas me parece bien",
        "Lo consideraría, pero prefiero otros estados",
        "No, solo me interesan otros estados",
      ],
    },
    goal: {
      question: "¿Cuál es su objetivo principal con esta inversión?",
      subtitle: "",
      answers: [
        "Crear un negocio que califique para una visa E-2",
        "Generar ingresos estables mediante la administración de propiedades",
        "Diversificar mis inversiones en el mercado estadounidense",
        "Todavía estoy explorando opciones",
      ],
    },
  },

  tiers: {
    strong: {
      title: "Muy buena compatibilidad",
      subtitle: "Según sus respuestas, su perfil parece muy adecuado para el modelo de franquicia de New Dawn.",
      details: [
        "Su rango de inversión y su plazo se ajustan bien a los requisitos de nuestra franquicia.",
        "Su preferencia por dirigir el negocio con una ejecución profesional coincide con nuestro modelo de representante territorial.",
        "Texas es un gran mercado para la administración de alquileres a largo plazo, y usted está dispuesto a considerarlo.",
        "Le recomendamos solicitar la presentación general y agendar una llamada introductoria.",
      ],
    },
    good: {
      title: "Posible compatibilidad",
      subtitle:
        "Usted comparte varias cualidades con nuestros inversionistas ideales. Algunos aspectos pueden requerir más conversación.",
      details: [
        "Algunas de sus preferencias o circunstancias podrían necesitar ajustarse a nuestro modelo.",
        "Una conversación con nuestro equipo puede ayudar a aclarar si este es el camino adecuado.",
        "Con gusto le explicaremos el modelo operativo y responderemos sus preguntas.",
        "Solicite la presentación general para conocer mejor cómo funciona la franquicia.",
      ],
    },
    early: {
      title: "Etapa inicial",
      subtitle:
        "Parece que podría estar en las primeras etapas de explorar opciones de franquicia. Eso está perfectamente bien.",
      details: [
        "Nuestra franquicia requiere un compromiso de capital significativo y apertura al mercado de Texas.",
        "El modelo está diseñado para inversionistas que desean dirigir un negocio operado profesionalmente.",
        "Si sus circunstancias cambian, nos encantaría saber de usted.",
        "Mientras tanto, explore nuestra página «¿Por qué E-2?» para conocer más sobre la visa y el modelo.",
      ],
    },
  },

  retake: "Volver a hacer el cuestionario",
  cta: "Solicitar la presentación general",
  back: "Atrás",
  next: "Siguiente",
  seeResults: "Ver resultados",
  disclaimer:
    "Este cuestionario es una guía general sobre la compatibilidad con el modelo de franquicia. No constituye asesoría legal ni migratoria.",
};

export default es;
