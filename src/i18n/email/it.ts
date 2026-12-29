/**
 * Italian texts of the form emails (D-009, D-014, D-027): the reference
 * language. No reply time is promised (D-017). Sandra speaks in the first person.
 */
export const emailIt = {
  request: {
    eyebrow: "Dal sito",
    reply: "Rispondi a {name}",
    contactSubject: "Nuova richiesta di contatto da {name}",
    quoteSubject: "Nuova richiesta di preventivo da {name} · {path}",
    contactTitle: "Nuova richiesta di contatto",
    quoteTitle: "Nuova richiesta di preventivo",
    intro: "{name} ha scritto dal sito. Rispondi a questa email per scrivere direttamente a {email}.",
  },
  copy: {
    eyebrow: "Copia del tuo messaggio",
    contactSubject: "Ho ricevuto il tuo messaggio",
    quoteSubject: "Ho ricevuto la tua richiesta di preventivo",
    title: "Grazie, {name}.",
    contactIntro:
      "Ho ricevuto il tuo messaggio e ti ricontatterò. Qui sotto trovi una copia di quello che mi hai scritto.",
    quoteIntro:
      "Ho ricevuto la scheda del tuo progetto: la studierò e ti ricontatterò per parlarne insieme. Qui sotto trovi una copia delle tue risposte.",
    outro: "Vuoi aggiungere qualcosa? Rispondi a questa email.",
    ignore: "Se non hai scritto tu questa richiesta, ignora pure questa email.",
  },
  contactSection: "La richiesta",
};

type Widen<T> = T extends string ? string : { readonly [K in keyof T]: Widen<T[K]> };

/** Shape every locale must follow (same keys as Italian). */
export type EmailDictionary = Widen<typeof emailIt>;
