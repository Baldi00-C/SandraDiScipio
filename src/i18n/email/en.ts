import type { EmailDictionary } from "./it";

export const emailEn: EmailDictionary = {
  request: {
    eyebrow: "From the website",
    reply: "Reply to {name}",
    contactSubject: "New contact request from {name}",
    quoteSubject: "New quote request from {name} · {path}",
    contactTitle: "New contact request",
    quoteTitle: "New quote request",
    intro: "{name} wrote from the website. Reply to this email to write directly to {email}.",
  },
  copy: {
    eyebrow: "Copy of your message",
    contactSubject: "I have received your message",
    quoteSubject: "I have received your quote request",
    title: "Thank you, {name}.",
    contactIntro: "I have received your message and will get back to you. Below is a copy of what you wrote.",
    quoteIntro:
      "I have received your project sheet: I will study it and get back to you to talk it over. Below is a copy of your answers.",
    outro: "Would you like to add something? Reply to this email.",
    ignore: "If you did not send this request, you can ignore this email.",
  },
  contactSection: "The request",
};
