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
  recovery: {
    gmailLink: "Usar mi Gmail de trabajo para recibir un enlace",
    gmailTitle: "Configura tu contraseña del portal con Gmail",
    gmailHelp: "New Dawn usa una contraseña de aplicación de Google una sola vez para enviar un enlace privado de configuración desde tu Gmail de trabajo a esa misma bandeja. New Dawn no guarda la contraseña de aplicación.",
    gmailInstructions: "Inicia sesión en Google con tu dirección personal de trabajo de New Dawn, activa la verificación en dos pasos y crea una contraseña de aplicación.",
    gmailRequested: "Revisa tu Gmail de trabajo. Si la dirección es válida para este portal y Google acepta la contraseña de aplicación, recibirás allí el enlace. Caduca en 20 minutos.",
    gmailCreate: "Crear una contraseña de aplicación de Google",
    gmailPassword: "Contraseña de aplicación de Google",
    gmailPasswordRule: "Introduce los 16 caracteres que muestra Google al crear la contraseña de aplicación.",
    forgot: "¿Olvidó su contraseña?",
    requestTitle: "Solicitar un enlace de recuperación",
    resetTitle: "Elija una nueva contraseña",
    requestHelp: "Introduzca su correo personal de New Dawn para empleados. La cuenta de administración compartida se gestiona por separado.",
    send: "Enviar enlace",
    requested: "Si existe una cuenta personal de empleado con esta dirección, recibirá un enlace en su correo de trabajo. Abra el correo directamente, por ejemplo en Gmail. El enlace caduca en 20 minutos.",
    newPassword: "Nueva contraseña",
    confirm: "Confirme la nueva contraseña",
    passwordRule: "Use al menos 12 caracteres y un máximo de 72 bytes UTF-8.",
    mismatch: "Las contraseñas deben coincidir.",
    save: "Guardar nueva contraseña",
    changed: "Su contraseña de empleado se ha actualizado. Inicie sesión con la nueva contraseña.",
    invalid: "Este enlace no es válido, ha caducado o ya se ha utilizado.",
    newLink: "Solicitar un nuevo enlace",
    wait: "Demasiados intentos. Vuelva a intentarlo más tarde.",
    back: "Volver al acceso del personal",
  },
  errors: {
    invalidCredentials:
      "Correo electrónico o contraseña incorrectos. Si su cuenta pertenece a otro portal, cámbielo arriba.",
    generic: "Algo salió mal. Inténtelo de nuevo.",
  },
};

export default es;
