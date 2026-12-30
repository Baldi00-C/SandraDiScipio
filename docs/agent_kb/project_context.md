---
title: Contesto operativo e mappa del codice
ultimo_aggiornamento: 2026-12-30
---

# Contesto e codice

## Prodotto

Portfolio di Sandra Di Scipio, architetta e interior designer: racconta il suo lavoro e raccoglie richieste di contatto e di preventivo in IT, EN ed ES. Il preventivatore V.0 contiene due questionari e **non calcola prezzi** (D-004). Per i dettagli leggi [visione](../01-visione.md), [requisiti](../02-requisiti-business.md) e [preventivatore](../03-preventivatore.md).

Sandra è la PO; le decisioni quotidiane si prendono con l'utente. Non inventare biografia, recensioni, clienti o dati di contatto definitivi (D-008, REQ-CONT-6).

## Mappa del progetto V.0

| Percorso | Responsabilità |
| --- | --- |
| `src/pages/` | Pagine Astro; `/` porta alla lingua del visitatore (D-046) |
| `src/pages/[lang]/index.astro` | Home (T-09.3, D-090, T-15.4): apertura, «Ogni spazio ha una storia» con link a preventivatore e servizi, contatti. Foto libere da Unsplash in `src/assets/home/` (D-108); progetti in evidenza e servizi tolti (D-109); apertura con velo sfumato rosa (D-110) |
| `src/pages/[lang]/[projects]/index.astro` | Elenco dei progetti in una sola griglia (T-04.3, D-086, D-104) |
| `src/pages/[lang]/[projects]/[project].astro` | Scheda progetto con visore delle immagini (T-04.4, D-087); `src/scripts/image-viewer.ts` e `src/lib/viewer.ts`. Tavole dei progetti del workshop a moodboard con `src/components/MoodboardGallery.astro` (D-104) |
| `src/pages/[lang]/[about]/index.astro` | Pagina Chi sono (T-06.2, D-093, D-129): foto in `src/assets/about/`, testi `about.*` dai dizionari; esperienze lavorative e dettagli degli studi sono segnaposto tra parentesi quadre |
| `src/pages/[lang]/[services]/index.astro` | Pagina Servizi (T-07.2, D-094); servizi e percorso del preventivatore in `src/data/services.ts` |
| `src/pages/[lang]/[contact]/index.astro` | Pagina Contatti con recapiti (T-05.2, D-088) |
| `src/pages/[lang]/[quote]/index.astro` | Preventivatore (S-08, D-095 → D-103): scelta del percorso e i due questionari `#turnkey` e `#design` in `src/components/quote/` (un `<form>` per percorso, scheda progetto, riepilogo, conferma). Domande in `src/lib/quote.ts`, testi in `src/i18n/quote/`, comportamento in `src/scripts/quote.ts`, allegati in `src/lib/attachments.ts` e `src/scripts/quote-files.ts`, invio in `src/lib/form-api.ts` (D-125) |
| `src/pages/api/`, `src/server/` | Endpoint dei moduli sul Worker (T-05.3, T-05.4, D-125): configurazione, limiti, honeypot, Turnstile, controllo dei dati, email con Resend. Contratto con il browser in `src/lib/form-api.ts`, testi delle email in `src/i18n/email/`, Turnstile nel browser in `src/scripts/turnstile.ts` |
| `src/pages/[lang]/[slug].astro` | Pagine segnaposto di `placeholderPages` (D-083): ogni task di pagina toglie la sua chiave |
| `src/i18n/config.ts` | Lingue supportate e fallback inglese |
| `src/i18n/routes.ts` | Chiavi delle pagine, slug tradotti, voci del menu (`mainNav`), segnaposto, `pathFor()` e `alternatesFor()` |
| `src/i18n/labels.ts` | Testo che dà il nome a ogni pagina (menu, footer, titolo) |
| `src/content.config.ts`, `src/content/projects/<lingua>/` | Content collection dei progetti: un file per progetto e per lingua, stesso slug (D-084). Foto in `src/assets/projects/<slug>/`. 3 professionali e 3 del Workshop MID, una sola lista, titolo "Nome – Luogo", niente anno (D-104) |
| `src/lib/projects.ts`, `src/lib/project-entries.ts` | Funzioni dei progetti (ordine, progetto successivo, riga di dettagli, impaginazione delle gallerie) e lettura della collection per lingua |
| `src/data/contact.ts` | Email, telefono, link WhatsApp con messaggio già scritto (D-076), partita IVA |
| `src/i18n/ui/` | Dizionari dell'interfaccia; italiano come riferimento delle chiavi |
| `src/components/classes.ts` | Classi Tailwind di `Button`, `ProjectCard`, `SectionHeading`, `ContactCta`, campi dei form e risposte del preventivatore, condivise con le storie (D-086, D-095) |
| `src/components/` | Header con menu mobile e tendina dei progetti (D-134, `src/scripts/projects-menu.ts`), selettore lingua, footer, pulsante WhatsApp, logo SVG (`src/assets/brand/`) e metadati canonical/hreflang (D-082) |
| `src/layouts/BaseLayout.astro` | Struttura HTML comune e lingua della pagina |
| `src/layouts/PageLayout.astro` | Layout di ogni pagina: header, contenuto, footer e pulsante WhatsApp |
| `src/scripts/` | Memoria della lingua scelta e apertura/chiusura del menu mobile |
| `src/styles/motion.css`, `src/scripts/motion.ts`, `src/components/Curtain.astro` | Motion del design system (D-091): `data-reveal` per le entrate allo scroll, `data-curtain` + `<Curtain />` per le tende sulle foto, `data-parallax` per la parallasse nelle schede progetto (D-130); tutto disattivato con "riduci movimento" o senza JavaScript |
| `src/styles/tokens.css` | Token derivati da Figma e classi tipografiche condivise |
| `src/styles/global.css` | Import di font ospitati localmente, token e Tailwind |
| `src/stories/`, `.storybook/` | Catalogo HTML del design system, basato sugli stessi stili del sito |
| `.github/workflows/ci.yml` | Job `Checks`: tipi, lint, formato, test unitari e build |
| `docs/` | Requisiti, decisioni, roadmap e istruzioni |
| `poc/` | Prototipo archiviato; solo riferimento e contenuti riusabili (D-050) |

## Presente e pianificato

Verifica la [roadmap](../07-roadmap.md) e il codice corrente prima di iniziare: questa fotografia iniziale è del 2026-11-21.

| Area | Situazione verificata nel codice |
| --- | --- |
| Astro, TypeScript, Tailwind, Vitest, lint e formatter | Configurati nella radice |
| Multilingua | Home, dizionari, selettore e hreflang presenti; `routes` contiene solo `home` |
| Selezione automatica della lingua | Ancora da implementare: T-03.3; `/` contiene un selettore provvisorio |
| Design system e Storybook | Token e prime storie presenti (T-03.8); completamento design mobile ancora in F1 |
| Cloudflare e anteprime PR | Attivi con Workers Builds (T-03.4, D-089); dominio da collegare in T-14.1 |
| Playwright, axe e link rotti | Previsti in T-03.6; non presenti nella CI attuale |
| Content collection dei progetti | Fatta (T-04.2, T-10.2): 3 progetti professionali del POC e 3 del Workshop MID in IT, EN, ES (D-084, D-104) |
| Preventivatore | Fatto in bozza (T-08.3 → T-08.6, D-103); invio collegato (D-125) |
| Form contatti | Fatto nella Home (corto, D-122) e nella pagina Contatti (completo, con telefono e oggetto, D-123): `src/components/ContactForm.astro`, controlli in `src/lib/contact-form.ts`, comportamento in `src/scripts/contact-form.ts`. Senza i segreti del Worker apre il programma di posta del visitatore con il messaggio già scritto |
| Invio email V.0 | Codice fatto (D-125); non attivo finché su Cloudflare mancano i segreti (README, «Attivare l'invio dei moduli»). `GET /api/forms/` risponde `ready: true` quando ci sono tutti |

La scelta futura della lingua segue: scelta ricordata → browser supportato → inglese; gli URL con prefisso restano nella lingua richiesta (D-046). La V.0 userà Cloudflare, Resend e Turnstile secondo [lo stack deciso](../06-stack-tecnologico.md). Non dedurre configurazioni o credenziali attive da queste scelte.

## POC e materiali

`poc/` è escluso dai controlli del progetto nuovo. Puoi consultare testi e foto dei progetti come materiale iniziale; non riportare automaticamente struttura, componenti, comportamenti o stile del prototipo nella V.0 (D-001, D-050). Non riformattarlo insieme al codice attivo.
