import type { EmailDictionary } from "./it";

export const emailEs: EmailDictionary = {
  request: {
    eyebrow: "Desde el sitio web",
    reply: "Responder a {name}",
    contactSubject: "Nueva solicitud de contacto de {name}",
    quoteSubject: "Nueva solicitud de presupuesto de {name} · {path}",
    contactTitle: "Nueva solicitud de contacto",
    quoteTitle: "Nueva solicitud de presupuesto",
    intro: "{name} ha escrito desde el sitio web. Responde a este email para escribir directamente a {email}.",
  },
  copy: {
    eyebrow: "Copia de tu mensaje",
    contactSubject: "He recibido tu mensaje",
    quoteSubject: "He recibido tu solicitud de presupuesto",
    title: "Gracias, {name}.",
    contactIntro:
      "He recibido tu mensaje y me pondré en contacto contigo. Aquí tienes una copia de lo que me escribiste.",
    quoteIntro:
      "He recibido la ficha de tu proyecto: la estudiaré y me pondré en contacto contigo para hablarlo juntos. Aquí tienes una copia de tus respuestas.",
    outro: "¿Quieres añadir algo? Responde a este email.",
    ignore: "Si no has enviado tú esta solicitud, puedes ignorar este email.",
  },
  contactSection: "La solicitud",
};
