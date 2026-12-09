import type { ContactCopy } from ".";
import countryNames from "./countries/es";

const es: ContactCopy = {
  eyebrow: "Contacto",
  title: "Solicite información.",
  titleSoft: "Solo necesitamos algunos datos para empezar.",
  subtitle: "Compártanos algunos datos y le enviaremos nuestra presentación general y los próximos pasos.",
  alsoSpanish: "También hablamos español.",

  success: {
    title: "Confirmado: hemos recibido su solicitud",
    body: (firstName: string) =>
      `Gracias, ${firstName}. Un miembro de nuestro equipo se pondrá en contacto con usted en breve.`,
  },

  form: {
    visitorTypeLabel: "Soy… *",
    selectOne: "Seleccione una opción…",
    fullNameLabel: "Nombre completo *",
    fullNamePlaceholder: "Su nombre",
    emailLabel: "Correo electrónico *",
    phoneLabel: "Teléfono (opcional)",
    countryLabel: "País de residencia",
    selectCountry: "Seleccione un país…",
    timelineLabel: "Plazo de inversión",
    timelinePlaceholder: "p. ej., 3–6 meses",
    capitalLabel: "Rango de inversión",
    capitalPlaceholder: "p. ej., $225k–$350k",
    messageLabel: "Notas (opcional)",
    messageLabelAttorney: "¿Cómo podemos ayudar a su cliente?",
    messagePlaceholder: "¿Qué busca en una franquicia?",
    messagePlaceholderAttorney: "Cuéntenos la situación de su cliente o cómo prefiere colaborar…",
    submit: "Enviar solicitud",
    submitting: "Enviando…",
    note: "Al enviar este formulario, usted solicita información sobre la franquicia. Esto no constituye asesoría legal ni migratoria.",
  },

  visitorTypes: {
    investor: "Soy inversionista y estoy explorando la visa E-2",
    attorney: "Soy abogado de inmigración",
    broker: "Soy corredor o asesor y refiero clientes",
    other: "Otro",
  },

  countryNames,

  toasts: {
    missingTitle: "Faltan datos",
    missingDescription: "Por favor, indique su nombre y su correo electrónico.",
    successTitle: "Solicitud recibida",
    successDescription: "Nos pondremos en contacto con usted en breve con nuestra presentación general.",
    errorTitle: "No se pudo enviar",
    errorFallback: "Algo salió mal",
    errorDescription: "Inténtelo de nuevo o escríbanos directamente por correo electrónico.",
  },

  nextTitle: "Qué sucede después",
  nextStepsAttorney: [
    "Le enviamos nuestra presentación de alianzas para abogados",
    "Confirmamos el país y el plazo de su cliente",
    "Agendamos una breve llamada introductoria",
    "Le proporcionamos el Documento de Divulgación de la Franquicia (FDD) y los materiales necesarios",
  ],
  nextStepsInvestor: [
    "Le enviamos la presentación general y el modelo operativo",
    "Confirmamos su plazo y el territorio de su interés",
    "Agendamos una breve llamada introductoria",
    "Le indicamos los próximos pasos y los materiales necesarios",
  ],

  call: { title: "Llámenos", before: "Puede llamarnos al ", after: "" },
  email: { title: "¿Prefiere el correo electrónico?", before: "Escríbanos a ", after: "" },
  office: { title: "Visite nuestra oficina" },
};

export default es;
