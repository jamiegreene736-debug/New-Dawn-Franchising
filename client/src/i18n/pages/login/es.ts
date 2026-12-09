import type { LoginCopy } from ".";

const es: LoginCopy = {
  title: "Iniciar sesión",
  subtitle: "Elija su portal e inicie sesión con el correo electrónico de su cuenta.",
  portalLegend: "Portal",
  portals: {
    broker: {
      tab: "Bróker",
      name: "Portal de brókers",
      description: "Registre clientes, firme su acuerdo y dé seguimiento a sus referidos.",
      helpBefore: "¿Es un bróker nuevo? ",
      helpLink: "Cree una cuenta de bróker",
    },
    franchisee: {
      tab: "Franquiciado",
      name: "Academia del franquiciado",
      description: "Su lista de verificación de apertura, los programas de capacitación y la Marketing Academy.",
      helpBefore: "¿Está pensando en una franquicia? ",
      helpLink: "Agende una llamada introductoria",
    },
    staff: {
      tab: "Personal",
      name: "New Dawn CRM",
      description: "Prospectos, embudo de ventas y prospección para el equipo de New Dawn.",
      help: "Las cuentas del personal las crea un administrador de New Dawn.",
    },
  },
  emailLabel: "Correo electrónico",
  emailPlaceholder: "usted@ejemplo.com",
  passwordLabel: "Contraseña",
  showPassword: "Mostrar contraseña",
  hidePassword: "Ocultar contraseña",
  submit: "Iniciar sesión",
  submitting: "Iniciando sesión…",
  errors: {
    invalidCredentials:
      "Correo electrónico o contraseña incorrectos. Si su cuenta pertenece a otro portal, cámbielo arriba.",
    generic: "Algo salió mal. Inténtelo de nuevo.",
  },
};

export default es;
