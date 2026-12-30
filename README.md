# Sandra Di Scipio — sito portfolio

Sito portfolio multilingua (IT, EN, ES) di **Sandra Di Scipio**, architetta e interior designer: presenta lei e i suoi progetti e raccoglie richieste di preventivo tramite questionari inviati per email.

## Documentazione (fonte di verità)

Requisiti, decisioni e modo di lavorare sono in [`docs/`](docs/README.md). Parti da lì.

| File | Contenuto |
| --- | --- |
| [docs/README.md](docs/README.md) | Indice e stato del progetto |
| [docs/02-requisiti-business.md](docs/02-requisiti-business.md) | Pagine del sito e requisiti |
| [docs/03-preventivatore.md](docs/03-preventivatore.md) | Preventivatore e questionari |
| [docs/04-decisioni.md](docs/04-decisioni.md) | Registro delle decisioni |
| [docs/06-stack-tecnologico.md](docs/06-stack-tecnologico.md) | Stack, hosting, email, test, flusso Git |

Istruzioni per agenti AI: [AGENTS.md](AGENTS.md).

Knowledge base operativa: [docs/agent_kb/](docs/agent_kb/README.md), con mappa del codice, convenzioni e verifiche. Le [convenzioni e skill adottate](docs/agent_kb/proposals.md) descrivono anche sviluppo feature e review a costo contenuto.

## Stato

| Area | Stato |
| --- | --- |
| Requisiti business V.0 | Chiusi |
| Stack tecnologico | Deciso |
| Design (mockup Figma) | Base comune fatta (F1): stile (T-02.2), elementi globali (T-02.3) e componenti comuni (T-02.4: pulsanti, card progetto, campi dei form, messaggi). Mockup delle pagine (F3) fatti: Progetti (T-04.1), Contatti (T-05.1), Home (T-09.2, con immagini di esempio), Chi sono (T-06.1), Servizi (T-07.1) e Preventivatore (T-08.2: scheda progetto con moodboard) |
| Sviluppo V.0 | In corso: setup tecnico (F2). Elementi globali (header, menu, footer, WhatsApp) e pagine segnaposto nelle tre lingue fatti (T-03.7). Deploy su Cloudflare con anteprime delle PR fatto (T-03.4). Progetti in bozza fatti: content collection (T-04.2), elenco (T-04.3) e scheda con visore delle immagini (T-04.4); con le correzioni di Sandra (S-15) una sola lista, titoli con il luogo, niente anno e i 3 progetti del Workshop MID (T-15.1, T-10.2). Contatti: pagina con recapiti (T-05.2), form (T-15.8). Home in bozza (T-09.3), resa più essenziale con le correzioni di Sandra (T-15.4). Chi sono con foto e testi veri (T-06.2, testi aggiornati in T-15.2). Servizi (T-07.2, testi aggiornati in T-15.2). Stile aggiornato con le correzioni di Sandra (T-15.3): font del logo, palette nero e rosa, velatura rosa sulle foto dei progetti, icone dei servizi; apertura della Home più rosa, titoli in grassetto con parole chiave in corsivo grassetto rosa, icone dei servizi Material Symbols di Google Fonts (T-15.6); schede progetto con foto ritoccate senza velatura e tipografia editoriale, elenco Progetti a moodboard (T-15.7); apertura della Home in stile Swiss sulla foto intera che sfuma al bianco, aperta dalla luce del mouse; menù fisso in alto; moodboard dei Progetti che si allarga al passaggio; form contatti nella Home e nella pagina Contatti, prefisso del paese nei campi telefono (T-15.8); ritocchi estetici dopo la messa online: Home senza blocco rosa, tende sulle foto più veloci, parallasse leggera nelle schede progetto, tendina dei progetti nel menu, Chi sono con studi ed esperienze dal CV, card e scelte del preventivatore più comode (D-127 → D-138) (T-15.9). Preventivatore (T-08.3 → T-08.6): scelta del percorso, Chiavi in mano e Solo progetto con scheda progetto, moodboard (con la foto della propria moodboard, T-15.5) e allegati. Invio dei moduli nel codice (T-05.3, T-05.4): endpoint sul Worker, email con Resend, Turnstile, honeypot e limite di invii; si attiva con i segreti su Cloudflare |

## Stack deciso

Dettagli e motivazioni in [docs/06-stack-tecnologico.md](docs/06-stack-tecnologico.md).

- **Astro** + **TypeScript**, **Tailwind CSS 4**
- Multilingua con indirizzi `/it/`, `/en/`, `/es/` e slug tradotti; la radice `/` porta alla lingua scelta in precedenza, altrimenti a quella del browser, altrimenti all'inglese (D-046, D-056)
- Hosting su **Cloudflare** (Workers con asset statici), dominio `sandradiscipio.com`
- Email dei form con **Resend** (a Sandra e copia all'utente, nella sua lingua)
- Anti-spam con **Cloudflare Turnstile**, analytics senza cookie (**Cloudflare Web Analytics**), policy con **Iubenda**
- Test: `astro check`, ESLint, Prettier, test unitari, Playwright, axe, link rotti, in GitHub Actions
- Flusso: branch → pull request con anteprima → merge su `main` = produzione

## Avviare il sito in locale

Requisiti: Node.js ≥ 22.23.4.

```bash
npm install
```

```bash
npm run dev
```

Il sito è su http://localhost:4321.

| Comando | Cosa fa |
| --- | --- |
| `npm run check` | Controllo dei tipi (`astro check`) |
| `npm run lint` | ESLint |
| `npm run format` | Formatta con Prettier (ordina anche import e classi Tailwind) |
| `npm run test` | Test unitari con Vitest |
| `npm run build` | Genera il sito in `dist/` |
| `npm run verify` | Tutti i controlli della CI, in sequenza |

Prima di ogni commit Husky esegue ESLint e Prettier sui file modificati. Su GitHub `main` accetta solo PR con il controllo `Checks` verde (D-053).

## Pubblicazione su Cloudflare

Il sito gira su Cloudflare Workers con asset statici (D-026, D-089). Il deploy lo fa **Workers Builds**, l'integrazione Git di Cloudflare: nessun token Cloudflare nel repository né in GitHub.

Indirizzo attuale: **<https://sandra-di-scipio.discipiosandra.workers.dev>** (online dal 2026-12-29). Il Worker `sandra-di-scipio` e il dominio `sandradiscipio.com` sono nell'account Cloudflare di Sandra; il dominio si collega in T-14.1.

| Evento | Risultato |
| --- | --- |
| Push su `main` (PR unita) | Produzione: `npx wrangler deploy` |
| Push su un altro branch / PR | Anteprima con indirizzo proprio: `npx wrangler versions upload`, link nella PR |

Fino alla pubblicazione (M2) il sito non è indicizzabile: `public/_headers` aggiunge `X-Robots-Tag: noindex, nofollow` e `public/robots.txt` blocca tutto. Si tolgono in T-14.1.

Provare in locale con il runtime di Cloudflare:

```bash
npm run build && npm run preview
```

### Configurazione su Cloudflare (fatta il 2026-12-29)

Serve solo per rifarla da zero, sempre nell'account che possiede il dominio.

1. Cloudflare → **Workers & Pages** → **Create application** → **Connect GitHub** e scegliere `Baldi00-C/SandraDiScipio`.
2. Nome del progetto: `sandra-di-scipio` (deve essere uguale a `name` in `wrangler.jsonc`).
3. Impostazioni di build:

   | Campo | Valore |
   | --- | --- |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Preview command | `npx wrangler versions upload` (Cloudflare propone `npx wrangler preview`, in beta) |
   | Path | `/` |
   | Production branch | `main` |
   | Enable Preview builds | attivo |
   | Protect with Cloudflare Access | non attivo |
   | API token | creato da Cloudflare per le build, resta su Cloudflare |

4. Variabili di build (**Advanced settings**): `SITE_URL` = `https://sandra-di-scipio.discipiosandra.workers.dev`, poi `https://sandradiscipio.com` in T-14.1.
5. Nelle impostazioni del Worker lasciare attivi **workers.dev** e **Preview URLs**.

### Attivare l'invio dei moduli

Form contatti e preventivatore spediscono le email dal Worker (T-05.3, T-05.4, D-125). Finché manca uno dei tre segreti obbligatori non parte nulla e la pagina lo dice al visitatore. Account, chiavi e segreti li crea l'utente: non vanno mai nel repository né in chat.

1. **Resend** (<https://resend.com>): creare l'account, aggiungere il dominio `sandradiscipio.com` e copiare i record DNS indicati nella zona DNS del dominio su Cloudflare. Servono solo a spedire: non collegano il dominio al sito (T-14.1). Quando il dominio risulta verificato, creare una chiave API con il solo permesso di invio.
2. **Turnstile** (Cloudflare → **Turnstile** → **Add widget**): modalità **Managed**, hostname `discipiosandra.workers.dev` (vale anche per le anteprime) e `sandradiscipio.com`.
3. **Segreti** (Cloudflare → Worker `sandra-di-scipio` → **Settings** → **Variables and Secrets**), tutti di tipo **Secret**, poi **Deploy**:

   | Nome | Valore | Obbligatorio |
   | --- | --- | --- |
   | `RESEND_API_KEY` | Chiave API di Resend | Sì |
   | `TURNSTILE_SITE_KEY` | Site key del widget | Sì |
   | `TURNSTILE_SECRET_KEY` | Secret key del widget | Sì |
   | `FORMS_TO_EMAIL` | Casella che riceve le richieste, se diversa da quella pubblica in `src/data/contact.ts`; utile per le prove | No |
   | `FORMS_FROM_EMAIL` | Mittente, se diverso da `Sandra Di Scipio <noreply@sandradiscipio.com>` | No |

4. Aprire `/api/forms/` sul sito pubblicato: deve rispondere `"ready":true`.
5. Provare i due moduli, il preventivatore anche con 5 file per 20 MB in tutto. Il 2026-12-29 la prova con 20 MB è riuscita sul piano gratuito, ma con 128 ms di CPU contro i 10 previsti: Cloudflare può tollerarlo una volta e non un'altra. Se la richiesta con gli allegati si ferma con l'errore 1102, il tempo CPU del piano gratuito non basta e serve il piano Workers a pagamento (5 $/mese, D-026).

Le prove si fanno da un browser normale: nei browser guidati da un programma, come quello interno di Claude, Turnstile non dà mai il via libera. L'aspetto delle email è in `src/server/email-template.ts`, i testi in `src/i18n/email/` (D-126).

Oggi i segreti sono solo in **Production**: nelle anteprime delle PR i moduli non spediscono e lo dicono. Per provarli anche lì vanno aggiunti in **Previews Base**. Durante le prove impostare `FORMS_TO_EMAIL` sulla propria casella, poi toglierlo.

In locale: copiare `.dev.vars.example` in `.dev.vars` (escluso da Git), che usa le chiavi di prova pubbliche di Turnstile.

## POC archiviato

Il primo prototipo (Astro 5 + Tailwind 4 + Resend + adapter Node) è nella cartella [`poc/`](poc/README.md) e nel tag Git `poc`. **Non** è la base del sito definitivo (D-001, D-050): resta solo come riferimento e per riusare i contenuti (foto e testi dei progetti, dati di contatto).
