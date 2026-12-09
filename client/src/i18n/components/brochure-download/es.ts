import type { BrochureDownloadCopy } from ".";

const es: BrochureDownloadCopy = {
  kinds: {
    investor: {
      title: "Descargar el folleto para inversionistas",
      description:
        "Un resumen rápido de la oportunidad de franquicia E-2 de New Dawn. El folleto es un resumen, no una oferta — las franquicias se ofrecen únicamente mediante el Documento de Divulgación de la Franquicia (FDD).",
    },
    partner: {
      title: "Descargar el resumen para socios",
      description:
        "Una descripción general del programa de socios referidores de New Dawn para corredores, abogados y asesores que presentan a inversionistas E-2 calificados.",
    },
  },

  nameLabel: "Nombre (opcional)",
  namePlaceholder: "Su nombre",
  emailLabel: "Correo electrónico *",
  emailPlaceholder: "nombre@ejemplo.com",
  emailInvalid: "Ingrese un correo electrónico válido.",
  countryLabel: "País (opcional)",
  countryPlaceholder: "Seleccione su país…",
  countries: {
    Mexico: "México",
    Canada: "Canadá",
    Colombia: "Colombia",
    Argentina: "Argentina",
    Brazil: "Brasil",
    Chile: "Chile",
    Peru: "Perú",
    Venezuela: "Venezuela",
    Spain: "España",
    Germany: "Alemania",
    France: "Francia",
    "United Kingdom": "Reino Unido",
    Italy: "Italia",
    Portugal: "Portugal",
    Netherlands: "Países Bajos",
    Belgium: "Bélgica",
    Turkey: "Turquía",
    "South Korea": "Corea del Sur",
    Japan: "Japón",
    China: "China",
    India: "India",
    Pakistan: "Pakistán",
    Australia: "Australia",
    "New Zealand": "Nueva Zelanda",
    "South Africa": "Sudáfrica",
    Nigeria: "Nigeria",
    Kenya: "Kenia",
    UAE: "Emiratos Árabes Unidos",
    "Saudi Arabia": "Arabia Saudita",
    Israel: "Israel",
    Other: "Otro",
  },
  companyLabel: "Empresa / correduría (opcional)",
  companyPlaceholder: "Su firma",
  languageLabel: "Idioma",
  languageGroupLabel: "Idioma del folleto",
  submit: "Obtener el folleto",
  submitting: "Preparando…",
  viewInBrowser: "¿Prefiere no compartir sus datos? Vea el folleto en su navegador",

  ready: "Su folleto está listo",
  openBrochure: {
    en: "Abrir el folleto en inglés",
    es: "Abrir el folleto en español",
    "zh-TW": "Abrir el folleto en chino tradicional",
  },
  fddNext: "El folleto es un resumen. La oferta completa y la información financiera se encuentran en el FDD (Ítem 19).",
  requestFdd: "Solicitar el FDD",

  errorTitle: "No se pudo enviar",
  errorFallback: "Algo salió mal",
  errorRetry: "Inténtelo de nuevo o use el enlace de abajo para ver el folleto en su navegador.",
};

export default es;
