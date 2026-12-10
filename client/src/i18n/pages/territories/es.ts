import type { TerritoriesCopy } from ".";

const es: TerritoriesCopy = {
  hero: {
    eyebrow: "Territorios",
    title: "Dónde opera.",
    titleSoft: "Cada sector tiene su propio alcance.",
    subtitle:
      "Administración de Propiedades es un negocio local y presencial que opera en territorios definidos, actualmente en El Paso, Texas. Telecomunicaciones y Seguros son negocios de ingresos recurrentes que no están ligados a una sola ciudad. Atienden a clientes en todo Estados Unidos.",
    call: "Agendar una llamada introductoria",
    requestFdd: "Solicitar el FDD",
  },
  models: {
    eyebrow: "Dos modelos",
    title: "Uno es local.",
    titleSoft: "Dos son nacionales.",
    lead: "El mercado de la administración de propiedades es un lugar: viviendas físicas en un área metropolitana definida. El mercado de las telecomunicaciones y los seguros es todo el país: suscripciones y pólizas recurrentes que no dependen de dónde esté ubicada una oficina.",
    local: "Local",
    nationwide: "Nacional",
    localTitle: "Territorio local — Administración de Propiedades",
    localBody:
      "Opera en un área geográfica definida, donde se encuentran físicamente las viviendas. Las operaciones están establecidas en El Paso, Texas, con más de 300 contratos de administración activos.",
    nationalTitle: "Nacional — Telecomunicaciones y Seguros",
    nationalBody:
      "Negocios de ingresos recurrentes que se prestan a distancia. Los clientes y asegurados pueden estar en cualquier lugar de EE. UU., por lo que el mercado es todo el país — no una sola área metropolitana.",
  },
  byVertical: {
    eyebrow: "Por sector",
    title: "Dónde opera cada negocio.",
    titleSoft: "Sector por sector.",
  },
  verticals: {
    propertyManagement: {
      eyebrow: "Modelo de territorio local",
      title: "Administración de Propiedades",
      scope: "El Paso, Texas — territorios definidos",
      desc: "La administración de propiedades es un negocio de servicios presencial: usted administra viviendas físicas, coordina proveedores locales y atiende a propietarios en un mercado específico. Opera en territorios geográficos definidos, y nuestras operaciones están establecidas en El Paso, Texas, con más de 300 contratos de administración activos en la red.",
      points: [
        "Ligado a un área metropolitana: el arrendamiento, las inspecciones y el mantenimiento se realizan en el lugar.",
        "Los territorios definidos aportan enfoque, responsabilidad y operaciones consistentes.",
        "Operación consolidada en El Paso con más de 300 contratos ya bajo administración.",
      ],
      explore: "Explorar Administración de Propiedades",
    },
    telecom: {
      eyebrow: "Modelo nacional",
      title: "Telecomunicaciones (VoIP)",
      scope: "Atiende a clientes en todo Estados Unidos",
      desc: "Las telecomunicaciones son un negocio de suscripciones recurrentes que se presta a través de internet y de las redes telefónicas: no está ligado a un local comercial ni a una sola área metropolitana. Los clientes pueden estar en cualquier lugar de EE. UU., por lo que el mercado es nacional y no un territorio fijo. Usted dirige el negocio; los sistemas y equipos centralizados se encargan del aprovisionamiento, la facturación y el soporte.",
      points: [
        "Sin territorio geográfico: los suscriptores pueden estar en cualquier parte del país.",
        "El servicio se presta a distancia, por lo que el crecimiento no está limitado por el tamaño de una ciudad.",
        "Las suscripciones mensuales recurrentes crean una cartera de ingresos a nivel nacional.",
      ],
      explore: "Explorar Telecomunicaciones (VoIP)",
    },
    insurance: {
      eyebrow: "Modelo nacional",
      title: "Seguros",
      scope: "Una cartera de clientes en todo el país",
      desc: "Los seguros son un negocio impulsado por las renovaciones, basado en una cartera de clientes y primas recurrentes. Al igual que las telecomunicaciones, no se limita a una sola área metropolitana: usted construye una cartera de clientes a nivel nacional, sujeta a las licencias estatales aplicables. Personal con licencia se encarga de la actividad regulada bajo la supervisión adecuada mientras usted dirige la operación.",
      points: [
        "No está limitado a un solo mercado: se atiende a clientes en todo el país.",
        "Las renovaciones se repiten año tras año, sin importar dónde vivan los clientes.",
        "Opera bajo las licencias estatales aplicables, gestionadas dentro del modelo.",
      ],
      explore: "Explorar Seguros",
    },
  },
  e2: {
    eyebrow: "Propietarios E-2",
    title: "Dondequiera que opere,",
    titleSoft: "usted lo dirige.",
    bodyBefore:
      "New Dawn tiene su sede en El Paso, Texas, donde opera la división de Administración de Propiedades. Los propietarios E-2 que reúnen los requisitos pueden supervisar el negocio a distancia mientras mantienen la propiedad, el control financiero y la supervisión ejecutiva. Telecomunicaciones y Seguros añaden alcance nacional. Su abogado revisa con usted sus planes de ubicación y sus responsabilidades relacionadas con la visa E-2. Conozca cómo encaja esto con la visa en nuestra página sobre el ",
    bodyLink: "proceso de la visa E-2",
    bodyAfter: ".",
  },
  cta: {
    title: "Local o nacional.",
    titleSoft: "Le explicaremos cuál le conviene.",
    lead: "Cuéntenos sus objetivos y plazos, y le explicaremos si le conviene más un territorio local de Administración de Propiedades o un negocio nacional de Telecomunicaciones o Seguros; después le enviaremos el Documento de Divulgación de la Franquicia (FDD).",
    call: (phone: string) => `Llamar al ${phone}`,
    requestFdd: "Solicitar el FDD",
  },
};

export default es;
