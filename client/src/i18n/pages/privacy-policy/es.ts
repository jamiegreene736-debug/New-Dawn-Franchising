import type { PrivacyPolicyCopy } from ".";

const es: PrivacyPolicyCopy = {
  translationNotice:
    "Esta traducción se ofrece únicamente para su comodidad. Si existe alguna diferencia entre esta versión y la versión en inglés, prevalecerá la versión en inglés. ",
  readInEnglish: "Leer la versión en inglés",
  title: "Política de Privacidad",
  effectiveDate: (date: string) => `Fecha de entrada en vigor: ${date}`,
  intro: {
    before:
      "New Dawn Franchising LLC («New Dawn Franchising», «nosotros» o «nuestro») se compromete a proteger la privacidad de los visitantes de nuestro sitio web ",
    after:
      " y de las personas que se comunican con nosotros en relación con nuestra oportunidad de franquicia. Esta Política de Privacidad explica qué información recopilamos, cómo la utilizamos y cuáles son sus derechos con respecto a dicha información.",
    consent: "Al utilizar nuestro sitio web o enviarnos cualquier información, usted acepta los términos de esta Política de Privacidad.",
  },
  collect: {
    heading: "1. Información que recopilamos",
    lead: "Podemos recopilar las siguientes categorías de información personal:",
    items: [
      {
        term: "Información de contacto",
        text: " — nombre, dirección de correo electrónico, número de teléfono y país de residencia que se envían a través de nuestros formularios de contacto o de consulta.",
      },
      {
        term: "Información sobre la inversión",
        text: " — rango estimado de capital y plazo de inversión que se proporcionan voluntariamente a través de nuestros formularios de consulta o nuestro cuestionario.",
      },
      {
        term: "Comunicaciones",
        text: " — mensajes, preguntas y correspondencia que usted nos envía por correo electrónico, formulario o teléfono.",
      },
      {
        term: "Datos de uso",
        text: " — páginas visitadas, tiempo en el sitio, tipo de navegador, tipo de dispositivo y URL de referencia, recopilados automáticamente mediante herramientas de análisis (como Google Analytics).",
      },
      {
        term: "Cookies",
        text: " — cookies de sesión utilizadas para mantener de forma segura la sesión iniciada de los usuarios autorizados de los portales. No utilizamos cookies de seguimiento con fines publicitarios.",
      },
    ],
  },
  use: {
    heading: "2. Cómo utilizamos su información",
    lead: "Utilizamos la información que recopilamos para:",
    items: [
      "Responder a consultas sobre la franquicia y proporcionarle información sobre la oportunidad de New Dawn Franchising.",
      "Determinar si nuestro modelo de franquicia podría ajustarse a sus objetivos de inversión para la visa E-2.",
      "Enviar comunicaciones de seguimiento, novedades y contenido educativo relacionados con nuestra oferta de franquicia (puede darse de baja en cualquier momento).",
      "Mejorar y mantener nuestro sitio web y nuestros servicios.",
      "Cumplir con las obligaciones legales aplicables.",
    ],
    noSale:
      "No vendemos, alquilamos ni compartimos su información personal con terceros no afiliados para los propios fines de marketing de estos.",
  },
  partners: {
    heading: "3. Brókers y socios que refieren",
    body: "Si usted nos fue referido por un abogado de inmigración con licencia, un bróker de negocios o un socio referente registrado en nuestro Portal de Socios Referentes, ese socio puede tener acceso limitado al estado de su consulta únicamente para fines de seguimiento de referidos. No compartimos su perfil completo ni datos sensibles con los socios referentes sin su consentimiento.",
  },
  retention: {
    heading: "4. Conservación de datos",
    body: "Conservamos su información personal durante el tiempo necesario para cumplir los fines descritos en esta política, mantener los registros exigidos por la ley o según lo requieran de otro modo nuestras necesidades operativas. Si desea que eliminemos su información, contáctenos en la dirección que figura a continuación y le responderemos en un plazo de 30 días.",
  },
  thirdParty: {
    heading: "5. Servicios de terceros",
    lead: "Nuestro sitio web utiliza los siguientes servicios de terceros, que pueden tratar datos en nuestro nombre:",
    analytics: {
      term: "Google Analytics",
      before: " — análisis del tráfico del sitio web. Consulte la política de privacidad de Google en ",
      after: ".",
    },
    items: [
      {
        term: "OpenAI",
        text: " — se utiliza para generar contenido del blog. Ningún dato personal enviado a través de nuestros formularios se envía a OpenAI.",
      },
      {
        term: "Proveedores de envío de correo electrónico",
        text: " — se utilizan para enviar respuestas a consultas y correos electrónicos informativos.",
      },
    ],
    confidentiality:
      "Estos proveedores están obligados por contrato a mantener la confidencialidad de su información y no pueden utilizarla para ningún fin que no sea prestarnos servicios.",
  },
  international: {
    heading: "6. Usuarios internacionales",
    paragraphs: [
      "New Dawn Franchising atiende a inversionistas de todo el mundo. Si usted se encuentra fuera de Estados Unidos, tenga en cuenta que toda la información que proporcione se transferirá a Estados Unidos y se tratará allí. Al enviar su información, usted da su consentimiento para dicha transferencia.",
      "Si usted reside en el Espacio Económico Europeo (EEE), el Reino Unido u otra jurisdicción con derechos específicos de protección de datos, es posible que tenga derechos adicionales conforme a la ley aplicable, incluido el derecho a acceder a sus datos personales, corregirlos o eliminarlos. Contáctenos para ejercer estos derechos.",
    ],
  },
  security: {
    heading: "7. Seguridad de los datos",
    body: "Aplicamos medidas de seguridad comercialmente razonables para proteger la información personal que nos proporciona contra el acceso, la divulgación, la alteración o la destrucción no autorizados. Sin embargo, ningún método de transmisión por Internet ni de almacenamiento electrónico es 100 % seguro, y no podemos garantizar una seguridad absoluta.",
  },
  rights: {
    heading: "8. Sus derechos y opciones",
    items: [
      {
        term: "Darse de baja de las comunicaciones por correo electrónico",
        text: " — Haga clic en «Cancelar suscripción» (Unsubscribe) en cualquier correo electrónico que le enviemos, o contáctenos directamente.",
      },
      {
        term: "Acceder a su información o corregirla",
        text: " — Contáctenos en la dirección que figura a continuación para solicitar acceso a la información personal que tenemos sobre usted o su corrección.",
      },
      {
        term: "Solicitar la eliminación",
        text: " — Puede solicitar que eliminemos su información personal. Atenderemos su solicitud, salvo que la ley nos obligue a conservarla o que debamos conservarla para fines comerciales legítimos.",
      },
    ],
  },
  children: {
    heading: "9. Privacidad de los menores",
    body: "Nuestro sitio web y nuestros servicios no están dirigidos a menores de 18 años. No recopilamos a sabiendas información personal de menores. Si cree que hemos recopilado involuntariamente información de un menor, contáctenos de inmediato.",
  },
  changes: {
    heading: "10. Cambios en esta política",
    body: "Podemos actualizar esta Política de Privacidad periódicamente. Cuando lo hagamos, actualizaremos la fecha de entrada en vigor que figura al principio de esta página. El uso continuado de nuestro sitio web después de cualquier cambio constituye su aceptación de la política revisada. Le recomendamos revisar esta página periódicamente.",
  },
  contact: {
    heading: "11. Contáctenos",
    body: "Si tiene alguna pregunta sobre esta Política de Privacidad o sobre cómo tratamos su información, contáctenos:",
  },
};

export default es;
