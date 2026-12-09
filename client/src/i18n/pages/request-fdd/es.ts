import type { RequestFddCopy } from ".";
import countryNames from "../contact/countries/es";

const es: RequestFddCopy = {
  partnerBanner: {
    before: "¿Está evaluando opciones para un cliente? ",
    link: "Comience con la guía de revisión profesional",
    after: ".",
  },

  eyebrow: "Documento de Divulgación de la Franquicia",
  title: "Solicite el Documento de Divulgación de la Franquicia.",
  titleSoft: "Revíselo con sus propios asesores.",
  subtitle: "Revise el FDD completo, incluida nuestra Representación del Desempeño Financiero del Ítem 19.",

  success: {
    title: "Gracias: le enviaremos su FDD y nos pondremos en contacto con usted en breve.",
    body: "Mientras tanto, descargue nuestro folleto para inversionistas y obtenga un panorama rápido de la oportunidad.",
    brochureLabel: "Descargar el folleto para inversionistas",
  },

  form: {
    fullNameLabel: "Nombre completo *",
    fullNamePlaceholder: "Su nombre",
    emailLabel: "Correo electrónico *",
    phoneLabel: "Teléfono (opcional)",
    countryLabel: "País de ciudadanía *",
    selectCountry: "Seleccione un país…",
    submit: "Solicitar el FDD",
    submitting: "Enviando…",
    note: "Al enviar este formulario, usted solicita información sobre la franquicia; no constituye asesoría legal ni migratoria.",
  },

  countryNames,

  errors: {
    fullName: "Ingrese su nombre completo.",
    emailRequired: "Ingrese su correo electrónico.",
    emailInvalid: "Ingrese un correo electrónico válido.",
    country: "Seleccione su país de ciudadanía.",
  },

  toasts: {
    checkTitle: "Revise el formulario",
    checkDescription: "Algunos campos requieren su atención.",
    errorTitle: "No se pudo enviar",
    errorFallback: "Algo salió mal",
    errorDescription: "Inténtelo de nuevo o escríbanos directamente por correo electrónico.",
  },

  intro: {
    title: "¿Qué es el FDD?",
    body: "El Documento de Divulgación de la Franquicia (FDD) es la divulgación formal que un franquiciante entrega conforme a la Regla de Franquicias de la FTC. Abarca la inversión, las tarifas, las obligaciones, la relación entre usted y New Dawn Franchising, y nuestra Representación del Desempeño Financiero del Ítem 19: la información detallada que necesita para evaluar la oportunidad con sus propios asesores.",
  },

  nextTitle: "Qué sucede después",
  nextSteps: [
    "Le enviamos el FDD junto con una presentación general de la franquicia",
    "Confirmamos su país con tratado y su plazo de inversión",
    "Agendamos una breve llamada introductoria para responder sus preguntas",
  ],

  call: { title: "¿Prefiere llamar?", before: "Comuníquese con nosotros al ", after: "" },
  office: { title: "Nuestra oficina" },

  disclaimer: {
    title: "Aviso importante",
    body: "Esta página tiene fines exclusivamente informativos y no constituye una oferta de venta ni la solicitud de una oferta de compra de una franquicia. Las franquicias se ofrecen únicamente mediante un Documento de Divulgación de la Franquicia, en cumplimiento de la Regla de Franquicias de la FTC y de la legislación estatal aplicable, y solo en los estados donde New Dawn Franchising esté registrada, exenta o autorizada de otro modo. New Dawn Franchising no presta asesoría legal ni migratoria y no garantiza la aprobación de ninguna visa E-2 ni ningún resultado financiero. Los posibles inversionistas deben consultar a asesores legales, migratorios y financieros independientes.",
  },
};

export default es;
