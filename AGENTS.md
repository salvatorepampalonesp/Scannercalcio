# AGENTS.md — Scanner Calcio V9.7

Istruzioni per chi (agente o persona) mette mano a questo repository. È la memoria del
progetto: ogni voce è una domanda già chiusa, con i numeri che la chiudono.

**È memoria, non verità corrente.** Un audit del `b23` ha trovato quattro punti in cui
questo file descriveva un motore diverso da quello che gira. Prima di fondare una misura
su una frase di qui, verificala nel sorgente.

**La versione lunga.** Fino al `b38` questo file conteneva anche il racconto completo di
ogni misura (tabelle per fold, stagione e lega, i ragionamenti sbagliati e come sono stati
corretti). È stato asciugato tenendo le conclusioni e i numeri che le reggono; il testo
integrale è in `git show 6ad0415:AGENTS.md`. Se una voce qui sotto non basta, è lì.

**Rimandi dal codice.** I commenti di `scanner.html` e `comparatore.html` citano sezioni di
questo file per titolo (`vedi AGENTS.md, La baseline di coppia`). I titoli citati sono
conservati: cercali qui così come sono scritti nel codice.

## Cos'è

Modello analitico per il calcio servito come pagine statiche. Nessun build, nessun package
manager, nessun test runner: si aprono i file nel browser. Tutto il codice sta in un unico
`<script>` inline per file.

| file | ruolo |
|---|---|
| `index.html` | la home: i due link e lo scarico di tutte le statistiche di una partita (vedi *La home e lo scarico di una partita*) |
| `scanner.html` | **il motore**: analizza una partita (Dixon-Coles + Markov inclinati dall'Elo), mercati, statistiche previste, tabellone |
| `comparatore.html` | **il backtest**: carica `scanner.html` come testo, lo inietta in memoria, lo fa girare su centinaia di partite ed esporta un CSV previsto-vs-reale |
| `leghe.json` | catalogo leghe/stagioni: la risposta di `/leagues` della PitchAPI, da rifare quando l'API apre una stagione (vedi *Il catalogo delle leghe*) |
| `arbitri.json` | gli arbitri di Serie A e LaLiga dal 2021/22, partita per partita (giorno, arbitro, gialli), dalla PitchAPI: lo Scanner ne rifà il rapporto dell'arbitro sui gialli (dal `b85`, vedi *Gli arbitri e i gialli: la regola*, «Nello Scanner») |

Dati da PitchAPI via proxy Cloudflare (`PITCH_BASE` in `scanner.html`). Endpoint per
partita: `/stats`, `/lineups`, `/advanced`, `/events`, tutti attraverso `fetchMatchRaw`,
che li mette in `RAW_CACHE`. Dal `b43` il motore chiede anche la formazione della partita da
prevedere (`/matches/{id}/lineups`) e, se la partita non è nell'archivio di lega perché non
è ancora giocata, la cerca con `/date/{giorno}?status=all`. Dal `b44` carica anche gli
archivi di Champions, Europa e Conference League della stagione (tre chiamate, in memoria per
la sessione), per contare il riposo vero. Dal `b45` lo Scanner chiede anche `/players` delle
partite dello storico, ma solo quando si preme il bottone della card dei giocatori (una chiamata
per partita, in memoria per la sessione): non fa parte del giro del motore. Dal `b65` lo Scanner
analizza anche una giornata intera: trova le partite del turno nell'archivio di lega e con
`/date/{giorno}?status=all` (una chiamata per giorno, dai due giorni prima di oggi in avanti), poi
fa il giro completo del motore su ognuna (vedi *La giornata*). La documentazione dell'API
(51 pagine, settembre 2026) elenca anche statistiche per giocatore (`/players`,
`/advanced/players`), tiri (`/shots`), `/h2h`, arbitro, heatmap e 42 leghe fra cui coppe e
competizioni UEFA (il 10 ottobre 2026 `/leagues` ne elenca 77); nessuna quota dei bookmaker, nessun infortunio, nessuna
classifica (cosa c'è e cosa manca, guardato il 24 ottobre 2026: *Il rating dalle quote passate*). Le
quote 1X2 (card «Con le quote del mercato», dal `b54`) e dell'Over/Under 2.5 (dal `b57`) arrivano
da sole da football-data.co.uk (dal `b55`), attraverso lo stesso worker Cloudflare (strada `/quote/`,
vedi *Le quote automatiche*); se non ci sono, le scrive l'utente. Per misurarle si usano gli stessi file (`strumenti/quote-bookmaker.py`,
`strumenti/quote-gol.py`).

## Regole di lavoro

- **Git.** Branch `claude/*`, mai push diretto su `main`. Commit in italiano, con i numeri
  della misura che giustifica il cambiamento quando c'è. Il «N commit behind» di GitHub
  conta i merge commit delle PR: se `git rev-list --left-right --count origin/main...<branch>`
  dà `N 0`, il branch non ha niente che `main` non abbia.
- **Build corrente: `0905-b98`.** `window.__SCANNER_BUILD` (Scanner), `_bComp`
  (Comparatore) e i due badge `#build-ver` si alzano **insieme, a ogni modifica del
  motore**; se divergono il Comparatore mostra un avviso arancione. Il badge è l'unico modo
  per sapere cosa il browser sta mostrando: non c'è nessuna difesa contro la cache.
- **Stile.** Il JS non ha commenti: la spiegazione va qui, nella sezione che le compete.
  Restano solo marcatori brevi dove una modifica in buona fede rompe tutto in silenzio
  (righe agganciate dal Comparatore, le due convenzioni di `k`, scelte deliberate che
  sembrano errori come `ENS_SCOPE_W` solo sull'1X2 o `GOALS_UNIT_FIX` a 0). Si commenta il
  **controintuitivo**, mai il complicato. Commenti CSS e marcatori `<!-- STEP n -->`
  restano.
- Testi UI in italiano, senza accenti nelle stringhe JS di servizio (il file gira dentro
  `new Function`). Nessuna dipendenza esterna, nessun CDN. File grossi: edit puntuali,
  non riscritture.
- **Il telefono in verticale è il caso principale.** A 390px
  `document.body.scrollWidth − larghezza schermo` deve fare 0. Le tabelle stanno in
  `.tbl-scroll` (lo fa `wrapTables()`); una tabella di **confronto** usa `table-compact` e
  non deve scorrere; i figli di griglia vogliono `min-width:0`. Dal `b59` quasi tutte le card
  sono `<details>` chiuse sul telefono: il banco le apre tutte prima di misurare, perché una
  card chiusa non ha larghezza e nasconderebbe una tabella che esce di lato. Dal `b66` l'analisi
  è divisa in schede, e per lo stesso motivo il banco misura scheda per scheda (dal `b69` le voci
  del dock, del foglio Altro e le sotto-schede di Squadre, quattro dal `b87`). Vedi *La grafica dello Scanner*.
- **Le manopole per chi fa backtest vanno nel pannello del Comparatore**, non in console:
  il Comparatore si usa anche da telefono.
- **Il Comparatore deve stampare quello che stampa lo Scanner.** Ogni riga del CSV dice se
  lo fa (`COPIA CONFORME DELLO SCANNER`), e `strumenti/banco-parita.js` lo verifica in tutte
  le modalita'. Chi tocca il motore o il Comparatore lo rifa' prima di committare. Vedi
  *Il Comparatore stampa come lo Scanner*.
- **Ogni costante del motore** è stimata dai dati (campione scritto nel *Registro delle
  costanti*), oppure è un a priori dichiarato che si spegne quando i dati bastano, oppure
  è un paracadute di cui è misurato che non morde. Altrimenti è un parametro nascosto.
  Vedi *Le costanti messe a mano*.
- La storia dei perché: messaggi di commit, `git log -S <costante>`, e il codice
  pre-ripulitura (commento in testa a `scanner.html` al commit `cd51a69`).
- **Le skill** (`.claude/skills/`) sono le sequenze di questo file scritte passo per passo, per chi
  lavora qui con Claude Code: `nuova-build` (build nei quattro posti, controlli, banco col motore
  di prima, AGENTS.md, commit e PR), `regola-registrata` (già provato? esplorazione, regola
  committata prima del test, esito com'è), `batch` (batch automatico e controlli di ogni CSV),
  `schermate` (lo Scanner a 390px, sulla lega finta o su una partita vera). Se cambia una
  procedura qui, cambia anche la sua skill.
- **Le skill generali** scelte dall'utente stanno accanto (5 ottobre 2026): `find-skills`, ponytail
  (sei skill), front-end e design (`frontend-design`, `frontend-ui-engineering`, `transitions-dev`,
  `transitions-polish`, `accessibility-review`, `ux-copy`), sicurezza e velocità
  (`security-and-hardening`, `performance-optimization`, e gli agenti `security-auditor` e
  `web-performance-auditor` in `.claude/agents/`), `graphify`. Dall'11 ottobre 2026 anche le 13 skill
  di gusto grafico di `Leonxlnx/taste-skill` (`design-taste-frontend` e la sua v1,
  `redesign-existing-projects`, `high-end-visual-design`, `minimalist-ui`, `industrial-brutalist-ui`,
  `gpt-taste`, `image-to-code`, `imagegen-frontend-web` e `-mobile`, `brandkit`, `stitch-design-taste`,
  `full-output-enforcement`). Dal 12 ottobre 2026 anche le 15 skill di `emilkowalski/skill` (Emil Kowalski):
  - animazioni: `animate`, `animation-vocabulary`, `animation-performance`, `find-animation-opportunities`,
    `improve-animations`, `review-animations`;
  - design: `emil-design-eng`, `apple-design`, `break-ui`, `prototype`, `pick-ui-library`;
  - telefono: `mobile-native`;
  - fuori da questo progetto: `ask-sonner` (React), `animate-expo` (React Native), `write-swift`.

  Da dove vengono lo dice
  `skills-lock.json` (si aggiornano con `npx skills update`); `graphify` e i due agenti sono copiati
  a mano dai loro repository. Dove dicono altro da questo file vale questo file: niente commenti
  `ponytail:` nel JS, i resoconti restano coi numeri, e niente CDN, GSAP, Tailwind o pacchetti npm
  che le skill di gusto e di animazione propongono (Motion, Sonner e le librerie di `pick-ui-library`: le pagine
  restano un file solo, senza dipendenze). **La grafica
  segue taste** (`redesign-existing-projects` e `design-taste-frontend`, dal `b78`) **e impeccable** (dal
  `b79`); **le animazioni e il telefono seguono Emil Kowalski** (`animate`, `review-animations`,
  `mobile-native`, dal `b80`). Chi la tocca rilegge le loro regole, e in *La grafica dello Scanner*, «Cosa
  cambia nel `b78`», «nel `b79`», «nel `b80`» e «nel `b81`», quali valgono qui. **Dal `b92` la voce da stadio**, scelta
  dall'utente guardando Toto-Amici: Barlow Condensed per titoli e numeri, il fondo verde notte a strisce del prato, i numeri
  che contano, le righe che entrano a scaletta, la scheda che scivola. Dove taste, impeccable o Kowalski dicono altro (Geist e
  zinc con un solo accento, niente numeri che contano, cambio di scheda istantaneo) vale il `b92`: vedi «Cosa cambia nel
  `b92`». `graphify` scrive in `graphify-out/`, fuori da git.
- **impeccable** (`pbakaus/impeccable`, 4.5.2, Apache 2.0). L'ha installato l'utente l'11 ottobre 2026 con
  `npx impeccable install`, e si aggiorna con `npx impeccable update`, non con `skills-lock.json`. Ha messo:
  - la skill `impeccable`, coi suoi comandi (audit, critique, polish, typeset, layout, harden…);
  - quattro agenti `impeccable-*` in `.claude/agents/`;
  - un rilevatore di difetti grafici: `.claude/skills/impeccable/scripts/impeccable detect <file>`.

  Cosa resta fuori da git:
  - *L'eseguibile* (20 MB) non è nel repository: il lanciatore lo scarica da GitHub al primo uso e lo verifica
    con lo sha256. L'installazione e l'aggiornamento vogliono `impeccable.style` fra i domini permessi
    dell'ambiente.
  - *Gli hook* (il rilevatore dopo ogni modifica di un file grafico e a fine turno) stanno in
    `.claude/settings.local.json`, locale. In una sessione cloud nuova non ci sono.

  Dove dice altro da taste, sulla grafica vale taste. Per esempio il rilevatore segna Geist come carattere
  troppo usato, e taste l'ha scelto. Dove dice altro da questo file, vale questo file.

  Il primo giro del rilevatore, sul `b78`, ha trovato (corretto nel `b79`, vedi *La grafica dello Scanner*,
  «Cosa cambia nel `b79`»):
  - nella home 2 segnalazioni: l'icona in un riquadro sopra il titolo, e Geist;
  - nello Scanner 24: 14 card senza margine interno, 6 contrasti bassi, 2 testi sotto i 12 px, Geist e Geist
    Mono. Più un avviso su 44 lineette lunghe, ma sono i `--` dei segnaposto: lineette lunghe a schermo non
    ce ne sono;
  - nel Comparatore 7: contrasti bassi e testo a 11 px. Uno dei contrasti, a 1.3:1 sul segno dei passi
    (`.step-n`), è falso: il numero lì ha `font-size:0`.

  Le eccezioni del rilevatore stanno in `.impeccable/config.json`, ognuna col suo motivo: Geist e Geist Mono
  (li ha scelti taste), le lineette e i margini stretti di `scanner.html` letto come file (sono i segnaposto `--`
  e le `details.card` senza sfondo; sulla pagina analizzata non ci sono). Si aggiungono solo con
  `impeccable hooks ignore-value`, mai a mano.

  `/impeccable init`, che scrive PRODUCT.md e DESIGN.md, non è stato lanciato.

## Da fare

Dentro ogni gruppo, in ordine di rapporto valore/rischio. Quando chiudi una voce,
spostala in *Cosa è già stato provato* con i numeri, e aggiorna *Stato attuale*.

### 0. Il campione di riferimento in copia conforme — fatto (`b41`)

- [x] ~~Un backtest `b40` di Serie A, una stagione per file~~ — **1134 partite,
  2023/24–2025/26, 1134 su 1134 in copia conforme.** Sono tutte le stagioni di Serie A
  rifacibili come le vede lo Scanner (l'API parte dal 2021/22). Tarature riconfermate, il
  clamp dell'HFA non morde mai, e due difetti del motore trovati e corretti. Vedi *Il
  campione di riferimento in copia conforme*.
- [x] ~~Decidere lo storico canonico: 15 o 30~~ — **30, dal `b40`.** E' il batch base
  dell'utente e lo storico su cui sono misurate le tarature `b24`–`b38`. Il Comparatore lo
  legge dallo Scanner (`id="history-limit" value="30"`); la prima partita dello Scanner
  scarica circa il doppio delle partite per squadra.

### 1. Backtest che decidono senza rilanciare il motore

Il CSV esporta già i pezzi da cui si ricompone ogni valore: basta un export recente.

- [x] ~~**Il batch del `b47`: formazioni, stanchezza, Elo.**~~ — **fatto (`b48`).** Formazioni e
  stanchezza non passano, nemmeno il secondo giro delle formazioni; l'ingresso delle
  neopromosse passa ed è nel motore; il peso e la scala dell'Elo non passano nemmeno al secondo
  giro. Il racconto sotto resta per la storia. Un solo giro di export serve a tre
  decisioni. Le cinque leghe di sempre (stesse stagioni, una per file, in copia conforme: la
  formazione della partita costa una chiamata in più, le coppe europee tre per stagione) e in
  più **Eredivisie, Liga Portugal e Championship**, 2023/24–2025/26, mai guardate. Poi, in
  quest'ordine e con le regole scritte prima di vederle: formazioni e stanchezza (*Formazioni e
  assenze*, *La stanchezza*: **fatto, non passano**; resta il secondo giro delle formazioni sulle
  tre leghe nuove); l'ingresso delle neopromosse nell'Elo (*Le neopromosse*); il peso
  e la scala dell'Elo sull'Elo corretto (*Peso e scala dell'Elo insieme*, «Il 4 su 5»). Le tre
  leghe nuove servono all'Elo: non vanno aperte prima che le regole siano nel repository.
  I file si possono fare anche da qui, con *Il batch automatico*.
- [x] ~~**Il candidato Elo, secondo giro.**~~ — **non passato nemmeno sulle tre leghe nuove**
  (`b48`): sopra l'Elo corretto −0.00135, `z = −0.89`, la Championship peggiora. Resta 0.75 /
  1.25. L'alternativa rimasta è una temperatura sul prodotto stimata sulla lega stessa. Vedi
  *Peso e scala dell'Elo insieme: il candidato registrato*.
- [x] ~~**Riconfermare le tabelle col `b48`.**~~ — **fatto (`b49`)**: batch automatico delle
  cinque leghe, 5230 partite su 5230 in copia conforme, Elo rifatto dall'archivio identico su
  ogni file. `CONF_1X2_TABLE` resta (fuori lega né le probabilità nude né una tabella rifatta la
  battono); le soglie del pick si riscrivono nella card, perché col `b48` le probabilità sono più
  aperte (più calendario sopra ogni soglia, un paio di punti in meno di resa); `EDGE_BANDS` 20 /
  10 / 5 restano monotone in cinque leghe su cinque. Vedi *Le tabelle col `b48`*.
- [x] ~~**Il guadagno di una fascia del tabellone dipende dal mercato.**~~ — **l'ordine resta,
  l'etichetta cambia (`b50`).** Ordinare per guadagno atteso non sceglie proposte migliori (fuori
  lega +0.12 ±0.29 sulla prima proposta, `z = +0.42`, tre leghe su cinque): la regola si ferma al
  primo passo. Dal `b50` ogni riga dice quanto rende il suo tipo di mercato. Vedi *Il tabellone
  per famiglia di mercato: la regola*. Il racconto sotto resta per la storia. L'etichetta dice un numero
  solo per fascia (FORTE +24.6, GIOCABILE +14.8, MARGINALE +6.3), ma col `b48` sulle cinque leghe
  l'1X2 rende +27.5 / +15.5 / +8.0, i mercati gol +1.0 (92 proposte) / +7.2 / +3.5, quelli sui
  numeri +7.2 (133) / +10.2 / +8.2. Un Over 2.5 con scarto +20 è FORTE e rende quanto un
  MARGINALE: lo scarto dei mercati gol vale meno perché la loro probabilità discrimina poco (AUC
  0.55). Il candidato è ordinare e classificare le proposte per **guadagno atteso della famiglia**
  invece che per scarto grezzo; si ricostruisce tutto dalla sezione `TABELLONE` del CSV (mercato,
  probabilità, base, reale), senza rilanciare il motore. **Regola registrata**: vedi *Il
  tabellone per famiglia di mercato: la regola*.
- [x] ~~**La coda alta della selezione contro le neopromosse.**~~ — **non decisa, chiusa
  (`b52`).** Sulle tre leghe nuove il 10% più alto col `b48` prende il 78.2% contro il 78.4% del
  `b47` (−0.3 ±2.0): l'effetto delle cinque leghe (−2.9) non si ripete, ma il test non lo esclude.
  Le 25 partite che entrano in quel 10% (17 contro una neopromossa) vincono il 76.0%, previste al
  74.2%. Sulle otto leghe insieme, solo descrittivo, −1.8 ±1.8. L'ingresso delle neopromosse resta
  quello del `b48`. Il racconto sotto resta per la storia. Col `b48` il 10% del calendario
  col pick più probabile prende il 76.2% contro il 79.1% del `b47` sulle stesse partite (−2.9,
  ±2.4); al 50 / 30 / 20% la differenza è 0.0 / +0.5 / −0.7. Delle 72 partite che entrano in
  quel 10%, 69 sono contro una neopromossa: previste al 70.7%, vinte al 55.1%. Vedi *Le tre leghe
  nuove col `b48`: la regola*, «Esito».
- [x] ~~**La confidence dell'1X2 fuori dai cinque campionati.**~~ — **fatto (`b53`): la
  confidence dell'1X2 è la probabilità.** Sulle quattro leghe mai aperte (2. Bundesliga, First
  Division A, Premiership scozzese, Super League svizzera, 3202 partite) la probabilità nuda ha il
  Brier più basso della tabella in quattro leghe su quattro, −0.00220 sull'insieme (`z = −4.09`).
  Il racconto sotto resta per la storia. Sulle tre leghe nuove
  `CONF_1X2_TABLE` non regge (χ² 32.2 su 8, soglia 15.5): fra il 45 e il 55% mostra 52–55 e i
  pick escono il 46%, sopra il 70% mostra 78 ed escono l'83%. La probabilità nuda del `b48` la
  batte: Brier della confidence del pick +0.00137 con la tabella (`z = +2.68`); sulle cinque
  leghe +0.00043 (`z = +1.01`, il confronto del `b49`, non significativo). La tabella
  raddrizzava la timidezza del `b38`, che il `b48` ha quasi tolto (pendenza 1 contro 2 1.053
  sulle cinque, 1.020 sulle tre). È trovato su una regola che chiedeva solo il χ²: il candidato
  «confidence = probabilità» si prova su quattro leghe mai aperte, circa un'ora col batch
  automatico. **Regola registrata**: vedi *Le tre leghe nuove col `b48`: la regola*, «Il passo
  dopo».
- [x] ~~**Il riferimento di lega dei mercati sui numeri è sbagliato da lega a lega.**~~ —
  **misurato: vale poco, e nel tabellone niente.** Con la frequenza vera della lega (la media
  delle ultime 200 partite di lega prima della data) al posto di `MARKET_PER_GOAL × gol di
  lega`, sulle 2024/25–2025/26 delle dodici leghe la previsione migliora dove il riferimento
  sbagliava di molto (corner in Bundesliga −13.6‰ di logloss, gialli in Eredivisie −31.4‰) e
  quasi niente altrove (cinque leghe: corner −2.2‰, `z = −1.15`; tiri −0.7‰; gialli +0.3‰).
  Il tabellone non guadagna (prima proposta +16.5 → +15.7 / +15.9 / +16.2 sulle cinque): con
  la base giusta corner e gialli salgono in cima più spesso, e rendono meno. Costerebbe 100–300
  chiamate per lega. Vedi *Il riferimento di lega vero: misurato*. Il racconto sotto resta per
  la storia. Corner, tiri e gialli si ancorano a `MARKET_PER_GOAL × gol di lega`, ma corner e gialli non
  crescono coi gol: per gol i gialli vanno da 1.18 (Bundesliga) a 1.67 (LaLiga), i corner
  da 3.05 a 3.66, contro 1.48 e 3.61. In Ligue 1 la base dei corner è 54.7% contro 46.0%. Il riferimento sbaglia **due volte**: nella base del
  tabellone (Bundesliga corner 69.7% contro 51.4% vero, LaLiga gialli 52.3% contro 62.7%) e
  nella previsione stessa, perché `MARKET_BASE_SHRINK` ci tira dentro la baseline di coppia
  (corner Over 9.5 in Bundesliga previsto 60.5% contro 51.4%). Né un riferimento costante
  per partita né più peso alla coppia lo sistemano in tutte le leghe: serve la frequenza di
  lega vera, cioè un campione di partite di lega con `/stats` (vedi punto 4). Vedi *Le
  altre quattro leghe*. È la voce che vale di più, insieme alla media NPxG di lega.
- [x] ~~**Il livello dei gol: il lambda di ruolo è corto del 5%.**~~ — **passato, nel motore dal
  `b63`** (`GOALS_LEVEL = 1.051`). Regola registrata prima; su 6.472 partite di nove leghe mai aperte
  Over 2.5 + Goal −3.80‰ di logloss (`z = −2.99`), meglio in 6 leghe su 9; Over previsto 49.0 → 52.3%
  contro 52.8% reale, Goal 51.5 → 54.0% contro 53.8%. Peggiora dove il lambda era già alto
  (Argentina, gol/lambda 0.88). Vedi *Il livello dei gol: la regola*, «Esito».
- [x] ~~**Il rating sugli xG: indovinare più partite.**~~ — **non passato.** Un rating delle squadre
  sugli xG di tutte le partite di lega, combinato con l'1X2 del motore: sulle dodici leghe già studiate
  −5.53‰ di logloss 1 contro 2 fuori lega (`z = −3.95`), sulle dieci leghe del test −2.00‰ (`z = −1.19`),
  meglio in 5 su 10, prese ferme. Vedi *Il rating sugli xG: la regola*, «Esito».
- [x] ~~**I pareggi con gol mancano nella matrice dei gol.**~~ — **col maestro il buco è quasi chiuso: non si registra**
  (16 ottobre 2026). La diagonale gonfiata di Karlis–Ntzoufras, `P'(x,y) ∝ P(x,y)·(1 + δ·1[x = y ≥ 1])`, sulla matrice
  di ruolo del `b63` valeva −1.80‰ sul risultato esatto (`z = −3.10`, 10 leghe su 12) e portava i pareggi da 23.5 a
  25.7%. Sulla matrice del maestro (`b77`), sulle 24 leghe e fuori lega:
  - i pareggi sono già al 24.4% contro il 25.5% reale, con l'1-1 all'11.5% contro l'11.7%;
  - il `δ` scelto fuori lega è 0.08–0.10;
  - il risultato esatto migliora di −0.42‰ (`z = −1.89`, 14 leghe su 24), il Goal di −0.28‰;
  - l'Over 2.5 peggiora (+0.16‰, `z = +4.54`).

  Sulla matrice allineata alle quote è quasi la correzione κ, che non ha passato il test (vedi *L'handicap della matrice
  allineata: la regola*).
- [ ] **`LEAGUE_HALFLIFE_DAYS`** (oggi 0 = media piatta). È l'ultima ipotesi rimasta sul
  *livello* dei mercati gol: il lambda è inversamente proporzionale alla base di lega, e la
  base è una media piatta su tre stagioni (Premier: 3.041 contro 2.754 veri, −5% sul
  lambda). Sul campione in copia conforme la base piatta sbaglia i gol reali della stagione
  di 0.083 in media in Serie A, 0.258 in Premier, 0.070 in LaLiga e 0.094 in Ligue 1, quella
  a emivita 106 di 0.028, 0.132, 0.029 e 0.053 (a favore in 9 stagioni su 12). Ma in Bundesliga la base piatta è
  già giusta (3.17–3.20 contro 3.13–3.25) e il lambda manca lo stesso dell'8–12%: la base non
  è tutto il muro (vedi *Una media NPxG di lega*, punto 4). Va ricostruito il verso
  sull'Over, non dedotto: il CSV esporta `Unita: media gol casa
  (piatta)` e `(emivita 106)` fianco a fianco. Vedi *I mercati gol: due muri*.
- [ ] **L'etichetta delle proposte sul favorito nelle partite ALTO, senza quote.** Nelle partite col
  rischio sorpresa ALTO le proposte 1X2 dalla parte del favorito (il favorito secco e la sua doppia
  chance) rendono 3.5 punti meno di quanto promette lo scarto (±1.6, 3.467 proposte, 21 leghe su 24);
  un 1X2 GIOCABILE lì rende +9.4 contro il +15.5 dell'etichetta. Toglierle non conviene (la prima
  proposta scende di 1.5 punti), dirlo sì. Con le quote non serve: rendono quanto promettono. La misura
  è sulle stesse partite su cui è fatta `SORPRESA_TAB`: va scritta una regola e provata su partite nuove
  (il 2026/27 man mano che si gioca) prima di mettere il numero nello Scanner. Vedi *L'avviso di
  sorpresa*, «Contro le quote e nel tabellone».
- [x] ~~**Il maestro mercato: il test.**~~ — **passato, tutti e due i test** (11 ottobre 2026). Le probabilità del motore
  imparate dal mercato (ridge dalle 65 variabili del motore all'1X2 e ai lambda del mercato), poi usate senza quote. Sui
  risultati di 33 leghe mai usate per questo (13.592 partite): 1X2 −4.37‰ (`z = −5.30`, 25 su 33), risultato esatto
  −13.41‰ (`z = −8.88`, 31 su 33), Over 2.5 −3.50‰, differenza reti −8.14‰. Vedi *Il maestro mercato: la regola*.
- [x] ~~**Il maestro coi bersagli di Shin: il test.**~~ — **non passato** (16 ottobre 2026): sulle 33 leghe del test −0.14‰
  (`z = −0.81`), 16 leghe su 33. Il racconto sotto resta per la storia. Il maestro impara l'1X2 del mercato col margine tolto in proporzione,
  che sottovaluta i favoriti, e ne eredita la timidezza. Coi bersagli tolti alla Shin, fuori lega sulle 14 leghe del
  maestro, l'1X2 fa −0.51‰ (`z = −3.03`, 10 leghe su 14) e la pendenza 1 contro 2 scende da 1.12 a 1.06. È gratis: si
  rifà l'allenamento, nessuna chiamata. Regola registrata il 16 ottobre 2026, test sulle 33 leghe del test del maestro.
  Vedi *Il maestro coi bersagli di Shin: la regola*.
- [x] ~~**Il rating di pressione nel maestro: il test.**~~ — **passato, tutti e due i test** (12 ottobre 2026). La curva
  `/momentum` della PitchAPI, corretta per l'avversario come l'Elo, come 66ª variabile del maestro. Sui risultati delle 33
  leghe del test del maestro: 1X2 −0.54‰ (`z = −2.56`, 10 leghe su 13), risultato esatto −0.65‰ (`z = −2.66`, 10 su 13);
  sulle sole partite col rating 1X2 −0.95‰. La pressione c'è solo in 13 leghe su 33. Vedi *Il rating di pressione: la
  regola*, «Esito».
- [x] ~~**Il rating di pressione nello Scanner: lo decide l'utente.**~~ — **messo nel `b82`, tolto nel `b83` dall'utente.**
  Dopo una prova di poche chiamate per lega (la curva c'è in 42 leghe su 77) è entrato nel `b82`; in uso costava circa 1.100
  chiamate e un minuto e mezzo alla prima analisi di ogni lega, per −0.54‰ di logloss 1X2 e le prese del pick ferme. Vedi
  *Il rating di pressione: la regola*, «Tolto nel `b83`».
- [ ] **I tocchi in area nell'1X2: il test sulle partite nuove.** Regola registrata il 2 ottobre 2026:
  Elo, modello e tocchi nell'area avversaria previsti, con pesi già fissati, contro il motore, sulle partite
  giocate dal 3 ottobre 2026 nelle 24 leghe dei batch. Nell'esplorazione (le 24 leghe, già tutte guardate)
  −4.90‰ di logloss 1 contro 2 fuori lega (`z = −6.37`), 22 leghe su 24, prese +0.50 punti. Si guarda una
  volta sola, quando le partite nuove senza pari sono almeno 4.000 (verso marzo 2027): batch automatico
  della stagione in corso, poi `python3 strumenti/dc-residui.py --prova <cartelle>`. Vedi *Il Dixon-Coles
  contro i risultati reali*, «La regola dei tocchi in area».
  **La regola va riscritta prima di guardare** (trovato il 10 novembre 2026): è del 2 ottobre, prima del maestro (`b77`),
  e dice che se l'1X2 del motore cambia si riscrive. Dal `b77` l'1X2 a schermo è del maestro, che ha già i tocchi in area
  previsti fra le sue 65 variabili. La regola confronta B col motore (`σ(lgTarget)`), non con quello che lo Scanner mostra,
  e sui CSV dal `b77` `dc-residui.py` prenderebbe le prese dalle righe `1`, `X`, `2`, che sono del maestro. Lo strumento ora
  si ferma sui CSV col maestro (vedi *Leggere un CSV del Comparatore*). Da decidere prima del test: B contro il maestro, o i
  tocchi pesati di più dentro il maestro, con pesi fissati sulle 24 leghe e scritti qui.
- [ ] **La motivazione di fine stagione, senza quote.** Solo esplorazione, sulle 24 leghe già guardate, dal
  solo archivio di lega (nessuna chiamata). Nelle ultime 6 giornate, una squadra è «motivata» se può ancora
  cambiare zona (primo posto, primo quarto della classifica, metà, ultimi tre), con 3 punti per ogni partita
  che le resta in calendario. Dove una sola delle due è motivata (904 partite su 3.520) quella vince più del
  previsto dal motore: in casa 56.3% contro 48.2%, in trasferta 41.6% contro 35.0%. Fuori lega −3.43‰ di
  logloss 1 contro 2 (`z = −2.05`, 15 leghe su 24, coefficiente `z = +4.4`). Stesso verso nelle due metà
  (2023/24–2024/25 coefficiente `z = +2.7`, dal 2025/26 `+3.8`) e con 3–12 giornate alla fine. Più forte
  nelle leghe senza split né playoff (−4.00‰, 12 su 16) che nelle altre (−0.35‰). **Il mercato lo sa
  già**: sulle 1.710 partite con le quote di chiusura, dato il mercato la motivazione pesa −0.03 (`z =
  −0.26`), e fuori lega contro il mercato ricalibrato +0.55‰. Servirebbe solo senza quote: le 12 leghe di
  `leghe.json` che football-data non ha, o quando le quote non ci sono. Per un test, una regola scritta prima
  e leghe o stagioni mai aperte per questa domanda (circa 300 partite utili per stagione di 24 leghe).
  `strumenti/` non ha ancora lo script: l'esplorazione è da riscrivere lì prima di registrare la regola.
- [x] ~~**L'handicap della matrice allineata esagera il margine del favorito.**~~ — **la correzione registrata non
  passa** (7 ottobre 2026; vedi in fondo alla voce). Il racconto resta per la storia. Solo esplorazione, sulle 11
  leghe coi file principali (10.485 partite con le quote di chiusura di 1X2, Over 2.5 e handicap asiatico,
  football-data `AHCh`, `AvgCAHH`/`AvgCAHA`). Alla linea dell'handicap del mercato, la probabilità che la casa
  copra: col favorito in casa a −1.5 la matrice allineata dice 54.4%, il mercato 49.9%, esce il 46.2%; con la
  casa a +0.75 46.1%, 50.0%, 50.2%. La matrice del motore sbaglia al contrario (43.5% a −1.5, 53.0% a +0.75):
  il vero sta in mezzo, e il mercato ci sta sopra. La quota dell'handicap contro la matrice allineata −1.77‰
  di logloss (`z = −2.47`, 9 leghe su 11), ma è quasi tutta taratura: ricalibrate tutte e due fuori lega,
  −0.16‰ (`z = −0.50`), e la matrice allineata non aggiunge niente al mercato dell'handicap (−0.01‰). Un
  campo per la quota dell'handicap varrebbe quindi poco più di 1X2 e Over; il difetto da correggere è la
  dispersione della differenza reti nella matrice allineata, che tocca la card dell'handicap con le quote
  (`b62`). Per un test: una correzione fissata sulle 11 leghe, provata su partite mai usate per questa
  domanda. Le probabilità sono fatte in modo che la quota equa e la previsione misurino la stessa cosa anche
  sulle linee intere e a quarti (vedi la testa di `strumenti/quote-handicap.py`, che rifà tutto in un minuto).
  **Regola registrata il 7 ottobre 2026, non passata**: stringere la differenza reti della matrice allineata con
  `κ = 0.03` valeva −2.02‰ sull'handicap nell'esplorazione (`z = −5.31`, 11 leghe su 11). Sulle partite del test
  vale −0.74‰ (`z = −1.59`, 3 blocchi su 4). Il difetto resta. Vedi *L'handicap della matrice allineata: la
  regola*.
- [ ] **La matrice con le quote e il pareggio: test passato, da mettere nello Scanner.** Con le quote la matrice allineata ha
  il pareggio 2.9 punti sotto quello a schermo, e la differenza reti troppo larga. Il candidato KR (`κ` 0.02, poi la matrice
  riscalata sui quattro numeri con le quote) ha passato il test registrato: −2.85‰ sul risultato esatto (`z = −4.96`, fra leghe
  −2.49, 12 leghe su 18). Il codice era pronto ma è andato perso col container della sessione, prima del commit: va rifatto,
  con le rese dei gol di `EDGE_BANDS_QUOTE` rimisurate (`quote-coerenza.py` va riscritto con `--rese`). Vedi *La matrice con
  le quote e il pareggio: la regola*, «Esito».
- [ ] **Il verdetto e la matrice dei gol non descrivono la stessa partita.** Trovato nel controllo delle formule del `b97`,
  su casi tipo: nessuna partita vera guardata. Due candidati, tutti e due senza parametri.
  - *Il pareggio col rating dalle quote passate.* Dal `b96` lo Scanner corregge `log(p1/p2)` del maestro col rating e tiene
    fermo il pareggio del maestro. Nessun modello dei gol lo fa: a totale fisso, se lo squilibrio sale il pareggio scende.
    Il candidato tiene fermo il parametro di Davidson della partita, `ν = pX·2cosh(lg/2)/(1 − pX)` dal maestro, e ricava
    `pX' = ν/(2cosh(lg'/2) + ν)`. Sui casi tipo coincide entro 0.1 punti col pareggio della matrice Dixon-Coles a totale
    fisso. Quanto pesa: 0.6 punti di pareggio per uno spostamento di 0.3 in log-odds, 2.2 per uno di 0.5 su una partita
    sbilanciata. Lo spostamento tipico è circa 0.2 (stima dai R² del test delle quote passate, non misurato).
  - *La matrice.* Risultati esatti, handicap e multigol escono dai lambda del maestro. L'1X2 a schermo no: viene dal softmax
    del maestro e, dal `b96`, dal rating. Quindi l'handicap −0.5 non è l'`1` del verdetto. Due forme: A, la matrice
    riallineata (`matriceAllineata` con l'Over 2.5 del maestro e il `log(p1/p2)` del verdetto); B, la matrice del maestro
    riscalata finché 1, X e 2 sono quelli del verdetto e l'Over 2.5 resta il suo. L'1X2 ricavato dai lambda vale meno di
    quello diretto (−3.33 contro −4.54‰, `b77`): qui un effetto dovrebbe vedersi.
  - *Lo strumento*: `python3 strumenti/coerenza.py <cartelle>` fa l'esplorazione dai soli CSV (dal `b77` per la matrice, dal
    `b96` per il pareggio), con la prova di coincidenza. Provato sulla lega finta: coincide entro 0.07 punti, e con un `rho` o
    un rating sbagliati dice NON COINCIDE. I numeri della lega finta non contano.
  - *Per la regola.* Sul pareggio l'effetto atteso è circa 0.1‰ di logloss: con 6.000 partite `z` starebbe attorno a −0.7
    anche se la correzione è giusta. Una soglia `z ≤ −2` non può passare. È coerenza, non un segnale nuovo: la regola chieda
    che non peggiori, e si provi insieme alla matrice, dove l'effetto si misura.
  - Il Davidson come pareggio al posto della `pX` del motore è già stato provato e non va (vedi *Cosa è già stato provato*).
    Qui è un'altra cosa: non stima un `ν` per tutte le partite, tiene fermo quello della partita.
- [ ] **`rho` stimato sui lambda medi è distorto e rumoroso.** `estimateRho` confronta le frequenze di 0-0, 1-0, 0-1 e 1-1
  della lega con la matrice ai lambda **medi** di lega. Dal controllo del `b97` (`node strumenti/formule.js`, punto 4):
  - *distorto*: con squadre diverse fra loro (deviazione di attacco e difesa 0.25) un `rho` vero di −0.10 esce −0.08, uno di
    −0.05 esce −0.035. La stima va verso zero;
  - *rumoroso*: la deviazione della stima è 0.035 con 1.140 partite e 0.058 con 380. I valori visti, fra −0.001 e −0.043,
    sono quasi tutti rumore;
  - *cosa muove*: mai l'Over 2.5 (vedi *Cosa è già stato provato*). Da 0 a −0.05, a lambda fermi, il pareggio sale di 1.2
    punti e il Goal di 0.6: proprio dove la matrice sta sotto il vero.

  Candidato: un `rho` solo, a massima verosimiglianza sui lambda per partita dei CSV (su 30.000 partite l'errore è circa
  0.007), o quello di lega ristretto verso quel valore. `rho` è una delle 65 variabili del maestro: cambiarlo vuol dire
  riallenarlo e riprovarlo. Col maestro la diagonale gonfiata valeva già poco (−0.42‰): aspettarsi poco anche qui.

### 2. Aspettano una sesta lega

Le cinque leghe sono tutte in copia conforme (`b41`, 5230 partite). Quello che resta aperto
qui ha bisogno di dati nuovi, non di rifare questi.

- [x] ~~Lo squilibrio sui tiri in porta~~ — **nel motore dal `b42`** (`SOT_ELO_B = 0.0030`),
  dopo aver passato il test registrato: Bundesliga −0.0046 (`z = −2.21`), Ligue 1 −0.0045
  (`z = −2.26`), le cinque insieme −0.0029 (`z = −3.10`). Vedi *Cosa è già stato provato*.

### 3. Da misurare, dopo averlo esportato nel CSV

- [ ] **La pendenza dell'Elo** (`penH`/`penA`, ±8% sui lambda): mai misurata, e ora che il
  livello dell'Elo entra dall'inclinazione potrebbe essere ridondante. Dal `b47` è nel CSV
  (`Elo: pendenza …`), e si sa che porta dentro i salti della regressione (vedi *Le
  neopromosse*): si misura col batch `b47`.
- [ ] **Le cinque metriche che nessun backtest ha visto**: `cross`, `thru`, `aer`,
  `seq_time`, `xg_shot`. Il motore le prevede e le mostra, il CSV non le esporta.
- [ ] **`aerials`**: rifare il `k` (0.54, tarato sulla quantità di partita pre-`b19`) e la
  riga `t = +2.4` della Progressione Storica; togliere il doppione `aer`, che legge gli
  stessi due campi. Misurato dopo il `b71` (`strumenti/stat-previste.py`, 23.278 partite): per
  squadra la pendenza è 1.15, ma sulla differenza fra le due squadre 0.54 (correlazione 0.20):
  lo scarto previsto fra le squadre è il doppio di quello reale. Dal `b72` il prompt dice di non
  usarla.
- [ ] **`STAT_SHRINK_TABLE` va ritarata.** È del `b5` (1133 partite di tre leghe). Sulle 23.278
  partite dei batch (`strumenti/stat-previste.py`) il livello è giusto ovunque (previsto/reale fra
  0.96 e 1.02), ma per le metriche che reggono la pendenza di reale ~ previsto sta sopra 1: per
  squadra 1.05–1.28 (passaggi 1.28, conduzioni 1.20, SCA 1.17), sulla differenza fra le due squadre
  1.28–1.53 (PPDA 1.53, SCA 1.49, key passes 1.45). Il `k` è troppo basso: le previsioni sono
  troppo strette. Sotto 1 restano `gca` (0.74), `tackles` (0.79), `interceptions` (0.70),
  `duels_won` (0.72), `blocks` (0.69), `vaep` (0.54), `pv` (0.38), gli assist e il breakdown SCA.
  Col metodo del `b5` (`k × pendenza`), fuori lega, poi le stesse misure. Tocca le statistiche
  previste e il prompt. I mercati sui numeri no (usano `MARKET_SHRINK_K`), né OL e correzione
  residuale (`STAT_SHRINK_LEGACY`); ma i tiri in porta previsti (`sot`) fanno la seconda stima dei gol
  (`goalsSotCorrection`), quindi il `k` di `sot` sposta i lambda: si tiene fermo, o si rimisura coi
  mercati gol.
- [ ] **Le sette metriche col `k` di default 0.50**: `gf`, `direct_speed`, `seq_time`,
  `avg_x`, `cp_regains`, `rec_time`, `xg_sp`. Mai misurate.
- [ ] **`avg_def_x`**: pendenza 0.06, la previsione è scorrelata dal reale. Capire (forse
  la forma attacco × difesa non va bene per una coordinata) o togliere. Prima, rimisurarla col
  `b68`: fino al `b67` un avversario senza dati entrava come concesso 0 (vedi *Le statistiche
  previste*), e su una coordinata intorno ai 40 metri questo sposta la previsione di metri.
- [ ] **`vaep` e `pv`**: rapporto previsto/reale 0.87/0.88 senza spiegazione. Sono le due
  metriche `additivo` non coordinate. Anche qui il concesso a 0 del `b67` tirava la previsione
  verso il basso: da rimisurare col `b68` prima di cercare altro.
- [ ] **Possesso e field tilt previsti non sommano a 100.** `predictStat` li prevede squadra per squadra. La somma delle due
  vale in media 100.0 e 100.1, ma con una deviazione di 1.8 e 3.7 punti (medie e deviazioni di `s_Possesso %` e `s_Field Tilt
  %` in `MAESTRO_REG`, 16.071 partite). Riportarli a somma 100 è una riga. Prima va misurato con `stat-previste.py`, perché
  il `k` di `poss` (0.76) è tarato sulla previsione di oggi. E la loro differenza e la loro somma sono variabili del maestro,
  che deve continuare a leggere i valori di oggi o essere riallenato.
- [ ] **`negBinK` vede dispersione dove non c'è.** Tiene solo gli eccessi positivi, e mette insieme i totali delle partite
  delle due squadre. Su campioni di Poisson pura (`node strumenti/formule.js`, punto 7) dà una `k` finita nel 48% dei casi, e
  nel 69% se le due squadre hanno medie diverse (corner 8.6 e 10.6); le linee alte si spostano in media di 0.3–0.8 punti. I
  corner hanno una `k` fissa dal `b76`. Candidato: lo stesso per tiri in porta e gialli, una `k` per mercato stimata sui
  batch.
- [ ] **I pesi `n/(n+k)` contano le partite, la media le pesa col tempo.** `SHRINK_K` e `SHRINK_LAM_K` usano il numero di
  partite, ma `decay` ha un'emivita di 106 giorni: 30 partite su 300 giorni ne valgono 22.7, su 420 giorni 18.8; 15 partite
  9–11. Il `k` è tarato così e in media lo assorbe; a inizio stagione, quando lo storico attraversa l'estate, restringe meno
  di quanto dovrebbe. Candidato: le partite efficaci, `(Σw)²/Σw²`, al posto di `n`.

### 4. Lavori nuovi (costano chiamate o sviluppo)

- [ ] **Una media NPxG di lega.** È la radice del disallineamento di unità (attacco e
  difesa sono NPxG divisi per la media *gol*). Finché manca, `SHRINK_K` e `SHRINK_LAM_K`
  fanno due mestieri e nessuna delle due è libera, e `GOALS_UNIT_FIX` resta spenta. Serve
  aggregare `/advanced` su tutta la lega, non sulle due squadre. **Il `b41` le dà un
  numero**: sulle 12 stagioni-lega in copia conforme i gol per NPxG vanno da 1.055 a 1.156,
  e più sono alti più il lambda resta sotto i gol veri (correlazione −0.62; Bundesliga 1.13–
  1.15 e lambda −8/−12%). Le ultime N partite di lega prima della data, con `/stats` e
  `/advanced`, danno in un colpo la media NPxG di lega e le frequenze vere di corner, tiri e
  gialli (che da sole valgono poco: vedi *Il riferimento di lega vero: misurato*). Costa
  circa N chiamate la prima volta per lega (in cache come il database), e va scelto in modo
  deterministico (ultime N con `_isPast`) perché Scanner e Comparatore restino uguali.
  **Dal controllo del `b97`**: lo shrinkage porta attacco e difesa verso 1, ma la media vera di NPxG/gol è circa 0.89.
  Quindi il livello dipende da quante partite ha la squadra: attacco × difesa di due squadre medie vale 0.882 con 5 partite,
  0.834 con 15 e 0.815 con 30. `GOALS_LEVEL` corregge solo la media. Una variante senza chiamate, mai provata: restringere
  verso `m ≈ 0.90` e dividere per `m`, cioè `GOALS_UNIT_FIX` con la base `m × LG.avg` (che è di lega) al posto di `_baseN`
  (che è di coppia). Resta lo sbaglio lega per lega, perché i gol per NPxG vanno da 1.055 a 1.156.
- [ ] **Cartellini**: posizione in classifica (costo zero, i punteggi sono già in cache) e
  arbitro. Cosa dà la PitchAPI, guardato il 4 ottobre 2026: il **nome** dell'arbitro (nessun id) e
  lo stadio, solo in `/matches/{id}`. Non c'è nell'archivio di lega né in `/date`, e non c'è un
  endpoint per arbitro (`/referees`, `/matches?referee=`, `/matches/{id}/officials`: 404). Sulle
  partite giocate c'è sempre: 120 su 120 in un campione di otto leghe, 2023–2026 (Serie A, Premier,
  Championship, League Two, Eredivisie, Bundesliga austriaca, MLS, Süper Lig). **Prima del fischio
  quasi mai**: su 15 partite non ancora giocate fra il 4 e il 5 ottobre (Argentina, Colombia, USL,
  LaLiga2, Paraguay) solo una lo aveva (Paraguay); LaLiga2 il giorno prima no. Cartellini e falli
  della partita stanno in `/stats` (`yellow_cards`, `red_cards`, `fouls`, gruppo `Discipline`) e i
  cartellini, col minuto e il giocatore, in `/events` (`yellowcard`). Profilare un arbitro vuol dire
  quindi una chiamata a `/matches/{id}` per ogni partita di lega dell'archivio (circa 1.100 per tre
  stagioni di una lega da 20 squadre, una volta sola: una partita giocata non cambia); i cartellini
  di quelle partite il motore li ha già quasi tutti in `RAW_CACHE`, e nei CSV ci sono i gialli reali
  di ogni partita. Per una misura sui batch: 23.278 chiamate, una per partita dei CSV. Nello Scanner,
  senza l'arbitro della partita da prevedere, servirebbe un campo dove scriverlo, come le quote. Per i
  cinque campionati c'è una strada più corta. La parte gratuita di Footiqo ha, dal 2015/16, l'arbitro di
  ogni partita (tabella con `referee`, `FTHG`, `FTAG`) e corner e gialli per tempo (`HCFT`, `HYCFT`…).
  Bastano due richieste per lega, fatte come quelle delle quote (`strumenti/quote-goal.py --scarica`, che
  oggi prende solo le quote): i nomi si agganciano allo stesso modo, e non serve nessuna chiamata a PitchAPI.
  Scaricati il 5 ottobre 2026 (`strumenti/arbitri.py --scarica`). **Test registrato passato** per Serie A e
  LaLiga: vedi la voce qui sotto e *Gli arbitri e i gialli: la regola*. La posizione in classifica resta da
  misurare.
- [x] ~~**L'arbitro nei gialli dello Scanner, Serie A e LaLiga.**~~ — **nello Scanner dal `b85`.** Un campo nel setup
  per il nome dell'arbitro, e i gialli attesi per `R^b` (`b` 0.96 in Serie A e 0.72 in LaLiga). `R` viene da `arbitri.json`,
  costruita dalla PitchAPI. Il test registrato rifatto con quella tabella passa ancora: −18.5‰ sul conteggio (`z = −2.97`,
  863 partite, meglio in tutte e due le leghe). Le rese dei gialli nel tabellone restano dentro le etichette. Vedi *Gli
  arbitri e i gialli: la regola*, «Nello Scanner (`b85`)».
- [ ] **L'arbitro nelle altre tre leghe.** In Bundesliga, Premier e Ligue 1 sul test del `b85` l'effetto è positivo ma sotto
  la soglia (`b` +0.71 / +0.65 / +0.41, `z` +1.4–1.6, in campione): serve un test a parte, su partite nuove, con una regola
  scritta prima.
- [ ] **L'endpoint `/shots`** (`/v1/matches/{id}/shots`, ogni tiro con xG, porta, area,
  situazione, coordinate): la forma della distribuzione dei tiri è il candidato più serio
  per l'*ordinamento* dei mercati gol. Una chiamata in più per partita (+25% sul batch).
  **Misurato in parte** (12 ottobre 2026, vedi *Il rating di pressione: la regola*): xG per tiro, occasioni da 0.3 o
  più e numero di tiri, come variabili del maestro, valgono −0.20‰ sull'1X2 e −0.22‰ sul risultato esatto. Il maestro
  li sa già. Dato il lambda i gol sono quasi Poisson (varianza 0.96–0.97 della media, vedi *Il maestro mercato: la
  regola*), quindi un modello tiro per tiro (Poisson-binomiale) ha poco spazio. Non è misurato l'ordinamento
  dell'Over, e i tiri scaricati allora (`batch/tiri`) non ci sono più: rifarli costa una chiamata per partita.
- [ ] **Ancoraggio di lega per i falli.** Oggi `MARKET_PER_GOAL.fouls = null`: il rapporto
  coi gol varia del 28% fra leghe.
- [ ] **La card dei risultati esatti come scarto**: mostrare quali punteggi sono più
  probabili *in questa partita che nella partita tipo della lega*. Un 3-1 a 1.8× la sua
  frequenza dice qualcosa, un 1-1 al 12% no. È la parte sopravvissuta dell'idea dello
  «scenario singolo».
- [ ] **Assenze pesate per valore**: misurato il 24 ottobre 2026 coi voti dei giocatori (`/players`), sui cinque
  campionati dal 2024/25. Il mercato si sposta con la qualità dell'undici in campo (`z = +29`), ma sui risultati le
  prese non cambiano (−0.33 punti, `z = −1.36`) e la logloss quasi (−1.1‰, `z = −1.20`). Vedi *Il rating dalle quote
  passate*, «La qualità dell'undici». Costa due chiamate per ogni partita dello storico. Ha senso solo come variabile del
  maestro, per le probabilità, se gli indisponibili segnati dall'utente (`b87`) devono spostarle.
- [x] ~~**Il rating dalle quote passate nello Scanner.**~~ — **nello Scanner dal `b96`**, scelto dall'utente dopo il test
  registrato passato il 10 novembre 2026 (sulle 6.296 partite di `batch/b94/livello` −4.26‰ di logloss 1X2 contro il maestro,
  `z = −4.54`, 7 leghe su 9, prese +0.14 ±0.59). Senza le quote della partita, nelle 34 leghe di football-data, l'1X2 del verdetto è
  il maestro corretto dal rating; nessuna chiamata alla PitchAPI, tre file di football-data al massimo per lega. Rimisurate le
  tabelle senza quote: sui cinque campionati il pick passa dal 53.3 al 53.7%, la proposta in cima al tabellone da +16.1 a +17.6.
  Vedi *Il rating dalle quote passate: la regola*, «Nello Scanner (`b96`)».
- [ ] **Le coppe nazionali nel riposo.** Dal `b44` il riposo conta lega e coppe europee
  (vedi *La stanchezza*). Coppa Italia, FA Cup, Pokal, Copa del Rey e Coupe de France non sono
  in `leghe.json`, anche se la documentazione dell'API parla di coppe: va verificato con
  `/v1/leagues` se esistono, e con quali id.
- [ ] **Le chiavi di `/players` sulla API vera.** La card dei giocatori (`b45`) cerca ogni dato
  per chiave e per etichetta, ma le chiavi dei falli e dei contrasti non sono nella
  documentazione e sono state provate solo sul banco. Al primo uso vero, se la card dice
  «il dato … c'è solo su N righe», la chiave è diversa: leggerla dalla risposta e aggiungerla
  a `PLAYER_STATS`. Vedi *Le statistiche dei giocatori*.
- [ ] **Le frequenze dei giocatori contro il reale.** La card mostra quante volte un giocatore
  ha superato una soglia, non una probabilità. Misurarla: esportare nel CSV, per i titolari
  della partita, la frequenza su tutte e sulle ultime 5 e il dato reale, e vedere quanto
  prevede e quanto va ristretta. Poi l'avversario: i falli subiti dipendono da quanti falli fa
  l'altra squadra, che il motore prevede già.
- [ ] **I parametri interni di Markov** (dopo il 75' i gol salgono del 30%, chi è avanti rallenta a 0.94,
  chi è dietro accelera a 1.12): scritti a mano, mai stimati. Sull'1 contro 2 il Markov è il Dixon-Coles
  (correlazione 0.9998); il pareggio lo dà 1.5 punti più alto del Dixon-Coles, e sopra il vero in ogni
  fascia (vedi *Markov,
  Dixon-Coles ed Elo*). Nell'1X2 pesa 0.30 e il peso è piatto: stimarli varrebbe poco. Dal controllo del `b97` (`node
  strumenti/formule.js`, punto 1): la catena non conserva i lambda che riceve (+1.5% di gol a 1.5 / 1.2, perché chi è dietro
  accelera più di quanto chi è avanti rallenti) e dà 1.6 punti di pareggio più del Dixon-Coles con gli stessi lambda.
  Nell'ensemble fa da correzione del pareggio: un parametro solo sul pareggio direbbe la stessa cosa.
- [x] ~~**Le quote dei bookmaker.**~~ — **passato, nello Scanner dal `b54`.** Su 11.902 partite
  di dodici leghe, stimata su undici e misurata sulla dodicesima, la combinazione motore + mercato
  prende il 52.99% contro il 51.04% del motore (+1.95, `z = +7.00`), logloss meglio in 12 leghe su
  12. Il merito è tutto del mercato: dato il mercato il motore pesa meno di zero, in 12 leghe su 12.
  Vedi *Le quote dei bookmaker: la regola*, «Esito».
- [x] ~~**Le quote dei mercati gol.**~~ — **passato, nello Scanner dal `b57`.** Su 11.222 partite di
  undici leghe, fuori lega: l'Over 2.5 con le quote −0.0131 di logloss (`z = −8.49`), il Goal dalla
  matrice allineata −0.0068 (`z = −6.00`), tutti e due meglio in 11 leghe su 11; Over 1.5 e 3.5
  entrano con loro. Il Goal con le sole quote dell'1X2 non passa (+0.0036). Vedi *Le quote per gli
  altri mercati: la regola*, «Esito».
- [x] ~~**Il tabellone con le quote.**~~ — **passato, nello Scanner dal `b58`.** Sulle sette leghe di
  cui il tabellone non era mai stato guardato la proposta in cima rende +14.6 punti sopra il giocarla
  alla cieca contro +12.9 del motore (+1.73 ±0.97, `z = +3.55`), meglio in 7 leghe su 7. Vedi *Il
  tabellone con le quote: la regola*, «Esito».
- [x] ~~**Risultati esatti, multigol e handicap dalla matrice allineata.**~~ — **passato, nello
  Scanner dal `b62`.** Regola registrata prima; su 4.849 partite mai viste (League One, League Two,
  Süper Lig 2023/24–2025/26 e il 2026/27 di dieci leghe) risultati esatti −0.0396 di logloss (`z =
  −8.60`), multigol −0.0602 (`z = −8.93`), handicap −0.0176 (`z = −4.80`), meglio in 4 blocchi su 4.
  Vedi *I mercati della matrice con le quote: la regola*, «Esito».
- [x] ~~**Il Goal con le quote sta ancora sotto il vero.**~~ — **la ricalibrazione non passa (`b62`).**
  Sulle leghe nuove il Goal allineato sta 2.0 punti sotto (51.9% contro 53.9%), e la ricalibrazione
  stimata sulle undici leghe lo porta 0.7 sopra: −0.0005 di logloss, `z = −0.57`, la League One peggiora.
  Il Goal con le quote resta quello della matrice allineata.
- [ ] **Quote storiche di corner e cartellini.** Fonte trovata: Footiqo (1xBet, chiusura), raggiungibile
  dal 5 ottobre 2026 (il dominio va consentito senza `www`: `www.footiqo.com` rimanda lì, e `*.footiqo.com`
  non lo comprende). Gratis, e solo per i cinque campionati e le coppe, ci sono le quote di chiusura di
  1X2, Goal/NoGoal e dell'Over/Under da 0.5 a 4.5. Misurate: il Goal con la sua quota non batte quello
  della matrice allineata, e nemmeno l'Over 1.5 e 3.5, quindi niente campi (vedi *Le quote del Goal: la
  regola*). Corner e cartellini solo nel Premium. Regola registrata: vedi
  *Le quote di corner e cartellini: la regola*. La ricerca per battere il bookmaker (`b58`, vedi
  *Battere il bookmaker: la regola della ricerca*) non ha trovato niente su 1X2 e Over/Under, dove il
  mercato è il più preciso. Il motore discrimina di più su gialli e corner, mercati che i file storici
  non quotano. Servono quote storiche (fonti a pagamento, per esempio The Odds API dichiara mercati
  aggiuntivi dal maggio 2023: da verificare cosa c'è davvero per il calcio europeo). Con quelle, lo
  stesso schema: regola scritta prima, esplorazione e conferma per stagione, CLV sulla chiusura
  ricalibrata.
- [x] ~~**StatsHub come fonte.**~~ — **escluso dall'utente.** Guardato nel settembre 2026: ha quote di più
  bookmaker (anche sui singoli giocatori: tiri, falli, cartellini) e le statistiche degli arbitri, ma solo
  attraverso la sua API interna, mentre le quote sono il prodotto che vende. L'utente non vuole usarla né
  chiedere il permesso: non si usa, né per misurare né nello Scanner.
- [x] ~~**Transfermarkt (valori di mercato, rose, infortuni).**~~ — **escluso.** Le condizioni d'uso (punto
  11.1, letto nel settembre 2026) vietano di accedere o copiare i contenuti con bot, spider, scraping o altri
  processi automatizzati, e si riservano il text e data mining. Né lo Scanner né gli strumenti lo usano.
  Per pesare le assenze resta la strada di PitchAPI (`/advanced/players`, vedi sopra).
- [ ] **Quote fino al fischio.** Le quote automatiche del `b55` sono quelle di quando football-data
  pubblica il file (per il weekend di solito il venerdì): valgono +1.4 punti di prese invece dei +2.0
  della chiusura. The Odds API le dà aggiornate, con una chiave gratuita (500 richieste al mese) da
  tenere come segreto nel worker, non nella pagina. Solo se il divario conta nell'uso vero.

### 5. UI e pulizie

- [x] ~~**Le card di Numeri che non reggono.**~~ — **corrette, nello Scanner dal `b76`.** Misurate l'11 ottobre 2026
  sul 2025/26 dei cinque campionati; l'utente ha scelto di correggerle coi metodi della statistica. Regola registrata
  prima (restringimenti James-Stein, Gamma-Poisson, Dirichlet e ricalibrazioni, uno per card), test su 3.976 partite
  mai aperte per Numeri: passano tutte e 17, da `z` −2.7 (corner) a −17.1 (recuperi). Vedi *Le card di Numeri: la
  regola*, «Esito».
- [x] ~~**La card del KNN, da decidere con l'utente.**~~ — **corretta nel `b90`, solo la card.** L'utente ha scelto di tenerla
  come suo studio, con le metriche giuste: le ultime 30 partite invece della stessa sede, i punti riportati alla sede di oggi, i
  tre numeri presi dall'avversario e non dalla squadra stessa, e l'Elo dell'avversario prima di ogni partita. Sulle 4.112 partite
  della misura legge la forza meglio di prima (coi punti della partita 0.294 → 0.339, 11 leghe su 11, errore ±0.39 → ±0.28), ma
  non più dei punti semplici (0.349). Le probabilità del KNN (riga «KNN Storico», peso 0 nel verdetto) restano su
  `getSimilarMatches`, la stessa sede coi tre numeri della squadra: cambiarle vuol dire rifare la ricalibrazione del `b76` con una
  regola registrata. Vedi *Il confronto contro squadre simili*, «Nello Scanner (`b90`)».
- [ ] **Ordered Logit e trend dell'Elo, da decidere con l'utente.** Non hanno un candidato: l'Ordered Logit è
  calibrato ma più debole del motore (peso 0 nell'1X2), il trend non prevede niente (correlazione +0.006 coi punti
  meno attesi). Toglierli dallo schermo o dire a schermo quanto valgono.
- [ ] **L'avviso di sorpresa col maestro, da decidere con l'utente.** Dal `b77` ALTO esce solo con lo sfavorito al 35% o più,
  dove vince quanto dice la sua probabilità (35.7% previsto, 36.0% uscito), e la divisione fra accordo e disaccordo è rumore
  (`z = +1.59`). Le strade:
  - togliere il disaccordo e dire il livello dalla sola probabilità dello sfavorito;
  - chiamarlo per quello che è, «partita aperta», invece di sorpresa;
  - toglierlo, perché «In breve» dice già la probabilità.

  Non cambia nessuna probabilità. Vedi *L'avviso di sorpresa*, «Col maestro l'avviso ripete la probabilità». Anche contro le quote:
  nelle medio e ALTO il favorito delle quote vince quanto dicono le quote (43.4% previsto e uscito nelle medio; vedi «Il rischio
  sorpresa contro le quote, col maestro»).
- [ ] **Il maestro timido coi favoriti netti.** Col pick al 65% o più dice 72.4% ed esce il 76.1% (24 leghe); sul 2026/27 al
  60% o più dice 68.7% ed esce l'85.0% (60 partite). Ricalibrato sui risultati vale −0.13‰ (`z = −0.64`): cambia il numero a
  schermo, non il pick. Per metterlo serve una regola registrata e partite nuove. Vedi *Il motore contro il mercato*, «Il
  2026/27, e quanto del mercato sta nelle statistiche». Sul batch del `b94` lo stesso: sulle 34 leghe mai viste dal maestro,
  col pick al 65% o più, 70.9% detto e 75.7% uscito (±2.8); sul 2026/27 dopo il taglio 72.2 e 80.4% (56 partite). Vedi *Il
  ristudio del batch del `b94`*.
- [x] ~~**Le rese della famiglia dei numeri nel tabellone, coi corner del `b76`.**~~ — **misurate senza batch: non
  cambiano, l'etichetta resta** (17 ottobre 2026). I batch con `--scritture` (motore `b75`) hanno lo storico che il motore
  estrae, e da lì si rifanno `λ` e base dei corner del `b76`; tiri in porta e gialli il motore non li ha cambiati
  (`strumenti/rese-numeri.py`). Sulla lega finta del `b85` la ricostruzione coincide col CSV: 89 partite su 89, entro 0.05
  punti sulla probabilità e 0.10 sulla base (`--verifica`; col `β` spostato di 0.05, 1.09 punti). Sulle stesse partite:

  | | FORTE | GIOCABILE | MARGINALE |
  |---|---|---|---|
  | cinque campionati 2024/25–2025/26, `b75` | +21.0 ±11.7 (49) | +10.8 ±3.9 (597) | +8.5 ±3.2 (950) |
  | cinque campionati, corner del `b76` | +21.0 ±11.7 (49) | +11.1 ±3.9 (602) | +8.6 ±3.1 (1.014) |
  | sette leghe 2025/26, `b75` | +6.0 ±13.7 (42) | +5.8 ±4.6 (409) | +2.7 ±3.4 (851) |
  | sette leghe, corner del `b76` | +5.9 ±13.8 (42) | +4.0 ±4.3 (478) | +2.3 ±3.3 (862) |

  - Nei cinque campionati la famiglia rende quanto prima, dentro l'etichetta (`b49`: +7.2 ±8.0 / +10.2 ±2.9 / +8.2 ±2.4).
  - I corner del `b76` salgono un po' più spesso sopra +5: dal 6.2 all'8.2% delle partite nei cinque campionati, dal 16.5
    al 20.1% nelle sette leghe. Nelle sette leghe un corner GIOCABILE rende +0.1 ±8.3 (144 proposte; col `b75` +6.4 ±11.3).
  - Il perché, trovato dopo: dal `b76` il `λ` dei corner sta vicino a una costante (9.59), mentre la base resta `3.61 × gol
    di lega`. Dove la lega segna poco la base è bassa e i corner sembrano giocabili senza esserlo: lo scarto è quasi tutto lo
    sbaglio del riferimento di lega (vedi *Il riferimento di lega vero: misurato*).
  - Fuori dai cinque campionati le etichette dei numeri promettono più di quanto rendono, come sulle 24 leghe del `b74`.
    L'etichetta non è stata toccata, per scelta dell'utente.
- [x] ~~**Chi fa più corner: il test.**~~ — **passato** (16 ottobre 2026): sui batch del `b74` −48.7‰ (`z = −14.79`), 23
  leghe su 24. **Nello Scanner dal `b84`**: card dei corner, tabellone (rese FORTE / GIOCABILE / MARGINALE +26.6 / +13.7 /
  +6.6), CSV, prompt. Il racconto
  sotto resta per la storia. Il totale dei corner non si prevede, chi ne fa di più sì. Regola registrata il 16
  ottobre 2026: il totale diviso fra le due squadre con una beta-binomiale (corner previsti ed Elo), da cui corner 1X2 e
  handicap dei corner. Nell'esplorazione, fuori lega sulle 24 leghe, −45.2‰ contro una frequenza fissa (`z = −23.8`, 24
  leghe su 24), calibrato. Test sui batch del `b74`. Vedi *Chi fa più corner: la regola*.
- [ ] **Le etichette delle card dicono il motore di prima del maestro.** «Risultati esatti, handicap e multigol» dice
  «Dalla matrice Dixon-Coles · RUOLO casa/trasferta», «Primo gol» «RUOLO · casa/trasferta». Dal `b77` tutte e due vengono
  dai lambda del maestro, che usa tutte le partite. Insieme, si può mettere su ogni card di Numeri quanto vale:
  - entra nel verdetto;
  - calibrato ma distingue poco;
  - solo contesto.

  La tabella di *Le card di Numeri* dice già quale per ognuna. Nessun numero cambia. Trovato rileggendo la revisione di
  un'altra IA, il 25 ottobre 2026.
- [ ] **Le quote stimate delle giocate: rimisurare i margini con più giornate.** Sono misurati su 1.118 quote reali di sette
  giornate di Serie A; le combo con l'Under hanno il 28% di margine su 11 quote. Con più giornate (`giocate.py --quote <file>`) si
  rifanno i margini di `GIOCATE.margine`. Vedi *Tutte le giocate*.
- [ ] **Doppie chance e gol con confidence**: la tabella è confusa, e sui gol poggia su
  probabilità che discriminano poco.
- [x] ~~**La card «Primo gol»**~~ — **passato, nello Scanner dal `b75`.** La card usa una quota fissa
  dei gol nei primi 30 e 45 minuti (0.268 e 0.446) invece di quella presa dai minuti dei gol delle due
  squadre. Regola registrata prima; su 11.633 partite di 36 leghe mai aperte per questa domanda −7.30‰
  (`z = −4.93`), meglio in 29 leghe su 36. Ora è calibrata, ma distingue poco le partite (AUC 0.53).
  Vedi *La card del primo gol: la regola*, «Esito».
- [ ] **`RESID_GAMMA` da 0.678 a 0.360**, o rimisurarlo. Non sposta probabilità
  (`RESID_ALPHA = 0`), ma la sezione CSV *A/B CORREZIONE RESIDUALE* è calcolata con la
  scala che il `b5` ha dichiarato sbagliata.
- [ ] `cmpDcPredict` (il predittore di riserva del Comparatore) tratta `vaep_def`/`pv_def`
  con la forma moltiplicativa: sulle righe `riserva-*` quei due numeri non valgono.
- [ ] Facoltativo: una difesa contro la cache del browser (`no-store` o query string).
- [ ] **Due casi limite del motore, trovati rifacendo lo schermo** (2 novembre 2026, vedi *Il ristudio del batch del `b94`*). Nessuno
  dei due è misurato contro il reale:
  - in `buildStats` un NPxG nullo o zero vale l'xG (`safe_npxg`), anche quando lo zero è vero: in una partita con un solo rigore
    l'NPxG della squadra diventa l'xG del rigore (0.79);
  - le correzioni dei corner del `b76` (`_corOk`) saltano quando una delle quattro medie dei corner della coppia è 0, anche vera: la
    squadra con una sola partita nello storico e 0 corner fatti o subiti, alla seconda giornata. Allora il motore usa la formula
    di prima e dice corner attesi da 3.2 a 13.0: 11 partite su 31.969.
- [ ] **Il KNN conta il vantaggio campo due volte.** Trovato nel controllo delle formule del `b97`. In `_knnCombine` gli xG
  concessi dalla trasferta (nelle sue partite fuori) sono divisi per `LG.avgA`, la media che una trasferta **segna**. Ma una
  squadra in trasferta **subisce** in media `LG.avgH`. Per il lambda della trasferta succede il contrario. Il lambda di casa
  esce moltiplicato per `avgH/avgA`, quello di trasferta diviso.
  - Per due squadre medie (1.50 / 1.20) il codice dà 1X all'80.0% e Over al 44.2%; con la media giusta 70.1% e 41.4%; la lega
    70.0% (`node strumenti/formule.js`, punto 3). È il KNN misurato l'11 ottobre: 1X al 75.7% contro il 69.4% reale, Over al
    44.3%.
  - La ricalibrazione del `b76` lo compensa con l'intercetta (+0.33 al `2`), una sola per tutte le leghe, mentre il difetto
    cresce col vantaggio campo della lega.
  - La correzione è una riga (la stessa media per attacco e difesa: `LG.avgH, LG.avgH` e `LG.avgA, LG.avgA`), ma poi
    `KNN_1X2_W/B`, `KNN_GG` e `KNN_OV` vanno ristimati, con una regola registrata. Si rifà dai CSV: le righe KNN si riportano
    al grezzo invertendo la ricalibrazione, e dal grezzo ai lambda. Il verdetto non cambia: il KNN ha peso 0.
- [ ] **La retta dei binari non è simmetrica.** `−5.06 + 1.091·p` dà a un esito e al suo contrario confidence che sommano 99
  (Over al 50% e Under al 50%: 49.5 e 49.5). Mezzo punto a testa, dentro l'errore misurato (2.4): non si tocca senza misura.
  Alla prossima rimisura, stimarla nella forma `50 + b·(p − 50)`.
- [ ] **Lo «Z-score» della card non è uno z.** `(attacco − difesa)/√(sA² + sD²)` divide per la deviazione di una partita,
  non per l'errore della media: è uno scarto standardizzato, e vale 0.2–0.5. Il numero e la soglia restano. Nome e nota
  vanno corretti quando si tocca la card.

### Mai verificato

Non sono bug noti, sono buchi di copertura: se contengono un errore, nessun controllo fatto
finora lo vedrebbe.

- Che ogni numero a schermo sia quello calcolato dal motore (si è verificata solo la
  presenza degli id).
- I casi numerici estremi: lambda molto alti o bassi, squadre con pochissime partite, leghe
  con meno di 30 partite in archivio.
- Il comportamento quando `/advanced` c'è solo su parte delle partite di una squadra.

## Stato attuale (`b98`)

**La giornata di più leghe** (`b98`). Chiesto dall'utente, che gioca con gli amici su schedine di partite di campionati diversi:
«caricare tutta la giornata di 5 campionati diversi, 6 campionati diversi, e poi selezionare le partite di cui fare l'analisi
in un prompt unico». Nel setup, sotto la partita, «Più leghe insieme»: si scelgono le leghe (con la ricerca, e restano
ricordate nel browser), «Trova le partite» carica il database di ognuna e il suo primo turno dalla data, si toccano le
partite, «Analizza le N scelte». Diventa una giornata come le altre, e «Copia il prompt della giornata» fa un testo solo.
Nessun numero cambia: ogni partita si analizza col database della sua lega, identica all'analisi singola. Vedi *La
giornata*, «Più leghe insieme».


**Il controllo delle formule** (`b97`). Chiesto dall'utente: «controlla la rigorosità matematica delle formule», poi «sistema
tutto il sistemabile». Ogni formula di `scanner.html` è stata riletta contro la sua definizione, coi conti rifatti a parte
(`node strumenti/formule.js`). Il nucleo torna: 227 invarianti su 227.
- *Nel motore* cambia una cosa sola: una partita conclusa senza punteggio non entra più nell'Elo né nello storico di squadra.
  Fino al `b96` contava 0-0. Sulla lega finta, senza partite così, il `b96` e il `b97` stampano gli stessi numeri.
- *In questo file* sono corrette due spiegazioni: la scala dell'Elo (non è sotto-dispersione, è una conversione di unità) e
  `rho` «scagionato» sull'Over 2.5 (è un'identità, non una misura).
- *Il resto vuole partite vere*, e da quella sessione PitchAPI e football-data non si raggiungevano. Sono voci di *Da fare*:
  il pareggio col rating e la matrice dei gol che non segue il verdetto (`strumenti/coerenza.py` fa l'esplorazione dai soli
  CSV), `rho`, il KNN che conta il vantaggio campo due volte, e le minori.
- *Nel metodo*: accanto allo `z` per partita va lo `z` con l'errore fra leghe (`qb.zeta_leghe`).

Vedi *Gli audit*, «Le formule contro la loro definizione».

**Il rating dalle quote passate** (dal `b96`). Senza le quote della partita, nelle 34 leghe di football-data, l'1X2 del verdetto
è il maestro corretto da un rating delle squadre fatto con le quote di chiusura delle partite già giocate. Il test registrato è
passato il 10 novembre 2026 (regola unita su main prima del test, PR #111): sulle 6.296 partite di nove leghe mai guardate contro
le quote (`batch/b94/livello`) la logloss 1X2 scende di 4.26‰ (`z = −4.54`, 7 leghe su 9), le prese non cambiano (+0.14 ±0.59).
Chiude quasi un terzo della distanza fra il maestro e il mercato. L'utente l'ha voluto nello Scanner («Si»).
- *Come*: lo Scanner prende dal worker i file di stagione di football-data (gli stessi delle quote automatiche, tre al massimo per
  lega, nessuna chiamata alla PitchAPI), aggancia i nomi delle squadre dalle partite già giocate e rifà il rating come
  `strumenti/rating-quote.py`. Entra se le due squadre hanno almeno 6 partite con le quote. La matrice dei gol resta del maestro;
  con le quote della partita vale il mercato, come prima.
- *Dove si vede*: verdetto, pick, rischio sorpresa, tabellone senza quote, giocate, «In breve» e la giornata. La card dei modelli
  ha la riga del maestro prima del rating e una nota col rating; il mega-prompt lo dice.
- *Rimisurato*, col maestro fuori lega sulle leghe dell'allenamento e il rating dove c'è (sui cinque campionati 5.112 partite su
  5.230):
  - `PICK_RESA`: il pick passa dal 53.3 al 53.7%, le soglie ≥50 / 55 / 60 / 65 / 70 dicono 64.2 / 67.7 / 72.4 / 76.4 / 79.8% su
    50 / 36 / 25 / 16 / 9% del calendario. Rifatte 27 rese per lega (5 dei cinque campionati, 22 di `fuori`);
  - le rese dell'1X2 nel tabellone: FORTE / GIOCABILE / MARGINALE +30.4 / +16.9 / +8.6, e la proposta in cima da +16.1 a +17.6;
  - `SORPRESA_TAB`: ALTO resta lo sfavorito al 35% o più col disaccordo (518 partite, vince il 37.3%);
  - `QUOTE_RESA`: il pick senza quote esce il 52.3%; dove non è d'accordo col mercato (785 partite) il 30.1% contro il 39.9% del
    mercato.
- *Il Comparatore* fa lo stesso giro (dal `b96` chiama la strada `/quote/`), e il CSV ha le righe `Quote passate:`.

Vedi *Il rating dalle quote passate: la regola*, «Nello Scanner (`b96`)».

**Il ristudio del batch del `b94`** (`b95`). Chiesto dall'utente dopo il batch completo: «controlla tutto quello che vuoi». Sulle
31.969 partite non c'è niente di nuovo da mettere nel motore: le misure registrate reggono su leghe e partite mai viste (maestro
sull'1X2 −4.4‰ e sul risultato esatto −13.0‰ contro il motore, rischio sorpresa, chi fa più corner, le giocate). Sono emersi tre
difetti, corretti nel `b95`:
- *il Comparatore* scriveva nella sezione MERCATI del CSV, e nella sua tabella a schermo, Goal, NoGoal, Over 2.5 e Under 2.5 del
  motore e non del maestro (dal `b77`), in media 3–4 punti lontano;
- *la PitchAPI* risponde dal 9 ottobre 2026, per tutte le partite della K League 2 (e per 5 partite di Ecuador, Serie B brasiliana
  e Cile), con le statistiche di squadra tutte a zero tranne i gialli. Il motore le leggeva come vere. Rifatta la K League 2
  col `b95`, fino al 15 ottobre niente cambia; dal 16 (20 partite) i tiri in porta attesi salgono da 7.99 a 8.52 e l'Over 2.5
  del maestro da 44.1 a 45.1%. Dal `b95` una risposta così è come una risposta mancante (`statsVuote`), nel motore e nel
  reale del CSV;
- *`numeri-schermo.py`* mescolava lo storico delle leghe e, su tutto il batch, segnava 46.641 numeri giusti come diversi: ora 0.

In `PICK_RESA.fuori` entrano K League 1, Liga de Primera cilena e USL Championship (37 leghe), e il 2026 di Colombia, Ecuador,
Perù, Cina e Irlanda è rifatto con le partite fino al 31 ottobre. Vedi *Il ristudio del batch del `b94`*.


**Tutte le giocate** (`b94`). Chiesto dall'utente: le probabilità di doppie chance, gol e combo segno + gol, e le loro quote.
Nella scheda Tabellone, sotto il tabellone, la card «Tutte le giocate» ha 22 giocate (1X2, doppie chance, Over/Under 2.5,
Goal/NoGoal, le 12 combo), ognuna con la probabilità, la quota del bookmaker (o stimata col margine medio dove non c'è) e la
quota equa, dalla più probabile. Con le quote di chiusura (47.662 partite di 18 leghe) ogni giocata esce quanto dice, entro 1.4
punti; senza quote Over e Goal stanno 1.6 e 1.9 punti sotto il vero (14.611 partite di 34 leghe mai viste dal maestro, batch del
`b94`; sulle prime 2.330 erano 2-4). Il `b93` ne faceva la bolletta di un gioco coi colleghi (punti,
giornata): l'utente l'ha tolta. Nessun'altra probabilità cambia. Vedi *Tutte le giocate*.

**La voce da stadio** (`b92`). L'utente ha visto Toto-Amici (il sito del suo gioco coi colleghi) e ha chiesto idee belle, non
una copia. Lo Scanner prende:
- titoli e numeri grandi in Barlow Condensed maiuscolo, con le squadre nei loro colori e i titoli a due toni;
- il fondo verde notte a strisce del prato tagliato, col cerchio di centrocampo dietro il titolo;
- in alto il risultato come in TV («PAN 69 | 19 | 12 FAL»), quando il titolo esce dallo schermo e in ogni altra scheda;
- il tabellone come una classifica di barre: la tacca è la base di lega, il tratto verde lo scarto;
- i numeri che contano, le righe che entrano a scaletta e la scheda che scivola nel verso in cui si va.

Nessun numero cambia. Vedi *La grafica dello Scanner*, «Cosa cambia nel `b92`».

**L'elenco della giornata con le quote** (`b91`). In «Tutte le partite», quando una partita ha le quote dell'1X2, la barra e
«1 · X · 2» di ogni riga sono quelli con le quote, col grassetto sul più alto e il punto arancione; prima restavano quelli del
maestro, e accanto al pick con le quote dicevano un'altra cosa (l'utente: «non aggiorna le quote a sx»). Lo stesso la barra della
partita in vista. Senza quote non cambia niente. Vedi *La giornata*, «Lo schermo».

**La card contro squadre simili** (`b90`). In Numeri, «Partite simili (KNN) e moduli» cerca le simili fra le ultime 30
partite, in casa e fuori, coi punti riportati alla sede di oggi. L'avversario di allora si confronta con quello di oggi sul suo
Elo prima di quella partita e su 11 numeri di quella partita, tutti suoi (fino al `b89` tre erano della squadra stessa). Sotto,
le sei partite che pesano di più nel numero, con somiglianza e peso. Il numero dice la forza degli avversari affrontati, non un
incastro, e non entra nel verdetto. Nessun'altra probabilità cambia. Vedi *Il confronto contro squadre simili*, «Nello Scanner
(`b90`)».

**La ricerca negli indisponibili** (`b89`). Sopra la lista di ogni squadra c'è una barra: poche lettere, anche senza
accenti e in maiuscolo, e restano solo i giocatori che le hanno nel nome. Vedi *Gli indisponibili*, «La ricerca».

**Il prompt della giornata** (`b88`). Con una giornata analizzata, «Copia il prompt della giornata» copia un testo solo per
tutte le partite. Note e istruzioni ci sono una volta sola, poi i numeri di ogni partita. Sul banco 5 partite fanno 43.823
caratteri, contro circa 80.000 dei cinque prompt copiati uno per uno. Il prompt della singola partita non cambia. Vedi *La
giornata*, «Il prompt della giornata».

**Gli indisponibili** (`b87`). In Squadre una sotto-scheda con la rosa di ogni squadra e una casella per giocatore:
chi l'utente segna va nel mega-prompt, fra i rischi. Le probabilità non cambiano, perché sapere chi manca non ha migliorato la
previsione (−0.4‰, `z = −0.72`). Vedi *Gli indisponibili*.

**Il mega-prompt riletto col maestro** (`b86`). Dal `b77` descriveva ancora il motore di prima: «decide l'Elo» quando Elo
e modello distano 10+ punti (col maestro non è vero), le righe RUOLO / GENERALE dell'1X2 come segnale, «motore» per numeri del
maestro. Mancavano anche i gol attesi, Over e Goal senza quote e i falli. Ora dice da dove viene il verdetto (Elo, modello,
motore, maestro su 1 contro 2), cosa non sa (infortuni, formazioni, notizie), e accanto a ogni numero quanto vale. Nessun numero
a schermo cambia. Vedi *Il mega-prompt*, «Cosa è cambiato nel `b86`».

**Il maestro mercato** (dal `b77`). Senza quote, l'1X2 del verdetto e la matrice dei gol (Over/Under, Goal, multigol,
risultati esatti, handicap, tempi dei gol) non escono più dall'ensemble del motore ma dal maestro. È una ridge che dalle
65 variabili del motore stima quello che il mercato dice della partita, imparata sulle quote di chiusura di 14 leghe e
usata senza quote. Regola registrata prima, test sui risultati di 33 leghe mai usate per questo (13.592 partite):
- 1X2 −4.37‰ (`z = −5.30`, 25 leghe su 33);
- risultato esatto −13.41‰ (`z = −8.88`, 31 su 33);
- Over 2.5 −3.50‰, Goal −1.93‰, differenza reti −8.14‰.

È la prima cosa che chiude una parte della distanza dal mercato: un quarto sull'1X2, il 40% sul risultato esatto. Le
soglie del pick, rimisurate fuori lega sui cinque campionati (5.230 partite, stesse del `b49`):

| soglia sul pick | partite | quota del calendario | azzecca | ±2se | motore `b48`, stesse partite |
|---|---|---|---|---|---|
| ≥50% | 2587 | 49% | 62.8% | 1.9 | 61.6% su 52% |
| ≥55% | 1841 | 35% | 67.4% | 2.2 | 66.0% su 38% |
| ≥60% | 1268 | 24% | 72.2% | 2.5 | 69.3% su 26% |
| ≥65% | 839 | 16% | 76.0% | 2.9 | 73.3% su 16% |
| ≥70% | 473 | 9% | 79.1% | 3.7 | 77.0% su 9% |

Su tutte 53.3% (motore 52.7%). Senza quote il tabellone ora rende come promette anche sui gol: una proposta gol
GIOCABILE +13.2 punti sopra il giocarla alla cieca, contro +7.4 del motore. Con le quote non cambia niente: combinare il
mercato col maestro o col motore dà lo stesso (+0.18‰, `z = +0.96`), e `QUOTE_COMB` continua a ricevere l'1X2 del
motore. Vedi *Il maestro mercato: la regola*, «Nel motore (`b77`)».

**La pressione** (test del 12 ottobre 2026; nello Scanner nel `b82`, tolta nel `b83`). Il rating sulla curva `/momentum`,
corretto per l'avversario come l'Elo, come 66ª variabile del maestro: sulle 33 leghe del test 1X2 −0.54‰ (`z = −2.56`) e
risultato esatto −0.65‰ (`z = −2.66`), meglio in 10 leghe su 13. La curva c'è in 42 leghe su 77, ma scaricarla costava
circa 1.100 chiamate e un minuto e mezzo alla prima analisi di ogni lega, con le prese del pick ferme: l'utente l'ha tolta.
Dal `b83` il maestro è quello del `b77` in tutte le leghe. Vedi *Il rating di pressione: la regola*, «Tolto nel `b83`».

**Chi fa più corner** (dal `b84`). Il totale dei corner di una partita quasi non si prevede (dal `b76` vale quanto la
frequenza della lega), chi ne fa di più sì. Il totale è diviso fra le due squadre con una beta-binomiale, dai corner
previsti e dall'Elo. Regola registrata prima, test sui batch del `b74` (7.120 partite di 24 leghe): corner 1X2 −48.7‰
contro la frequenza della lega (`z = −14.79`, 23 leghe su 24), calibrato. Nella card dei corner il corner 1X2 e l'handicap
della casa; nel tabellone più corner la casa, più corner la trasferta e le due −1.5, che rendono quanto promettono (FORTE
+26.6, GIOCABILE +13.7, MARGINALE +6.6 punti sopra il giocarle alla cieca, su 41.740 proposte). Vedi *Chi fa più corner:
la regola*, «Nel motore (`b84`)».

**L'arbitro sui gialli** (dal `b85`, Serie A e LaLiga). Nel setup c'è un campo per il nome dell'arbitro designato. La
PitchAPI non lo dà prima del fischio: il 16 ottobre 2026, 6 partite su 6 del giorno dopo senza. Lo Scanner prende da
`arbitri.json` le sue ultime 80 partite nella lega prima di quel giorno, e ne fa il rapporto fra i gialli veri e quelli
attesi dalla media della lega. Poi moltiplica i gialli attesi per `R^b`, coi `b` del test registrato: 0.96 in Serie A, 0.72
in LaLiga. La tabella viene dalla PitchAPI (3.940 partite dal 2021/22), non da Footiqo, che non si ridistribuisce. Il test
rifatto con lei, sulle partite del test registrato: conteggio dei gialli −18.5‰ (`z = −2.97`), meglio in tutte e due le
leghe. Senza arbitro non cambia niente. Vedi *Gli arbitri e i gialli: la regola*, «Nello Scanner (`b85`)».

**1X2 del motore, prima del maestro.** Col motore `b48` il pick azzecca il 52.7% (±1.4) contro il 43.0% del «gioca sempre in
casa» sulle cinque leghe: 52.7% contro 40.2% in Serie A, 52.7% contro 43.1% in Premier, 53.2%
contro 45.8% in LaLiga, 52.5% contro 42.0% in Bundesliga, 52.3% contro 43.9% in Ligue 1, fermo da
venti build. Il valore sta nella **fascia alta**, che la card mostra con la resa misurata in
copia conforme dello Scanner (dal `b49`: 5230 partite delle cinque leghe, 2023/24–2025/26, una
stagione per file, motore `b48`; vedi *Le tabelle col `b48`*):

| soglia sul pick | partite | quota del calendario | azzecca | ±2se | `b47`, stesse partite |
|---|---|---|---|---|---|
| ≥50% | 2738 | 52% | 61.7% | 1.9 | 62.5% su 48% |
| ≥55% | 1983 | 38% | 66.0% | 2.1 | 67.6% su 33% |
| ≥60% | 1379 | 26% | 69.3% | 2.5 | 71.3% su 22% |
| ≥65% | 854 | 16% | 73.2% | 3.0 | 75.6% su 13% |
| ≥70% | 480 | 9% | 77.1% | 3.8 | 80.6% su 7% |

Per lega, ≥50 / 55 / 60 / 65 / 70: Serie A 61.2 / 64.2 / 67.7 / 70.4 / 71.4% su 50 / 37 / 25 /
13 / 6% del calendario; Premier 61.2 / 65.2 / 66.6 / 69.5 / 77.1% su 59 / 43 / 31 / 21 / 12%;
LaLiga 63.8 / 68.8 / 74.3 / 79.3 / 83.9% su 51 / 38 / 26 / 17 / 11%; Bundesliga 62.8 / 67.9 /
71.1 / 75.8 / 78.9% su 50 / 37 / 25 / 17 / 10%; Ligue 1 59.0 / 63.7 / 67.0 / 70.8 / 66.1% su 51 /
33 / 23 / 13 / 6%. Sopra ogni soglia c'è più calendario e un paio di punti in meno di resa: le
probabilità del `b48` sono più aperte (vedi *Calibrazione 1X2* qui sotto), non peggiori.

**Fuori dai cinque campionati le soglie non valgono** (`b52`: 3495 partite di Eredivisie, Liga
Portugal e Championship col `b48`, in copia conforme). Il pick prende il 50.5% contro il 43.7% del
«sempre in casa»; sopra il 55 / 60 / 65 / 70% il 69.0 / 73.6 / 77.6 / 82.6%, ogni soglia sopra la
card oltre 2se, su 32 / 22 / 16 / 11% del calendario. E le tre leghe sono lontanissime fra loro:
sopra il 55% la Championship prende il 64.8% nel 17% delle partite (su tutte 46.3%, AUC di `1` e
`2` 0.628 / 0.621: è una lega equilibrata), l'Eredivisie il 68.7% nel 47% (su tutte 53.7%), la
Liga Portugal il 72.4% nel 43% (su tutte 55.0%, AUC 0.757 / 0.775). Dal `b52` card e mega-prompt
dicono che le soglie valgono per i cinque campionati, danno quelle misurate per queste tre, e
nelle altre leghe dicono che non sono misurate. Anche `CONF_1X2_TABLE` lì non regge (vedi *Da
fare*). Sulle quattro leghe del `b53` (2. Bundesliga, First Division A, Premiership scozzese,
Super League svizzera, 3202 partite) le soglie invece stanno tutte dentro i 2se (≥55 / 60 / 65 / 70:
66.2 / 69.9 / 73.6 / 78.7%), ma su meno calendario (29 / 19 / 12 / 7%), e anche lì le leghe si
separano: sopra il 55% la 2. Bundesliga ha il 16% delle partite, la Scozia il 41%. Dal `b53`
`PICK_RESA.fuori` ha tutte e sette le leghe.

**Le leghe mai viste** (dal `b74`). Tre batch nuovi (33 file, 7.645 partite, tutte in copia conforme)
e i batch del `b61` e del `b62`, che lo Scanner non usava: `PICK_RESA.fuori` passa da 7 a 38 leghe,
quelle con almeno 50 partite col pick sopra il 55%. Lì lo Scanner dice quanto esce il pick invece di
«lega mai misurata», col suo errore e le stagioni. Sulle 24 leghe dei tre batch nuovi il pick prende il
48.7% (probabilità media 49.4%) e sopra il 55% il 62.1% ±2.3, sotto il 66.0% della card: fuori dai
cinque campionati le soglie non valgono, come nel `b52`. Lega per lega va dal 47.0% (A-League) al 73.0%
(Süper Lig). Rischio sorpresa e livello dei gol reggono; le etichette dei mercati sui numeri promettono
più di quanto rendono. Vedi *Le leghe mai viste*.

**La confidence dell'1X2 è la probabilità** (dal `b53`). La tabella misurata nel `b38` alzava le
probabilità timide di allora; col `b48` sono quasi calibrate, e la tabella le alzava troppo. Sulle
quattro leghe mai aperte la probabilità nuda la batte in quattro su quattro (−0.00220 di Brier,
`z = −4.09`). Resta un difetto, fuori dai cinque campionati: fra il 45 e il 55% il pick esce 3–6
punti meno della sua probabilità (sulle quattro leghe 47.4 → 44.5 e 52.4 → 46.1).

**Dove vanno gli errori, e dove sta il margine.** Sulle cinque leghe (5230 partite) il pick
sbaglia il 47.2% (47.3% col `b48`): 25.6 punti sono pareggi (il pick non gioca mai `X`, e `pX` non si prevede)
e 21.6 sono vittorie dello sfavorito. Anche indovinando sempre chi vince fra le partite non
pari si arriverebbe al 74.4%. Le sorprese non si anticipano con forma, momento dell'Elo,
riposo o fortuna sotto-xG (vedi *Cosa è già stato provato*): l'unico segnale è il disaccordo
fra modello ed Elo, +0.57 punti di prese. Il margine vero è la selezione: giocando il
100 / 50 / 30 / 20 / 10% del calendario, in ordine di probabilità del pick, si prende il
52.8 / 62.0 / 68.6 / 72.8 / 78.2%. Col `b48`, ordinando dentro ogni file di stagione, 52.7 / 62.0 /
69.3 / 71.8 / 76.2% contro 52.8 / 62.0 / 68.8 / 72.4 / 79.1% del `b47` sulle stesse partite: il 10%
più alto perde 2.9 punti (±2.4), quasi tutti su partite contro una neopromossa; sulle tre leghe
nuove non si ripete (−0.3 ±2.0), e la voce è chiusa (vedi *Le tre leghe nuove col `b48`: la
regola*).

**Le sorprese** (dal `b64`). Sotto il verdetto 1X2 lo Scanner dice il rischio sorpresa, con quante
volte lo sfavorito ha vinto nelle partite come quella (23.278 partite di 24 leghe). Le probabilità le
sorprese le contano già giuste (sfavorito al 30–35%: vince il 32.3%); l'unico segnale che aggiunge
qualcosa è il disaccordo fra modello ed Elo sul favorito, +2.4 punti allo sfavorito a pari
probabilità, uguale nelle dodici leghe dove è stato cercato e nelle altre dodici. **ALTO** (una partita
su sei: disaccordo e sfavorito al 25% o più) vuol dire sfavorito 33–39%, favorito 34–40%. Dal `b77` il maestro mette il
disaccordo nelle probabilità, e ALTO resta solo col disaccordo e lo sfavorito al 35% o più (una partita su 35), dove vince
il 36.0%. Un rating
sugli xG (vedi *Il rating sugli xG: la regola*) non passa il test e non anticipa le sorprese. Contro
le quote l'avviso non aggiunge niente: il mercato il disaccordo lo conosce già. Senza quote, nelle
partite ALTO le proposte del tabellone dalla parte del favorito rendono 3.5 punti meno di quanto
promettono. Dal `b70`, con le quote dell'1X2, il riquadro dice il rischio delle quote: lo sfavorito è quello
delle quote, le frequenze sono misurate sulle probabilità con le quote (11.902 partite di 12 leghe; dal
`b71` anche lì per accordo fra modello ed Elo, come senza quote), e il rischio non arriva mai ad ALTO,
perché con le quote lo sfavorito non vince una volta su tre in nessuna fascia (al 30% o più vince il
31.2%, col disaccordo il 30.7%). Fino al `b69` restava quello del motore, e in 4 partite ALTO su 10
dava come sfavorita la squadra che il pick con le quote, subito sopra, dava vincente. Vedi *L'avviso di
sorpresa*.

**La giornata** (dal `b65`). Un bottone analizza tutte le partite del turno di una lega dalla data
scelta, ognuna col giro completo dello Scanner; poi si passa dall'una all'altra coi bottoni, a
cache calda (nessuna chiamata, un decimo di secondo sul banco). In cima un elenco con 1X2, pick,
rischio sorpresa e proposta in cima al tabellone di ogni partita, da ordinare per orario, pick più
sicuro o rischio sorpresa. Non cambia nessun numero: ogni partita stampa quello che stampa
analizzata da sola (verificato dal banco, scrittura per scrittura). Vedi *La giornata*.

**In breve e le schede** (dal `b66`). Chiesti dall'utente dopo due giri di proposte grafiche, nello
stile di prima («quella originale mi piace di più»). Sotto la partita un riquadro dice quello che
serve per decidere: il pick (con le quote se ci sono) e quante volte esce un pick così, il rischio
sorpresa, le tre proposte migliori del tabellone e le formazioni. L'analisi è divisa in sette
schede (Partita, Tabellone, Squadre, Statistiche, Mercati, Prompt, Dati) invece che una pagina sola,
e il tabellone è un elenco: prima le proposte con un verdetto, le altre chiuse sotto. Non cambia
nessun numero. Vedi *La grafica dello Scanner*, «Cosa cambia nel `b66`».

**Il primo gol** (dal `b75`). La card «Primo gol» usa per tutte le partite la stessa quota dei gol nei
primi 30 e 45 minuti (26.8 e 44.6%), invece di quella presa dai minuti dei gol delle due squadre, che era
rumore. La regola era registrata prima: su 11.633 partite di 36 leghe −7.30‰ di logloss (`z = −4.93`),
meglio in 29 leghe su 36. Ora la card è calibrata, ma distingue poco le partite (AUC 0.53): vale poco più
della frequenza della lega. Vedi *La card del primo gol*.

**Le card di Numeri** (misura dell'11 ottobre 2026, correzioni dal `b76`). Su 1.743 partite del 2025/26 dei cinque
campionati, ogni numero delle 14 card contro il reale. Reggono 1X2, confidence, Markov, handicap, risultati esatti,
gialli, falli, Elo e le medie lunghe delle statistiche (correlazione 0.3–0.5). Goal, Over, multigol totali, tiri in
porta e primo gol sono calibrati ma valgono quanto la frequenza della lega. Non reggevano il KNN, l'Ordered Logit,
corner e rosso, i minuti dei gol delle squadre, cecchino, efficienza e palla inattiva, recuperi e Choke Index fra le
due squadre, i giudizi, il modulo, le ultime 3 e 5, lo stile e il trend. Dal `b76` 17 numeri sono ristretti o
ricalibrati (James-Stein, Gamma-Poisson, Dirichlet, logistica), con una regola registrata prima: sul 2024/25 dei
cinque campionati e il 2025/26 di sette leghe (3.976 partite) passano tutti, da `z` −2.7 (corner) a −17.1 (recuperi).
Passare vuol dire che il numero diventa onesto, non che distingue le partite: rosso e corner ora valgono quanto la
frequenza della lega. Ordered Logit e trend restano com'erano. Vedi *Le card di Numeri: la regola*.

**Il catalogo** (dal `b73`). `leghe.json` e le due copie dentro le pagine sono il catalogo di
`/leagues` del 10 ottobre 2026: 77 leghe invece di 42, e il 2026/27 di Bundesliga, Champions ed Europa
League che prima mancava. Le 35 leghe nuove non sono mai state misurate; quattro (Cina, Finlandia,
Irlanda, Romania) hanno le quote automatiche. Il catalogo non si aggiorna da solo:
`node strumenti/catalogo.js --prova` dice se l'API ha aperto qualcosa. Vedi *Il catalogo delle leghe*.

**Il tetto, sulle dodici leghe** (11.927 partite, probabilità del `b48`). Il pick prende il 51.0%
e la sua probabilità media è il 51.7%: il modello è calibrato, e con queste probabilità il 51% è
quello che ci si deve aspettare. Si perde nelle partite equilibrate: con |p1 − p2| sotto 10 punti
(21% del calendario) il pick prende il 36–38%, sopra 50 punti il 74%. `X` non è mai la più
probabile (pX al massimo 34.2%). Combinare tutto quello che il motore già calcola (le tre
probabilità, `lgModel`, `lgElo`, i sei modelli, lambda, tiri, pendenze, neopromosse, formazioni,
riposo, classifica della stagione), addestrato su undici leghe e misurato sulla dodicesima, non
indovina di più: +0.2 ±0.4 punti (vedi *Cosa è già stato provato*). Per indovinare di più serve
informazione che il motore non ha.

**Il Dixon-Coles contro i risultati** (solo misura, dopo il `b67`). Sulle 24 leghe (23.278 partite) il
livello dei gol è giusto (2.789 previsti a partita, 2.787 veri), i gol di una squadra sono previsti quanto
si può (correlazione 0.30, il tetto di Poisson), il totale meno (0.11 contro un tetto di 0.15: il lambda
totale è troppo largo). Markov e Dixon-Coles sull'1 contro 2 sono lo stesso modello; il modello e l'Elo
sbagliano in versi opposti (timido l'uno, troppo sicuro l'altro), ed è per questo che si combinano bene.
L'1X2 usa poco quello che il motore già prevede sul dominio del campo: i tocchi nell'area avversaria
previsti, insieme a pesi liberi di Elo e modello, valgono −4.9‰ di logloss fuori lega, ma sulle stesse 24
leghe su cui sono stati cercati. Regola registrata sulle partite nuove del 2026/27. Vedi *Il Dixon-Coles
contro i risultati reali*.

**Con le quote** (dal `b54`). Le quote del bookmaker sono quell'informazione. Scritte nella card
«Con le quote del mercato», il pick prende il **53.0%** invece del 51.0% sulle stesse 11.902 partite
(+1.95 ±0.56, `z = +7.00`, meglio in dodici leghe su dodici), e le soglie diventano ≥55 / 60 / 65 /
70: 67.5 / 71.1 / 74.7 / 78.6% su 37 / 27 / 20 / 14% del calendario, **uguali dentro e fuori dai
cinque campionati**. Ma è il mercato: da solo prende il 52.9%, e dato il mercato il motore pesa
meno di zero (−0.19 ±0.08 su 1 contro 2, negativo in 12 leghe su 12). Dove motore e mercato non
sono d'accordo (11% delle partite) il motore prende il 26.3%, il mercato il 43.1%. E non batte il
bookmaker: il pick con le quote, giocato sempre alla quota di chiusura, perde il 2.9% della posta;
dove il motore dà più del mercato si perde l'11–16%. Vedi *Le quote dei bookmaker: la regola*. Dal
`b55` le quote arrivano da sole da football-data.co.uk per 30 leghe (34 dal `b73`), attraverso il worker: quelle
di chiusura per le partite giocate, quelle di quando il file è pubblicato per le prossime (+1.4 punti
invece di +2.0). Vedi *Le quote automatiche*. Dal `b57` anche l'Over/Under 2.5, per le 18 leghe coi
file principali: con le quote l'Over/Under dalla parte più probabile esce il **58.9%** contro il 55.6%
del motore (11.222 partite, logloss meglio in 11 leghe su 11), e con anche l'1X2 la matrice dei gol
allineata al mercato dà Goal, Over 1.5 e 3.5 migliori del motore in 11 leghe su 11 (l'Over 3.5 in
10). Anche qui è il mercato: dato il mercato il motore pesa zero. Vedi *Le quote per gli altri
mercati: la regola*. Dal `b62`, con le quote dell'1X2 e dell'Over, anche risultati esatti, multigol e
handicap vengono dalla matrice allineata: su 4.849 partite mai viste (tre leghe nuove e il 2026/27)
sono più vicini al vero del motore in 4 blocchi su 4 (`z` da −4.8 a −8.9). Vedi *I mercati della
matrice con le quote: la regola*. Le quote del Goal (Footiqo, 1xBet, cinque campionati) non aggiungono
niente: la matrice allineata ordina il Goal meglio della sua quota, che ne correggerebbe solo il livello
(−1.7‰, `z = −1.73`). Vedi *Le quote del Goal: la regola*.

**Il motore contro il mercato** (misura dell'11 ottobre 2026). Su ogni mercato quotato (1X2, Over/Under da 0.5 a 4.5,
handicap asiatico, Goal) il mercato sta più vicino al vero del motore, e dato il mercato il motore non aggiunge niente.
Giocare la favorita del mercato alla chiusura rende −3.1% della posta, il pick del motore −5.8%; dove i due non sono
d'accordo la favorita vince il 42.7%, il pick del motore il 26.1%. Il valore del motore sta dove le quote non ci sono:
le 43 leghe senza quote automatiche, i gialli (con l'arbitro, in Serie A e LaLiga), falli, tiri, i giocatori. Il 24 ottobre,
per fascia di disaccordo, su 2.102 partite (1.767 di nove leghe che il maestro non ha mai visto): dove lo Scanner vede più
sorpresa delle quote, la sorpresa esce meno di quanto dicono le quote. Vedi *Il motore contro il mercato*.

**Le quote passate e l'undici** (misura del 24 ottobre 2026). Dove le quote della partita non ci sono ancora, un rating
delle squadre dalle quote di chiusura delle partite già giocate vale quasi quanto le quote della settimana: +1.24 punti di
prese sull'Elo su 46.177 partite di 18 leghe, e sul 2026/27 dei cinque campionati ricostruisce la chiusura meglio del
maestro (R² 0.900 contro 0.888, 0.927 insieme). Nessuna chiamata alla PitchAPI. La qualità dell'undici dai voti dei
giocatori sposta il mercato ma non le prese. Con le quote della partita nessuno dei due aggiunge niente. Nello Scanner
non c'è: vedi *Il rating dalle quote passate*.

**Battere il bookmaker** (ricerca registrata, `b58`): con questi dati no. Il mercato non va dove dice
il motore; giocare il motore alle quote di qualche giorno prima perde in CLV (−6.5% alla media, −1.3%
al prezzo migliore); il prezzo migliore contro il consenso sembra valere solo col CLV calcolato in
proporzione, che sopravvaluta gli sfavoriti (ricalibrato −8.7%, ROI −34%); in nessuna delle 27 fette
scritte prima il motore, dato il mercato, pesa più di zero. La strada che resta sono i mercati senza
quote storiche nei file (corner, cartellini). Vedi *Battere il bookmaker: la regola della ricerca*.
Nemmeno i nostri dati trovano una debolezza delle quote che regga su partite nuove: rating sugli xG,
fortuna e forma recenti, riposo, coppe europee, neopromosse (vedi *Le debolezze delle quote: la
regola*). L'Elo e il mercato indicano lo stesso favorito nell'87% delle partite, e dato il mercato l'Elo
pesa meno di zero.

**Formazioni e stanchezza.** Dal `b43` il motore sa chi manca oggi rispetto all'undici
abituale, dal `b44` quanti giorni di riposo ha ogni squadra contando le coppe europee (card
«Formazioni e stanchezza», sezioni CSV `FORMAZIONI` e `STANCHEZZA`). Col batch `b47` le due
regole scritte prima **non sono passate**: l'indice delle formazioni ha il segno giusto in tutte
le leghe ma vale −0.0004 di logloss (`z = −0.72`) e abbassa le prese; la stanchezza peggiora fuori
lega. Restano a schermo come informazione. Il secondo giro delle formazioni, dalla sesta
giornata e su tre leghe mai viste, non passa neppure (+0.00019). Vedi *Formazioni e assenze* e
*La stanchezza*.
Dal `b46` la card dice quando la formazione probabile è solo l'ultimo undici, e con la
confermata mostra chi è cambiato rispetto alla probabile vista prima (vedi *La formazione
probabile*).

**Neopromosse.** Fino al `b47` l'Elo le faceva entrare a 1500 o le tirava verso 1500, cioè
verso la squadra media, e la loro vittoria (1 contro 2) usciva 7.3 punti sopra il vero. Dal
`b48` una squadra che entra nella lega parte dalla media dei rating finali delle squadre uscite
la stagione prima, chi torna dopo più di 180 giorni regredisce verso quel livello, e la
pendenza dell'Elo non legge più i salti della regressione come forma. Sulle cinque leghe il
residuo va a −0.5 ±2.6 punti e la logloss 1 contro 2 migliora di 0.0037 (`z = −2.64`); sulle tre
leghe nuove non peggiora (−0.00076). Le prese non si muovono: il pick contro una neopromossa era
già il pick. Vedi *Le neopromosse*.

**Giocatori.** Dal `b45` una card mostra, per i giocatori della rosa di oggi, quante volte hanno
superato una soglia (falli subiti e commessi, tiri, tiri in porta, gialli, gol, assist,
contrasti) nelle ultime 30 partite di campionato e nelle loro ultime 5 da titolare. Sono
frequenze descrittive, non misurate contro il reale. Vedi *Le statistiche dei giocatori*.

**Grafica.** Dal `b59` lo Scanner ha una grafica nuova: barra delle sezioni fissa, il verdetto 1X2
in tre riquadri con una barra, le card di approfondimento che si aprono a richiesta (sul telefono la
pagina passa da 20.483 a 8.279 px). Motore, id e numeri sono quelli del `b58`. Dal `b60` anche la
card dei giocatori: il mercato si sceglie con le pastiglie, e ogni squadra ha la sua lista con la
frequenza, una barra e le ultime 5 a pallini. Dal `b61` quella delle formazioni: un riquadro per
squadra, e chi manca detto per nome. Dal `b66` il riquadro «In breve», le schede e il tabellone a
elenco. Dal `b69` la grafica «Nocturne» del progetto Claude Design dell'utente, con le animazioni: il
dock in fondo, l'anello dell'analisi in corso, Numeri a fisarmonica col numero chiave, la home e il
Comparatore negli stessi colori. Dal `b78` le regole di taste-skill: Geist e Geist Mono al posto di Inter,
zinc neutro scuro e chiaro con un solo accento smeraldo al posto del blu-viola, niente emoji, lineette lunghe,
etichette maiuscole, bagliori, rimbalzi e numeri che contano; nella home lo scarico di tutte le statistiche
di una partita. Dal `b79` le regole di impeccable sopra quelle di taste: contrasti da 4.5:1 anche nel tema
chiaro, testo mai sotto i 12 px, la lega accanto alla data invece che sopra il titolo, e le animazioni ridotte a
transizioni brevi più un solo momento d'autore, il verdetto che si compone a fine analisi. Vedi *La grafica
dello Scanner*, «Cosa cambia nel `b78`» e «Cosa cambia nel `b79`», e *La home e lo scarico di una partita*. Dal
`b80` le animazioni seguono le skill di Emil Kowalski (cambio di scheda istantaneo, il foglio «Altro» come un
drawer che si chiude anche trascinandolo) e le pagine si comportano da app sul telefono (skill `mobile-native`):
vedi «Cosa cambia nel `b80`». Dal `b81` le animazioni rare sono più lunghe (il foglio, la fine dell'analisi,
l'entrata della partita, la fine della giornata, l'apertura della home), i trascinamenti finiscono con una molla, la
partita della giornata si scorre col dito e le fisarmoniche si aprono in altezza: vedi «Cosa cambia nel `b81`». Dal
`b92` la voce da stadio di Toto-Amici: vedi «Cosa cambia nel `b92`».

**La selezione vale più dell'accuratezza.** Prima di aggiungere una feature, chiedersi se
il segnale non sia già nell'output, solo mal etichettato.

**Tabellone.** Ordina per **scarto dal base rate della lega**. Sulla proposta migliore di
ogni partita rende +17.6 punti sopra il giocarla alla cieca come la stampava il `b40`, +18.9
col `b41` (che ridà la base ai mercati sui numeri), contro +11.7 del vecchio ordinamento per
probabilità. Col `b48` sulle cinque leghe +16.8 (±1.3; `b47` sulle stesse partite +16.4). Lo
stesso scarto rende molto di più nell'1X2 (FORTE +27.5) che nei mercati gol (+1.0; +2.3 dal `b63`) o sui numeri
(+7.2): dal `b50` l'etichetta di ogni riga dice quanto rende il suo tipo di mercato, mentre
l'ordine resta per scarto, perché ordinare per guadagno atteso non sceglie meglio (vedi *Il
tabellone per famiglia di mercato: la regola*). Vedi *Il tabellone ordinava per la colonna
sbagliata*. Dal `b58`, con le quote dell'1X2, il tabellone si ridisegna con le probabilità con le quote
(1X2 e doppie chance, e Over/Under e Goal se c'è anche l'Over; i numeri restano del motore) e con le
rese misurate su quelle: la proposta in cima rende +14.6 contro +12.9 sulle sette leghe mai guardate,
+19.2 contro +16.8 sui cinque campionati. Vedi *Il tabellone con le quote: la regola*.

**Calibrazione 1X2.** Col `b48` la timidezza è quasi sparita: pendenza 1 contro 2 del prodotto
finito 1.053 ±0.041 sulle cinque leghe (Serie A 1.151, Premier 1.012, LaLiga 1.064, Bundesliga
1.086, Ligue 1 0.948), contro 1.143 ±0.045 del `b47` sulle stesse partite. Buona parte veniva
dalle neopromosse sopravvalutate: il pick contro di loro rendeva più del previsto in tre fasce su
quattro (+5.8, +5.1 e +10.6 punti sotto il 55%, fra 55 e 65 e sopra il 70%). Prima del `b48`: pendenza 1.249 ±0.098 (1 contro 2)
sul prodotto finito in Serie A, 1.120 in Premier, 1.150 in LaLiga e Bundesliga, 1.038 in
Ligue 1. La timidezza sta nel modello (`lgModel` 1.637 / 1.309 / 1.481 / 1.374 / 1.149), non
nell'Elo (1.119 / 1.018 / 1.017 / 1.035 / 0.957). Pesare di più il modello e scalare di più
l'Elo (0.40 / 2.00) la toglie dove c'è, −0.005 di logloss sulle cinque leghe (`z = −4.07`),
ma **non ha passato il test registrato**: in Ligue 1, dove il prodotto è già calibrato, non
migliora (+0.0004). Il secondo giro, sopra l'Elo corretto del `b48` e su tre leghe mai viste,
non passa neppure (`z = −0.89`): sopra l'Elo corretto non c'è quasi più niente da raddrizzare.
Resta 0.75 / 1.25. Vedi *Peso e scala dell'Elo insieme: il candidato registrato*.

**Mercati gol.** Due muri distinti. *Ordinamento*: AUC dell'Over 2.5 fra 0.51 e 0.60 a
seconda del campione (0.552 in copia conforme, GG 0.532), e l'unica feature che l'ha spostato
è `sum_sot`. *Livello*: l'Over 2.5 previsto sta 3.4 punti sotto il reale in Serie A (44.2%
contro 47.6%), 5.2 in Premier (53.7% contro 58.9%), 1.0 in LaLiga, **7.1 in Bundesliga**
(55.2% contro 62.3%) e 1.1 in Ligue 1, il GG 3.0 / 5.1 / 5.1 / 4.4 / 0.0. Più una lega segna per NPxG, più il
lambda resta corto: la radice è la media NPxG di lega (vedi *Da fare*, punto 4);
`LEAGUE_HALFLIFE_DAYS` ne copre una parte. Sulle tre leghe nuove (`b52`) lo stesso: Over 2.5
previsto sotto il reale di 4.2 punti in Championship, 3.2 in Eredivisie e 5.8 in Liga Portugal,
il GG di 4.8 / 3.7 / 5.3; AUC dell'Over 0.574 / 0.560 / 0.599, del GG 0.559 / 0.533 / 0.538.
Sulle quattro del `b53` l'Over sta sotto di 4.2 (2. Bundesliga), 6.1 (Scozia) e 5.1 (Svizzera), sopra
di 1.5 in Belgio. **Dal `b63` il livello è corretto** (`GOALS_LEVEL = 1.051` sui lambda di ruolo): su
nove leghe mai aperte l'Over previsto passa da 49.0 a 52.3% (reale 52.8%) e il Goal da 51.5 a 54.0%
(reale 53.8%). Resta lo sbaglio lega per lega (gol/lambda da 0.88 in Argentina a 1.10 in Norvegia), e
resta il muro dell'ordinamento. Vedi *Il livello dei gol: la regola*.

**Mercati sui numeri.** Discriminano meglio dei gol: in copia conforme gialli 0.647 di AUC,
corner 0.574, tiri in porta 0.556 in Serie A, calibrati in media (previsto contro reale
55.2/54.4, 45.6/45.4, 44.1/44.1). In Premier gialli 0.565, tiri 0.578, corner 0.518; in
LaLiga 0.579, 0.605, 0.568; in Bundesliga 0.576, 0.568, 0.540; in Ligue 1 0.577, 0.587,
0.508. **Ma il loro riferimento di lega sbaglia da lega a lega** (vedi *Da fare*): in LaLiga
i gialli sembrano giocabili quasi sempre e non lo sono, in Bundesliga i corner previsti
stanno 9 punti sopra il vero. Dal `b38` sono nel tabellone, dal `b41` anche quando la coppia
non è sovradispersa, dal `b42` i tiri in porta tengono conto dello squilibrio. Sulle tre leghe
nuove (`b52`) il riferimento sbaglia di nuovo, in versi diversi: gialli Over 3.5 previsti 44.2%
contro 36.0% veri in Eredivisie (3.42 contro 3.00 a partita) e 65.4% contro 69.6% in Liga
Portugal; corner Over 9.5 61.5% contro 56.7% in Eredivisie e 50.7% contro 55.6% in Championship.
I tiri in porta tengono (40.7 / 40.6, 64.0 / 64.1, 47.1 / 45.1). AUC gialli / tiri / corner:
Championship 0.535 / 0.554 / 0.547, Eredivisie 0.546 / 0.550 / 0.527, Liga Portugal 0.574 /
0.612 / 0.553. Mettere al posto del riferimento la frequenza vera della lega vale poco: la
previsione cambia solo dove sbagliava di molto, il tabellone non guadagna (vedi *Il riferimento
di lega vero: misurato*). Il limite di questi mercati è che ordinano poco, non la base. **L'arbitro** sposta
i gialli in Serie A e LaLiga: col suo rapporto sulle partite precedenti il conteggio dei gialli migliora
di 18.9‰ (`z = −3.37`) sul 2025/26 e 2026/27, test registrato. Nello Scanner dal `b85`: si scrive il nome nel setup. Vedi *Gli
arbitri e i gialli: la regola*.

**Pareggio.** Non si prevede abbastanza da giocarlo: in copia conforme `pX` ha AUC 0.562
in Serie A (0.561 / 0.580 / 0.542 nelle tre stagioni; 0.487 sul vecchio campione), 0.547 in
Premier, 0.584 in LaLiga, 0.551 in Bundesliga e 0.544 in Ligue 1 (e 0.537 / 0.570 / 0.624 in Championship, Eredivisie e Liga Portugal), ma sta quasi sempre fra 25 e 30% e il suo scarto dal base rate
non passa mai +7.1. Trascina con sé il `12`.

**Campioni su cui si è misurato:**

| campione | partite | note |
|---|---|---|
| **Il rating dalle quote passate** | **2.211 · 6.296** | Il test registrato del 10 novembre 2026 (vedi *Il rating dalle quote passate: la regola*). Esplorazione: le partite del batch del `b94` che il maestro non ha visto (Super League svizzera, Liga I, il 2026 di Cina, Finlandia e Irlanda, il 2026/27 delle sue leghe dopo il taglio), con la chiusura di football-data dell'8 novembre (`batch/fd-nov`). Test: `batch/b94/livello` (Austria, Danimarca, Messico, Norvegia, Svezia, MLS, Giappone, Argentina, Brasile, 2023–2025) con la chiusura dei file `new` scaricata il 10 novembre. Da qui queste partite sono guardate anche contro le quote di chiusura |
| **Il batch completo del `b94`** | **31.969** | Rifatto dal 28 al 31 ottobre 2026, chiesto dall'utente per ristudiare i numeri (i batch vecchi non erano più sul computer della sessione): batch automatico del `b94` con `--scritture`, 115 file in `batch/b94/`, 31.969 partite su 31.969 in copia conforme, ID unici in tutte le cartelle, Elo rifatto dall'archivio identico in 115 file su 115, circa 210.000 chiamate in quattro giorni, nessuna fallita. Sono le 24 leghe dei batch di riferimento, coi cinque campionati, le sette leghe, League One, League Two e Süper Lig anche col 2026/27 giocato (fino al 25 ottobre), più le 25 del `b74` (il 2026 delle dieci leghe fino al 31 ottobre). I totali delle stagioni chiuse sono quelli dei batch di prima. Il 2026 delle nove leghe del livello dei gol è in `batch/disaccordo` (`b90`, stessi numeri). Fuori dalle misure, come prima, Super League 1 greca 2025/26 e Saudi Pro League 2023/24. Nessuna domanda nuova aperta: le leghe restano guardate per quello per cui lo erano già. Le partite del 2026/27 dal 3 ottobre sono del test dei tocchi in area, e lì i tocchi non si guardano. Il maestro è allenato su 14 di queste leghe (i cinque campionati, Championship, Eredivisie, Liga Portugal, 2. Bundesliga, Belgio, Scozia, League One, League Two, Süper Lig), dal 2023/24 al 2026/27 giocato fino a inizio ottobre: lì le sue probabilità vanno misurate fuori lega, come nel `b77`. Trovato strada facendo: in Serie A 2026/27 il clamp dell'HFA morde su 52 partite su 82 (grezzo da 25 a 32, tenuto a 30). Ristudiato per tutto dal 31 ottobre al 2 novembre 2026: vedi *Il ristudio del batch del `b94`* |
| **Le giocate** | **47.662 · 1.118** | Solo descrittivo del 26 ottobre 2026 (vedi *Tutte le giocate*). Le quote di chiusura di football-data di 18 leghe, 2017/18-2026/27 (`batch/fd`, come per il rating dalle quote passate): quanto escono le 22 giocate. 1.118 quote reali di Serie A, giornate 1-7 del 2026/27 (un JSON dato dall'utente, fuori da git): il margine delle quote. Il maestro su `batch/2627b89` e `batch/disaccordo` |
| **Il disaccordo con le quote** | **1.990 · 335** | Solo descrittivo del 24 ottobre 2026 (vedi *Il motore contro il mercato*, «Quando lo Scanner e le quote non sono d'accordo»). Il 2026 di Allsvenskan, Eliteserien, J. League, MLS, Liga Profesional e Série A brasiliana e il 2026/27 di Bundesliga austriaca, Superligaen e Liga MX col `b90` (`batch/disaccordo`), 1.990 su 1.990 in copia conforme, Elo identico su ogni file, 20.668 chiamate: mai usate per il maestro né aperte per altro. Più il 2026/27 dei cinque campionati (`batch/2627b89`). Guardato solo l'1X2 dello Scanner contro la chiusura di football-data, e il 26 ottobre per livello del rischio sorpresa (vedi *L'avviso di sorpresa*) |
| **Il confronto contro squadre simili** | **7.392** | Solo esplorazione del 24 ottobre 2026 (vedi *Il confronto contro squadre simili*). `/stats` e `/advanced` di tutte le partite di lega di 11 campionati dal 2024/25 (`batch/stile`, 17.183 chiamate), con le quote di chiusura di football-data: guardati KNN, stili e residui sul mercato di 1X2, pareggi e Over 2.5; poi la card con tutte le 30 partite e altre metriche (4.112 partite) |
| **Le quote passate e l'undici** | **46.177 · 340 · 3.596** | Solo esplorazione del 24 ottobre 2026 (vedi *Il rating dalle quote passate*). I file di football-data di 18 leghe, 2017/18–2026/27 (`batch/fd`), misurati dal 2019/20: guardati 1X2 e prese per il rating dalle quote passate. Il 2026/27 dei cinque campionati col `b89` (`batch/2627b89`), 340 su 340 in copia conforme, Elo identico su ogni file, 7.516 chiamate: maestro contro rating. `/lineups` e `/players` dei cinque campionati dal 2024/25 (`batch/giocatori`, 7.934 chiamate): la qualità dell'undici. Per un test di queste due domande servono leghe e partite nuove |
| **Il 2026/27 dei cinque campionati col `b85`** | **335** | Premier 68, LaLiga 86, Ligue 1 61, Bundesliga 51, Serie A 69, le partite giocate fino al 21 ottobre 2026: batch automatico del `b85` (`batch/2627b85`), 335 su 335 in copia conforme, Elo identico su ogni file, 7.491 chiamate in 15 minuti. Aperte per il rischio sorpresa, livello e sfavorito che vince (vedi *L'avviso di sorpresa*, «Sul 2026/27»), e per il confronto con le quote di chiusura (vedi *Il motore contro il mercato*, «Il 2026/27»). Sono partite del test dei tocchi in area (dal 3 ottobre): lì i tocchi non sono stati guardati |
| **Le cinque leghe col `b48`** | **5230** | **il riferimento dal `b49`** per soglie, confidence e tabellone: batch automatico `b48`, stesse stagioni e partite delle righe sotto, 5230 su 5230 in copia conforme, Elo rifatto dall'archivio identico su ogni file |
| **Le quattro leghe del `b53`** | **3202** | 2. Bundesliga 908, First Division A 931, Premiership scozzese 683, Super League svizzera 680, 2023/24–2025/26: batch automatico del `b52`, 3202 su 3202 in copia conforme, Elo identico su ogni file; `/advanced` assente sul 2023/24 di Scozia e Svizzera. Aperte solo per il test della confidence nuda; il tabellone non è mai stato guardato |
| **Le tre leghe nuove col `b48`** | **3495** | Championship 1659, Eredivisie 923, Liga Portugal 913, 2023/24–2025/26: batch automatico del `b51` (probabilità del `b48`), 3495 su 3495 in copia conforme, Elo rifatto dall'archivio identico su ogni file; `/advanced` assente sul 2023/24 di Championship e Liga Portugal. La sezione `TABELLONE` non è mai stata guardata |
| **Le nove leghe del livello dei gol** | **6472** | Bundesliga austriaca 582, Superligaen 574, Liga MX 667 (2023/24–2025/26), Eliteserien 715, Allsvenskan 715, MLS 1581 (2023–2025), J. League 756 (2024–2025), Liga Profesional 508, Série A brasiliana 374 (2025): batch automatico del `b62`, tutte in copia conforme, Elo identico su ogni file. Aperte solo per il test del livello dei gol (`b63`); le partite dal 2025 anche per la card del primo gol (`b75`) |
| **Le cinque leghe, giro registrato** | **1743** | Il 2025/26 dei cinque campionati col batch del `b75` e `--scritture` (`batch/numeri`): ogni numero a schermo e i valori estratti da ogni partita dello storico, 1.743 su 1.743 in copia conforme, Elo identico su ogni file. Guardate per tutte le card di Numeri. Vedi *Le card di Numeri* |
| **Il test delle card di Numeri** | **3976** | Il 2024/25 dei cinque campionati e il 2025/26 di Championship, Eredivisie, Liga Portugal, 2. Bundesliga, First Division A, Premiership scozzese e Super League svizzera, col batch del `b75` e `--scritture` (`batch/numeri-prova1`, `batch/numeri-prova2`), 3.976 su 3.976 in copia conforme, Elo identico in 12 file su 12. Aperte solo per il test delle correzioni di Numeri (`b76`); già viste prima per 1X2, quote e tabellone. Vedi *Le card di Numeri: la regola* |
| **Le leghe mai viste del `b74`** | **7645** | 33 file di 25 leghe: A-League, Indian Super League, Saudi Pro League 2023/24–2025/26 e K League 1 2024–2026; il 2026 giocato di dieci leghe a calendario solare; il 2025/26 di undici leghe europee, con una sola stagione alle spalle. Batch automatico del `b73`, tutte in copia conforme, Elo identico su ogni file. Super League 1 greca 2025/26 e Saudi Pro League 2023/24 senza stagione alle spalle: fuori da ogni misura. Guardate per 1X2, soglie, sorpresa, gol, numeri e tabellone senza quote (solo descrittivo); le rese del pick sono in `PICK_RESA.fuori`; anche per la card del primo gol (`b75`); per chi fa più corner, test registrato del 16 ottobre 2026. Vedi *Le leghe mai viste* |
| **League One, League Two, Süper Lig e il 2026/27** | **4879** | League One 1653, League Two 1656, Süper Lig 1018 (2023/24–2025/26; il 2023/24 con una sola stagione alle spalle) e le partite giocate del 2026/27 di dieci leghe (552): batch automatico del `b61`, tutte in copia conforme, Elo identico su ogni file; `/advanced` assente su League One e League Two. Aperte solo per il test dei mercati della matrice con le quote (`b62`); le partite dal 2025 di League One, League Two e Süper Lig anche per la card del primo gol (`b75`) |
| **Serie A 2023/24 → 2025/26** | **1134** | **il riferimento**: export `b40`, 1134 su 1134 in copia conforme, una stagione per file, storico 30, `lgN` ≥ 760; `/advanced` assente sul 2023/24 (`riserva-k-motore`) |
| **Premier 2023/24 → 2025/26** | **1135** | **il riferimento**: export `b41`, 1135 su 1135 in copia conforme, una stagione per file, storico 30, `lgN` ≥ 760, `/advanced` su tutte e tre le stagioni |
| **LaLiga 2023/24 → 2025/26** | **1134** | **prima lega di prova del candidato Elo**: export `b41`, 1134 su 1134 in copia conforme, `lgN` ≥ 759; `/advanced` assente sul 2023/24 |
| **Bundesliga 2023/24 → 2025/26** | **912** | **seconda lega di prova**: export `b41`, 912 su 912 in copia conforme, 18 squadre quindi `lgN` ≥ 611; `/advanced` assente sul 2023/24 |
| **Ligue 1 2023/24 → 2025/26** | **915** | **terza lega di prova**: export `b41`, 915 su 915 in copia conforme; da 20 a 18 squadre nel 2023/24, quindi `lgN` 760 / 686 / 612 al minimo; `/advanced` assente sul 2023/24 |
| Serie A 2021/22 → 2025/26 | 1882 | motore post-`b30`; `/advanced` assente sulle tre stagioni più vecchie; storico 30, ma file con tre stagioni ciascuno (non copia conforme). Superato dalla riga sopra |
| Serie A + Premier + LaLiga 2025/26 | 1133 | post-`b18`, con `/advanced` |
| le tre sopra + Bundesliga + Ligue 1 2025/26 | 1743 | export `b14`, **pre-`b18`**: lega congelata a 1.50/1.20 |

LaLiga, Bundesliga e Ligue 1 sono servite nel `b41` a due test scritti prima di guardarle:
uno passato (lo squilibrio sui tiri), uno no (il candidato Elo). Da qui in poi non sono più
leghe vergini: un test nuovo vuole leghe nuove. Meno di due leghe non bastano a spedire una
costante: è l'errore che ha prodotto quattro falsi positivi di fila. Eredivisie, Liga Portugal e
Championship sono servite a quattro test (formazioni, neopromosse, peso dell'Elo, coda alta e
soglie): restano vergini solo per il tabellone.

### Le otto cose che più facilmente fanno perdere una giornata

1. `_base` **non** è una media di lega: è una media della **coppia**, e correla 0.84 col
   numeratore. → *La baseline di coppia*.
2. L'**AUC dei mercati gol non si legge mai aggregata** fra leghe: i base rate diversi la
   gonfiano (Over 2.5: Serie A 45.8%, Premier 55.0%).
3. Il CSV scrive le probabilità a **una cifra decimale**: ±0.05 punti su ogni Brier, e i
   confronti con una soglia sbagliano al confine.
4. Il lambda è **inversamente proporzionale** alla media gol di lega. Prima di dedurre una
   direzione, scrivi la formula.
5. In `predictStat` **`k` alto = MENO shrinkage**; in `SHRINK_K` e `SHRINK_LAM_K` è
   l'opposto. → *Convenzioni del motore*.
6. Lo scope `role` è un **sottoinsieme** di `overall`: con `limit = 30` (default dal `b40`)
   sono circa 15 partite, non 30. → *Il campione di ruolo è un sottoinsieme*.
7. `SHRINK_LAM_K` **non tocca l'1X2**: sta solo sui lambda di ruolo, e `ENS_SCOPE_W = 1`
   manda l'1X2 su quelli completi. Chi la ritara per l'1X2 sposta i **mercati gol**.
8. Una probabilità alta **non è una proposta**: `12` al 73% è il base rate della lega.
   Conta lo **scarto dal base rate**.

## Come funziona il motore

**La catena.** `aggregaTeam` scarica lo storico di una squadra (`history-limit`, default
30 dal `b40`, dentro una finestra di 500 giorni) e per ogni partita estrae quanto la squadra ha
**prodotto** e **concesso**. `calcFeatures` trasforma ogni serie in
`{avg_3, avg_5, avg_10, avg_15, avg_tot, decay, std, nValid}`; `decay` (emivita 106 giorni,
`_timeDecayDates`) è il valore usato quasi ovunque. Dai lambda esce **una sola matrice
Dixon-Coles**, e da quella tutti i mercati gol: 1X2, doppie chance, GG, Over/Under,
multigol, risultati esatti, handicap asiatico. Una correzione ai lambda li muove tutti
insieme. Fuori dalla matrice c'è solo `calcAdv` (corner, tiri in porta, cartellini, falli),
con lambda propri e binomiale negativa.

**Due scope.** `overall` sono le ultime N partite; `role` sono quelle **fra queste** giocate
nel proprio ruolo (in casa per chi gioca in casa). I lambda di ruolo normalizzano sulla
media della propria sede (`LG.avgH`/`LG.avgA`): **non va aggiunto nessun moltiplicatore di
vantaggio campo**, ci sarebbe due volte.

**I lambda.** `lambda = media_sede × forza_attacco × debolezza_difesa`, dove attacco e
difesa sono NPxG divisi per la media **gol** di lega, più la componente rigori
`xG − NPxG`, più la pendenza dell'Elo (±8%, mai verificata). `rho` lo stima `estimateRho`
dalle frequenze reali di 0-0/1-0/0-1/1-1 della lega. Poi, in ordine:

1. **Shrinkage**, forma `n/(n+k)`: `SHRINK_K = 4` porta attacco e difesa verso la media di
   lega; `SHRINK_LAM_K = 3` porta i lambda **di ruolo** verso la media di lega quando le
   partite di ruolo sono poche.
2. **La seconda stima dai tiri in porta** (`goalsSotCorrection`): vedi *I gol*.
3. **L'inclinazione dall'Elo** (`eloTiltLambdas`): vedi *L'Elo nell'1X2*. Cambia il rapporto
   fra i lambda tenendo il totale identico al bit.

**L'ensemble 1X2:**

```
RUOLO    = 0.70·probsRole + 0.30·mk_ro        lambda casa/trasferta
COMPLETO = 0.70·probsOver + 0.30·mk_ov        lambda su tutte le partite
core     = (1 − ENS_SCOPE_W)·RUOLO + ENS_SCOPE_W·COMPLETO      ENS_SCOPE_W = 1
finale   = (1 − ENS_W.ol)·core + ENS_W.ol·probsOL               ENS_W.ol = 0
```

**Asimmetria deliberata**: `ENS_SCOPE_W = 1` vale **solo per l'1X2**. GG, Over/Under,
multigol, risultati esatti e handicap escono dalla matrice **di ruolo** (`dcMat = dcRole`),
perché sui gol il completo peggiora la calibrazione ovunque. Non «sistemarlo».

- **Ordered Logit**: `y* = OL_BETA·(olH − olA)` tagliato da due soglie, con
  `ol = 0.7·NPxG + 0.3·NPxGA avversario` di ruolo. Calcolato e mostrato ma **peso 0**: va
  tenuto giusto lo stesso, perché è a schermo (dal `b51` non è più nel mega-prompt).
- **KNN**: calcolato e mostrato come riferimento tattico, **non entra nell'ensemble**. Non
  descriverlo come se ci fosse. Sono due calcoli: le probabilità (riga «KNN Storico» dei modelli, CSV) vengono da
  `getSimilarMatches` sulla stessa sede; dal `b90` la card «contro squadre simili» da `similiCard`, sulle ultime 30. Non
  unirli: cambiare il primo sposta le probabilità ricalibrate nel `b76`.
- **Markov** (`markovFlow`, rate dipendenti dal punteggio): sulle 24 leghe, sui lambda completi
  dopo l'Elo, logloss 1X2 1.0098 come il Dixon-Coles. Sull'1 contro 2 è lo stesso modello (log p1/p2
  correlato 0.9998); il pareggio lo dà 1.5 punti più alto (26.7% contro 25.5% veri). Vedi *Markov,
  Dixon-Coles ed Elo*.

**Tre quarti dell'1X2 non passano dal modello.** Con `ELO_1X2_W = 0.75` si ha
`lgTarget = 0.25·lgModel + 0.75·lgElo`: qualunque correzione lato Dixon-Coles arriva
all'1X2 divisa per quattro.

### La confidence

Una probabilità **misurata sull'hit reale**, non l'accordo fra i modelli (l'accordo correlava
−0.007 con l'azzeccare).

- **1X2, dal `b53`: la probabilità del motore** (`CONF_1X2_MODE = 'nuda'`), per il pick e per
  gli esiti non scelti. Sulle quattro leghe mai aperte batte la tabella in quattro su quattro
  (vedi *Le tre leghe nuove col `b48`: la regola*, «Esito del passo dopo»). Con
  `CONF_1X2_MODE = 'tabella'` si torna alla tabella qui sotto.
- **1X2 fino al `b52`**: `CONF_1X2_TABLE`, tabella empirica per fascia (`b38`, 1882 partite),
  riconfermata in copia conforme nel `b41` (8 fasce su 8 dentro 2se) e col `b48` sulle cinque
  leghe (fuori lega né le probabilità nude né una tabella rifatta la battono). **Fuori da quelle
  cinque non regge** (`b52`, χ² 32.2 su tre leghe nuove, e la probabilità nuda la batte). Con
  `window.CONF_1X2_MODE = 'retta'` si torna alla vecchia `6.26 + 0.880·p`, che sottostimava
  fino a 8 punti dove si decide (a 62 mostrava 61, il vero era 67.5).
- **La tabella serve anche gli esiti non scelti** (le confidence di `1`, `X` e `2` a schermo
  e in `__CONF_MK`), ma era misurata sul solo pick, che non scende mai sotto il 33%. Fino al
  `b40` sotto il primo punto (37.6) restava piatta a 36: un `2` all'11% mostrava 36, e ne
  vince il 9%. Dal `b41` la tabella parte da `[0,0]`, cioè sotto 37.6 scende in linea retta
  (0.960·p). Misura: 2381 probabilità sotto 37.6, hit/p = 0.939.
- **Mercati binari**: retta `−5.06 + 1.091·p`, rimisurata nel `b38` su 22.584 proposte
  (errore massimo 2.4 punti) e nel `b41` su 7938 (errore massimo 2.5, fascia 50–60). Non si
  tocca: lo scarto per mercato (Over −4.4, GG −3.8, `12` +3.3) è il livello dei gol e la
  timidezza dell'1X2, non la retta.

### Il tabellone

`renderVerdetti` trasforma ogni coppia partita-mercato in una proposta e la ordina per
**scarto** = probabilità − base rate. Il base rate lo calcola
`leagueBaseRates(leagueId, targetTimeMs)` sull'archivio della lega stessa, con lo stesso
`_isPast` del motore e a costo zero chiamate (minimo 200 partite). Per corner, tiri e
gialli il base rate è il riferimento ancorato ai gol di lega (`MARKET_PER_GOAL ×
(avgH+avgA)`) passato per la stessa binomiale negativa, **anche quando la `k` della coppia è
infinita** (Poisson): fino al `b40` una guardia `isFinite(kk)` lasciava il mercato senza base
e fuori dall'ordinamento sul 73% delle partite per i gialli, 44% per i tiri, 23% per i
corner. Fasce (`EDGE_BANDS`): ≥20 FORTE, ≥10 GIOCABILE, ≥5 MARGINALE. Dal `b50` ogni fascia
porta il guadagno misurato **per famiglia di mercato** (1X2, gol, numeri e dal `b84` chi fa più corner: `EDGE_FAMIGLIA` dice
di quale famiglia è ogni chiave), con ±2se e numero di proposte, e ogni riga mostra quello della
sua famiglia.

### Le statistiche previste: `predictStat`

`media × sh(mio/media) × sh(concesso_avversario/media)`, con `sh(r) = 1 + k·(r − 1)` e `k`
da `STAT_SHRINK_TABLE` (default 0.50). La media è `_base`, cioè **della coppia**, non della
lega. Se manca il concesso o la media, torna la media semplice (le leghe minori spesso non
hanno `/advanced`). «Manca» vuol dire nessun valore nello storico (`nValid` 0), non un valore
nullo: senza dati `decay` vale 0, e per le metriche `additivo` 0 è un numero valido. Fino al
`b67` il controllo era sul segno, quindi per le quattro additive (`vaep`, `pv`, `avg_x`,
`avg_def_x`) «nessun dato» usciva «previsto 0», e un avversario senza dati entrava come
concesso 0 e tirava giù la previsione (in un caso di prova l'altezza difensiva 38.5 diventava
35.85). Dal `b68` la metrica senza dati è `null` (N/D), e col concesso mancante torna la media
della squadra, come per le altre.

`STAT_SHRINK_TABLE`, rifatta nel `b5` su 1133 partite di tre leghe col metodo della
pendenza (`k_nuovo = k × pendenza` di `reale ~ previsto`), 51 voci:

| famiglia | metriche e `k` |
|---|---|
| gol e tiri | `npxg` 0.54 · `xg` 0.50 · `sot` 0.50 · `xgot` 0.46 · `cor` 0.40 |
| possesso e territorio | `poss` 0.76 · `tch_box` 0.61 · `field_tilt` 0.41 · `ppda` 0.35 · `f3_entries` 0.29 · `avg_def_x` 0.10 |
| creazione | `sca` 0.34 · `sca_live` 0.41 · `gca` 0.31 · `xag` 0.24 · `chances_created` 0.39 · `key_passes` 0.39 |
| breakdown SCA | `sca_dead` 0.18 · `sca_takeon` 0.16 · `sca_foul` 0.11 · `sca_shot` 0.10 |
| passaggi | `passes` 0.54 · `prog_passes` 0.47 · `passes_box` 0.44 · `prog_pass_dist` 0.36 · `switches` 0.28 · `assists` 0.16 · `second_assists` 0.17 |
| conduzioni | `carries` 0.49 · `prog_carry_dist` 0.50 · `carry_dist` 0.48 · `prog_carries` 0.48 · `carries_f3` 0.38 · `take_ons` 0.37 · `carries_box` 0.55 |
| difesa | `aerials` 0.54 · `ppda_num` 0.53 · `ppda_den` 0.29 · `clearances` 0.30 · `tackles` 0.23 · `interceptions` 0.23 · `duels_won` 0.22 · `blocks` 0.20 · `challenges` 0.14 · `yel` 0.23 · `fouls` 0.48 |
| possession value | `xt` 0.40 · `vaep_off` 0.23 · `pv_off` 0.21 · `vaep` 0.18 · `pv` 0.15 |

Leghe discordi (spread delle pendenze > 0.35, valore tenuto prudente): `fouls`, `vaep_off`,
`pv_off`, `assists`. Il Comparatore ha una seconda tabella, `CMP_DC_SHRINK_TABLE`, usata
solo come riserva per motori pre-`b4`: non copiare valori dall'una all'altra.

**Il tetto.** Su 2266 osservazioni squadra-partita, 26 metriche su 47 sono già al 90% o più
del tetto teorico `sqrt(ICC)` di qualunque modello pre-partita (`npxg`: tetto 0.369,
correlazione attuale 0.393). Prevedere meglio le stats non è dove sta il valore.

### Aggiungere una metrica: `ADV_SPEC`

Una riga `[chiave, getter, tipo]`, per esempio `['tackles', m => m.defending?.tackles,
'volume']`. Ne discendono da sole estrazione (prodotta da `myAdv`, concessa da `oppAdv`),
serie, lista `OPT`, `calcFeatures`, `STAT_PAIRS`, la mappa `pair` di `_base` e `STAT_TYPE`.

Poi, a mano:
- aggiungerla anche in `CMP_NEW_SPEC` e in `NEWK` dell'export del Comparatore, **con lo
  stesso campo**, altrimenti è prevista ma mai verificata (controllo E);
- verificare che `Object.keys(STAT_PAIRS)` la contenga: senza un «concesso» il suo `k` non
  viene mai usato, in silenzio (era il caso di `f3_entries`);
- verificare che il reale di casa e quello di trasferta non siano identici: se lo sono è una
  quantità della partita, non di squadra (controllo D).

Oggi `ADV_SPEC` ha 31 voci e `CMP_NEW_SPEC` 34: le tre in più (`vaep_def`, `pv_def`,
`sca_def`) sono uscite dal motore nel `b7` ma il CSV ne esporta ancora il reale. Otto
metriche senza un concesso diretto sono agganciate in `ORPHAN_PAIRS`.

**Tipi (`STAT_TYPE`).** `volume` (default) = forma moltiplicativa, per conteggi. `additivo` =
`lg + k·((mio − lg) + (concesso − lg))`, per i valori che attraversano lo zero (`vaep`, `pv`:
il rapporto fra due negativi inverte il segno) e per le coordinate (`avg_x`, `avg_def_x`).
Per le additive i guardiani sono su `isFinite`, non sul segno. `ppda` resta `volume`, con
`ppda_num` e `ppda_den` sciolti accanto.

### I mercati sui numeri: `calcAdv`

```
riferimento = MARKET_PER_GOAL[m] × (LG.avgH + LG.avgA)                   costante dentro la lega
lambda      = riferimento
            + MARKET_BASE_SHRINK[m] × (2·lg − riferimento)                livello della coppia
            + (grezzo − 2·lg)                                             attacco vs difesa, k = MARKET_SHRINK_K
```

`grezzo` è la somma dei due `predictStat`, `lg` la media dei due `_base`. Lo scope è `role` se
**entrambe** le squadre hanno almeno 3 partite nel ruolo, altrimenti `overall`. Sui gialli
si aggiunge lo squilibrio (vedi *Lo squilibrio e i cartellini*). La dispersione (`negBinK`)
restringe l'eccesso osservato verso Poisson col peso `ex²/(ex²+2/n)`, senza pavimenti, e
torna `Infinity` sui campioni non sovradispersi: i tiri in porta non lo sono (var/media
8.36/8.38), i corner poco (`k` di lega 56).

Quanto aspettarsi: anche conoscendo il lambda esatto di ogni partita l'AUC sui corner non
supererebbe ~0.68, e due stime costruite su metà della storia ciascuna correlano appena +0.26.
Il segnale c'è, ma è piccolo.

### Scanner in uso

- `nuovaPartita()` rimette la card di setup senza svuotare `globalLeagueMatchesCache` né
  `RAW_CACHE`: con storico 15 la prima partita costava 239 chiamate, una con una squadra già
  vista 108, una con tutte e due già viste 0 (a 30 le partite da scaricare per squadra
  raddoppiano). Ricaricare la pagina butta tutto.
- Il database di lega va in `localStorage` (chiave lega+stagione, scadenza 24 ore).
  `RAW_CACHE` no: sono decine di MB. Nel `b82` ci andava anche la pressione media di ogni partita di lega
  (`scanner_pres_<lega>`); dal `b83` lo Scanner la cancella all'apertura.
- **Progressione Storica**: le medie brevi non prevedono mai meglio della lunga (47 metriche
  su 47). Uno scostamento recente **persiste** solo sui volumi strutturali (`prog_carries`
  t=+3.5, `switches` +2.9, `prog_carry_dist` +2.7, `tackles` +2.7, `ppda_den` +2.5,
  `carries_box` +2.4, `f3_entries` +2.2, `carry_dist` +2.0) e si **inverte** sulla creazione
  (`sca` −2.2, `sca_live` −2.1, `sca_shot` −2.0). La card mostra sei delle persistenti.

### L'ambito di ogni box

Ogni card dice su quale campione poggia (`GENERALE`, `RUOLO · casa/trasferta`, o entrambi),
con la legenda in cima alla sezione *PERCHÉ*. Quasi tutte le card *PERCHÉ* usano
`_mean(team.overall.vals.*)`: media semplice, non decaduta, non di ruolo. Il box di
confronto ruolo/generale mostra la numerosità di ciascuno e diventa rosso sotto le 6 partite
di ruolo. La spunta ✓ sulla colonna usata dall'1X2 è calcolata da `ENS_SCOPE_W`, non scritta a
mano. Regola: **due numeri affiancati da un `vs` devono venire dallo stesso campione.**

### Il mega-prompt

Il testo da copiare in un LLM (card «MEGA-PROMPT»). Serve a due cose, scelte dall'utente nel
`b51`: **decidere cosa giocare** e **capire la partita**. L'LLM spiega, non ricalcola: tutti i
numeri escono dalle stesse variabili dello schermo, e verdetti e rese del tabellone sono dati
come misurati, da non ridiscutere.

**I dati, in quest'ordine** (dal `b51`; in testa, dal `b86`, da dove viene il verdetto e cosa non sa):

1. **Il verdetto 1X2**: probabilità, quote eque, da dove viene su 1 contro 2 (Elo da solo, modello da
   solo GENERALE e RUOLO, motore, maestro: dal `b86`), e il **pick con la sua
   fascia**: la confidence spiegata (quante volte esce un pick con quella probabilità) e dove
   sta nella selezione, dalle soglie misurate di `PICK_RESA` (sopra il 55%: «rientra nel 38% di
   partite più sicure, dove nel complesso il pick esce il 66.0%»; sotto il 45%: non si
   seleziona). Il numero cumulato di una soglia non è la probabilità di quel pick: per quella
   c'è la confidence.
2. **Il tabellone**: le proposte con verdetto per intero, ognuna con quanto rende il suo tipo
   di mercato (`EDGE_BANDS` per famiglia), e quelle senza verdetto in due righe (dal `b86`: dentro il
   rumore, e sotto la base di lega di 5 punti o più). Il prompt
   dice che FORTE/GIOCABILE vuol dire «rende più del giocarlo alla cieca», non «probabile» (un
   `2` al 45% può essere giocabile), che una doppia chance contiene l'esito singolo e «Corner casa
   −1.5» è contenuto in «Più corner casa», e che i mercati sui numeri rendono molto meno dello scarto.
3. **L'Elo**: rating e vantaggio campo (col clamp detto quando morde). Senza maestro anche Elo
   contro modello su 1 contro 2, con l'avviso quando distano 10+ punti e decide l'Elo.
4. **I rischi già calcolati**, in JS e non dall'LLM: il rischio sorpresa col suo livello e le
   frequenze misurate (dal `b64`, sempre; dal `b70` con le quote dell'1X2 quello delle quote), Elo e
   modello in disaccordo (solo senza maestro), meno di 6 partite di ruolo,
   pick sotto il 50%, clamp dell'HFA, statistiche avanzate assenti, riposo molto diverso.
5. **Le statistiche avanzate previste** con le loro regole di affidabilità (dal `b72` rimisurate, vedi sotto: quali reggono,
   quali valgono a metà, quali non usare).
6. **Qualità e cinismo**, con l'avvertenza misurata che la fortuna recente non anticipa il
   risultato.
7. **Stile**, dichiarato descrittivo (medie storiche, non previsioni).
8. **Gol, tempi dei gol e mercati sui numeri**: gol attesi, Over 1.5 / 2.5 / 3.5 e Goal senza quote
   (dal `b86`), primo tempo e 30', corner, tiri in porta, gialli e falli attesi, ognuno con quanto vale;
   arbitro e chi fa più corner.
9. **Stanchezza** (riposo, partite in 14 giorni, coppe europee), dichiarata contesto: misurato,
   non migliora la previsione (vedi *La stanchezza*).

**Le risposte chieste** (dal `b65`, senza limiti di righe): un'analisi completa, indicativamente
700–1200 parole, dove ogni affermazione poggia su un numero del prompt. *IN SINTESI* (elenco breve:
cosa giocare, quanto rende il suo tipo di mercato, «niente di giocabile» se non c'è niente, il pick
e il rischio principale col livello del rischio sorpresa), *LA PARTITA* (più paragrafi: da dove
viene il verdetto, Elo, modello e maestro; il confronto reparto per reparto
con le statistiche previste e le loro regole di affidabilità; qualità, cinismo e stile, e come si
incastrano; ritmo, gol e mercati sui numeri), *PERCHÉ LE PROPOSTE* (qualche riga per proposta con
verdetto: i numeri che la portano e cosa la farebbe saltare), *COME PUÒ ANDARE* (due o tre
scenari dal più probabile a quello della sorpresa, legati ai numeri e alle frequenze misurate del
rischio sorpresa, senza probabilità inventate né risultati esatti), *RISCHI*. Fino al `b64` erano
quattro sezioni con un tetto di righe (cinque, otto, una frase per proposta, quattro): l'utente le
trovava troppo strette («un'analisi in 4 righe è un po' meh»). Le regole (niente risultati esatti,
niente «certo/sicuro/esplosione/goleada», non mescolare ruolo e generale, N/D detto, stanchezza e
fortuna solo contesto) stanno in un blocco che il prompt dice esplicitamente di non scrivere come
sezione.

**Il prompt della giornata** (dal `b88`): un testo solo per tutte le partite di una giornata, con le note e le istruzioni una
volta sola. Le note che non dipendono dalla partita stanno in `_notePrompt` e `_noteQuote`: si cambiano lì, per tutti e due i
prompt. Vedi *La giornata*, «Il prompt della giornata».

**Cosa è cambiato nel `b86`.** Chiesto dall'utente («secondo me dà un sacco di info mezze e mezze o sbagliate
addirittura»). Riletto riga per riga contro il motore del `b85` e le misure, su Juventus – Atalanta del 20/09/2026
(PitchAPI vera, quote e arbitro) e sulla lega finta. Il maestro (`b77`) aveva cambiato da dove viene il verdetto, e il
prompt descriveva ancora il motore di prima.

Sbagliato:
- *«Decide l'Elo»* (sezione 3 e rischi). Con Elo e modello distanti 10+ punti il prompt diceva che il verdetto «non viene
  dalle statistiche ma dal rating di lega». Col maestro non è vero. Su Juventus – Atalanta l'Elo da solo dava il 60.5%
  su 1 contro 2, il modello l'82.5%, e il maestro stava all'80.6%: vicino al modello, non all'Elo. Ora la sezione 1 dice
  i quattro numeri (Elo, modello GENERALE e RUOLO, motore, maestro) e a quale dei due sta più vicino il maestro. Col
  disaccordo dice anche che, misurato col maestro, lo sfavorito vince quanto previsto (−0.54 ±1.46 punti): non è un
  rischio in più, e tra i rischi non c'è più.
- *Le tre righe RUOLO / GENERALE dell'1X2*, con «se divergono di più di 5 punti, la squadra rende diversamente in casa o
  in trasferta». Erano il Dixon-Coles dopo l'inclinazione dell'Elo, uguale nei due rami, e il rendimento in casa della
  singola squadra non aggiunge niente al vantaggio campo della lega (−0.07‰, `z = −0.62`, 24 leghe). Tolte. Ora c'è
  una riga che dice che una differenza fra i due è quasi sempre rumore.
- *Nel blocco delle quote, «motore»* per numeri che dal `b77` sono del maestro: l'Over 2.5 senza quote (calcolato dai
  lambda del maestro), il pick senza quote che esce il 51.7% e il lato dell'Over/Under al 57.6%, il disaccordo col
  mercato (1.046 partite, 28.3%). Ora dice «maestro» (`__QUOTE_CTX.ma`). Resta «motore» dove la misura è del motore:
  `QUOTE_COMB`, che riceve l'1X2 del motore, e la matrice allineata contro il motore del `b57`.
- *«La media di lega × quanto produce × quanto concede»* (sezione 5). La base di `predictStat` è `_base`, la media delle
  partite delle due squadre (vedi *La baseline di coppia*). Ora dice così.
- *«Occasioni create»* (sezione 5) aveva sempre lo stesso numero dei key passes (13.19 e 7.70): è la stessa metrica.
  Tolta.
- *«della Atalanta»*. `artDel` metteva «della» davanti ai nomi femminili anche con la vocale. Ora mette «dell'», e cambia
  anche nelle due narrazioni a schermo che lo usano.

A metà:
- *L'intestazione* diceva «un modello misurato su 5.230 partite di cinque campionati», cioè il campione delle soglie. Ora
  dice che il verdetto è del maestro (16.071 partite di 14 leghe per impararlo, 13.592 di 33 leghe per provarlo). Dice anche
  cosa non sa: infortuni, squalifiche, formazioni e notizie; ricostruisce circa il 90% dell'1X2 del mercato (R² 0.904).
  E sul 2026/27 anche il favorito del bookmaker non ha vinto il 44% delle volte.
- *Il trend dell'Elo* (sezione 3). Non prevede niente: correlazione +0.006 coi punti meno attesi. Tolto.
- *La frase sull'inclinazione dell'Elo* («l'Over/Under quasi non ne dipende, il Goal un po' sì»). È la meccanica del
  motore: col maestro la matrice dei gol viene dai suoi lambda. Resta solo senza maestro.
- *Il tabellone* diceva soltanto che l'1X2 rende un po' più dei gol. Non diceva che i mercati sui numeri rendono molto meno
  dello scarto: FORTE +7.2 contro +29.5 dell'1X2, e fuori dai cinque campionati ancora meno (vedi *Le leghe mai viste*).
  Non diceva che «Corner casa −1.5» è contenuto in «Più corner casa». E la riga «senza verdetto, scarto sotto +5, dentro il
  rumore» metteva insieme il −2 e il −22. Ora le righe sono due: fra −5 e +5, e sotto la base di lega di 5 punti o più
  (meno probabile del solito, non una proposta).
- *La sezione 8* non aveva i gol attesi né Over e Goal senza quote. Le istruzioni li chiedevano, e l'LLM li trovava solo
  nel tabellone. Ora ha i gol attesi del maestro, Over 1.5 / 2.5 / 3.5 e Goal, il primo tempo, e i falli attesi, che il
  motore prevede (correlazione 0.34) e il prompt non diceva. Ognuno ha accanto quanto vale, misurato:
  - Over e Goal hanno AUC intorno a 0.55;
  - il primo tempo e il 30' valgono poco più della frequenza della lega;
  - il totale dei corner vale quanto la frequenza della lega;
  - i tiri in porta si prevedono poco, i gialli un po'.

  Corner, tiri e gialli ora sono un numero solo, quello del tabellone (`advRole`), invece di RUOLO | GENERALE.
- *I conteggi dei gol per fascia delle due squadre* (sezione 8, «1-15' 7/2») e *«Gol per xG»* (sezione 6). Dal `b76` non
  prevedono (la quota per fascia è fissa, l'efficienza è ristretta a 1.00). Tolti quando `NUMERI_CORREZIONI` è acceso.
- *La confidence «già calibrata»*. Sopra il 65% il maestro è un po' prudente: dice 72.4% ed esce il 76.1% (24 leghe, vedi
  *Il motore contro il mercato*). Con un pick così il prompt ora lo dice.
- *Il rischio sorpresa senza quote*. Col maestro ALTO vuol dire una partita aperta, con lo sfavorito al 35% o più, e il
  disaccordo è già dentro le probabilità (vedi *L'avviso di sorpresa*). Ora `testoSorpresa` lo dice.
- *Le istruzioni*:
  - «un FORTE dei mercati gol o sui numeri» promette più di quanto rende: dal `b77` vale solo per i numeri (gol FORTE
    +24.3);
  - il verdetto si spiega con Elo, modello e maestro, non con ruolo contro generale;
  - le proposte si spiegano coi numeri che le portano, non con una statistica qualsiasi;
  - le regole dicono che le statistiche delle sezioni 5-8 spiegano il verdetto e non lo correggono. Una statistica che non
    si ripete non è un argomento, e infortuni e formazioni si dicono come limite, senza inventare chi gioca.
- *Le statistiche della sezione 5* hanno una spiegazione accanto (PPDA: più basso = pressa di più; respinte; SCA, GCA, xT,
  xAG), e lo stesso il Choke Index e la lunghezza della squadra nella sezione 7.

Formazioni e assenze restano fuori dal prompt, per scelta dell'utente (`b51`): il prompt dice solo che il verdetto non le
conosce. Non cambia nessun numero a schermo: col motore `b85` il banco vede 0 scritture diverse su 204 e una riga del CSV,
il certificato. `strumenti/schermate.js` salva ora anche il testo del prompt (`<nome>-prompt.txt`), da rileggere quando
cambia. Riletti a mano, con e senza quote: niente `NaN`, `undefined` né segnaposto rimasti.

**Cosa è cambiato nel `b72`.** Chiesto dall'utente («il prompt per l'IA è tutto aggiornato?»), riletto
riga per riga contro il motore e le misure. Cinque punti non lo erano:

- *Le regole di affidabilità delle statistiche previste* (sezione 5) erano del `b5` (pendenze su
  2266 osservazioni, «di uno scarto previsto se ne vedono due terzi»), e i duelli aerei «reggevano
  bene» per una misura fatta sulla quantità di partita, prima del `b19`. Rimisurate sulle 23.278
  partite dei batch (`strumenti/stat-previste.py`), raggruppate per correlazione della differenza
  casa meno trasferta (quello che il prompt chiede: «chi crea di più»). Reggono bene, da 0.38 a 0.62:
  passaggi, conduzioni, progressivi, in area e nell'ultimo terzo, SCA, xT, key passes, occasioni
  create, PPDA (salita da «a metà»). A metà, da 0.22 a 0.33: xAG, GCA, dribbling tentati, respinte.
  Non usarle, sotto 0.21: duelli aerei (scesi da «reggono bene»: sulla differenza pendenza 0.54),
  contrasti, intercetti e duelli vinti (scesi da «a metà»), blocchi, VAEP, PV, assist, secondi
  assist, SCA da tiro, fallo e dribbling. Il livello è giusto ovunque (entro il 4%), e sulla
  differenza le previsioni che reggono sono prudenti (pendenza 1–1.5): il prompt ora lo dice.
- *L'Elo* (sezione 3): «Over/Under e Goal/NoGoal non ne dipendono» era falso per il Goal, perché il
  ramo di ruolo, da cui escono i mercati gol, si inclina con l'Elo a totale fermo. Ora dice che
  l'Over/Under quasi non ne dipende e il Goal un po' sì.
- *«Gol da palla inattiva»* (sezione 6) era la quota degli xG da palla inattiva (sullo schermo
  «Dipendenza P.Inattiva»), e senza dati diceva «0%» invece di N/D.
- *«Gol per xG»* stava nella sezione [GENERALE] ma era il valore di RUOLO: ora è quello generale
  (lo schermo li mostra tutti e due).
- *Il tabellone* (sezione 2) diceva che a parità di scarto l'1X2 rende molto più dei mercati gol:
  vero senza quote, non con le quote (gol FORTE +20.0 contro 1X2 +28.6, `b58`). Ora lo distingue.

Il resto era già giusto: soglie e confidence (`PICK_RESA`, `b49`, motore `b48`), rese del tabellone
(`EDGE_BANDS` coi gol del `b63`, `EDGE_BANDS_QUOTE`), quote (`QUOTE_RESA`, `QUOTE_OU_RESA`,
`TAB_QUOTE_RESA`), rischio sorpresa (`b71`), stanchezza e fortuna, il ruolo che decide i mercati gol
e il generale l'1X2.

**Cosa è uscito nel `b51`**, e perché: Ordered Logit e KNN (peso 0 nell'1X2: l'OL poteva dire
`2` al 47% con un verdetto `1`), la correzione residuale spenta, le partite simili del KNN (due
partite), i dettagli delle pause dell'Elo e della scala. Prima il prompt aveva numeri vecchi
(«2963 partite», «pick al 52%, fascia alta al 74%»), la frase rotta «nei mercati dei mercati
gol» del `b50`, *COSA NON FARE* elencata fra le sezioni da scrivere, e chiedeva una frase per
ognuna delle 13 righe del tabellone, anche senza verdetto, con un «FUORI SOGLIA» che il
tabellone non usa. Formazioni e assenze **non** ci sono, per scelta dell'utente; dal `b87` ci sono
gli indisponibili che l'utente segna (vedi *Gli indisponibili*).

**Fuori dai cinque campionati** (dal `b52`). Se la lega non è in `PICK_RESA.leghe`, il verdetto
dice che soglie e confidence non valgono lì; per Championship, Eredivisie e Liga Portugal dà quelle
misurate a parte (`PICK_RESA.fuori`), per le altre dice che non sono misurate e l'intervallo visto
nelle leghe misurate. Fra i rischi calcolati c'è «Lega fuori dai cinque campionati» (le rese del
tabellone sono misurate su quelli) o «Lega mai misurata», e la regola sul non promettere di più
cita la resa «nei cinque campionati misurati». Dal `b53` la confidence è spiegata come «la
probabilità del pick, già calibrata dal motore». Dal `b74` le leghe misurate a parte sono 38, e il
prompt dice anche le stagioni e il ±2se della resa sopra il 55% (vedi *Le leghe mai viste*).

**Con le quote** (dal `b54`). Se l'utente scrive le quote, `aggiornaQuote` mette dopo il pick un
blocco «CON LE QUOTE DEL MERCATO»: le quote e il margine, il mercato senza margine, le probabilità
con le quote, il pick con le quote con la sua soglia (`QUOTE_RESA`), l'avviso se motore e mercato
indicano esiti diversi, che le proposte 1X2 del tabellone sono del solo motore, e che non è un
vantaggio sul bookmaker (il motore dato il mercato non aggiunge niente; giocare dove il motore dà
più del mercato ha perso l'11–16%). In *IN SINTESI* il pick da citare diventa quello con le quote.
Dal `b58` anche il tabellone del prompt (sezione 2) è un segnaposto, `@@TABELLONE@@`: senza quote il
testo del motore (`window.__TAB_TXT_MOTORE`), con le quote dell'1X2 quello del tabellone con le quote,
con le righe segnate «con le quote», e il blocco delle quote lo dice.
Il prompt si ricostruisce da `window.__PROMPT_BASE` a ogni quota scritta, sostituendo i segnaposto
`@@QUOTE@@` e `@@QUOTE_SINTESI@@` (vuoti senza quote: il prompt resta quello del `b53`). Dal `b70` anche la
prima riga dei rischi è un segnaposto, `@@SORPRESA@@`: senza quote il testo del motore
(`window.__SORPRESA_TXT_MOTORE`, scritto da `testoSorpresa`), con le quote dell'1X2 il rischio con le quote. Dal `b55` il
blocco dice da dove vengono le quote: «prese da football-data, <partita> del <data>, media dei
bookmaker alla chiusura» oppure «scritte dall'utente». Dal `b57` il blocco dell'1X2 ha anche le
doppie chance con le quote, e con le quote dell'Over segue un blocco «GOL CON LE QUOTE»: Over 2.5 del
motore, del mercato e con le quote, e con anche l'1X2 Over 1.5 e 3.5 e Goal/NoGoal dalla matrice
allineata; poi che le proposte gol del tabellone sono del solo motore. *IN SINTESI* cita per
Over/Under e Goal le probabilità con le quote. Con le sole quote dell'1X2 il prompt dice che Goal e
Over/Under restano del motore.

**Controllo.** Il banco (dal `b51`) guarda il prompt di ogni partita dello Scanner: non vuoto,
niente `NaN`, `undefined`, `Infinity`; col controllo di potenza (un `NaN` messo apposta) fallisce.
Il contenuto va riletto a mano quando cambia: il banco non sa se una frase è giusta. La lega finta
del banco usa l'id della Serie A, quindi il ramo «fuori dai cinque» il banco non lo passa: al
`b52` è stato verificato a parte, sulla stessa partita, togliendo la lega da `PICK_RESA.leghe`
(e mettendola in `PICK_RESA.fuori`): le due frasi e il rischio compaiono, niente `NaN`, 0 px di
scorrimento. Il blocco delle quote il banco lo passa dal `b54` (vedi *Il Comparatore stampa come
lo Scanner*).

## La grafica dello Scanner

**Cosa cambia nel `b59`.** Solo la veste: il foglio di stile e il markup del corpo sono riscritti,
il motore no. Chiesta dall'utente: «rendiamolo moderno».

- **La barra in alto** (`header.appbar`) porta il nome e il badge della build (`#build-ver`), sempre
  in vista.
- **Il setup** è in due passi numerati (database della lega, poi la partita), con gli stessi campi.
- **L'analisi** comincia con la partita (`.match-hero`) e una **barra delle sezioni** fissa sotto la
  barra in alto (`#nav-sezioni`): Verdetto, Quote, Tabellone, Ambiti, Formazioni, Giocatori, Perché,
  Mercati, Prompt, Dati. La sezione in vista si accende, e sul telefono il suo nome si centra. Un
  tocco su una card chiusa la apre. Dal `b66` le voci sono schede (vedi sotto).
- **Il verdetto 1X2** sta in tre riquadri (`#tile-1`, `#tile-x`, `#tile-2`) con una barra impilata
  (`#bar-1`, `#bar-x`, `#bar-2`); il riquadro più probabile si segna da solo. Li muove un
  `MutationObserver` su `#master-1`: il motore non sa che esistono e continua a scrivere solo i suoi
  id.
- **Il rischio sorpresa (`b64`)** sta sotto la barra del verdetto (`#sorpresa-box`), scritto dal motore con
  `safeHtml`: un riquadro rosso (ALTO), ambra (medio) o con il titolo verde (basso), e sotto una
  spiegazione chiusa. Dal `b70`, con le quote dell'1X2, lo riscrive `aggiornaQuote` (`innerHTML` diretto)
  col rischio delle quote, col punto arancione accanto al livello e `data-q="1"`; cancellate le quote torna
  quello del motore. Vedi *L'avviso di sorpresa*.
- **Le card di approfondimento** (i modelli, la qualità di tiro, il non possesso, i punti attesi, la
  progressione, i mercati sui numeri, i risultati esatti, l'Elo, il Markov...) sono `<details
  class="card">`: sul telefono chiuse, sopra i 900 px aperte quelle con `data-apri` (15 card su 17).
  Copertura dei dati e macchina del tempo restano chiuse anche lì. Le spiegazioni lunghe dentro le
  card sono `details.info`, chiuse. Sul telefono la pagina di un'analisi passa da 20.483 a 8.279
  px (quote scritte, card chiuse).
- **I colori** sono token su `:root` (`--home` azzurro, `--away` rosso, `--draw` grigio, `--accent`
  verde), con gli alias vecchi tenuti; ogni card ha un colore di bordo (`c-blue`, `c-red`, ...). Le
  tabelle larghe mostrano un'ombra sul lato dove c'è altro da scorrere. I caratteri da 9–10 px
  scritti in linea dal motore salgono a 11.5 px.
- **Il tabellone**: la terza colonna è una pastiglia col verdetto e lo scarto, sotto quanto rende la
  sua famiglia e su quante proposte; prima era una frase sola che a 390 px allargava la tabella. Le
  parole sono le stesse. Dal `b66` è un elenco (vedi sotto).
- **La card dei giocatori (`b60`)**, che l'utente trovava brutta dopo il caricamento: era una
  tabella a cinque colonne per squadra, e a 390 px «22/27» andava a capo in «22/2 7». Ora il mercato
  si sceglie con le pastiglie (nove gruppi, e sotto la soglia quando il gruppo ne ha più d'una;
  passando a un altro gruppo la soglia resta se c'è), e ogni squadra è un riquadro col suo colore,
  una riga per giocatore: nome con `XI` se è nella formazione di oggi, titolare e media sotto, le
  ultime 5 da titolare a pallini (la più recente a destra, come la forma sotto la partita), la
  frequenza su tutte con una barra e «14 su 22». Sul computer le due squadre stanno affiancate.
  Durante lo scarico una barra dice a che partita è; dopo, il bottone sparisce, o dice «Riprova le N
  partite senza dati» se qualcuna non è arrivata, e torna com'era a ogni analisi. La `<select>`
  `sel-mercato-giocatori` resta, nascosta: è lo stato del mercato scelto (le pastiglie la cambiano
  con `mercatoGiocatori`), e il banco la usa per passare i 15 mercati. I numeri, l'ordine e i 12
  giocatori per squadra sono quelli di prima.
- **La card delle formazioni (`b61`)**, chiesta subito dopo: era una tabella a tre colonne con
  undici righe, e a 390 px le etichette andavano a capo dentro le parole («Formaz ione», «Capita no
  assent e»). Ora ogni squadra è un riquadro col suo nome e colore, e in cima lo stato della
  formazione (confermata in verde, probabile o «ultimo undici» in ambra, non disponibile in
  grigio). Sotto, **chi manca**: quanti titolari abituali, una barra col loro peso sull'undici
  abituale, che quota dei gol segnavano, e **i nomi**, in ordine di presenze (la `C` segna il
  capitano se è fra loro); con zero assenti, «è l'undici tipo» in verde; se lo storico ha meno di
  `LINEUP_MIN_HIST` formazioni, lo dice. Poi, se c'è, il confronto con la probabile (fuori in rosso,
  dentro in verde); cambi dall'ultima, capitano e allenatore (col `NUOVO` in ambra) in tre riquadri,
  nascosti se la formazione non c'è; la stanchezza in tre riquadri (riposo, partite negli ultimi 14
  giorni, coppa europea). Sul computer le due squadre stanno affiancate. I nomi vengono dallo storico
  che il motore scarica già (`storicoFormazioni` tiene i nomi dei titolari di ogni partita,
  `indiciFormazione` aggiunge `nomiAssenti` e `nomeCapitano`): nessuna chiamata in più, e il CSV non
  li legge, quindi non cambia.

**Cosa cambia nel `b66`.** Chiesto dall'utente, che trovava la pagina «sloppona». Un primo giro di
tre stili nuovi è stato scartato («nessuna mi convince, quella originale mi piace di più»); del
secondo, tre ritocchi dello stile del `b59`, ha preso il sunto della seconda e le schede della terza,
col riordino della prima sotto tutte e due. Colori, sfumature, icone e riquadri restano quelli del
`b59`; motore e numeri non cambiano.

- **In breve** (`#in-breve`, scritto da `renderInBreve` in `#in-breve-box`), il primo riquadro sotto
  la partita: il pick con la sua probabilità (con le quote se ci sono, e allora accanto quella del
  motore; senza, la quota equa), e quante volte esce un pick così: `QUOTE_RESA` con le quote,
  `PICK_RESA.soglie` nei cinque campionati, `PICK_RESA.fuori` nelle sette leghe misurate a parte,
  «lega mai misurata» nelle altre. Poi il rischio sorpresa (lo stesso di `#sorpresa-box`), le prime
  tre proposte con un verdetto del tabellone che è a schermo (quello con le quote se c'è, e le
  proposte ricalcolate hanno un punto arancione) e le formazioni, confermate o probabili, con quanti
  titolari abituali mancano. Un tocco su una proposta apre la scheda Tabellone, sulle formazioni la
  scheda Squadre. Non calcola niente: legge `__ESITO`, `__QUOTE_CTX`, `__QUOTE_P`,
  `__VERDETTI_QUOTE` o `__VERDETTI` e `__LINEUP_DEBUG`, e lo chiama `aggiornaQuote` a fine analisi e
  a ogni quota. Non passa da `safeHtml`.
- **Le schede** (`schedaVai`). La barra delle sezioni ha sette voci: Partita (in breve, verdetto,
  quote), Tabellone, Squadre (ruolo e generale, formazioni, giocatori), Statistiche, Mercati, Prompt,
  Dati. La funzione della grafica dà a ogni figlio di `#dashboard-area` la sua scheda
  (`data-scheda`), partendo dall'id con cui comincia ogni gruppo (`in-breve`, `card-verdetti`,
  `card-ambiti`, `sez-perche`, `sez-mercati`, `sez-prompt`, `sez-dati`); quelli delle altre schede
  hanno `fuori-scheda`. Il riquadro della giornata, la partita e la barra stanno sopra ogni scheda,
  `#giornata-fondo` sotto. La scheda scelta resta cambiando partita nella giornata; «Cambia partita»
  torna a Partita. I titoli dei gruppi (`.group-head`) non si mostrano: il nome è sulla scheda.
- **Il tabellone è un elenco** (`_htmlVerdetti`; `#verdetti-body` è un `div`, non più il corpo di
  una tabella). Ogni proposta con un verdetto è un riquadro (verde se FORTE o GIOCABILE): nome e
  descrizione, probabilità e base di lega, la pastiglia col verdetto e lo scarto, quanto rende la sua
  famiglia. Le proposte senza verdetto stanno chiuse in «Altri N mercati senza verdetto: scarto sotto
  +5, dentro il rumore» (o «base di lega ignota», se l'archivio è troppo corto); senza nessun
  verdetto lo dice una riga. Con le quote le proposte ricalcolate portano
  `data-q="1"` e dicono «con le quote», e la nota sopra è chiusa. Parole e numeri sono quelli di
  prima.
- **Il riordino.** Il sottotitolo della partita dice giorno e storico («Martedì 20/01 · storico di
  27 e 27 partite», prima «Motore V9.7: Analisi Integrale su 27 match (Simulazione al 2026-01-20)»),
  e l'occhiello sopra il titolo la lega («Serie A · pre-partita»). L'occhiello lo scrive
  `renderLeagueNote` con `textContent`, fuori dalle scritture del motore: la prima versione metteva la
  lega nel sottotitolo prendendola dal testo del menu, che nel Comparatore è l'id; la seconda dal
  catalogo `LEAGUES_CATALOG`, che nel Comparatore è vuoto (`loadLegheJson` lì è spenta). Il banco
  l'ha visto tutte e due le volte. La forma è una riga per squadra col suo nome e colore. La memoria della cache sta in fondo alla pagina (`.memoria`), la barra in cima ha
  solo «Cambia partita». Il riquadro «nessuno scarto sopra soglia» non si mostra quando non c'è
  niente da dire (il prompt continua a dirlo). Le spiegazioni `details.info` non hanno più il
  riquadro tratteggiato. La nota di lega sopra il tabellone è un riquadro verde (ambra se la lega non
  è misurata). Nella card delle quote i paragrafi piccoli stanno chiusi in «Quanto valgono queste
  quote». Nella giornata tre numeri (analizzate, sorpresa alta, con proposte forti) invece della
  frase, e in ogni riga la probabilità più alta in grassetto; il pick si scrive solo con le quote,
  «Giornata» non è più nella barra delle sezioni.

**Cosa cambia nel `b69`.** La grafica «Nocturne» del progetto Claude Design dell'utente (pacchetto
«Modernizzazione interfaccia con animazioni», redesign 2a), fatta uguale e completata con le schermate
che il disegno non aveva. Lo Scanner, la home e il Comparatore cambiano veste; motore e numeri no.

- **I token.** Fondo `#161826`, superficie `#232532`, testo `#e9e9ed`, accento `#9184d9` usato come
  linea e mai come riempimento; casa, trasferta, ok, attenzione ed errore in `oklch`; raggi 4 / 8 / 14;
  divisori che sfumano ai lati (`--riga`). Inter 400 e 500 in locale (sottoinsieme latino in base64,
  64 KB) e le icone Phosphor in uno `sprite` dentro la pagina: nessun CDN. Gli alias del `b59`
  (`--panel`, `--dim`, `--green`...) restano, perché gli stili in linea del motore li usano.
- **Il setup.** Il passo 1 (database della lega), una volta caricato, si chiude in una riga col check
  (`#db-riga`, «Serie A · 2025/2026 · 270 partite in memoria») e «Cambia» lo riapre (`#db-passo`). Il
  passo 2 ha casa e trasferta col pallino del loro colore, data e storico con i bottoni − e +. Da
  mostrare, `#matchup-builder` riceve `display:flex` invece di `block` (due righe del motore, l'unico
  tocco al suo codice: con `block` il `gap` della colonna non c'era).
- **L'analisi in corso** (`#analisi-corso`): sopra la pagina, un anello con la percentuale e sei passi
  (storico di casa e di trasferta con «12/30», parametri della lega, formazioni, verdetto e tabellone,
  quote), poi «Analisi pronta». Non tocca il motore: legge il suo registro (`#console-loader`) con un
  `MutationObserver`. Lo aprono e chiudono `analizzaUna` (il bottone) e la giornata, con
  `__GRAFICA.caricaInizia()` e `caricaFine()`; se il motore si ferma prima di `__ESITO`, si chiude da
  solo. Aspetta le quote automatiche al massimo 2.5 secondi.
- **Il dock** (`#nav-sezioni`, ora un `nav.dock` in fondo con bottoni `data-k`): Partita, Tabellone,
  Squadre, Numeri, Altro. Altro apre un foglio dal basso (`#foglio-altro`) con Prompt e Dati.
  Statistiche e Mercati del `b66` sono una scheda sola, Numeri (`schedaVai('statistiche')` e
  `('mercati')` ci portano). Squadre ha un controllo a segmenti (`#squadre-seg`: Formazioni,
  Giocatori, Ruolo e generale), che mette `data-sq` su `#dashboard-area`; le card dicono la loro
  sotto-scheda con `data-sq-p`, e `squadreVai(k)` ci porta. La barra in alto dice «Cambia partita»
  finché si vede il titolo della partita, poi la partita con lega e giorno. La freccia torna a
  Partita, e da Partita al setup (`tornaIndietro`).
- **Partita.** «In breve» è il pick grande col suo colore, la probabilità, la barra dell'1X2 e le tre
  colonne con la quota equa (o il motore, con le quote), poi la resa del pick. Sotto il rischio
  sorpresa (`#sorpresa-box`) con un indicatore a tre tacche, le tre proposte migliori a righe
  (`#in-breve-prop`) e le formazioni; poi la card delle quote. I riquadri del verdetto del `b59`
  (`#tile-*`, `#master-*`, `#bar-*`) restano nella pagina ma nascosti: il motore ci scrive, e «In
  breve» dice gli stessi numeri. Della sezione resta in vista solo «Scarti fuori soglia» quando c'è.
- **Tabellone.** Ogni proposta con un verdetto è una riga con la pastiglia, il nome, la probabilità e
  una barra dalla base di lega alla probabilità; sotto, la resa della sua famiglia.
- **Numeri.** Ogni card è una fisarmonica col suo numero chiave nell'intestazione (`CHIAVI`: confidence
  73/100, xGOT delle due squadre, il primo tempo, il risultato esatto più probabile, i corner, il
  pareggio del Markov, l'Elo...), letto dagli id che il motore ha già scritto; se lì non c'è un numero,
  l'intestazione resta senza.
- **La giornata.** Una scheda con le frecce e la partita in vista (scorre di lato cambiando partita),
  tre numeri, e l'elenco con un'intestazione per giorno; in ordine di orario la riga dice solo l'ora.
- **Le animazioni** sono quelle di `scanner-motion.js` del pacchetto: entrata a cascata dei blocchi,
  barre che si allungano, numeri che contano, il pick che rimbalza, l'indicatore del dock e dei
  segmenti che scivola, fisarmoniche, onda al tocco, foglio dal basso. Tutte in Web Animations, e
  tutte spente con `prefers-reduced-motion: reduce`. I numeri che contano sono solo i nodi con
  `data-count` (In breve, giornata, giocatori, formazioni, righe del tabellone): partono da 0 e
  finiscono sul testo originale, rimesso identico. Chi legge il DOM in quei 1.3 secondi legge un
  numero intermedio; per questo il banco gira col movimento ridotto.
- **La home** (`index.html`): il marchio, «V9.7 · Modello analitico proprietario», due righe d'ingresso
  con l'icona, la nota in fondo.
- **Il Comparatore**: stessi token, i passi in fila con il check, la modalità a segmenti («Un
  giorno»), il motore caricato come una riga col check, il cartellino «motore b69» (verde se la build
  coincide, ambra se no). Nel risultato i modelli dell'1X2 e il tabellone sono righe con l'esito a
  icona; le altre tabelle restano tabelle. Le righe evidenziate avevano sfondi chiari del tema di
  una volta (`#f0f8ff`, `#fff8e1`, `#f3e5f5`) su testo chiaro: illeggibili, ora tolti. Id, logica, CSV
  e certificato non cambiano.

Schermate pensate qui, che il disegno non aveva: la giornata mentre gira, il passo 1 del setup aperto,
la card delle quote, le fisarmoniche di Numeri col numero chiave, il prompt, i dati, il foglio Altro,
la chiusura dell'anello quando il motore si ferma. Sul banco, la stessa analisi dura uguale col `b68`
e col `b69` (9.9 e 7.5 secondi a cache fredda sulla lega finta, 36 ms a cache calda): la grafica non
rallenta il motore.

**Cosa cambia nel `b78`.** Chiesto dall'utente: «utilizzando le regole di taste-skill rifai la grafica così non
sembrerà slop». Le regole vengono da due skill di `Leonxlnx/taste-skill`:
- `redesign-existing-projects`: prima l'audit, poi interventi mirati che non rompono niente (carattere, colore,
  stati, spaziature, componenti, nell'ordine);
- `design-taste-frontend`: le regole di gusto.

La seconda è scritta per landing page e dice di sé che cruscotti e interfacce dense di dati sono fuori dal suo campo.
Qui valgono le regole che si trasferiscono (caratteri, colore, forme, movimento, testi), non quelle delle landing
(hero, bento, immagini). I design system che propone per i cruscotti (Fluent, Carbon) sono pacchetti npm, e qui non
si usano dipendenze. Per le animazioni non è servito `find-skills`: taste ha le sue regole (sezioni 5, 6 e 7).

- *La lettura* (la riga che taste chiede prima di disegnare): strumento personale di analisi pre-partita, usato
  soprattutto dal telefono, con un linguaggio da strumento di misura sobrio. Dial: varianza 3, movimento 4,
  densità 7.
- *Cosa ha trovato l'audit*:
  - Inter dappertutto, il carattere che taste indica come il primo segno di una grafica fatta da un'IA;
  - fondo blu-viola con un accento lavanda (`#9184d9`), la «regola lila»;
  - solo i pesi 400 e 500;
  - etichette maiuscole spaziate sopra ogni blocco, e i passi numerati del setup e del Comparatore;
  - l'alone che pulsava dietro «Analizza la partita» e il bagliore sull'anello dell'analisi;
  - animazioni decorative: numeri che contano da zero, rimbalzi, onda al tocco, sfocatura in entrata,
    fisarmoniche che animano l'altezza;
  - emoji come icone o come segni (🎯, ⚖️, 👥, 🤖, 🔥, e una novantina fra narrazioni dello Scanner e registro
    del Comparatore);
  - lineette lunghe a schermo e fino a quattro punti separatori in una riga;
  - solo il tema scuro.
- *Cosa è cambiato*:
  - **caratteri**: Geist (400-600) per il testo; Geist Mono per i numeri piccoli in colonna (celle delle tabelle,
    numero chiave di Numeri, build); i numeri grandi in Geist con cifre tabulari, perché in Geist Mono il punto
    decimale lascia un buco («69 . 2%»). Sottoinsieme latino in base64, 33 KB contro i 64 di Inter; licenza
    in `fonts/OFL-Geist.txt`. Titoli a 600, `text-wrap: balance` e `pretty`;
  - **colore**: zinc neutro, scuro e chiaro. Il tema segue il sistema, oppure si sceglie (Auto, Scuro, Chiaro) nel
    foglio «Altro» dello Scanner o nel piede della home; la scelta sta in `localStorage` (`scanner_tema`) e vale per
    le tre pagine, con uno script nella testa della pagina che la applica prima che si disegni. Un solo accento,
    smeraldo, che è anche il colore delle proposte buone; i bottoni principali sono pieni con il testo scuro. Casa,
    trasferta, attenzione ed errore restano colori di dato. Niente nero o bianco puri, ombre tinte;
  - **forme**: contenitori 12px, controlli 8px, etichette 6px, barre 2px;
  - **etichette** in tondo e non più in maiuscolo; via i numeri dei passi; il segmento scelto e la scheda attiva
    hanno un fondo neutro, l'icona della scheda attiva l'accento;
  - **movimento**: una curva sola, `cubic-bezier(.16,1,.3,1)`, e solo `transform` e `opacity`. Restano l'entrata dei
    blocchi (opacità e 8px, 420 ms, a cascata breve), le barre che crescono, gli indicatori di scheda e dei segmenti
    che scivolano, il foglio dal basso, il contenuto delle fisarmoniche che compare. Tolti i numeri che contano da zero
    (chi legge deve vedere subito il numero vero), i rimbalzi, l'onda al tocco, l'alone, la sfocatura, l'altezza
    animata. Il «premuto» lo fa il CSS (`scale(.98)`). Tutto spento con `prefers-reduced-motion`;
  - **icone** Phosphor al posto delle emoji; nel registro del Comparatore «❌» è diventato «ERRORE:», e banco e batch
    automatico cercano anche quello;
  - **testi**: niente lineette lunghe a schermo (le righe del CSV restano come sono, le leggono gli strumenti), un
    punto separatore per riga al massimo, la card delle soglie con una soglia per riga;
  - **tabellone**: tolto il binario grigio sotto il manubrio, resta il tratto dalla base alla probabilità.
- *Cosa non cambia*: motore, numeri, id (più quelli del tema, `tema-seg`). Il banco vede, col motore `b77`, 8
  scritture diverse su 201, tutte di testo (emoji e lineette tolte da narrazioni, titoli del KNN, rischio sorpresa), e
  il certificato.
- *Verificato*: banco verde a 390px; `strumenti/schermate.js` ha l'opzione `--tema chiaro`, e sulla lega finta e su
  Juventus – Lazio vera, in scuro e in chiaro, nessun errore e 0 px di scorrimento in ogni scheda.

**Cosa cambia nel `b79`.** Chiesto dall'utente: «secondo queste regole [impeccable], senza dimenticare quelle di
taste, correggi il sito; vedi se sistema anche le animazioni». È un raffinamento, non un redesign: la grafica del
`b78` resta.

- *Il metodo.* Le pagine sono un'interfaccia di lavoro, quindi in impeccable sono in modalità Operate:
  - familiarità prima dell'espressione;
  - transizioni da 150 a 300 ms;
  - nessuna coreografia all'apertura;
  - un solo momento d'autore.

  Prima l'audit (`audit`), poi `polish` e `animate`. Il rilevatore ha girato due volte:
  - sui file;
  - sulla pagina dopo un'analisi.

  Per la seconda, `strumenti/schermate.js --istantanee` salva ogni scheda dopo l'analisi, senza script e con le
  `details` aperte, e il rilevatore la legge da un server locale:
  `impeccable detect <url> --viewport 390x844`, con `IMPECCABLE_BROWSER` sul Chromium di `/opt/pw-browsers`
  lanciato con `--no-sandbox`. Letta così, la pagina aveva 48 segnalazioni vere, 31 nel tema chiaro e 17 nello scuro (contrasti e
  testi piccoli). Quasi tutte quelle del file statico erano false.
- *Contrasti.* I colori di dato hanno una variante per il testo (`--c-ok-t`, `--c-warn-t`, `--c-err-t`):
  - nel tema scuro sono gli stessi colori;
  - nel tema chiaro sono più scuri e reggono 4.5:1 anche sulle pastiglie colorate. FORTE, per esempio, passa da
    3.2:1 a più di 4.5:1.

  Nel tema chiaro gli alias che il motore usa negli stili in linea (`--ok`, `--green`, `--accent`, `--orange`,
  `--red`, `--err`, `--blue`) puntano alle varianti per il testo. Fuori dal tema chiaro niente cambia. I segnaposto
  dei campi passano a `--n-500`.
- *Testi.* Mai sotto i 12 px: pastiglie, dock, note piccole, registro, prompt, e gli 11 e 11.5 px scritti in
  linea dal motore. Nel Comparatore il titolo sale a 20 px, per un salto di scala da 1.25.
- *Il titolo della partita.* L'occhiello «Serie A · pre-partita» sopra il titolo era un divieto di impeccable. Ora
  c'è il titolo, poi una riga con la lega in una pastiglia e la data. L'occhiello lo scrive ancora
  `renderLeagueNote`, solo col nome della lega. Nella home l'icona non è più in un riquadro sopra il titolo:
  sta accanto.
- *Il setup.* Nei menu i segnaposto «-- Seleziona --» erano tagliati a «-- Selezi» a 390 px, e i `--` il rilevatore
  li contava come lineette. Ora sono «Scegli» e «Scegli la squadra di casa». Sul telefono Paese e Lega stanno
  affiancati, la Stagione sotto.
- *Le superfici del browser.* Barre di scorrimento e `accent-color` nei colori della pagina, nelle tre pagine.
- *Le animazioni*, che erano il difetto maggiore: a ogni cambio di scheda partiva una cascata di blocchi a
  scaletta, fino a 740 ms. Ora:
  - **un cambio di stato è una dissolvenza**: schede, sotto-schede, blocchi nuovi e fisarmoniche compaiono tutti
    insieme, 220 ms, con 4 px di spostamento (`appare`);
  - **un solo momento d'autore, il verdetto che si compone** (`rivela`), a fine analisi e a ogni partita nuova della
    giornata. Il pick sale dalla sua linea (clip-path, 560 ms), la barra dell'1X2 si stende da sinistra a
    destra (720 ms), la probabilità arriva quando la barra è piena;
  - **il manubrio del tabellone** si stende dalla base di lega alla probabilità, verso destra o verso sinistra,
    una volta per analisi. Le barre dei giocatori crescono quando arrivano;
  - **le durate**: indicatori del dock e dei segmenti 280 ms, foglio dal basso 360 ms in entrata e 220 in uscita,
    anello 240 e 200. Ogni uscita è più veloce dell'entrata;
  - **il movimento ridotto non spegne più tutto.** Restano le dissolvenze (al massimo 160 ms, senza attese) e le
    transizioni di colore e opacità. Spariscono gli spostamenti: `anim` toglie `transform`, `clipPath` e
    `strokeDasharray` dai fotogrammi, e il CSS lascia le transizioni solo su colore, sfondo, bordo, opacità e
    ombra.
- *Cosa non cambia*: motore, numeri, id. Il banco col motore `b78` vede 0 scritture diverse su 201: l'occhiello e i
  segnaposto dei menu non passano da `safeTxt`. Cambia una riga del CSV, il certificato.
- *Verificato*:
  - banco verde a 390px;
  - schermate sulla lega finta in scuro, in chiaro e a 1280 px: nessun errore, 0 px di scorrimento in ogni scheda;
  - fotogrammi del verdetto che si compone;
  - home e Comparatore a 390 px in tutti e due i temi.

  Il rilevatore, dopo, sulla pagina analizzata (otto schede, due temi): 0 segnalazioni, con Geist fra le
  eccezioni. Sulla home e sul Comparatore, a 390 e 1280 px: 0.

**Cosa cambia nel `b80`.** Chiesto dall'utente: «fai mobile native e rifai le animazioni usando questa skill di
Kowalski». Le skill sono `mobile-native` per il telefono e `animate` per le animazioni, con le regole di
`review-animations`.

- *Il telefono* (`mobile-native`), nelle tre pagine:
  - niente lampo grigio al tocco (`-webkit-tap-highlight-color` trasparente su `html`);
  - i `:hover` solo col mouse (`@media (hover: hover) and (pointer: fine)`): sul telefono un tocco li lasciava
    accesi;
  - campi da 16 px invece che 15, perché iOS sotto i 16 px ingrandisce la pagina quando si scrive (lo zoom
    resta permesso: è il campo a cambiare);
  - `touch-action: manipulation` sui controlli, per non aspettare il doppio tocco;
  - il testo dei controlli non si seleziona tenendo premuto (`user-select: none` sui bottoni, sulle righe che
    si toccano, sulle pastiglie), quello dei contenuti sì;
  - niente pull-to-refresh (`overscroll-behavior: none`): tirare giù la pagina la ricaricava, e una ricarica butta
    via l'analisi, lo scarico della home o un batch del Comparatore. I riquadri che scorrono dentro la pagina
    (registro, prompt, tabelle larghe, pastiglie dei giocatori) non trascinano più la pagina con sé (`contain`);
  - la barra di stato del colore della pagina in tutti e due i temi (un `theme-color` per tema, aggiornato anche
    quando il tema si sceglie a mano). Quello dello Scanner era ancora `#161826`, il blu-viola del `b69`;
  - la tastiera giusta: numerica per lo storico, niente maiuscole né correttore sulla API key, «cerca» sulla
    ricerca della home; `interactive-widget=resizes-content`;
  - i margini laterali rispettano le aree sicure in orizzontale (`env(safe-area-inset-left/right)`).
- *Le animazioni* (`animate`). Per ognuna, prima la domanda se deve animarsi e perché:
  - **le curve** sono quelle di Kowalski: `--ease-out` `cubic-bezier(0.23,1,0.32,1)` per entrare e uscire,
    `--ease-in-out` `cubic-bezier(0.77,0,0.175,1)` per gli spostamenti, `--ease-drawer`
    `cubic-bezier(0.32,0.72,0,1)` per il foglio. `--ease` ora è `--ease-out`, e nessuna durata dell'interfaccia
    supera i 300 ms, tranne il foglio e la barra del verdetto;
  - **il cambio di scheda e di sotto-scheda è istantaneo**: lo si fa decine di volte per sessione, e lì
    l'animazione si toglie. Si muove solo l'indicatore del dock o dei segmenti, 200 ms in ease-in-out;
  - **la pressione** è 160 ms in ease-out, `scale(.97)` su bottoni, dock, segmenti e pastiglie; le righe che si
    toccano (proposte, formazioni, foglio, partite della giornata, intestazioni delle card) si schiariscono
    invece di rimpicciolirsi, come le liste di iOS;
  - **il foglio «Altro»** è un drawer: transizioni CSS, quindi interrompibile, che sale in 400 ms (500 dal `b81`) e scende in 300
    con `--ease-drawer`. Si chiude anche trascinandolo giù: oltre il 30% della sua altezza o con un colpo
    (velocità sopra 0.11 px/ms), altrimenti torna su; verso l'alto oppone resistenza. Il tocco su Prompt o Dati
    cambia la scheda subito, mentre il foglio scende;
  - **a fine analisi** la partita, il verdetto, il rischio sorpresa e le proposte entrano a scaletta (50 ms, 300 ms
    ciascuno, `translateY(8px)`); il pick sale dalla sua linea e la barra dell'1X2 si stende in 400 ms;
  - **le barre del tabellone**: alla prima apertura dopo un'analisi, le prime sei si stendono dalla base di lega
    (300 ms, 40 ms l'una dall'altra). Le barre dei giocatori fanno lo stesso quando arrivano;
  - **le fisarmoniche**: il contenuto scende dall'intestazione (`translateY(-4px)`, 200 ms);
  - **l'anello dell'analisi**: il progresso è lineare (è un progresso), i passi entrano in 200 ms, l'anello
    sparisce in 150;
  - **col movimento ridotto** restano le dissolvenze e i cambi di colore, senza spostamenti; la pressione diventa
    un'opacità invece di un `scale`.
- *Cosa non cambia*: motore, numeri, id. Il banco col motore `b79` vede 0 scritture diverse su 201: cambia
  solo il certificato.
- *Verificato*:
  - banco verde a 390px;
  - schermate scuro e chiaro senza errori, 0 px di scorrimento laterale in ogni scheda;
  - in Chromium, col movimento pieno: dopo un cambio di scheda si animano solo l'indicatore e, la prima volta
    nel tabellone, le sue barre; il foglio trascinato di 25 px torna su, trascinato di 150 px con un colpo si
    chiude; la barra di stato prende il colore del tema scelto e torna a quello del sistema in Auto.

  Il tocco vero (lampo, hover, zoom dei campi, rimbalzo, aree sicure, trascinamento col dito) va provato sul
  telefono: l'emulazione non lo riproduce.

**Cosa cambia nel `b81`.** Chiesto dall'utente: «E se volessimo potenziare le animazioni? Anche rallentandole oltre
ad aggiungerne altre. Sempre secondo regole di kowalski». Prima `find-animation-opportunities`: sette proposte, e
altrettante scartate. L'utente le ha volute tutte e sette («li voglio tutti»).

La regola è la frequenza: si allunga solo quello che si vede di rado. Restano come nel `b80` le cose che si fanno
decine di volte per sessione: il cambio di scheda e di sotto-scheda (istantaneo), la pressione, le barre del
tabellone, l'anello mentre gira.

- **Il foglio «Altro»**:
  - sale in 500 ms invece di 400, e scende sempre in 300: l'uscita resta più veloce dell'entrata;
  - lasciato dopo un trascinamento corto, torna su con una molla (rimbalzo 0.15, 500 ms) che parte dalla
    velocità del dito, invece che con la curva fissa;
  - la molla è una curva `linear()` calcolata nella pagina (`molla`): 32 punti di un oscillatore smorzato, con
    `ζ = 1 − rimbalzo` e fermo entro la durata, e la velocità limitata a ±400 px/s. Dove il browser non conosce
    `linear()` torna su in 300 ms con `--ease-out`.
- **La fine dell'analisi**: l'anello esce in 250 ms invece di 150 (una dissolvenza, e il pannello si stringe a
  `scale(.98)`). L'entrata della partita parte 150 ms dopo, coi blocchi nascosti dall'inizio (`fill: backwards`):
  non si vedono prima del loro turno. Parte anche toccando «Analisi pronta», che nel `b80` la saltava.
- **L'entrata della partita** (`rivela`), una volta per analisi:
  - scaletta da 70 ms invece di 50, fino a 7 passi invece di 6;
  - le tre proposte entrano una per una invece che in blocco;
  - ogni blocco dura sempre 300 ms. Il pick sale a 70 ms dall'inizio, la barra dell'1X2 si stende da 190 ms per
    400 ms;
  - tutta l'entrata finisce 870 ms dopo l'uscita dell'anello (`b80`: 550);
  - cambiando partita nella giornata, che si fa decine di volte, c'è la versione corta: 40 ms e 5 passi.
- **La partita della giornata si scorre col dito**:
  - la scheda con la partita segue il dito in orizzontale, e uno spostamento verticale lascia scorrere la pagina
    (si decide dopo 8 px; `touch-action: pan-y`);
  - passa alla partita dopo o prima oltre il 30% della larghezza, o con un colpo (velocità sopra 0.11 px/ms). La
    vecchia esce dal punto del dito verso il lato (200 ms), la nuova entra come con le frecce;
  - dove non c'è un'altra partita oppone resistenza;
  - lasciata prima della soglia, torna al centro con la molla (rimbalzo 0.1, 400 ms).
- **Le fisarmoniche** (le card di Numeri e le altre `details.card`): si aprono e si chiudono in altezza, 200 ms in
  `--ease-out` (`interpolate-size` e `::details-content`), solo col movimento pieno. Nei browser che non li hanno
  (oggi Safari e Firefox) si aprono di colpo come prima, e il contenuto scende lo stesso dall'intestazione.
- **La fine della giornata**, una volta per giornata:
  - quando tutte le partite sono analizzate (non con «Ferma dopo questa»), i tre numeri entrano a scaletta da 80 ms;
  - accanto a «N/N analizzate» si disegna un segno di spunta, da sinistra a destra in 400 ms dopo 240 ms
    (`clip-path`);
  - niente animazione se la pagina non è in vista: il giro dura minuti, e un'animazione che nessuno guarda non serve.
- **La home**: all'apertura marchio, sottotitolo, le due voci, lo scarico e il piede entrano a scaletta da 60 ms,
  300 ms ciascuno, `translateY(8px)`. È un'animazione CSS, quindi gira anche mentre la pagina carica, e c'è solo col
  movimento pieno.
- *Col movimento ridotto*: niente molla (lasciati prima della soglia, il foglio e la partita tornano a posto subito,
  come nel `b80`), niente altezza nelle fisarmoniche, l'entrata della partita in dissolvenza senza attese né
  spostamenti, la home ferma.
- *Cosa non cambia*: motore, numeri, id. Il banco col motore `b80` vede 0 scritture diverse su 201: cambia solo il
  certificato.
- *Verificato*:
  - banco verde a 390px;
  - in Chromium col movimento pieno, sulla lega finta, 16 controlli tutti superati:
    - le sei entrate della home;
    - l'uscita dell'anello in 250 ms e il pannello a `.98`;
    - i ritardi dell'entrata della partita (150…570 ms) e del pick e della barra;
    - il foglio: aperto in 0.5 s; lasciato a 40 px torna su con la molla e resta aperto; con un colpo di 150 px si
      chiude in 0.3 s;
    - l'altezza della fisarmonica che passa per i valori intermedi, aprendo e chiudendo;
    - la spunta e i numeri a fine giornata;
    - la partita trascinata a destra alla prima della giornata: resiste (29 px su 120) e torna con la molla;
    - con un colpo a sinistra: passa alla dopo, esce a sinistra ed entra da destra;
    - trascinata in verticale: non si sposta;
    - nessun errore nella pagina;
  - schermate scuro e chiaro senza errori, 0 px di scorrimento laterale in ogni scheda;
  - il rilevatore di impeccable: 0 segnalazioni sulle otto schede analizzate nei due temi, e sulla home e sul
    Comparatore a 390 e 1280 px.

  Il tocco vero va provato sul telefono: come si sente la molla, il trascinamento della partita col dito,
  l'altezza delle fisarmoniche (su iPhone, senza `interpolate-size`, si aprono di colpo).

**Cosa cambia nel `b92`.** L'utente: «Tu come design fai riferimento solo a quello base. Guarda che bella idea questa
[Toto-Amici] non voglio una copia, voglio idee belle». Toto-Amici è il sito del gioco che fa coi colleghi. Ha la voce di una
grafica TV sportiva:
- maiuscolo stretto per titoli e numeri, con una parola dei titoli colorata;
- colori che vogliono dire qualcosa;
- righe che entrano una dopo l'altra, numeri che contano, la scheda che scivola.

Gli ho mandato una prova di tre schermate a 390px (la partita, «com'è andata», la griglia della giornata); «Mi piace, ha un
sacco di animazioni, bei colori». Il `b92` fa le idee della prova che toccano la veste. Le altre tre restano da fare:
- «com'è andata»;
- la griglia «dove sta il valore»;
- il bollettino della giornata.

Da Toto-Amici non prende:
- le forme inclinate, che sono la loro firma;
- la striscia che scorre in fondo, che nelle loro schermate copre le righe;
- il rosa acceso e il punto «live» che lampeggia: lo Scanner non è in diretta.

- *Carattere*: Barlow Condensed 600 e 700 (OFL, `fonts/OFL-Barlow.txt`), ridotto ai segni dell'italiano: 18 KB per peso,
  47 KB in base64. È il carattere di:
  - titoli: «Scegli *la partita*», «Il *tabellone*», «Le *statistiche*», «La *giornata*», «Il pick *del motore*»;
  - i numeri grandi e le squadre;
  - le voci del dock, le etichette e le pastiglie dei verdetti;
  - i bottoni grandi del setup.

  Il testo da leggere resta in Geist.
- *Colori*: il fondo verde notte (`oklch(0.165 0.02 168)`, `#06110d`), le superfici e i grigi con un velo di verde, l'accento
  verde prato (`oklch(0.87 0.19 142)`) per il valore. Nel chiaro bianco gesso (`#f2f8f5`) con l'accento verde scuro per il
  testo e il verde prato per le barre (`--val`). Casa blu e trasferta rossa restano colori di dato. Quattro colori per le
  famiglie di mercato (1X2, gol, numeri, chi fa più corner), solo sulle etichette. Le stesse variabili nella home e nel
  Comparatore, senza il carattere nuovo.
- *Fondo*: le strisce del prato tagliato (bande verticali di 48 px al 2.6%) e il cerchio di centrocampo dietro il titolo
  della partita. Il rilevatore di impeccable le segnala come avviso (non come difetto): sono volute.
- *Forme*: angoli da 3, 6 e 8 px invece di 6, 8 e 12.
- *La partita*:
  - il titolo è un elemento nuovo (`#titolo-partita`, `aria-hidden`), fatto dalla grafica col testo che il motore scrive
    in `#ui-title`. Ha le due squadre nei loro colori, una per riga, con «contro» in mezzo, e la misura che entra nella
    larghezza secondo la parola più lunga (28-56 px). `#ui-title` resta, nascosto alla vista ma letto dai lettori di schermo;
  - il pick: «vince» sopra il nome della squadra, la probabilità a 70 px;
  - i tre riquadri 1 · X · 2 con la riga del loro colore in alto;
  - il rischio sorpresa con la riga del suo livello.
- *Le proposte*, in «In breve» e nel tabellone, sono barre:
  - la tacca è la base di lega;
  - il tratto grigio va da 0 alla base, quello colorato dalla base alla probabilità: è lo scarto, verde pieno se FORTE,
    più tenue se GIOCABILE, ambra se MARGINALE;
  - sopra, l'etichetta della famiglia e il verdetto con lo scarto: FORTE pieno, GIOCABILE col bordo.

  `_htmlVerdetti` scrive l'HTML nuovo, quindi col motore `b91` il banco vede diverso il tabellone (`verdetti-body`).
- *Il risultato in alto* (`#ab-bug`): la sigla della casa, le tre probabilità (la più alta evidenziata; con le quote quelle
  con le quote e il punto arancione), la sigla della trasferta.
  - Si vede in ogni scheda tranne Partita, e in Partita quando il titolo esce dallo schermo (un `IntersectionObserver`).
  - Le sigle sono le prime tre lettere del nome. Si saltano FC, AC, SS e le altre sigle di club, «Calcio», «Hellas» e i
    numeri. «Real Madrid» fa RMA, «Manchester City» e «Manchester United» MCI e MUN. Se due sigle coincidono, la prima
    lettera e le prime due della parola dopo.
  - Sotto i 380 px restano solo i numeri, con una riga dei colori delle squadre ai lati.
- *La giornata*: i tre numeri in riquadri con la riga colorata, le partite in maiuscolo stretto, la partita in vista con la
  riga verde a sinistra.
- *Le animazioni*, quelle di Toto-Amici rifatte senza librerie (loro usano Motion), per scelta dell'utente:
  - *i numeri contano* fino al valore (900 ms, poi 500 nella versione corta della giornata): la probabilità del pick, i
    tre riquadri, le proposte, il tabellone, i numeri della giornata e dei giocatori. Conta solo il primo nodo di testo
    del numero, e alla fine rimette il testo identico. Col movimento ridotto non conta: il banco gira così, e vede i
    numeri veri. Erano stati tolti nel `b78` per taste;
  - *le righe* delle proposte e del tabellone entrano da sinistra una dopo l'altra (32 px, 450 ms, 90 ms fra una e
    l'altra, al massimo 8). La barra si stende prima fino alla base, poi oltre la tacca;
  - *il titolo* della partita entra dai due lati, a fine analisi;
  - *la scheda* che si apre scivola di 24 px nel verso in cui si va (220 ms). Nel `b80` il cambio era istantaneo per
    Kowalski. Si animano i figli di `#dashboard-area` della scheda, mai `#dashboard-area` stesso: il dock dentro di lui
    è `position: fixed`, e una trasformazione sul padre lo staccherebbe dal fondo;
  - *gli indicatori* del dock e dei segmenti si spostano con una molla (rimbalzo 0.2), sotto quello del dock una riga
    verde;
  - *il risultato in alto* compare scendendo di 6 px.
- *Cosa non cambia*: motore, numeri e id. Due id in più, `titolo-partita` e `ab-bug`. Col motore `b91` il banco vede 1
  scrittura diversa su 204 (il tabellone) e una riga del CSV (il certificato).
- *Verificato*:
  - il banco verde a 390px;
  - le schermate scuro e chiaro sulla lega finta: nessun errore, 0 px di scorrimento in ogni scheda;
  - la giornata con le quote: 0 px;
  - home e Comparatore nei due temi: 0 px, nessun errore;
  - in Chromium col movimento pieno:
    - i numeri arrivano al valore vero (69.2% previsto e a schermo);
    - il risultato in alto c'è dopo uno scorrimento e non in cima;
    - aprendo il tabellone 8 righe entrano a scaletta, la scheda scivola e l'indicatore si muove;
  - il rilevatore di impeccable: 0 difetti sulle nove schede analizzate nei due temi, un avviso sulle strisce.

  Il tocco vero va provato sul telefono.

**Cosa non cambia, e non deve cambiare.**

- **Tutti gli id della pagina del `b58` ci sono ancora** (233, confrontati con un elenco preso prima
  di riscrivere): il motore scrive per id, e il Comparatore porta i suoi id ombra. Al `b66` la pagina
  ne ha 252: in più `in-breve` e `in-breve-box`, in meno `nav-giornata` (la voce del `b65` nella barra
  delle sezioni); `verdetti-body` c'è ancora, ma è un `div`. Al `b69` ci sono tutti i 252 del `b68`, più
  17 della grafica (`analisi-corso` e i suoi `cv-*`, `db-*`, `foglio-altro`, `in-breve-prop`,
  `squadre-seg`, `ab-tit`).
- `id="history-limit"` sta prima di `value="30"` nello stesso tag: il Comparatore lo legge con una
  regex (vedi *Il contratto Scanner ↔ Comparatore*, punto 8).
- **Il codice della grafica** è una funzione a parte in fondo allo script, che esce subito se non
  trova `#nav-sezioni`: il Comparatore esegue anche lei, ma non ha quel nodo e non succede niente.
  Nessuna riga del motore la chiama. Dal `b69` espone `window.__GRAFICA` (scheda, sotto-scheda, In
  breve, blocco, giornata, inizio e fine dell'analisi), che chiamano solo le funzioni dell'interfaccia
  (`schedaVai`, `squadreVai`, `renderInBreve`, `renderGiornata`, `renderGiocatori`, `analizzaUna`),
  sempre con `if (window.__GRAFICA)`: nel Comparatore non esiste. Il nodo si cerca con `querySelector` e si controlla che sia un
  `Element`, **non** con `getElementById`: nel Comparatore `getElementById` non torna mai `null`
  (vedi *Il contratto Scanner ↔ Comparatore*, punto 12). La prima versione lo faceva, e il
  Comparatore non caricava più il motore.
- **Una card chiusa ha i suoi numeri scritti**: il motore scrive nel DOM a card chiusa o aperta.
  Per lo stesso motivo il banco apre tutte le `details` prima di misurare lo scorrimento e le
  tabelle compatte (28 `details` nella pagina dopo un'analisi dal `b66`). Dal `b66` vale anche per
  le schede: una sezione di un'altra scheda ha i numeri scritti ma nessuna larghezza, quindi il banco
  misura scheda per scheda, e oltre alle tabelle compatte guarda che i riquadri nuovi (proposte del
  tabellone, righe di «In breve», forma, righe della giornata) non escano dal loro spazio. Dal `b69`
  le schede sono le voci del dock e del foglio Altro, e Squadre si misura in tutte e tre le
  sotto-schede.
- **`renderInBreve` e `schedaVai`** cercano i nodi con `querySelector` e controllano `instanceof
  Element`, come la grafica: nel Comparatore `aggiornaQuote` gira sui nodi fantasma e le chiama.

## La giornata

**Cosa fa (`b65`).** Chiesto dall'utente: «un'opzione per calcolare l'intera giornata di una lega,
sempre completa, con dei bottoni per cambiare partita». Nel passo 2 del setup, sotto «Analizza la
partita», il bottone «Analizza tutta la giornata» (`analizzaGiornata`): trova le partite del turno
dalla data scelta e fa su ognuna il giro completo dello Scanner, poi mostra la prima. Non cambia
nessun numero: ogni partita stampa quello che stampa analizzata da sola.

**Quali partite** (`listaGiornata`). Dalla data scelta si cerca la prima partita della lega, fino a
quattro settimane avanti (le soste per le nazionali durano due); da quella si prendono sette giorni.
Le partite vengono dall'archivio di lega e, per i giorni da due giorni prima di oggi in avanti
(l'archivio può avere fino a 24 ore e ha solo le concluse), da `/date/{giorno}?status=all` (una
chiamata per giorno, tenuta in `TARGET_CACHE`), filtrate per `league.id`, o per squadre del database
se la risposta non dice la lega. Poi in ordine di orario, escluse le rinviate e annullate, **finché
una squadra non gioca di nuovo**, al massimo metà delle squadre dell'ultima stagione in archivio. La
data di ogni partita è quella UTC, come in `partitaBersaglio`. Sulla PitchAPI vera, Serie A
2026/27: dal 18 settembre le 10 partite del turno del 18–20 (4 chiamate, archivio); dal 3 ottobre,
in piena sosta, le 10 del 10–12 ottobre (17 chiamate). Con la prima versione, che teneva sette
giorni dalla data scelta invece che dalla prima partita, dal 3 ottobre ne trovava 3.

**Ogni partita** (`_giroGiornata`). Mette casa, trasferta e data nei campi del setup, svuota le
quote (`svuotaQuote`, la stessa di «Cambia partita») e rimette quelle che l'utente aveva scritto a
mano su quella partita, cattura gli `alert` del motore e chiama `avviaScanner()`. Se il motore non
arriva in fondo (per esempio «Storico insufficiente» alla prima giornata di una neopromossa) la
partita resta nell'elenco come «non analizzata» col motivo. L'esito lo legge da tre posti:
`window.__ESITO` (1X2, rischio sorpresa, id delle squadre e data, scritto dal motore subito dopo il
riquadro della sorpresa: se manca o è di un'altra partita, il giro non è riuscito), `__VERDETTI` (la
proposta in cima con un verdetto e quante sono FORTI o GIOCABILI), e con le quote `window.__QUOTE_P`,
`__VERDETTI_QUOTE` e (dal `b70`) `__SORPRESA_QUOTE`, che `aggiornaQuote` passa all'elenco (`_giornataQuote`) a ogni quota arrivata o
scritta. Durante il giro della giornata, prima di passare alla partita dopo, aspetta le quote
automatiche della precedente (`__QUOTE_AUTO`); se arrivassero tardi non scriverebbero comunque nei
campi di un'altra partita, perché `caricaQuoteAuto` controlla che `__QUOTE_CTX` sia ancora il suo.

**Lo schermo.** In cima all'analisi il riquadro `#giornata-bar`: le frecce per la partita prima e
dopo, quante sono analizzate, rischio sorpresa ALTO e partite con almeno una proposta FORTE o
GIOCABILE (dal `b66` tre numeri), e l'elenco «Tutte le partite» (`details`: sul telefono si chiude quando si apre una
partita, sul computer due colonne), ordinabile per orario, pick più sicuro o rischio sorpresa (le
frecce seguono l'ordine scelto). Dal `b67` le due colonne si riempiono dall'alto in basso (`columns: 2`),
e in ordine di orario ogni giorno ha la sua intestazione («sabato 10/10»). Fino al `b66` erano una
griglia riempita per righe: l'ordine era giusto da sinistra a destra, ma leggendo una colonna si
saltava una partita su due (Monza, Bologna, Venezia… invece di Monza, Udinese, Bologna…), e
all'utente sembrava sbagliato. Sul telefono, una colonna sola, era giusto anche prima: rifatto sulla
PitchAPI vera su Serie A, Premier, LaLiga2, MLS e Liga MX. L'ordine si calcola sull'orario come
numero (`Date.parse`), non più confrontando le stringhe. Ogni riga: la barra e 1 X 2 con la più alta in grassetto,
il pick, il rischio sorpresa se non è basso, la proposta in cima. Con le quote dell'1X2 sono tutti quelli con le quote, e accanto
all'1X2 c'è il punto arancione; senza, del maestro. Fino al `b90` la barra e l'1X2 restavano del maestro anche con le quote, e
accanto al pick con le quote dicevano un'altra cosa (Parma – Udinese: 1 in grassetto a sinistra, «2 · 38%» a destra). In fondo
alla pagina, sotto ogni scheda, `#giornata-fondo` ripete la partita prima e dopo col nome (fino al
`b65` stava dopo il mega-prompt, e «Giornata» era nella barra delle sezioni). Durante il
giro una barra dice a che partita è e quante partite ci sono in memoria, e «Ferma dopo questa»
lascia le altre in attesa, con «Analizza le N rimaste». «Cambia partita» durante il giro lo ferma e
torna al setup. Rilanciare la stessa giornata la riprende o la mostra, senza rifare niente; analizzare
a mano una partita della giornata col bottone di sempre (`analizzaUna`) la ricollega all'elenco,
una fuori dall'elenco lo nasconde.

**Quanto costa.** La prima volta lo storico di tutte le squadre del turno. Sulla PitchAPI vera, Serie
A del 10–12 ottobre 2026 lanciata dal 3 ottobre, a database caricato: 10 partite su 10 analizzate in
135 secondi, 1.221 chiamate; poi cambiare partita prende 370 ms e una chiamata (la formazione della
partita, che non essendo confermata non resta in memoria), 0 px di scorrimento a 390px. Sul banco, 5
partite di una lega da 10 squadre, 553 chiamate e 26 secondi, e il cambio 70–80 ms senza chiamate. Le quote scritte a mano restano legate alla loro partita solo in memoria: un
ricaricamento le perde, come tutto il resto.

**Il prompt della giornata (`b88`).** Chiesto dall'utente: «il prompt ia lo devo copiare partita per partita quando seleziono
l'intera giornata così lui ricopia 10 volte le istruzioni ecc... io vorrei un solo copia prompt per tutte le partite della giornata».
Il bottone «Copia il prompt della giornata» sta nel riquadro della giornata, a giro finito, e nella scheda Prompt accanto a «Copia il
mega-prompt» (`#btn-prompt-giornata`, visibile solo dentro una giornata). `promptGiornata()` mette insieme:
- *in testa, una volta*: chi è l'analista, cosa non sa, e «COME LEGGERE I DATI». Sono le note del prompt di una partita che non
  dipendono dalla partita: soglie del pick, cosa vuol dire FORTE, quanto valgono statistiche previste, gol e numeri, il rischio
  sorpresa. Se almeno una partita ha le quote, anche le loro note;
- *un blocco per ogni partita analizzata*, in ordine di orario («=== PARTITA k DI N ===»), con l'ambito e le nove sezioni, solo
  coi numeri: verdetto, tabellone (con le quote se ci sono), Elo, rischi e indisponibili segnati, statistiche, gol, stanchezza;
- *le partite non analizzate*, in una riga;
- *in fondo, una volta*, le istruzioni della giornata e le regole. Prima «LA GIORNATA IN SINTESI»: tutte le proposte FORTE e
  GIOCABILE in un solo elenco, per resa del loro tipo di mercato; le partite senza niente; i pick più sicuri e le sorprese. Poi
  «PARTITA PER PARTITA», 200-350 parole ciascuna, perché tutto stia in una risposta sola.

Come è fatto:
- le note comuni stanno in `_notePrompt(MA, lId)`, `_noteQuote(ma)`, `SORPRESA_NOTE` e `INDISP_NOTA`. Il prompt di una partita le
  mette al loro posto (`_dati(false)`), il blocco della giornata no (`_dati(true)`, in `window.__PROMPT_DATI` coi segnaposto). Chi
  cambia una nota la cambia lì, e vale per tutti e due;
- `aggiornaQuote` fa anche la versione corta del blocco delle quote (`sezG`) e del rischio sorpresa (`sorG`);
- `_giornataQuote` tiene in ogni partita il suo blocco, le parti e il contesto degli indisponibili (`x.prompt`). Le quote arrivate
  dopo, quelle scritte a mano e gli indisponibili segnati entrano quindi nel prompt della giornata.

Verificato:
- *il prompt della singola partita è identico al `b87`*, carattere per carattere: sulla lega finta 5 partite, coi casi delle quote
  e con gli indisponibili;
- *il banco*: 5 partite, 43.823 caratteri (i cinque prompt insieme circa 80.000; al `b96`, con le note cresciute, 48.897). Controlla che note e istruzioni ci siano una
  volta sola, che ogni blocco abbia l'1X2 della sua partita e le quote se la partita le ha, che non ci siano NaN né segnaposto e
  che il bottone si veda. Controllo di potenza: senza la versione corta delle quote fallisce;
- *a 390px* il bottone sta nel riquadro della giornata e nella scheda Prompt, senza uscire di lato.

**Più leghe insieme (`b98`).** Chiesto dall'utente il 19 dicembre 2026, con la schedina del gioco con gli amici (dieci
partite di Serie A e Premier, sabato e domenica). Nel setup, in fondo, la sezione chiusa «Più leghe insieme» (`#multi-passo`):
- *le leghe*: tutte quelle del catalogo, con la ricerca per nome o paese (`_nomeCerca`, come negli indisponibili); le scelte
  stanno in cima e restano nel browser (`scanner_multileghe`). Accanto a ognuna se è misurata (`PICK_RESA.leghe`) o misurata a
  parte (`PICK_RESA.fuori`);
- *«Trova le partite»* (`multiTrova`): per ogni lega la stagione della data (`stagioneDi`: l'ultima del catalogo già cominciata,
  dal 1° luglio per quelle a cavallo d'anno), il database delle tre stagioni (`_dbLega`: in memoria per la sessione in
  `DB_LEGHE`, nel browser per 24 ore come quello di sempre, scaricato da `_scaricaStagioni`, la stessa funzione di «Carica il
  database»), e il primo turno dalla data con `listaGiornata`. Le chiamate a `/date` per i giorni recenti sono comuni a tutte le
  leghe;
- *le partite*: per lega, con «tutte» e «nessuna»; poi «Analizza le N scelte» (`multiAnalizza`), in ordine di orario;
- *la giornata*: `_avviaGiornata` è la stessa della giornata di una lega, con `multi` e in ogni partita `lId`, `season`, `lega`.
  Prima di ogni giro `_contestoLega` mette paese, lega e stagione nei menu, il database della lega in
  `globalLeagueMatchesCache` e le sue squadre nei menu (`mostraRoster`): il motore vede quello che vedrebbe caricando la lega
  a mano. Nell'elenco ogni riga ha la lega;
- *il prompt della giornata*: in testa le leghe, ogni blocco dice la sua lega nel titolo, e le note che dipendono dalla lega
  si fanno per tutte: le rese misurate a parte una riga per lega fuori dai cinque campionati, i rischi per le leghe fuori,
  l'arbitro se una lega lo ha. Con una lega sola il prompt è quello di prima, carattere per carattere.

Quanto costa: circa 3 chiamate per lega (le tre stagioni, se non sono già nel browser) e una per giorno recente; poi ogni
partita scelta come nella giornata di sempre, circa 120 chiamate la prima volta. Non è stata provata sulla PitchAPI vera: dalla
sessione del `b98` la PitchAPI rispondeva 401 (la credenziale dell'ambiente è sull'header sbagliato).

Il banco (`runMulti`) ha una seconda lega finta: la stessa coi nomi e gli id cambiati, sotto la Super Liga serba (fuori dai
cinque campionati, senza quote automatiche). Sceglie Serie A e Super Liga, trova i due turni, tocca due partite per lega come
al telefono, le analizza, e poi rifà ognuna caricando la sua lega col setup di sempre: le scritture del motore devono essere
identiche. Controlla anche il prompt (le due leghe nominate, la riga della lega fuori, quattro blocchi, note una volta sola) e
lo scorrimento a 390px nel setup e nell'analisi.

**I limiti, noti.** Un recupero infrasettimanale giocato prima del turno taglia l'elenco alla prima
squadra che torna in campo: si sceglie la data del turno. Alla prima giornata della stagione una
neopromossa non ha partite di lega nel database e la sua partita resta non analizzata, come a mano.

**Il Comparatore non la vede.** Chiama solo `avviaScanner()`; le funzioni della giornata cercano i
nodi con `querySelector` e controllano `instanceof Element` (contratto, punto 12), e
`window.__ESITO` non è una scrittura a schermo. Il banco (`runGiornata`) carica il database finto,
lancia la giornata due giorni prima del turno, e controlla: le 5 partite del turno, tutte
analizzate, in ordine; ognuna delle 3 analizzate a parte dallo Scanner, riaperta coi bottoni,
stampa le stesse 191 scritture; avanti e indietro tornano alla stessa partita; niente `NaN` nel
riquadro né nel prompt; 0 px di scorrimento a 390px. Controllo di potenza: spostando di un giorno la
data con cui la giornata analizza ogni partita, il banco fallisce (il sottotitolo e lo storico
cambiano).

## Tutte le giocate

**Cosa sono.** Chiesto dall'utente il 26 ottobre 2026: «calcola la probabilità delle doppie (1X X2 12) … e anche quella dei
goal, magari se riuscissi a capire quanto ci prendono le quote … poi la combo fissa con una bonus», e subito dopo «dobbiamo solo
calcolare quelle quote in qualche modo». Sono 22 giocate:
- 1X2 (1, X, 2) e doppie chance (1X, X2, 12);
- Over/Under 2.5 e Goal/NoGoal;
- le 12 combo segno + gol: 1, X o 2 insieme a Over 2.5, Under 2.5, Goal o NoGoal.

Il `b93` le metteva in una bolletta per un gioco coi colleghi (punti, quota da 3,50, la divisione della giornata). Nel `b94`
l'utente l'ha tolta («non pensare al gioco»): restano probabilità e quote.

**Le probabilità** (`giocateProb`, chiamata da `aggiornaQuote` con e senza quote):
- 1X2 e doppie chance sono l'1X2 a schermo: con le quote quello combinato (`QUOTE_COMB`), senza quello del maestro;
- Over/Under e Goal/NoGoal escono dalla matrice dei gol: con le quote dell'1X2 e dell'Over quella allineata (`b57`), senza
  quella del maestro. Con le quote dell'Over, l'Over/Under è quello con le quote (`QUOTE_OU`);
- una combo è la probabilità del segno per quella del gol dato il segno, nella stessa matrice. Così le due combo di un tipo
  sommano al segno a schermo (1 + Over e 1 + Under fanno l'1).

**Le quote.**
- *Del bookmaker*, dove ci sono: le quote dell'1X2 e dell'Over/Under della card delle quote (automatiche o scritte), e per le
  doppie chance `1/(1/qa + 1/qb)` delle due fisse.
- *Stimate* dove non ci sono: `1/(p·(1 + margine))`, coi margini medi di `GIOCATE.margine`. 1X2 e doppie chance 6.5%,
  Over/Under 6%, Goal/NoGoal 9.5%, combo 12.5%.
- *Equa*: `1/p`, senza margine.

**Quanto ci prende** (`python3 strumenti/giocate.py`, quattro minuti; solo descrittivo). Con le quote di chiusura di
football-data (margine tolto in proporzione, matrice allineata), su 47.662 partite di 18 leghe dal 2017/18 al 2026/27. In ogni
cella: detta, uscita, errore medio di calibrazione in punti.

| giocata | detta | uscita | errore |
|---|---|---|---|
| 1 / X / 2 | 42.9 / 26.2 / 30.9% | 43.1 / 26.3 / 30.6% | 1.27 / 0.46 / 1.35 |
| 1X / X2 / 12 | 69.1 / 57.1 / 73.8% | 69.4 / 56.9 / 73.7% | 1.35 / 1.27 / 0.46 |
| Over 2.5 | 50.0% | 50.4% | 0.77 |
| Goal | 51.3% | 52.5% | 1.25 |
| le 12 combo | | | da 0.30 a 0.89 |

- *Le quote sono un filo timide*: la pendenza della ricalibrazione va da 1.05 a 1.20, come per il margine tolto in proporzione
  (vedi *Il maestro coi bersagli di Shin: la regola*).
- *La più probabile di ogni gruppo*, in ogni partita, detta e uscita, e giocandola sempre alla quota media di chiusura:

  | gruppo | detta | uscita | alla chiusura | le più scelte |
  |---|---|---|---|---|
  | 1X2 | 49.7% | 50.9% ±0.5 | −3.7% ±0.9 | 1 68%, 2 32% |
  | doppia chance | 77.0% | 77.8% ±0.4 | −4.8% ±0.5 | 1X 50%, 12 33%, X2 17% |
  | Over/Under | 57.2% | 58.0% ±0.5 | −4.4% ±0.8 | Under 54%, Over 46% |
  | Goal/NoGoal | 54.9% | 55.2% ±0.5 | | Goal 57% |
  | combo | 32.5% | 33.4% ±0.4 | | 1 + Over 38%, X + Under 19%, 2 + Over 19% |

  Giocare la più probabile perde quasi il margine: è il mercato (vedi *Il motore contro il mercato*).
- *Senza quote*, col maestro, sulle 2.330 partite di `batch/2627b89` e `batch/disaccordo`:
  - 1X2 e doppie chance entro 2 punti, combo entro 1-2;
  - Over 2.5 detto 51.7%, uscito 53.9%; Goal 53.3% e 57.2%: il livello dei gol del maestro è basso (vedi *Il maestro mercato:
    la regola*, «Esito»);
  - la più probabile di ogni gruppo: 1X2 48.6 e 49.2%, doppia 76.4 e 75.4%, Over/Under 56.8 e 57.9%, Goal/NoGoal 55.3 e 56.5%,
    combo 31.5 e 32.1% (±1.8–2.1).
- *Senza quote, sul batch del `b94`*: 14.611 partite delle 34 leghe che il maestro non ha visto. Ogni giocata esce quanto dice
  entro 1.1 punti, tranne Over 2.5 (51.6% detto, 53.2% uscito) e Goal (53.3 e 55.2%), coi loro contrari. La più probabile di ogni gruppo, detta e
  uscita: 1X2 48.3 e 48.9%, doppia 76.2 e 76.9%, Over/Under 56.2 e 56.6%, Goal/NoGoal 55.3 e 55.5%, combo 31.2 e 31.4% (±0.7–0.8).

**I margini delle quote** (`python3 strumenti/giocate.py --quote <file>`, con un JSON di quote reali dato dall'utente, fuori da
git). Sono 1.118 quote di 70 partite delle prime sette giornate di Serie A 2026/27, con la chiusura di football-data.
- *Sono la media di chiusura*: le fisse 0.998 volte, le doppie 0.999 volte `1/(1/qa + 1/qb)` delle due fisse, l'Over/Under 1.012
  volte.
- *Il margine sulla probabilità equa*: 1X2 6.7%, doppie chance 6.5%, Over/Under 5.9%, Goal/NoGoal 9.4%, combo 12.6% ±2.1. Le
  combo con l'Under, 11 quote, il 28%.
- *La quota stimata contro quella vera*, in media e nove volte su dieci:

  | gruppo | media | nove volte su dieci |
  |---|---|---|
  | 1X2 | 1.002 | 0.95–1.07 |
  | doppia chance | 1.000 | 0.95–1.05 |
  | Over/Under | 0.999 | 0.94–1.10 |
  | Goal/NoGoal | 0.999 | 0.94–1.05 |
  | combo | 1.001 | 0.88–1.14 |

**Nello Scanner (`b94`).**
- *La card «Tutte le giocate»* (`#card-giocate`, scheda Tabellone, sotto il tabellone). Dice da dove vengono le probabilità,
  poi la più probabile di ogni gruppo (probabilità, quota, quota equa) come le righe del tabellone. Sotto, chiuse, tutte le 22
  giocate per gruppo, dalla più probabile, in quattro colonne (probabilità, quota con `~` se stimata, equa). La scrive
  `_giocateCard` con `innerHTML` diretto, fuori dal confronto del banco; `window.__GIOCATE` tiene le giocate.
- *Niente animazioni nuove*: la card entra con la scheda, come il resto del tabellone.
- *Non cambia nessun'altra probabilità*: né il verdetto, né il tabellone, né il CSV. Il Comparatore non ha la card:
  `giocateProb` gira anche lì, dentro `aggiornaQuote`, senza scrivere niente.
- *Tolto dal `b93`*: punti e punti attesi, i punti doppi da 3,50, pari e dispari, la bolletta della giornata e «Copia la
  bolletta».

**Verificato.**
- *Il banco*, in ogni partita e nei dieci casi delle quote:
  - 22 giocate: 3 dell'1X2, 3 doppie, 2 Over/Under, 2 Goal/NoGoal, 12 combo;
  - 1X2 e doppie dall'1X2 a schermo, le due combo di un tipo che sommano al segno, i complementari che sommano a 1;
  - Over e Goal dalla matrice allineata con le quote dell'1X2 e dell'Over, da quella del maestro senza;
  - quote vere dove ci sono e stimate coi margini altrove;
  - i gruppi in ordine, ognuno dalla più probabile; nella card la più probabile di ogni gruppo e le 22 righe.
- *Il controllo di potenza*, su una copia con due guasti (`ROOT=<copia>`): le combo senza la divisione per il segno, e i gruppi
  senza l'ordine. Il banco fallisce su tutti e due, in ogni partita e nei dieci casi delle quote.
- *Le schermate* a 390px, in scuro e in chiaro (`strumenti/schermate.js` fotografa la card, `06b` e `06c`): nessun errore, 0 px
  di scorrimento.
- *La grafica*, con le skill: il rilevatore di impeccable dà 0 difetti sulle nove schede analizzate nei due temi (resta l'avviso
  sulle strisce del prato, volute). I testi piccoli della card hanno contrasto 6.1:1 o più nel tema scuro e 6.4:1 nel chiaro, e
  nessuno sta sotto i 12 px. La card usa Barlow Condensed solo per titoli, nomi e numeri grandi, come il tabellone, e i decimali
  col punto come il resto dello Scanner. Il `b93` non era stato passato dalle skill.

## La home e lo scarico di una partita

Chiesto dall'utente nel `b78`: «una funzione nella pagina iniziale per scaricare tutte le stats di una partita di un
determinato anno, così posso confrontare anche a mano i risultati». In `index.html`, sotto le due voci (Scanner e
Comparatore):

- **la partita**: paese, lega e stagione dal catalogo (`leghe.json`); le partite della stagione da
  `/leagues/{id}/matches?season=…&status=all` (una chiamata, le partite sono in `data.matches`), filtrabili per
  squadra, rinviate e annullate escluse;
- **«Scarica il CSV»** fa 12 chiamate: `/matches/{id}` e `/stats`, `/advanced`, `/players`, `/advanced/players`,
  `/lineups`, `/events`, `/shots`, `/momentum`, `/h2h`, `/advanced/network`, `/heatmaps`. Salva un CSV per Excel
  (punto e virgola, decimali con la virgola, BOM UTF-8) con una sezione per risposta:
  - la partita, con arbitro e stadio;
  - le statistiche di squadra per tutta la partita e per tempo;
  - le avanzate di squadra (xT, VAEP, PV, passaggi, conduzioni, creazione, difesa, territorio, ritmo);
  - le formazioni (titolari e panchina, modulo, allenatore, se confermate), gli eventi, ogni tiro;
  - la pressione minuto per minuto, le statistiche e le avanzate di ogni giocatore, la rete dei passaggi;
  - gli scontri diretti.

  Le mappe di calore stanno solo nel JSON;
- **«JSON completo»** salva le risposte così come arrivano, e riusa lo scarico del CSV se c'è già;
- quello che manca lo dice la riga di stato e una sezione del CSV («NON DISPONIBILI»), col codice dell'API.

Passa dal worker (`PITCH_BASE`) come lo Scanner, con la API key scritta nel campo in cima alla sezione (la stessa
dello Scanner), e riprova sui 429. Senza chiave non parte nessuna chiamata, e lo dice; con una chiave sbagliata dice
che la PitchAPI non la accetta (401 o 403). La chiave si ricorda nel browser (`pitchapi_key`, la stessa del
Comparatore) solo dopo che la PitchAPI ha risposto, e torna nel campo al ricaricamento. Sta fuori dal motore e dal
Comparatore, che non la vedono. Provata in Chromium a 390px sulla PitchAPI vera (Serie A 2025/26, Juventus – Lazio): 13
chiamate, 12 risposte su 12, un CSV di 507 righe, nessun errore, 0 px di scorrimento. Il campo della chiave mancava
nella prima versione: nell'ambiente cloud la chiave la aggiunge il proxy, e la prova passava lo stesso. L'ha trovato
l'utente al telefono. La prova di adesso usa una PitchAPI finta che risponde 401 senza la chiave giusta:
- senza chiave, nessuna chiamata;
- con la chiave sbagliata, il 401 detto, e la chiave non ricordata;
- con quella giusta, 14 chiamate su 14 con la chiave, il CSV salvato e la chiave di nuovo nel campo dopo il
  ricaricamento.

## Il catalogo delle leghe

**Cos'è.** `leghe.json` è la risposta di `/leagues` della PitchAPI, copiata così com'è: per ogni lega
id, nome, paese, immagine e stagioni. Scanner e Comparatore la leggono all'apertura per i menu di
paese, lega e stagione; `strumenti/batch-auto.js` e `strumenti/schermate.js` per risolvere i nomi.
Se il file non arriva, le due pagine usano una copia scritta dentro di loro, con id, nome, paese e
stagioni: `LEAGUES_CATALOG` nel `catch` di `loadLegheJson` (Scanner) e `CMP_LEAGUES_FALLBACK`
(Comparatore). Le tre copie vanno tenute uguali.

**Non si aggiorna da solo.** Una stagione che l'API apre dopo l'ultima copia non compare nel menu, e
lo Scanner non la può analizzare. Fino al `b72` il file era quello caricato a settembre (commit
`cf9921b`): 42 leghe, e mancava il 2026/27 di Bundesliga, Champions ed Europa League, Indian Super
League e Thai League 1. Per questo la Bundesliga non è nel batch del 2026/27 (`batch/2627`).
L'archivio delle coppe europee per il riposo non ne dipendeva: `archivioCoppe` chiede la stagione
all'API direttamente.

**Il `b73`.** Il 10 ottobre 2026 `/leagues` aveva 77 leghe, senza togliere nessuna lega né stagione,
e il file è diventato quello. Le 35 leghe nuove:
- *Europa*: 3. Liga, Eerste Divisie, Challenge League svizzera, 1. Division danese, 1. Liga ceca e
  slovacca, HNL, Liga I romena, Super Liga serba, Ligat ha'Al, Premier Division irlandese,
  Veikkausliiga, Virsliga, Besta deild, e la «1. Lig» che l'API mette sotto `INT`;
- *Americhe*: Serie B e Paulista brasiliane, Primera A colombiana, Liga 1 peruviana, Liga de Primera
  cilena, Serie A ecuadoriana, Primera Division boliviana e venezuelana, Division Profesional
  paraguaiana, USL Championship, USL League One, MLS Next Pro, Premier League canadese;
- *Asia*: Super League cinese, K League 2, J3 League, Pro League emiratina, Qatar Stars League,
  Saudi First Division, Women's Premier League saudita.

Hanno tre stagioni al massimo, dal 2024 (il Paraguay due): con le due stagioni alle spalle che lo
Scanner carica c'è solo la stagione in corso; un batch del 2025/26 (o del 2026) ne ha una o due. Nel
`b74` 20 sono state misurate con un batch, e 15 hanno abbastanza partite perché lo Scanner dica quanto
esce il pick (vedi *Le leghe mai viste*). Nelle altre lo Scanner dice «lega mai misurata», e soglie
del pick e rese del tabellone senza quote lì non valgono. Quattro hanno le quote automatiche di football-data (`new/CHN.csv`, `FIN`, `IRL`, `ROU`): agganciate 1.736 partite su 1.736, nessuna
sbagliata (vedi *Le quote automatiche*). Sette nomi ora sono di più leghe (`Serie A`, `Serie B`,
`Premier League`, `Super League`, `Bundesliga`, `Primera Division`, `1. liga`): negli strumenti si
scrive `PAESE:Nome`.

**Per rifarlo.** `node strumenti/catalogo.js --prova` dice cosa è cambiato nell'API e se le tre copie
sono uguali (una chiamata); senza `--prova` riscrive il file e le due copie. Se l'API non elenca più
una lega o una stagione che il file ha, si ferma senza riscrivere: i batch e i CSV si appoggiano a
quelle. Poi, siccome `scanner.html` cambia, build nuova e banco (skill `nuova-build`).

## Il ristudio del batch del `b94`

Chiesto dall'utente dopo il batch completo del `b94` (*Campioni su cui si è misurato*): «controlla tutto quello che vuoi
nell'ordine che desideri». Solo misura, dal 31 ottobre al 2 novembre 2026, sulle 31.969 partite in copia conforme di
`batch/b94`. Nessuna domanda nuova aperta. Le partite stanno in tre gruppi, secondo cosa ha visto il maestro:
- *mai viste*: le 34 leghe fuori dal suo allenamento, 14.611 partite;
- *il 2026/27 dopo il taglio*: dal 3 ottobre 2026, o tutto per Bundesliga, League One, League Two e Süper Lig, che non erano
  in `batch/2627`: 707 partite di 14 leghe;
- *l'allenamento*: le 14 leghe del maestro fino a lì, 16.126 partite, in campione.

Fanno 31.444: le altre 525 sono dei due file fuori dalle misure (Saudi Pro League 2023/24, 297, e Super League 1 greca 2025/26,
228).

Gli script stanno nel computer della sessione, non nel repository: rifanno tutto dai CSV in qualche secondo ciascuno.

**Lo schermo è quello delle regole.** Sul batch vero:
- `maestro.py --schermo` e `corner-differenza.py --schermo` coincidono entro l'arrotondamento del CSV;
- `numeri-schermo.py`, dopo le due correzioni dello strumento (vedi sotto), dà 0 numeri fuori su circa 1,4 milioni.

**L'1X2.**

| | mai viste | il 2026/27 | l'allenamento |
|---|---|---|---|
| logloss, maestro meno motore | −4.44‰ (`z = −5.61`, 26 leghe su 34) | −12.47‰ (`z = −3.38`) | −4.57‰ (`z = −6.69`) |
| prese, maestro e motore | 48.90 e 48.63% (+0.27, `z = +1.36`) | | |
| pick al 65% o più: detto, uscito | 70.9 e 75.7% (±2.8) | 72.2 e 80.4% (56 partite) | 72.9 e 76.3% |

- *Le soglie* sulle leghe mai viste (≥50 / 55 / 60 / 65 / 70): 59.8 / 64.0 / 68.6 / 75.7 / 79.5% su 37 / 23 / 13 / 7 / 3% del
  calendario. Nei cinque campionati, in campione, 62.9 / 67.6 / 72.8 / 76.0 / 79.7% su 49 / 35 / 24 / 16 / 9%; `PICK_RESA`
  dice 62.8 / 67.4 / 72.2 / 76.0 / 79.1.
- *Le rese per lega di `PICK_RESA`*, rifatte sulle stesse stagioni, coincidono con quelle scritte nello Scanner. Le leghe mai viste
  dal maestro tornano entro un punto (la più lontana è la Super League svizzera, 66.7% scritto e 67.8 rifatto); la J. League ha
  81 partite sopra il 55% invece di 92 (53.1% contro 51.1). Sulle stagioni
  nuove 2 leghe su circa 20 escono dai 2se: First Division A +19.6 su 29 partite, Eredivisie −14.0 su 47. È quanto dà il caso.
- *Il maestro timido coi favoriti netti* si ripete ovunque (vedi *Da fare*).

**I gol** sulle leghe mai viste, maestro meno motore:

| | Over 1.5 | Over 2.5 | Over 3.5 | Goal | risultato esatto |
|---|---|---|---|---|---|
| logloss | −2.55‰ (`z = −3.36`) | −3.24‰ (`z = −3.63`) | −3.86‰ (`z = −4.24`) | −1.77‰ (`z = −2.54`) | −12.96‰ (`z = −8.90`) |
| detto (maestro / motore) e uscito | 75.8 / 77.0 e 75.9% | 51.6 / 53.3 e 53.2% | 29.9 / 31.5 e 31.2% | 53.3 / 54.4 e 55.2% | |

- AUC dentro la lega: Over 2.5 0.556 (motore 0.537), Goal 0.534 (0.522).
- Sul 2026/27 si segna di più: 2.97 gol a partita contro 2.85 di lambda del maestro; Over 2.5 53.8% detto, 55.9% uscito.
- Gol su lambda del maestro, per lega, da 0.86 (Liga Profesional) a 1.15 (Primera A colombiana).

**Il rischio sorpresa**, sulle 7.394 partite delle leghe del `b74`, che `SORPRESA_TAB` non ha visto:
- ALTO esce nel 3.2% delle partite: lo sfavorito, detto al 35.7%, vince il 38.6% (±6.3);
- medio (53.0% delle partite): 30.2 detto, 30.1 uscito; basso (43.8%): 18.7 e 18.3;
- col disaccordo fra modello ed Elo lo sfavorito vince +0.61 punti oltre il previsto (±2.54), con l'accordo −0.30 (±1.07).

**Chi fa più corner**, sulle 707 partite del 2026/27, mai viste per questa domanda:
- contro la frequenza della lega −41.1‰ (`z = −4.03`), meglio in 14 leghe su 14; l'handicap ±1.5 −81.5‰ (`z = −5.10`);
- qui la casa fa meno corner del previsto: più corner la casa 53.9% detto, 49.9% uscito. Lo stesso nel test del `b74` (53.1 e
  51.9).

**Il tabellone**: quanto rende sopra il giocarlo alla cieca, sulle leghe mai viste, contro l'etichetta.

| famiglia | FORTE / GIOCABILE / MARGINALE | l'etichetta |
|---|---|---|
| 1X2 | +26.2 / +13.9 / +7.4 (±1.5 / 0.9 / 0.9) | +29.5 / +17.1 / +9.0 |
| gol | +14.6 ±15.6 (38) / +7.3 ±2.2 / +4.4 ±1.1 | +24.3 / +13.2 / +6.8 |
| numeri | +2.7 / +4.3 / +2.4 (±1.3–2.0) | +7.2 / +10.2 / +8.2 |
| chi fa più corner | +25.7 / +15.0 / +6.3 | +26.6 / +13.7 / +6.6 |

- Nei cinque campionati, in campione, le etichette tornano: 1X2 +29.8 / +17.0 / +8.8, gol +25.0 / +12.9 / +6.9.
- La proposta in cima rende +16.3 nei cinque campionati, +12.5 nelle altre leghe dell'allenamento, +10.6 nelle mai viste, +9.8
  ±3.6 nel 2026/27.
- Fuori dai cinque campionati le etichette promettono più di quanto rendono: 3 punti l'1X2, la metà i gol GIOCABILE, molto i
  numeri (vedi *Le leghe mai viste*). L'etichetta resta, per scelta dell'utente.

**I mercati sui numeri**, sulle leghe mai viste, contro la loro base di lega: corner Over 9.5 −21.9‰ (`z = −11.3`), tiri in
porta Over 8.5 −15.3‰ (`z = −11.2`), gialli Over 3.5 −54.9‰ (`z = −17.6`). AUC dentro la lega 0.537, 0.558 e 0.566. La previsione
batte la base perché la base sbaglia da lega a lega (vedi *Il riferimento di lega vero: misurato*).

**Le giocate senza quote**: vedi *Tutte le giocate*, «Senza quote, sul batch del `b94`».

**Trovato, e corretto nel `b95`.**
- *Le righe Goal, NoGoal, Over 2.5 e Under 2.5 della sezione MERCATI del CSV*, e la tabella dei mercati a schermo del
  Comparatore, portavano dal `b77` la matrice di ruolo del motore e non quella del maestro: 0.03 punti dalla matrice del motore,
  in media 4.0 (Over) e 3.1 (Goal) da quella del maestro. Il banco le confrontava con la colonna del motore. Lo Scanner non
  c'entrava (vedi *Leggere un CSV del Comparatore*).
- *Le statistiche vuote della PitchAPI*: dal 9 ottobre 2026 tutte le 28 partite della K League 2, e 5 partite di Serie A
  ecuadoriana, Serie B brasiliana e Liga de Primera cilena, hanno `/stats` con ogni voce a «0» tranne i gialli (verificato con
  una chiamata). Il motore le leggeva come zeri veri, e il reale del CSV diceva 0 corner. Quanto pesava, rifacendo la K League
  2 2026 col `b95` (`batch/b95-prova`: 251 partite in copia conforme, Elo identico, 2.120 chiamate), sulle 239 partite in
  comune col batch del `b94`:
  - fino al 15 ottobre 219 partite su 219 identiche: le partite vuote non erano ancora nello storico di nessuna squadra;
  - dal 16 ottobre (20 partite) tiri in porta attesi 7.99 → 8.52 (+6.6%), corner 8.79 → 9.11, Over 2.5 del maestro 44.1 →
    45.1%, 1X2 spostato in media di 0.7 punti (al massimo 2.2);
  - dal 23 al 31 ottobre (12 partite, fino a 3 partite vuote su 29 nello storico) tiri in porta 7.73 → 8.47 (+9.6%), Over
    43.1 → 44.6%;
  - nel CSV del `b95` il reale di corner e gialli è N/D sulle 28 partite vuote e su nessun'altra;
  - anche le 12 partite giocate dopo il batch del `b94` sono vuote: la PitchAPI lo fa ancora.

  Vedi *Politica sui valori mancanti*.
- *`PICK_RESA.fuori`*: con le partite fino al 31 ottobre hanno almeno 50 partite col pick sopra il 55% anche K League 1 (52:
  51.9%), Liga de Primera cilena (50: 62.0%) e USL Championship (57: 66.7%), uscite nel `b77`. Restano fuori Serie B brasiliana
  (40), Veikkausliiga (47), Challenge League (43), 1. liga slovacca (45), K League 2 (35), 1. Division danese (27).
- *`numeri-schermo.py`* prendeva lo storico di una squadra da tutte le leghe dei batch: una squadra promossa o retrocessa
  mescolava due storie, e su tutto il batch lo strumento dava 46.641 numeri diversi su circa 1,4 milioni. Con lo storico della
  lega della partita ne restano 152 (73 nei cinque campionati), tutti da due casi limite del motore che lo strumento non
  seguiva: l'NPxG zero che vale l'xG (130 numeri, palla inattiva e cecchino) e la correzione dei corner che salta (22 numeri,
  11 partite). Vedi *Da fare*, «Due casi limite del motore». Con lo strumento allineato, 0.
- *`controlla-csv.py`* dice su quante partite il reale dei corner è N/D.

**Visto, e lasciato com'è: il clamp dell'HFA fuori dai cinque campionati.** Nei cinque campionati 2023/24–2025/26 non morde
mai (0 partite su 5.230), come nel `b41`. Fuori sì: 4.276 partite su 31.444 (13.6%), in 21 file di 17 leghe.
- *Tenuto a 100* (2.997 partite, grezzo da 101 a 138): MLS 2023 e 2024, Liga Profesional 2025, Série A brasiliana 2025, Serie B
  brasiliana 2026, Primera A colombiana 2026, Liga 1 peruviana 2026 (276 su 276), e in parte HNL, Liga MX e Super League
  svizzera.
- *Tenuto a 30* (1.279 partite): K League 2 2026 (239 su 239, grezzo da −15 a 1), Bundesliga austriaca, Ligat ha'Al, A-League
  2025/26, 1. Division danese, e in parte Serie A 2026/27 (52 su 82, grezzo da 25 a 32), Super Liga serba e Saudi Pro League.
- *Col grezzo al posto del clamp*, sull'1 contro 2 del motore (righe `A/B REGOLA DELL HFA` del CSV, 3.113 partite senza pari):
  +1.06‰ ±1.21 di logloss (`z = +1.75`), meglio col grezzo in 4 leghe su 17. Tenuto a 100 +0.53‰ ±1.39, tenuto a 30 +2.29‰
  ±2.40; lo shrinkage +0.15‰ (`z = +0.44`).
- *Col maestro*, la casa vince il 45.7% dove il grezzo sta sopra 100 (detto 44.1, ±1.8) e il 40.7% dove sta sotto 30 (detto
  41.8, ±2.7).

Fuori dai cinque campionati il clamp non è inerte, ma dove morde il grezzo non fa meglio: resta com'è.

## Le leghe mai viste

**I batch** (10 ottobre 2026). Chiesti dall'utente per «aumentare i numeri che abbiamo», solo per
guardare: nessuna regola registrata, nessun test. Prima si è controllato col banco che il Comparatore
desse i numeri del `b73`. Tre batch automatici del `b73`:

- `batch/lontane`: A-League, Indian Super League e Saudi Pro League 2023/24–2025/26, K League 1
  2024–2026. 12 file, 73 minuti, 14.083 chiamate.
- `batch/anno2026`: il 2026 giocato di Serie B brasiliana, Liga de Primera cilena, Super League
  cinese, Primera A colombiana, Serie A ecuadoriana, Veikkausliiga, Premier Division irlandese, K
  League 2, Liga 1 peruviana e USL Championship. 10 file, 94 minuti, 22.001 chiamate.
- `batch/europa2526`: il 2025/26 di HNL, 1. Liga ceca, 1. Division danese, 3. Liga, Super League 1
  greca, Ligat ha'Al, Eerste Divisie, Liga I, Super Liga serba, Challenge League e 1. liga slovacca,
  con una sola stagione alle spalle (le leghe nuove del catalogo partono dal 2024/25). 11 file, 99
  minuti, 22.931 chiamate.

In tutto 33 file e 7.645 partite, tutte in copia conforme, con l'Elo rifatto dall'archivio identico su
ogni file e nessuna chiamata fallita. `controlla-csv.py` su tutti i 110 file dei batch (30.923 partite)
non trova niente da segnalare.

Due file restano fuori da ogni misura, perché non hanno una stagione alle spalle: la Super League 1
greca 2025/26 e la Saudi Pro League 2023/24. La PitchAPI ha una partita sola nel 2024/25 greco e nel
2022/23 saudita, quindi `lgN` parte da 7 e da 10.

**Cosa si vede**, solo descrittivo, sulle altre 24 leghe (7.120 partite;
`python3 strumenti/sorpresa.py` e `livello-gol.py` sulle cartelle, più una panoramica che non è nel
repository).

- *1X2.* Il pick prende il 48.7% (probabilità media 49.4%), il «sempre in casa» il 43.1%. I pareggi
  escono il 25.7% (previsti 25.3%). Pendenza 1 contro 2 0.95, AUC di `1` / `2` / `X` 0.658 / 0.666 /
  0.556. Per fascia è calibrato, tranne:
  - fra il 60 e il 70% (previsto 62.2 e 67.4%, esce 58.6 e 64.9%);
  - sopra il 70% (previsto 74.9%, esce 81.6%).
- *Le soglie* (≥50 / 55 / 60 / 65 / 70): 58.1 / 62.1 / 66.8 / 73.4 / 81.6% (±1.8 / 2.3 / 2.9 / 3.6 /
  4.4), su 41 / 26 / 15 / 8 / 4% del calendario. La card dice 61.7 / 66.0 / 69.3 / 73.2 / 77.1:
  qui fra il 50 e il 60% il pick esce meno, sopra il 70% di più. Fuori dai cinque campionati le soglie
  non valgono, come nel `b52`.
- *La sorpresa.* ALTO nel 17.8% delle partite: lo sfavorito, previsto al 33.1%, vince il 34.9% (±2.7).
  Medio 29.8% previsto e uscito, basso 18.3% e 18.3%. Col disaccordo fra modello ed Elo lo sfavorito
  vince 2.11 punti più del previsto (±2.62; nel `b64` +2.39). `SORPRESA_TAB` regge.
- *I gol.* Over 2.5 previsto 53.9%, reale 52.9%; Goal 54.5% e 55.6%; AUC 0.534 e 0.528. Lega per lega
  l'Over sbaglia da −7.5 a +10.5 punti. Gol su lambda di ruolo 1.025, da 0.91 (Veikkausliiga) a 1.15
  (Indian Super League). Il fattore del `b63` aiuta poco:
  - Over 2.5 + Goal −2.72‰ (`z = −2.20`), meglio in 14 leghe su 24;
  - l'handicap peggiora di 2.15‰ (`z = +5.34`; sulle nove leghe del `b63` +0.10‰).
- *I mercati sui numeri.* Previsto contro reale, e AUC:
  - corner 50.8 e 50.2%, 0.522;
  - tiri in porta 50.7 e 52.9%, 0.566;
  - gialli 58.4 e 58.7%, 0.561.

  Lega per lega il riferimento sbaglia da −15.6 (corner nella Serie B brasiliana) a +11.2 punti
  (corner in Cina).
- *Il tabellone senza quote.* La prima proposta rende +10.3 ±1.1 (cinque campionati +16.8, sette
  leghe del `b58` +12.9). Per fascia, misurato contro l'etichetta:

  | famiglia | FORTE | GIOCABILE | MARGINALE |
  |---|---|---|---|
  | 1X2 | +25.3 (+27.5) | +13.4 (+15.5) | +7.8 (+8.0) |
  | gol | +8.9, 95 proposte (+2.3) | +4.8 (+6.8) | +2.6 (+4.4) |
  | numeri | +4.5 (+7.2) | +6.5 (+10.2) | +1.6 (+8.2) |

  L'1X2 rende quanto promette. I numeri no: è il riferimento di lega sbagliato (vedi *Il riferimento
  di lega vero: misurato*). L'etichetta non è stata toccata, per scelta dell'utente.

Per un test nuovo queste 25 leghe sono già guardate su:
- 1X2, soglie e sorpresa;
- livello dei gol e mercati sui numeri;
- tabellone senza quote;
- minuti dei gol (la card del primo gol, `b75`).

**Le rese per lega nello Scanner (`b74`).** `PICK_RESA.fuori` dice, lega per lega:
- quante partite;
- il pick su tutte;
- il pick sopra il 55%, e su quante partite;
- la quota del calendario;
- le stagioni.

Ci entrano le leghe con almeno 50 partite col pick sopra il 55% (±2se al massimo 13.2 punti, nella
K League 1). Sono:
- le 7 di prima;
- 19 dei batch nuovi;
- le 12 dei batch del `b61` e del `b62`, misurate da allora ma mai date allo Scanner.

Restano fuori, con meno di 50 partite: 1. Division danese (20), K League 2 (33), Premier Division
irlandese (44), Veikkausliiga (44), Challenge League (46).

| lega | stagioni | partite | pick su tutte | pick sopra il 55% | quota del calendario |
|---|---|---|---|---|---|
| League Two | 2023/24–2025/26 | 1656 | 45.9% | 58.6% ±6.4 | 14% |
| League One | 2023/24–2025/26 | 1653 | 49.4% | 62.7% ±6.1 | 15% |
| MLS | 2023–2025 | 1581 | 47.7% | 60.8% ±5.2 | 23% |
| Süper Lig | 2023/24–2025/26 | 1018 | 52.9% | 73.0% ±4.9 | 32% |
| J. League | 2024–2025 | 756 | 45.5% | 54.1% ±10.1 | 13% |
| Eliteserien | 2023–2025 | 715 | 53.1% | 66.7% ±6.1 | 34% |
| Allsvenskan | 2023–2025 | 715 | 50.9% | 64.9% ±6.7 | 29% |
| Liga MX | 2023/24–2025/26 | 667 | 51.1% | 63.4% ±8.0 | 22% |
| K League 1 | 2024–2026 | 629 | 41.5% | 54.4% ±13.2 | 9% |
| Saudi Pro League | 2024/25–2025/26 | 604 | 56.3% | 70.6% ±5.6 | 44% |
| Bundesliga austriaca | 2023/24–2025/26 | 582 | 48.5% | 64.6% ±8.0 | 25% |
| Superligaen | 2023/24–2025/26 | 574 | 50.9% | 60.9% ±7.5 | 29% |
| Liga Profesional argentina | 2025 | 508 | 41.5% | 52.2% ±12.2 | 13% |
| A-League | 2023/24–2025/26 | 507 | 44.6% | 47.0% ±11.0 | 16% |
| Indian Super League | 2023/24–2025/26 | 384 | 48.2% | 66.7% ±11.4 | 18% |
| Eerste Divisie | 2025/26 | 377 | 47.2% | 55.6% ±8.9 | 33% |
| 3. Liga | 2025/26 | 375 | 51.5% | 59.3% ±10.3 | 24% |
| Serie A brasiliana | 2025 | 374 | 50.5% | 65.2% ±9.0 | 30% |
| USL Championship | 2026 | 334 | 44.9% | 55.6% ±11.7 | 22% |
| Primera A colombiana | 2026 | 324 | 47.8% | 61.3% ±10.1 | 29% |
| Serie B brasiliana | 2026 | 315 | 48.9% | 64.1% ±12.0 | 20% |
| Liga I romena | 2025/26 | 314 | 51.3% | 62.3% ±11.0 | 25% |
| Super Liga serba | 2025/26 | 294 | 51.4% | 69.1% ±10.3 | 28% |
| 1. Liga ceca | 2025/26 | 274 | 50.7% | 64.0% ±9.6 | 36% |
| Serie A ecuadoriana | 2026 | 247 | 48.2% | 68.2% ±11.5 | 27% |
| Liga 1 peruviana | 2026 | 244 | 51.6% | 63.3% ±9.7 | 40% |
| Ligat ha'Al | 2025/26 | 237 | 51.9% | 63.8% ±11.6 | 29% |
| Super League cinese | 2026 | 211 | 47.9% | 56.9% ±11.7 | 34% |
| 1. liga slovacca | 2025/26 | 191 | 52.4% | 64.3% ±12.8 | 29% |
| Liga de Primera cilena | 2026 | 180 | 46.7% | 59.7% ±12.5 | 34% |
| HNL croata | 2025/26 | 179 | 52.5% | 72.4% ±11.7 | 32% |

La nota di lega in cima all'analisi dice la resa sopra il 55% col suo ±2se e le stagioni (`_seResa`),
e lo stesso fa il mega-prompt. «In breve» resta com'era. La card delle soglie non elenca più le leghe
una per una: sono 38 (34 dal `b77`, 37 dal `b95`), e dice l'intervallo. Le rese sono del motore `b48`: l'1X2 non è cambiato da
allora. Una lega con una stagione sola (2025/26, 2026) va rimisurata quando ne avrà due.

## Politica sui valori mancanti

- **Conteggi** (big chances, cross, filtranti, tocchi in area, recuperi): molte API omettono
  la chiave quando vale zero. Se la risposta è arrivata ma la chiave manca → **0**
  (`zeroIf(..., statsOk)`), ma **solo dopo** aver provato tutte le fonti di riserva.
- **Rapporti, percentuali, distanze, xG**: uno 0 è impossibile. Se manca, la partita **esce
  da quella media** (`keepNull`).
- Se `/advanced` fallisce, niente viene zero-fillato: quella partita non porta metriche
  avanzate.
- I metrici opzionali si inseriscono **sempre**, anche come `null` (lista `OPT`): saltarli
  disallinea gli indici dalle date.
- La tabella «Copertura Dati API» distingue una metrica assente (0%) da una con zeri
  legittimi. `N/D` solo a copertura zero.
- **Una risposta di `/stats` vuota è una risposta mancante** (dal `b95`, `statsVuote`): se ogni voce del periodo `All`, tolti
  i cartellini, vale 0 per tutte e due le squadre (almeno 10 voci), il motore fa come se `/stats` non fosse arrivata, e il
  Comparatore scrive N/D nel reale. In una partita vera passaggi e possesso non sono mai zero. La PitchAPI lo fa per tutte le
  partite della K League 2 dal 9 ottobre 2026: tiri, corner, passaggi e possesso a «0», i gialli giusti. Fino al `b94` lo zero
  entrava nelle medie. Si perdono anche i gialli di quelle partite: il prezzo della regola semplice. I valori si leggono come
  in `extractSafeStat`, con la virgola come decimale: uno «0,45» non è zero.
- **Una partita conclusa senza punteggio è una partita che non c'è** (dal `b97`). Non entra nell'Elo, nel conteggio
  dell'HFA né nello storico di squadra. Già non entrava nella media gol di lega, in `rho`, nelle basi del tabellone e fra le
  partite che il Comparatore elabora. Fino al `b96` `buildGlobalElo` e `aggregaTeam` la contavano 0-0 (`?? 0`, `|| 0`).
  - Sulla lega finta, con una partita dello storico della casa senza punteggio (era un 3-0): il `b96` dava 1X2 68.45 / 19.98 /
    11.57, il `b97` dà 69.28 / 19.33 / 11.39, cioè i numeri dell'archivio senza quella partita. `node
    strumenti/punteggi-nulli.js <scanner di prima>` lo rifà, e col motore di prima deve dire NO.
  - Quante ce ne siano nei batch veri non è misurato. `strumenti/elo-archivio.py` ora lo dice («N concluse senza
    punteggio»), e sui CSV fino al `b96` prova anche la regola di prima.
  - Per il riposo resta una partita giocata: la stanchezza guarda date e stato, non i punteggi.

## Convenzioni del motore

**Le manopole di smorzamento hanno tre forme.** Leggi la formula, non il nome:

| costante | formula | verso |
|---|---|---|
| `STAT_SHRINK_TABLE`, `MARKET_SHRINK_K`, `CMP_DC_SHRINK_TABLE` | `1 + k(r−1)` | **k alto = meno** shrinkage |
| `SHRINK_K`, `SHRINK_LAM_K`, `ELO_HFA_K` | `n/(n+k)` | **k alto = più** shrinkage |
| `MARKET_BASE_SHRINK` | `ref + c(x−ref)` | **c alto = meno** restringimento (`c = 1` non fa niente) |
| `GOALS_SOT_W`, `ELO_1X2_W` | `(1−w)·a + w·b` | **w alto = più** peso al secondo termine |

- **Lo scope `role` contiene già il vantaggio campo.** Ogni modello che usa numeri di ruolo:
  misurare la **media** della variabile. Se non è centrata su zero, una costante simmetrica
  che la accompagna non può essere giusta (l'Ordered Logit aveva media +0.196 e soglie
  centrate a −0.250: +6.8 punti di bias sull'`1`).
- **Il time decay** (emivita 106) è replicato nel Comparatore in `cmpTimeDecayWeighted`: se
  lo cambi da una parte, cambialo dall'altra.
- **Niente leakage.** Ogni filtro temporale passa da `_isPast(timeUtc, targetTimeMs,
  targetDay)`: confronto sulla **data in forma di stringa** in AND col timestamp, taglio a
  `T00:00:00Z` del giorno della partita, giorno bersaglio escluso per intero. La usano
  `aggregaTeam`, i due cicli di `buildGlobalElo`, `computeLeagueParams`, `estimateRho`,
  `leagueBaseRates` e il Comparatore (via `exposeNames`). Qualunque aggregazione nuova passa
  da lì.
- **Le finestre sono asimmetriche, apposta.** `aggregaTeam` guarda indietro 500 giorni;
  Elo, media gol di lega e `rho` usano tutte e tre le stagioni caricate, senza limite
  inferiore e (per la lega) senza decadimento.
- **Chi consuma una stima con una calibrazione propria passa un `k` esplicito.** L'Ordered
  Logit e `applyResidualCorrection` chiamano `predictStat(..., STAT_SHRINK_LEGACY)` (0.35):
  ritarare `STAT_SHRINK_TABLE` non deve spostare in silenzio l'1X2.
- **La correzione residuale è spenta ma misura sempre.** `applyResidualCorrection` espone
  `sig`, `edge`, `resid` e le probabilità pre-correzione anche con `RESID_ALPHA = 0`: tenere
  separati i due percorsi (misura sempre, applica solo se alpha > 0).
- **La provenienza delle costanti sta qui**, nel *Registro delle costanti*, insieme alla
  **forma della variabile** su cui la stima è stata fatta. Se ne cambi una, aggiorna la riga;
  se ne aggiungi una, scrivila prima di committare.

## Il contratto Scanner ↔ Comparatore

**È la parte che si rompe in silenzio.** Il Comparatore non importa lo Scanner: ne legge il
testo, lo modifica con delle regex e lo esegue con `new Function`. Dipende quindi dalla
**forma testuale** di alcune righe.

1. **La cache condivisa** resta dichiarata esattamente `let globalLeagueMatchesCache = [];`.
   Cambiando `let`, nome o posizione, il batch smette di popolare le partite.
2. **I nomi delle funzioni-motore** sono chiamati per nome (`exposeNames` in
   `loadEngineFromText`), ventitré: `apiCall`, `avviaScanner`, `aggregaTeam`,
   `extractSafeStat`, `buildGlobalElo`, `calcDCMatrix`, `markovFlow`, `probsFromMatrix`,
   `estimateRho`, `calculateRho`, `getSimilarMatches`, `computeLeagueParams`, `multigoal`,
   `asianHandicapMat`, `negBinCDF`, `negBinK`, `poisson`, `expectedPoints`, `loadLegheJson`,
   `fetchMatchRaw`, `predictStat`, `_isPast`, e dal `b95` `statsVuote` (il Comparatore la usa per il reale; con un motore
   che non l'ha il reale resta com'era). Il contenuto è libero, i nomi no. Dal `b68`
   l'esposizione azzera un nome che il motore caricato non ha: prima restava su `window` la
   funzione del motore caricato prima, e un motore vecchio sembrava completo.
3. **L'hook** si aggancia alla riga della confidence,
   `/(const\s+confidence\s*=\s*Math\.round\([^;]*;)/`. Non riscriverla e non citarla
   testualmente altrove nel file. Tutto ciò che l'hook legge va prodotto **prima**:
   `__PRED_STATS`, `__PRED_DEBUG`, `__RESID_DEBUG`, `__GOALS_DEBUG`, `__ELO_DEBUG`,
   `__ELO_DEBUG_OVER`, `__ELO_TREND`, `__UNIT_DEBUG`, `__ENS_DEBUG`, `__SCOPE_DEBUG`, `__LINEUP_DEBUG`, `__FATIGUE_DEBUG`, `__MAESTRO_DEBUG`, dal `b96` `__QP_DEBUG`, `m1/mX/m2`, `probsRole`,
   `probsOver`, `probsOL`, `mk_ro`, `mk_ov`, `dcMat`, `lamH_mix/lamA_mix`,
   `lamH_over/lamA_over`. Una variabile dichiarata dopo finisce a `null` senza errori (una
   colonna di `N/D` nel CSV). Aggancio di riserva: le tre righe `const m1 = …; const mX = …;
   const m2 = …;`; se il log dice «Hook iniettato dopo l'ensemble (fallback)», qualcosa nel
   motore è cambiato.
4. **`RAW_CACHE[id] = res;`** viene riscritta per non memorizzare le risposte vuote. Se
   cambi quella riga la patch smette di applicarsi, e il log lo dice appena.
5. **Le tabelle di estrazione sono in due copie**: `ADV_SPEC` (Scanner) e `CMP_NEW_SPEC` /
   `CMP_ADV_KEYS` (Comparatore) devono leggere lo stesso campo per la stessa chiave.
   Controllo E dopo ogni getter toccato.
6. **La build** coincide nei due file (vedi *Regole di lavoro*).
7. **Quello che lo Scanner stampa dopo l'hook** il Comparatore lo legge su `window` a fine
   giro, dal **primo** giro del ciclo: `window.__CONF_MK` (le confidence di tutti i mercati,
   gia' arrotondate come nei badge) e `window.__VERDETTI` (il tabellone, ogni voce con la sua
   `key`: `p1`, `pX`, `p2`, `p1X`, `pX2`, `p12`, `pOv`, `pUn`, `pGG`, `pNG`, `cor9.5`,
   `sot8.5`, `yel3.5`, e dal `b84` `cdH`, `cdA`, `chH`, `chA`). Una voce nuova nel tabellone vuole una `key` nuova e il suo caso in
   `cmpTabHit`, altrimenti nel CSV il reale di quella voce e' `N/D`. Vuole anche il suo nome in `TAB_CHIAVI` di
   `strumenti/quote-bookmaker.py`, e la `key` nelle liste `ORD` di `maestro.py`, `quote-tabellone.py` e
   `sorpresa-quote.py`: altrimenti il lettore dei CSV degli strumenti si ferma (fino al 17 ottobre 2026 si fermava su ogni
   CSV dal `b84`).
8. **Lo storico dello Scanner** si legge dall'attributo `id="history-limit" ... value="30"`
   dell'HTML dello Scanner. Cambiarne la forma lascia il Comparatore senza metro (il log
   dice «storico dello Scanner: NON TROVATO»).
9. **Le manopole** si dichiarano in una delle due forme che `cmpEngineDefaults` sa leggere:
   `window.X = (typeof window.X === 'number'|'string') ? window.X : <default>;` oppure
   `window.X = window.X || <default>;`, con il nome in maiuscolo. Una manopola scritta in
   un'altra forma sfugge al certificato di copia conforme.
10. **`safeTxt` e `safeHtml`** restano scritte come sono: il banco di prova le strumenta per
    testo, e se cambiano forma si ferma dicendolo.
11. **Le quote automatiche** (`b55`) lo Scanner le chiede a `PITCH_BASE + '/quote/<file>'`: il worker
    deve avere la strada di `strumenti/worker-quote.js`, prima di tutto il resto. Fino al `b95` il
    Comparatore non la chiamava. Dal `b96` la chiama dentro il giro del motore, per il rating dalle quote
    passate (`quotePassate`, i file di stagione di football-data): CSV e copia conforme ne dipendono. Senza
    la strada, o se i file non arrivano entro 12 secondi, il rating non entra e il verdetto resta del maestro,
    nello Scanner e nel Comparatore allo stesso modo. Il batch automatico la passa al worker come le altre
    chiamate; il banco serve i file finti.
12. **Nel Comparatore `document.getElementById` non torna mai `null`**: per un id che non ha torna
    un fantasma (un `Proxy` che accetta tutto e non fa niente), così il motore scrive nel vuoto
    senza errori. Quindi `if (!el) return` lì non protegge niente. Codice dello Scanner che deve
    stare fermo nel Comparatore (la grafica, `b59`) cerca i nodi con `querySelector` e controlla
    `instanceof Element`. Un errore a livello dello script ferma l'iniezione: il Comparatore dice
    «Warning durante iniezione» e «Funzioni mancanti», e il banco resta ad aspettare il motore.
13. **Le due righe della giornata** (`b65`): `window.__ESITO` subito dopo il riquadro della sorpresa
    in `avviaScanner`, e `_giornataQuote()` in fondo ad `aggiornaQuote`. La giornata sa che un giro è
    riuscito solo da `__ESITO`: se la riga si sposta dopo un `return` anticipato, o prima del calcolo
    di `m1/mX/m2`, ogni partita risulta «non analizzata». `_giornataQuote` esce subito senza una
    giornata: nel Comparatore, dove `aggiornaQuote` gira sui nodi fantasma, non ce n'è mai una.
    Dal `b66` in fondo ad `aggiornaQuote` c'è anche `renderInBreve()`, che legge `__ESITO` come la
    giornata: senza, il riquadro «In breve» resta vuoto. Esce subito se non trova `#in-breve-box`
    con `querySelector` (nel Comparatore non c'è).

**Come gira un batch.** `cmpRunMatch` mette la lega nel DOM del motore (creando l'`<option>`
se manca e verificando che abbia attecchito), ricopia `history-limit`, e chiama
`avviaScanner()` **tre volte**, una per ogni valore di `CMP_K_LIST = [4, 2, 1]`, per la
sezione *A/B SHRINKAGE*. Il CSV e le colonne principali sono il **primo** giro, quindi
`CMP_K_LIST[0]` deve restare uguale al `SHRINK_K` del motore. `window.__*_DEBUG` e
`globalThis._V97_probs` restano quelli dell'**ultimo** giro: per qualunque confronto si legge
dall'oggetto risultato (`R.eloDebugOver`, `R.scopeDebug`, `R._confMk`, `R._verdetti`, …).
Se `__UNIT_DEBUG.lgN` è 0, `cmpRunMatch` si ferma, a ogni partita.

**Il database e la stagione.** Lo Scanner, per una partita, carica la **sua** stagione e le
due precedenti. Il Comparatore fa lo stesso (`cmpCaricaDatabase`, stagione `s1` in
`cmpLoadedSeason`), e da `b39` elabora **solo** le partite di `s1`, in tutte le modalita':
quelle delle due stagioni precedenti hanno nel suo database una stagione di storico in meno,
e le salta dicendolo nel log.

## Il Comparatore stampa come lo Scanner

**La richiesta, e cosa vuol dire.** Qualunque cosa il Comparatore stampi su una partita
(schermo o CSV, in qualunque modalita') deve essere quello che lo Scanner avrebbe stampato
su quella partita. Dal `b39` e' verificato, non affermato: il Comparatore lo certifica a ogni
partita, e un banco di prova lo misura in tutte le modalita'.

**Il certificato.** `cmpParita(match)`, chiamata in `cmpRunMatch` al momento del giro,
restituisce l'elenco di cio' che rende quel giro diverso dallo Scanner, vuoto se non c'e'
niente. Controlla:

- che il motore caricato sia lo `scanner.html` pubblicato accanto al Comparatore (hash del
  testo; all'apertura il Comparatore ripristina la copia salvata in localStorage, che puo'
  essere vecchia) e che le build coincidano;
- **ogni** manopola del motore contro il suo default letto dal sorgente
  (`cmpEngineDefaults`, 30 manopole dal `b48`, 31 dal `b63` con `GOALS_LEVEL`, 32 dal `b75` con `PRIMO_GOL_QUOTA`, 33 dal `b76` con `NUMERI_CORREZIONI`, 34 dal `b77` con `MAESTRO`, 35 dal `b85` con `ARBITRO`, 36 dal `b96` con `QUOTE_PASSATE`), piu' `CMP_K_LIST[0]` contro `SHRINK_K`;
- lo storico per squadra contro quello dello Scanner (`window.__ENGINE_LIMIT`);
- che la partita sia della stagione per cui e' caricato il database.

Il risultato finisce nella riga `COPIA CONFORME DELLO SCANNER` (SI, oppure NO con i motivi)
e in testa al file (`Copia conforme dello Scanner: N partite su M`).

**Cosa stampava di diverso fino al `b38`**, trovato col banco di prova:

| cosa | dove | effetto |
|---|---|---|
| batch per stagioni e sweep con **30** partite di storico, lo Scanner 15 | tutti i CSV di batch | 131-152 scritture a schermo su 188 diverse dallo Scanner, 62-66 righe del CSV su 66 |
| il batch per stagioni elaborava le **tre** stagioni del database | ogni file di stagione | le due stagioni vecchie rifatte con una stagione di storico in meno, e presenti in piu' file |
| confidence di 1/X/2 da una copia della **retta** vecchia; lo Scanner usa `CONF_1X2_TABLE` | schermo e CSV | es. 37/32/37 dove lo Scanner mostrava 36/36/36 |
| confidence di doppie chance, GG e Over/Under non esportate | CSV | sette numeri dello Scanner assenti |
| il **tabellone** non c'era | CSV e schermo | la cosa da cui si gioca andava ricostruita a mano |
| `cmpLgWarned` spegneva la guardia sulla lega dopo il primo errore | batch | le partite successive con `lgN = 0` passavano |
| il log di una partita singola mostrava l'ensemble dell'ultimo giro (k = 1) | log | un numero diverso da quello a schermo |

**Il banco di prova: `strumenti/banco-parita.js`.** Node e Playwright (Chromium e'
preinstallato). Una lega finta di 10 squadre su tre stagioni, generata in modo deterministico
dall'id della partita e servita al posto di PitchAPI, con una neopromossa e senza
`/advanced` sulla stagione piu' vecchia come l'API vera. Lo Scanner si guida come lo usa
l'utente (`caricaSquadreLega` e `avviaScanner` sulle partite di una data), il Comparatore gira
in ogni modalita', e si confrontano **ogni scrittura a schermo del motore** (`safeTxt` e
`safeHtml`, strumentate nei due file allo stesso modo: 203 per partita dal `b84`) e **131 righe del CSV**
che riportano un numero dello Scanner (1X2, confidence di tutti i mercati, i sei modelli,
GG e Over, corner/tiri/gialli e le loro linee, handicap, multigol, Elo, tabellone voce per
voce, certificato, dal `b84` chi fa più corner, dal `b43` gli indici delle formazioni, dal `b44` quelli della stanchezza, dal
`b47` la pendenza dell'Elo, dal `b48` il livello d'ingresso delle neopromosse). Tre modalita' sono controlli di
potenza, e passano solo se il certificato dice NO col motivo giusto. Dal `b43` la lega finta ha
anche le formazioni (rosa di 18, ogni titolare abituale riposa col 15%, la squadra 3 cambia
allenatore a stagione in corso) e i marcatori presi dai titolari; dal `b44` una Champions finta
(le squadre 0 e 1 giocano 3 giorni prima e 4 dopo ogni giornata, la 2 solo dopo); dal `b45`
statistiche per giocatore come `/players` (gol e assist omessi quando valgono zero, il
portiere senza il gruppo dei duelli) e gialli per giocatore negli eventi. Il banco stampa gli
indici di ogni partita: se fossero tutti vuoti il confronto non proverebbe niente. Dopo il giro
dello Scanner preme anche il bottone dei giocatori e passa tutti e 15 i mercati: fallisce se una
lista ha meno di due giocatori (contati da `data-g`, dal `b60`; prima erano le righe `<tr>`) o
contiene `NaN`, `undefined` o `Infinity`. Dal `b47`, nel batch e nello sweep,
rilegge l'archivio di lega dal **testo** del CSV esportato, ci fa girare `buildGlobalElo` del
motore e confronta Elo e HFA con le righe del CSV, partita per partita; il controllo di potenza
toglie una partita dall'archivio e deve vedere l'Elo cambiare. Dal `b65` lancia anche la giornata
sul turno delle partite dello Scanner e controlla che ogni partita riaperta coi bottoni stampi quello
che stampa analizzata da sola (vedi *La giornata*). Dal `b66` misura lo scorrimento scheda per
scheda (sette schede, tutte le `details` aperte), guarda che i riquadri nuovi non escano dal loro
spazio, e controlla «In breve» a ogni partita, nei dieci casi delle quote e nella giornata: il pick e
la sua probabilità sono quelli delle probabilità mostrate (con le quote se ci sono), le proposte le
prime tre con un verdetto del tabellone a schermo, il rischio sorpresa quello del motore, niente
`NaN`. Nella giornata controlla anche che la scheda scelta resti cambiando partita. Dal `b69` gira
col movimento ridotto (`reducedMotion: 'reduce'`: i numeri che contano mostrerebbero valori
intermedi), legge «In breve» da `#in-breve` (il riquadro, la sorpresa e le proposte sono tre blocchi)
e misura le voci del dock e del foglio Altro, Squadre in tutte e tre le sotto-schede. Dal `b91` controlla anche l'elenco della
giornata: in ogni riga la barra e l'1X2 sono quelli con le quote se la partita le ha (col grassetto sul più alto e il punto
arancione solo lì), e lo stesso la barra della partita in vista. Controllo di potenza: con la barra del maestro rimessa nelle
righe fallisce sulle 2 partite con le quote automatiche. Dal `b94` controlla tutte le giocate: in ogni partita e nei dieci casi
delle quote le 22 giocate (le combo di un tipo sommano al segno, quote vere o stimate, l'ordine) e la card (vedi *Tutte le
giocate*). Dal `b95` la lega finta ha le statistiche vuote come la K League 2: la giornata prima di quella analizzata risponde con
tutti i conteggi a zero tranne i gialli. Il banco controlla che nello storico del motore quelle partite non abbiano corner né tiri
in porta e le altre sì, e che nel CSV del batch e dello sweep il reale dei corner sia N/D su quelle e solo su quelle. Dal `b95` le
righe Goal, NoGoal, Over 2.5 e Under 2.5 della sezione MERCATI si confrontano con la riga «Verdetto (maestro)» della card dei
modelli: fino al `b94` portavano il motore, e il banco le confrontava con la colonna del Dixon-Coles di ruolo, cioè confermava il
difetto. Controllo di potenza: su una copia con `statsVuote` spenta il banco fallisce nel motore (1 partita vuota nello storico, 0
senza corner) e nel CSV del batch e dello sweep. Dal `b96` la lega finta ha anche i file di football-data di tre stagioni
(`I1`, coi nomi un po' cambiati, sempre gli stessi per squadra, e le quote di chiusura dai lambda veri con un po' di rumore), e il
banco rifà il rating dalle quote passate da capo in Node (`ratingAtteso`, scritto senza guardare lo Scanner). Controlla che nello
Scanner il rating e i nomi agganciati siano quelli, e che il verdetto sia il maestro corretto coi numeri della regola. Nel CSV del
batch e dello sweep il rating deve entrare dove deve e coincidere al quarto decimale. Controllo di potenza: su una copia con `REG`
a 0.80 invece di 0.85 il banco fallisce nello Scanner e su 82 partite del CSV.

Esito al `b98` (storico 30), a 390px con tutte le 30 card aperte, scheda per scheda e in tutte e quattro le sotto-schede di Squadre (anche nessuna tabella compatta né riquadro che esce dal suo spazio, il mega-prompt dello Scanner mai vuoto né rotto, il prompt della giornata con note e istruzioni una volta sola e un blocco per partita, «In breve» giusto su 3 partite su 3 e nei dieci casi delle quote, la matrice allineata, la card dei risultati esatti con le quote, le quote automatiche a posto, e la giornata: 5 partite su 5 del turno, le 3 analizzate a parte identiche riaperte coi bottoni, la scheda che resta, il caso dell'arbitro col rapporto rifatto da `arbitri.json`, gli indisponibili segnati, nel prompt e tolti, la loro ricerca, l'elenco della giornata con le quote, tutte le giocate in ogni partita e nei dieci casi delle quote, le statistiche vuote nel motore e nel CSV, il rating dalle quote passate nello Scanner e nel CSV, la giornata di più leghe con 4 partite su 4 identiche all'analisi singola della loro lega, 0 px):

| modalita' | copia conforme | scritture del motore diverse | righe CSV diverse | scorrimento laterale |
|---|---|---|---|---|
| una partita, tutte del giorno, intervallo | 3/3 | 0 su 209 | 0 su 134 | 0 |
| batch per stagioni, sweep | 89/89, solo la stagione caricata; archivio 270 partite su 270, Elo rifatto identico su 89 su 89 (senza una partita: 87 diverse); reale dei corner N/D sulle 5 partite vuote e su nessun'altra; rating dalle quote passate in 84 partite su 89, uguale a quello rifatto da capo | 0 su 209 | 0 su 134 | 0 |
| intervallo che sconfina nella stagione prima | 57/57, 20 partite saltate con avviso | 0 | 0 | 0 |
| `ab`: scala Elo 1.00 e uno storico diverso da quello dello Scanner (controllo) | 0/3, «ELO_SCALE ... / storico di 15 partite invece delle 30 ...» | 147-165 | 79-88 | 0 |
| `vecchio`: motore `b96` caricato (controllo) | 0/3, «motore caricato diverso ...» | 0 su 209 | 1 su 134 (il certificato) | 0 |

Al `b39` lo stesso controllo col motore `b38` aveva dato 0 scritture diverse su 188: il
motore `b39` stampava esattamente quello del `b38`, e le differenze erano tutte nel
Comparatore. Al `b40` il motore cambia davvero (lo storico passa a 30, 131-152 scritture
diverse col `b39`). Al `b41` il controllo col `b40` vede solo le due correzioni: le confidence
degli esiti non scelti (36/36/36 → 34/30/33) e il tabellone, dove sale in cima un mercato sui
numeri. Al `b42` il controllo col `b41` vede solo i tiri in porta: le quattro linee Over, la
loro riga nel tabellone e il certificato. Al `b43` il controllo col `b42` vede solo la card
delle formazioni, le venti righe nuove del CSV e il certificato: le probabilità non si muovono.
Al `b44` il controllo col `b43` vede solo la card (ora con la stanchezza), le righe della
stanchezza che cambiano e il certificato. Al `b45` il controllo col `b44` vede solo il
messaggio iniziale della card dei giocatori e il certificato. Al `b46` il controllo col
`b45` vede solo la card delle formazioni (la riga «Rispetto alla probabile») e il certificato.
Al `b47` il controllo col `b46` non vede nessuna scrittura diversa: solo le sei righe della
pendenza (a `N/D`, il `b46` non la espone) e il certificato. Al `b48` il controllo col `b47`
vede 19-76 scritture diverse: la lega finta ha squadre che entrano e escono, quindi cambiano
rating, pendenze e tutto quello che ne discende. Al `b49` il controllo col `b48` non vede
nessuna scrittura diversa e una sola riga del CSV, il certificato: cambia solo il testo fisso
della card delle soglie. Al `b50` il controllo col `b49` vede una scrittura diversa, il
tabellone (le etichette per famiglia), e il certificato. Al `b51` il controllo col `b50` non
vede nessuna scrittura diversa: cambia il mega-prompt, che non passa da `safeHtml`, e la card
delle soglie, che è testo fisso scritto una volta all'apertura. Al `b52` lo stesso col `b51`: cambiano
il mega-prompt fuori dai cinque campionati e il testo fisso delle card della confidence e delle
soglie. Al `b53` il controllo col `b52` vede solo le confidence dell'1X2: quelle di `1`, `X`, `2` e la
globale a schermo (4 scritture), le stesse quattro righe del CSV e il certificato; le probabilità,
le doppie chance e i mercati binari non cambiano. Al `b54` il controllo col `b53` non vede nessuna
scrittura diversa e una sola riga del CSV, il certificato: la card delle quote non passa da
`safeHtml` e senza quote il prompt è quello di prima. Al `b55` lo stesso col `b54`: le quote
automatiche non passano da `safeHtml` e il Comparatore non le chiama. Al `b56` lo stesso col `b55`:
la nota di lega è scritta con `innerHTML` diretto e la nota della confidence è HTML fisso. Al `b57`
lo stesso col `b56`: la card delle quote non passa da `safeHtml`. Al `b58` lo stesso col `b57`: il
tabellone del motore esce identico (costruzione e disegno ora sono due funzioni, `_vociVerdetti` e
`_htmlVerdetti`), e quello con le quote è scritto con `innerHTML` diretto dalla card delle quote. Nei
dieci casi il banco conta le righe del tabellone segnate «con le quote» (6 con l'1X2, 10 con anche
l'Over, 0 senza; dal `b66` dall'attributo `data-q`), controlla la nota, che senza quote torni il tabellone del motore, che
`window.__VERDETTI` (quello che legge il Comparatore) resti del motore, e che il prompt contenga il
testo del tabellone giusto e nessun segnaposto. Al `b59` il controllo col `b58` vede una scrittura
diversa, il tabellone (la terza colonna ha la pastiglia e la resa su due righe: stesse parole, altro
HTML), e il certificato; tutto il resto della grafica nuova è markup fisso o scritto dalla funzione
della grafica, che non passano da `safeHtml`. Dal `b59` il banco apre tutte le `details` prima di
misurare, e se il Comparatore non carica il motore entro un minuto si ferma col suo log invece di
aspettare per sempre (controllo di potenza: con la guardia sbagliata rimessa esce con 2 in un
minuto e mezzo, citando «Failed to execute 'observe' on 'MutationObserver'»). Al `b60` il controllo
col `b59` non vede nessuna scrittura diversa, solo il certificato: la card dei giocatori si scrive dopo
il giro del motore, quando si preme il bottone, e il messaggio iniziale è lo stesso. Al `b61` il
controllo col `b60` vede una scrittura diversa, la card delle formazioni (`formazioni-box`, scritta da
`safeHtml` dentro il giro), e il certificato: le righe `FORMAZIONI` del CSV non cambiano, perché i
nomi aggiunti a `__LINEUP_DEBUG` il Comparatore non li legge. Al `b62` il controllo col `b61` non vede
nessuna scrittura diversa, solo il certificato: risultati esatti, handicap e multigol del motore
escono con lo stesso HTML dalle funzioni nuove, e quelli con le quote li scrive la card delle quote
con `innerHTML` diretto. Al `b63` il controllo col `b62` vede 41 scritture diverse e 37-42 righe del CSV:
tutto il ramo di ruolo (mercati gol, multigol, risultati esatti, handicap, tempi dei gol, modelli di
ruolo dell'1X2), mai il verdetto 1X2. Al `b64` il controllo col `b63` vede una scrittura diversa, il
riquadro del rischio sorpresa (`sorpresa-box`, che il `b63` non scrive), e il certificato. Al `b65` il
controllo col `b64` non vede nessuna scrittura diversa, solo il certificato: la giornata sta fuori
dal motore, `window.__ESITO` non è una scrittura, e il mega-prompt non passa da `safeHtml`. Al `b66`
il controllo col `b65` vede quattro scritture diverse, tutte di forma: il sottotitolo della partita,
la forma su due righe, il tabellone a elenco e il riquadro «nessuno scarto sopra soglia» (vuoto
quando non c'è niente da dire); le righe del CSV no, solo il certificato. «In breve», le schede e
l'occhiello con la lega non passano da `safeHtml`. Il banco ha trovato due volte il sottotitolo
diverso fra Scanner e Comparatore, quando portava il nome della lega (vedi *La grafica dello
Scanner*, «Cosa cambia nel `b66`»). Al `b67` il controllo col `b66` non vede nessuna scrittura
diversa, solo il certificato: cambia l'elenco della giornata, che sta fuori dal motore. Al `b68`
lo stesso col `b67`: nella lega finta tutte le squadre hanno dati per le metriche additive, quindi
la correzione di `predictStat` lì non si vede. Si vede su una prova a parte, `predictStat` del
`b67` e del `b68` su squadre finte: senza dati 0 contro N/D, con l'avversario senza dati 35.85
contro 38.5, con i dati da tutte e due e sulle metriche a volume identici. Al `b69` il controllo col
`b68` vede 10 scritture diverse, tutte di forma, scritte dalla grafica nuova dentro il giro del motore:
la forma (`ui-streak`), il rischio sorpresa, il tabellone, le formazioni, i risultati esatti e i tre
multigol (gli stessi numeri con altri colori), le due tabelle dei punti attesi (`table-log-home`,
`table-log-away`, i colori dell'intestazione); le righe del CSV no, solo il certificato. Al `b70` il
controllo col `b69` non vede nessuna scrittura diversa, solo il certificato: il rischio sorpresa del motore
esce identico, e quello con le quote lo scrive `aggiornaQuote` con `innerHTML` diretto. Al `b71` lo stesso
col `b70`, e al `b72` col `b71`: cambia solo il mega-prompt, che non passa da `safeHtml` (riletto a mano
su una partita della lega finta, con e senza quote). Al `b73` lo stesso col `b72`: cambiano il catalogo
delle leghe e `QUOTE_FD`, che la lega finta non tocca. I menu sono provati a parte, nello Scanner e nel
Comparatore, col file e con la copia di riserva (77 leghe, 53 paesi, la Bundesliga col 2026/27). Al `b74`
lo stesso col `b73`: cambiano le rese per lega di `PICK_RESA`, scritte con `innerHTML` diretto (nota di
lega, card delle soglie) o nel prompt, e la lega finta ha l'id della Serie A. Il ramo «fuori dai cinque»
è provato a parte sulla PitchAPI vera: Al Hilal – Al Ittihad del 10/10/2026 (Saudi Pro League 2026/27,
243 chiamate), con la nota di lega, «In breve» e il prompt che dicono la resa della lega (nota e prompt col ±2se e le
stagioni), nessun errore, 0 px in ogni scheda. Al `b75` il controllo col `b74` vede 2 scritture diverse,
i due numeri della card del primo gol (`surv-30`, `surv-45`), e il certificato; il numero del mega-prompt
e il numero chiave di Numeri cambiano con loro, ma non passano da `safeHtml`. Al `b76` il controllo col `b75` vede
41-42 scritture diverse su 191 (44 id in tutto, tutti delle card di Numeri, più la riga dei corner di «Ruolo e generale»,
le linee dei corner e il tabellone, dove cambia lo scarto dei corner) e 10-19 righe del CSV: KNN 1, X e 2, corner attesi,
le quattro linee dei corner, le righe del tabellone che si spostano, il certificato. Al `b77` il controllo col `b76` vede
48 scritture diverse su 201: 10 sono gli id nuovi della card dei modelli (`mdl-mot-*`, `mdl-ver-*`), che il `b76` non scrive;
poi il verdetto 1X2 e le sue confidence, le quote eque, le doppie chance, Goal e Over, risultati esatti, handicap, multigol,
tempi dei gol e primo gol, il rischio sorpresa e il tabellone, cioè tutto quello che esce dal maestro; e la spunta ✓ che
sparisce da «Ruolo e generale» (stessi numeri). Nel CSV 38-42 righe: le stesse, le sei righe `Maestro:` nuove e il certificato.
Il primo giro del banco ha fallito su due righe in tutte le modalità: «Over 2.5 (multi-linea)» e «GG (da matrice)» si
confrontavano con la colonna «Dixon-Coles di ruolo» della card dei modelli, che dal `b77` descrive il motore; ora con la riga
«Verdetto (maestro)», che è la matrice da cui il CSV le prende. Al `b78` il controllo col `b77` vede 8 scritture diverse
su 201, tutte di testo (emoji e lineette lunghe tolte da narrazioni, titoli del KNN e rischio sorpresa), e una riga del
CSV, il certificato. Al `b79` il controllo col `b78` non vede nessuna scrittura diversa, solo il certificato: cambiano
il foglio di stile, le animazioni, l'occhiello della lega e i segnaposto dei menu, che non passano da `safeTxt`. Al
`b80` lo stesso col `b79`: cambiano il foglio di stile, i meta tag e le animazioni. Al `b81` lo stesso col `b80`: cambiano
il foglio di stile e le animazioni. Al `b82` il controllo col `b81` vedeva 25-33 scritture diverse su 202 (una è l'id nuovo
`mdl-pres`; le altre il verdetto 1X2 e quello che esce dal maestro con la pressione, il rischio sorpresa e il tabellone) e
31-41 righe del CSV su 128: il banco aveva la curva finta (`/momentum`) e sei righe in più, quelle della pressione. Al `b83`,
che toglie la pressione, il controllo col `b82` vede 3 scritture diverse su 202: `mdl-pres`, che il `b83` non scrive, il
rischio sorpresa e il tabellone (le tabelle del `b77` al posto di quelle del `b82`). Il verdetto è lo stesso, perché la lega
finta del `b83` non ha più la curva e il `b82` resta senza; nel CSV cambia solo il certificato. Al `b84` il controllo col `b83` vede
3 scritture diverse su 203: le due tabelline nuove di chi fa più corner (`cor-diff`, `cor-hc`), che il `b83` non scrive, e il
tabellone, che ha quattro proposte in più. Nel CSV 15-21 righe su 131: le cinque righe dei corner (N/D col `b83`), le righe del
tabellone che si spostano e il certificato. Il banco confronta anche le due tabelline con le righe del CSV. Al `b85` il
controllo col `b84` vede 1 scrittura diversa su 204, la nota dell'arbitro nella card dei cartellini (`arbitro-nota`), che il
`b84` non scrive, e nel CSV solo il certificato: senza arbitro i gialli sono quelli di prima. Il caso dell'arbitro sta
fuori dal confronto, perché il Comparatore non ha il campo: dopo il giro dello Scanner il banco scrive cinque nomi
sull'ultima partita e rifà il rapporto da `arbitri.json` (vedi *Gli arbitri e i gialli: la regola*, «Nello Scanner»).
Al `b86` il controllo col `b85` non vede nessuna scrittura diversa su 204, solo il certificato: cambia il mega-prompt, che
non passa da `safeHtml`, e `artDel` («dell'Atalanta»), che la lega finta coi suoi nomi non tocca. Al `b87` lo stesso col
`b86`: la sotto-scheda degli indisponibili sta fuori dal motore e scrive con `innerHTML` diretto. Al `b88` lo stesso col `b87`:
cambia solo come il mega-prompt è costruito, e il prompt della singola partita esce identico. Al `b89` lo stesso col `b88`:
cambia solo la sotto-scheda degli indisponibili, che sta fuori dal motore. Al `b90` il controllo col `b89` vede 7 scritture
diverse su 204, tutte della card contro squadre simili (titoli, rendimento, liste e legenda), e nel CSV solo il certificato.
Al `b91` il controllo col `b90` non vede nessuna scrittura diversa, solo il certificato: cambia l'elenco della giornata, che sta
fuori dal motore. Al `b92` il controllo col `b91` vede 1 scrittura diversa su 204, il tabellone (`verdetti-body`, scritto da
`_htmlVerdetti` con le barre nuove), e nel CSV solo il certificato. Al `b93` il controllo col `b92` non vede nessuna scrittura
diversa, solo il certificato: la bolletta sta fuori dal motore e scrive con `innerHTML` diretto. Al `b94` lo stesso col `b93`:
la card delle giocate sta fuori dal motore e scrive con `innerHTML` diretto. Al `b95` il controllo col `b94` vede 11-72 scritture
diverse su 204 e 9-69 righe del CSV su 131: sono le partite vuote della lega finta, che il `b94` legge come zeri (corner e tiri
in porta attesi, i loro mercati, le variabili del maestro e quello che ne esce). Rifatto con la lega finta senza partite vuote, il
`b94` stampa lo stesso del `b95`: 0 scritture diverse su 204, una riga del CSV, il certificato. Al `b96` il controllo col `b95` vede 20
scritture diverse su 209 e 19-24 righe del CSV su 134. Cinque scritture sono gli id nuovi della card dei modelli (la riga del maestro,
il nome del verdetto, la nota del rating). Le altre sono il verdetto 1X2 corretto dal rating e quello che ne discende: confidence,
doppie chance, quote eque, rischio sorpresa e tabellone. Al `b97` il controllo col `b96` non vede nessuna scrittura diversa su 209 e
una riga del CSV, il certificato: la lega finta non ha partite concluse senza punteggio, e lì i due motori stampano lo stesso. Il
caso è provato a parte, con `strumenti/punteggi-nulli.js` (vedi *Politica sui valori mancanti*). Al `b98` lo stesso col `b97`: 0
scritture diverse su 209, una riga del CSV, il certificato. La giornata di più leghe sta fuori dal motore; il banco la prova con
la seconda lega finta (`runMulti`), e su una copia dove `_contestoLega` non cambia il database fallisce.

**Il controllo del `b70`.** Da qui «In breve» controlla anche il rischio sorpresa: con le quote dell'1X2
`#sorpresa-box` deve essere identico a quello rifatto nella pagina con `rischioSorpresa(…,
SORPRESA_QUOTE_TAB)` e `htmlSorpresa` dello Scanner, col `data-q`, `window.__SORPRESA_QUOTE` dello stesso
livello e il prompt con la sua riga (`testoSorpresa`); senza, quello del motore, senza `data-q`. Il banco
stampa il livello controllato in ogni caso. Controllo di potenza, su una copia che con le quote lascia il
rischio del motore (`sorpresa(null)` al posto di `sorpresa(P)`): il banco fallisce sulle 2 partite con le
quote automatiche e su tutti e 6 i casi con le quote dell'1X2. Dal `b71` controlla anche che con le quote il
riquadro tenga l'accordo fra modello ed Elo del motore; controllo di potenza: una copia che con le quote
non passa l'Elo a `rischioSorpresa` fa fallire il banco sulle 2 partite con le quote automatiche e sui 6
casi con le quote dell'1X2. Nella lega finta modello ed Elo sono sempre d'accordo: il ramo del disaccordo
è provato a parte, con `rischioSorpresa`, `htmlSorpresa` e `testoSorpresa` nella pagina (disaccordo con lo
sfavorito al 31% e al 22%, accordo al 18%: celle e testi giusti, niente errori).

**Il controllo di potenza del `b69`**, su una copia con due guasti (`ROOT=<copia>`): `renderInBreve()`
tolto dal ramo con le quote di `aggiornaQuote`, e la regola `nowrap` sull'ultima colonna di «Ruolo e
generale» estesa alla riga d'avviso a tutta larghezza. Il banco fallisce su tutti e due: 188 px in
`squadre/ambiti`, e «In breve» sbagliato sulle 2 partite con le quote automatiche e nei casi con le
quote dell'1X2. Il secondo guasto non è inventato: è quello che il primo giro del banco nuovo ha
trovato davvero nel `b69` in lavorazione, nella sotto-scheda (la riga d'avviso compare solo con meno di
6 partite di ruolo).
Sulla PitchAPI vera, Juventus – Atalanta del 20/09/2026 (245 chiamate, quote automatiche prese da
football-data): nessun errore, 0 px di scorrimento in tutte le schede a 390px. Lì si è visto anche un
difetto che la lega finta, coi nomi corti, non mostrava: la pastiglia «confermata» accanto al nome
troncava «Juventus» in «Juvent…»; ora sta sotto il nome.

**Il controllo di potenza del `b66`**, fatto a parte su una copia dello Scanner con due guasti
messi apposta (`ROOT=<copia>`): `renderInBreve()` tolto dal ramo con le quote di `aggiornaQuote`, e
le righe «Altri mercati» del tabellone larghe 430 px. Il banco deve fallire su tutti e due, e il
secondo sta nella scheda Tabellone, che il vecchio modo di misurare (una pagina sola, la scheda
Partita a schermo) non vedeva. Fallisce su tutti e due: 71 px di scorrimento (nel giro dello Scanner
e nella giornata), e «In breve» sbagliato su 2 partite su 3 (quelle con le quote automatiche) e in
tutti i casi con le quote dell'1X2.

**Le quote sul banco (dal `b54`).** Dopo il giro dello Scanner il banco scrive le quote nella card
dell'ultima partita, in sei casi: vuote (niente tabella, niente blocco nel prompt), valide con la
virgola, contrarie al motore (l'avviso deve comparire: è il controllo di potenza), incomplete
(nessun blocco), una favorita netta, e «Cambia partita» (campi, contesto e card svuotati). In ogni
caso card e prompt senza `NaN`, `undefined`, `Infinity` né segnaposto rimasti; lo scorrimento a 390px
si misura con la card piena. Dal `b55` la lega finta risponde anche su `/quote/` con un file di
football-data sintetico: le prime due partite della giornata con i nomi un po' cambiati («AC …», «…
1908», un prefisso), la terza a squadre invertite, e un'esca di un'altra lega (`E0`) coi nomi esatti
della terza. Il banco aspetta le quote automatiche di ogni partita: prese le prime due coi valori del
file, non la terza, e il prompt che lo dice. Controllo di potenza: togliendo dallo Scanner il filtro
sulla lega il banco fallisce (prende l'esca). Dal `b57` i casi scritti a mano sono dieci: ai sei si
aggiungono solo Over/Under (tabella dei gol senza Goal, niente blocco dell'1X2), Over/Under
incompleto (avviso, resta l'1X2), Over quasi certo con una favorita netta, e 1X2 con Over/Under
(tabella dei gol piena). Il banco conta le righe di ogni tabella e controlla che la matrice allineata
dia l'Over con le quote e il `log(p1/p2)` dell'1X2 con le quote entro 1e-6. Il file finto ha anche
`AvgC>2.5` / `AvgC<2.5`: le quote automatiche devono riempire anche i due campi dell'Over/Under coi
valori del file. Controllo di potenza: spostando di un punto l'Over bersaglio della bisezione il banco
fallisce (scarto 0.010). Dal `b62`, in ogni caso, il banco guarda anche la card dei risultati esatti,
dell'handicap e del multigol: con 1X2 e Over deve essere quella della matrice allineata (rifatta nella
pagina con `_mercatiMatrice`, `_htmlMatrice` e `matriceAllineata` dello Scanner) con la nota
`matrice-quote`, negli altri casi identica a quella del motore e senza nota. Controllo di potenza:
lasciando alla card la matrice del motore anche con le quote il banco fallisce sui due casi con 1X2 e
Over.

**Cosa resta fuori, e va saputo:**

- **Il database dello Scanner puo' essere piu' vecchio di quello del Comparatore.** Lo Scanner
  lo tiene in memoria e in localStorage fino a 24 ore: le partite finite dopo il download
  mancano, e un backtest fatto dopo le vedra'. Dal `b39` lo Scanner lo dice nel sottotitolo
  («N partite di lega prima di questa data non risultano concluse nel database»).
- **Una chiamata fallita nello Scanner** lascia quella partita senza dati per tutta la
  sessione (`RAW_CACHE` memorizza anche la risposta vuota); il Comparatore riprova fino a tre
  volte. Se l'API ha avuto un buco mentre si usava lo Scanner, i due non coincidono.
- **Le colonne Esito e la riga `PICK >=55%`** sono regole del file per contare, non verdetti
  dello Scanner; i verdetti sono nella sezione `TABELLONE`. Idem il «Previsto» delle metriche
  che il motore non prevede (tiri totali, big chances, dribbling...): e' una media calcolata
  dal Comparatore.
- Il banco confronta cio' che il motore scrive con `safeTxt`/`safeHtml`. Le poche card
  scritte con `innerHTML` diretto (la card dell'Elo, la nota di lega, la card delle quote e, con
  le quote, quella dei risultati esatti e il rischio sorpresa) e il mega-prompt non sono nel confronto; del mega-prompt, dal `b51`, il banco controlla solo che non
  sia vuoto o rotto, e dal `b54` il blocco delle quote nei casi del banco (dieci dal `b57`).
- **Le quote della partita il Comparatore non le ha** (né 1X2 né Over/Under): niente campi, niente combinazione nel
  CSV. Dal `b96` chiama la strada `/quote/` solo per il rating dalle quote passate (i file di stagione), come lo Scanner. Lo stesso per l'arbitro (`b85`): niente campo, quindi i gialli del CSV sono sempre quelli
  senza arbitro, e il Comparatore non carica `arbitri.json`. Le rese con le quote sono misurate fuori dal motore, da
  `strumenti/quote-bookmaker.py` e `strumenti/quote-gol.py` sui CSV e le quote di football-data.co.uk.

**Come si rifa'.** `node strumenti/banco-parita.js` (tutte le modalita' e i controlli, circa
tre minuti); `MOBILE=1` misura lo scorrimento laterale a 390px; `VECCHIO=<scanner vecchio>`
aggiunge il controllo sul motore diverso dal pubblicato; `PENDENTI=1` mette due partite non
concluse nel database; `SALVA_CSV=<cartella>` salva l'ultimo CSV di ogni modalita' (serve a
provare su dati finti gli strumenti che leggeranno i CSV veri). Esce con 0 se tutto e' come
deve essere.

**Il leakage è chiuso, e il controllo ha potere.** Il risultato di una partita entra nel
motore da **due strade**: il payload (`/stats`, `/advanced` → `aggregaTeam`) e il punteggio
(`score_home`/`score_away` → lega, `rho`, Elo, cartellini). Drogando la partita bersaglio o
un'altra dello stesso giorno, su ciascuna strada, la previsione resta **identica al bit**;
drogando una partita del giorno prima **cambia** (0.5276 → 0.5846 sul payload, → 0.5354 sul
punteggio). Rifatto anche con tutti gli orari appiattiti a `T00:00:00Z`: stesso esito.

### L'orario non è affidabile

`new Date("2025-04-30T00:00:00")`, **senza** la `Z`, è ora locale: in un browser a
Europe/Rome cade due ore prima del taglio, e la partita da prevedere entrava nel proprio
storico (l'`1` da 0.528 a 0.557). Dal `b24` il taglio confronta la **data come stringa**
(`slice(0,10)`, immune a fuso e formato) in AND col timestamp. Il Comparatore segnala al
caricamento quante partite hanno `time_utc` senza fuso: il taglio regge lo stesso, ma ogni
altro conto che usi l'orario di quelle righe è sospetto.

**Arretrare il taglio a `x-1` non serve.** Le due squadre in campo non possono aver giocato
il giorno prima, quindi il loro storico non ci guadagna niente; si butterebbero in media 2.18
partite di lega per previsione (fino a 8). E per Serie A, Premier e LaLiga la data UTC non
può scivolare (primo calcio d'inizio 10:30Z, ultimo 19:00Z). Diventerebbe utile solo se
l'API cominciasse a restituire la data *locale* di una lega a ovest di Greenwich.

## Il campione di riferimento in copia conforme

Tre export `b40` di Serie A, uno per stagione (2023/24, 2024/25, 2025/26), **1134 partite,
1134 su 1134 in copia conforme**. ID unici dentro e fra i file, `STAGIONE` uguale a
`STAGIONE DEL DATABASE` su ogni riga, `lgN` fra 760 e 1140, storico 30 (ruolo in media 13.9
partite). Il 2023/24 è tutto `riserva-k-motore`: fino a quella stagione PitchAPI non serve
`/advanced`, e il motore gira con l'xG al posto degli NPxG.

**Sono tutte le stagioni di Serie A rifacibili come le vede lo Scanner.** In `leghe.json` la
Serie A parte dal 2021/22: nel suo file il 2021/22 ha zero stagioni alle spalle e il 2022/23
una, mentre lo Scanner in produzione ne carica due. Per avere più partite servono altre
leghe, non stagioni più vecchie. Le analisi si rifanno dai CSV, con la prova di coincidenza
prima di ogni ricostruzione.

| cosa | `b35`–`b38` (1882, tre stagioni per file) | copia conforme | verdetto |
|---|---|---|---|
| clamp dell'HFA | morde sul 27.6% | **0 su 1134** | paracadute inerte |
| soglie del pick ≥50/55/60/65 | 62.0 / 65.3 / 71.1 / 74.3 | 61.3 / 64.9 / 70.1 / 73.7 | riconfermate |
| `CONF_1X2_TABLE` sul pick | — | 8 fasce su 8 dentro 2se (χ² ≈ 6 su 8) | riconfermata |
| retta dei binari | errore massimo 2.4 | errore massimo 2.5 | riconfermata |
| `EDGE_BANDS` 20 / 10 / 5 | +24.6 / +14.8 / +6.3 | +25.6 / +15.6 / +4.8 (`b40`), +25.0 / +14.9 / +5.7 (`b41`) | riconfermate |
| proposta migliore del tabellone | +16.7 | +17.6 (`b40`), +18.9 (`b41`) | regge |
| `SHRINK_K` 4 | 1X2 meglio sotto 4, gol peggio | idem | resta 4 |
| `SHRINK_LAM_K` 3 | ottimo 5–8, `z = −1.82` | monotono fino a 20, miglior `z = −1.99` | resta 3 |
| `ELO_1X2_W` 0.75 | piatto fra 0.50 e 0.75 | piatto fra 0.50 e 0.75 | riconfermato |
| `ELO_SCALE` 1.25 | Elo calibrato (1.092) | Elo calibrato (1.119 ±0.089) | riconfermata |

**Il clamp dell'HFA.** Morde su 0 righe su 1134 (HFA di lega fra 31 e 62). Il 27.6% del `b35`
erano partite con l'archivio corto: le stagioni 2021/22 e 2022/23, e le stagioni vecchie
rifatte dentro i file delle successive. La regola non sposta niente: la sezione `A/B REGOLA
DELL HFA` dà pavimento = grezzo sul 100% delle righe, e lo shrinkage −0.00027 di logloss
(`z = −1.25`). Il clamp resta com'è, tipo 3 legittimo.

**La confidence dell'1X2**, pick per fascia di probabilità:

| fascia | pick | p media | tabella | hit reale | ±2se |
|---|---|---|---|---|---|
| < 40 | 210 | 37.4 | 36.1 | 34.8 | 6.6 |
| 40–45 | 207 | 42.4 | 45.5 | 44.0 | 6.9 |
| 45–50 | 195 | 47.3 | 52.4 | 59.5 | 7.0 |
| 50–55 | 163 | 52.4 | 54.9 | 53.4 | 7.8 |
| 55–60 | 138 | 57.2 | 56.4 | 56.5 | 8.4 |
| 60–65 | 103 | 62.5 | 67.6 | 66.0 | 9.3 |
| 65–70 | 66 | 67.0 | 70.4 | 74.2 | 10.8 |
| ≥ 70 | 52 | 74.1 | 79.0 | 73.1 | 12.3 |

Sugli esiti **non** scelti la tabella non era mai stata misurata, e lì sbagliava di 6–27
punti: fasce 0–15 / 15–20 / 20–25 / 25–30 / 30–35, probabilità 11.2 / 17.7 / 22.7 / 27.6 /
31.8, hit 9.0 / 15.7 / 19.4 / 27.9 / 29.5, confidence mostrata 36 su tutte. Corretta nel
`b41` (vedi *La confidence*).

**Il tabellone**, guadagno per fascia di scarto (hit meno la frequenza del mercato nella
stagione), col `b41`:

| fascia | proposte | rende | alla cieca | guadagno | ±2se |
|---|---|---|---|---|---|
| sotto il base | 7438 | 40.7% | 48.4% | −7.8 | 1.1 |
| +0 … +5 | 3501 | 52.8% | 49.7% | +3.1 | 1.6 |
| +5 … +10 | 1810 | 57.8% | 52.1% | +5.7 | 2.3 |
| +10 … +15 | 918 | 65.4% | 52.6% | +12.8 | 3.1 |
| +15 … +20 | 505 | 71.3% | 52.5% | +18.8 | 4.0 |
| +20 … +30 | 474 | 73.8% | 48.8% | +25.0 | 3.9 |
| +30 e oltre | 96 | 77.1% | 39.7% | +37.4 | 8.5 |

Monotono in ognuna delle tre stagioni (+5…10 / +10…20 / ≥ +20: +5.9 / +15.1 / +24.4,
+6.6 / +14.7 / +30.4, +4.4 / +14.9 / +26.5). Contro il base rate di lega, che è contato solo
sulle partite precedenti, i numeri sono gli stessi entro 0.7 punti: il guadagno non viene dal
senno di poi. I valori di `EDGE_BANDS` (+24.6 / +14.8 / +6.3) restano quelli del `b38`: le due
misure coincidono entro l'errore.

La proposta migliore di ogni partita: come la stampava il `b40` rende 64.4% contro 46.7%
alla cieca (**+17.6**, per stagione +21.6 / +17.7 / +13.6); col `b41` 66.3% contro 47.4%
(**+18.9**, +18.5 / +19.7 / +18.5). In cima: `1` 27%, gialli 21%, `2` 19%, `X2` 14%, Under
12%. Le partite con almeno una proposta FORTE o GIOCABILE passano dal 71% all'80%. Sulle 203
partite dove la prima proposta cambia il guadagno è +7.0 punti (`z = 1.44`): da solo non
basterebbe, ma la correzione non è una taratura, è il motore che fa quello che dichiarava.

**I mercati sui numeri hanno meno scarto di quanto scritto nel `b38`.** Scarto ≥ +10: gialli
20% delle partite, tiri 1%, corner 1% (il `b38` diceva 14 / 15 / 13%). I tiri e i corner
previsti hanno una sd di 5.5 punti, i gialli di 10.8: solo i gialli si allontanano dal base
rate abbastanza da essere proposti. Non riprodotto, e non spiegato.

**Lo shrinkage.** `SHRINK_K`, dalla sezione `A/B SHRINKAGE`, contro `k = 4`:

| `k` | 1X2 | Over 2.5 | GG | somma |
|---|---|---|---|---|
| 2 | −0.00069 (`z = −3.30`) | +0.00104 | +0.00120 | **+0.00155** (`z = 1.80`) |
| 1 | −0.00101 (`z = −2.78`) | +0.00185 | +0.00211 | **+0.00295** (`z = 2.06`) |

Il guadagno sull'1X2 c'è anche senza nessuna riga col clamp: il sospetto del `b37` (che
venisse dal pavimento dell'HFA) è falsificato. Ma i gol pagano di più: la somma peggiora
nel 2023/24 e nel 2024/25, e nel 2025/26 è pari. **Resta 4.**

`SHRINK_LAM_K`, ricostruita dal CSV (lambda di ruolo prima della contrazione, pesi, scala dei
tiri, `rho`; la divisione fra casa e trasferta tenuta quella del giro, per il GG è
un'approssimazione). Prova di coincidenza a `K = 3`: Over entro 0.05, GG entro 0.06.

| `SHRINK_LAM_K` | bias Over | Brier Over | logloss Over+GG contro 3 |
|---|---|---|---|
| 1 | −3.8 | 0.24870 | +0.00156 (`z = 2.35`) |
| **3** | −3.4 | 0.24833 | in uso |
| 5 | −3.0 | 0.24814 | −0.00096 (`z = −1.99`) |
| 8 | −2.7 | 0.24799 | −0.00184 (`z = −1.80`) |
| 20 | −1.9 | 0.24790 | −0.00302 (`z = −1.38`) |

Stesso verso in 3 stagioni su 3, ma monotono senza ottimo interno e sotto soglia. **Resta 3**
fino a una seconda lega.

**L'Elo**, 817 partite senza pareggio, logloss 1 contro 2:

| `w` | 0 | 0.25 | 0.50 | **0.75** | 1 |
|---|---|---|---|---|---|
| logloss | 0.5601 | 0.5535 | 0.5502 | **0.5501** | 0.5527 |

| `ELO_SCALE` | 0.75 | 1.00 | 1.10 | **1.25** | 1.40 | 1.60 |
|---|---|---|---|---|---|---|
| logloss | 0.5700 | 0.5576 | 0.5540 | **0.5501** | 0.5476 | 0.5466 |

1.25 batte 1.00 a `z = 3.55`; salire oltre migliora (1.40: `z = −1.91`) solo perché compensa
il modello timido. Pendenze di calibrazione: modello 1.637 ±0.128, Elo 1.119 ±0.089, prodotto
finito 1.249 ±0.098. Per stagione l'Elo sta a 1.238 / 1.205 / 0.977.

### Le altre quattro leghe

Export `b41`, uno per stagione, tutte **in copia conforme su ogni partita**: Premier 1135
(`/advanced` su tutte e tre le stagioni), LaLiga 1134, Bundesliga 912 e Ligue 1 915
(`/advanced` assente sul 2023/24), `lgN` pari a due stagioni intere (≥ 759 a 20 squadre,
≥ 611 a 18; la Ligue 1 è passata da 20 a 18 nel 2023/24), clamp dell'HFA mai. LaLiga,
Bundesliga e Ligue 1 sono le leghe di prova del candidato Elo e dello squilibrio sui tiri,
quindi non sono servite a sceglierli.

| cosa | Serie A | Premier | LaLiga | Bundesliga | Ligue 1 | verdetto |
|---|---|---|---|---|---|---|
| pick / «sempre in casa» | 52.9 / 40.2% | 52.8 / 43.1% | 54.2 / 45.8% | 51.8 / 42.0% | 51.9 / 43.9% | — |
| soglie ≥50/55/60/65/70 | 61.3 / 64.9 / 70.1 / 73.7 / 73.1 | 62.8 / 66.3 / 68.2 / 72.3 / 80.9 | 65.3 / 71.1 / 75.0 / 80.7 / 84.1 | 62.6 / 69.2 / 73.7 / 77.4 / 81.8 | 59.8 / 66.5 / 69.8 / 72.6 / 78.0 | reggono |
| `CONF_1X2_TABLE` sul pick, χ² su 8 | ≈ 6 | 11.2 | 7.7 | 7.1 | 5.2 | regge; le fasce che sbagliano cambiano verso da lega a lega: rumore |
| esiti non scelti sotto 37.6, hit/p | 0.939 | 1.000 | 0.943 | 0.993 | 0.963 | `[0,0]` (0.960) regge |
| retta dei binari, errore massimo | 2.5 | 3.9 | 8.4 (fascia 0–30, 125 casi) | 6.4 (fascia 0–30, 100 casi) | 4.7 | regge; per mercato Over e GG, cioè il livello dei gol |
| `EDGE_BANDS` FORTE / GIOCABILE / MARGINALE | +27.1 / +14.9 / +5.7 | +27.4 / +10.7 / +6.0 | +25.0 / +13.7 / +7.3 | +28.7 / +14.0 / +5.5 | +26.4 / +13.4 / +5.0 | reggono, monotone in tutte e cinque |
| proposta migliore del tabellone | +18.9 | +15.0 | +16.4 | +16.4 | +14.8 | regge |
| `SHRINK_K` 2 contro 4: 1X2 / somma coi gol | −0.00069 / +0.00155 | −0.00079 / +0.00136 | −0.00052 / +0.00025 | −0.00052 / **+0.00321** | +0.00001 / +0.00087 | resta 4, cinque leghe su cinque |
| `SHRINK_LAM_K` 5 contro 3, Over+GG | −0.00096 | −0.00078, ma 2023/24 +0.00131 | +0.00001, peggio da 8 in su | **−0.00153** (`z = −2.69`) | −0.00052 (`z = −1.26`) | resta 3: tre leghe sì, una no, una ribaltata |
| `GOALS_SOT_W` | 0 peggio (`z = 2.03`) | 1 peggio (`z = 2.30`) | ottimo a 0.50 | ottimo fra 0.25 e 0.50 | ottimo a 0.50 | resta 0.50 |
| pendenza modello / Elo / finito | 1.637 / 1.119 / 1.249 | 1.309 / 1.018 / 1.120 | 1.481 / 1.017 / 1.150 | 1.374 / 1.035 / 1.150 | 1.149 / 0.957 / 1.038 | la timidezza è nel modello; in Ligue 1 quasi non c'è |
| AUC `1` / `2` / `X` / Over / GG | 0.719 / 0.752 / 0.562 / 0.552 / 0.532 | 0.712 / 0.721 / 0.547 / 0.572 / 0.544 | 0.736 / 0.715 / 0.584 / 0.598 / 0.554 | 0.722 / 0.717 / 0.551 / 0.555 / 0.557 | 0.685 / 0.696 / 0.544 / 0.541 / 0.483 | — |
| AUC gialli / tiri / corner | 0.647 / 0.556 / 0.574 | 0.565 / 0.578 / 0.518 | 0.579 / 0.605 / 0.568 | 0.576 / 0.568 / 0.540 | 0.577 / 0.587 / 0.508 | — |
| Over previsto contro reale | −3.4 | −5.2 (−7.7 / −1.0 / −6.6) | −1.0 (+2.1 / −3.6 / −1.5) | **−7.1** (−6.0 / −5.5 / −9.7) | −1.1 (−1.3 / −0.9 / −1.0) | il muro del livello, diverso per lega |

Livello dei gol stagione per stagione. Premier: base piatta 2.901 / 3.046 / 3.041, a emivita
106 3.103 / 3.088 / 2.821, gol reali 3.280 / 2.937 / 2.754, lambda dell'Over −9.0% / −0.4% /
−5.0% dal reale. LaLiga: base piatta 2.539 / 2.584 / 2.637, emivita 2.613 / 2.618 / 2.652,
reali 2.651 / 2.620 / 2.698, lambda −1.3% / −4.8% / −2.5%. Bundesliga: base piatta 3.170 /
3.198 / 3.185, emivita 3.212 / 3.188 / 3.180, reali 3.230 / 3.135 / 3.246, lambda −8.0% /
−8.3% / −11.9%: qui la base è giusta e il lambda manca lo stesso. Ligue 1: base piatta 2.775
/ 2.795 / 2.838, emivita 2.666 / 2.912 / 2.885, reali 2.695 / 2.984 / 2.826, lambda +1.7% /
−3.3% / −2.6%.

**Il muro del livello segue i gol per NPxG.** Il lambda si costruisce sugli NPxG; una lega
che segna di più per NPxG (rigori, finalizzazione) resta sotto. Sulle 15 stagioni-lega i gol
per NPxG vanno da 1.055 (Serie A 2025/26, Premier 2025/26) a 1.156 (Serie A 2023/24), e il
rapporto lambda/gol scende con loro (correlazione −0.67, pendenza −0.77): Bundesliga 1.13–1.15
e lambda/gol 0.88–0.92, Serie A 2025/26 1.055 e 1.003, Ligue 1 1.08–1.09 e 0.97–1.02. È la
media NPxG di lega che manca.

**Il riferimento dei mercati sui numeri sbaglia da lega a lega.** Il tabellone misura lo
scarto di gialli, tiri e corner contro `MARKET_PER_GOAL × gol di lega` passato per la
binomiale negativa, perché l'archivio di lega ha solo i punteggi; e `calcAdv` ci tira dentro
la baseline di coppia con `MARKET_BASE_SHRINK`. Ma corner e gialli non crescono coi gol:

| lega | gol | gialli: a partita / per gol | corner: a partita / per gol | tiri: a partita / per gol | base contro reale: gialli · tiri · corner |
|---|---|---|---|---|---|
| Serie A | 2.53 | 3.81 / 1.51 | 9.26 / 3.66 | 8.14 / 3.22 | 53.8 / 54.4 · 45.5 / 44.1 · 46.4 / 45.4 |
| Premier | 2.99 | 4.02 / 1.34 | 10.34 / 3.46 | 9.13 / 3.05 | 63.3 / 59.1 · **61.3 / 54.3** · 62.8 / 58.8 |
| LaLiga | 2.66 | 4.43 / **1.67** | 9.51 / 3.58 | 8.46 / 3.18 | **52.3 / 62.7** · 44.4 / 47.4 · 45.5 / 46.5 |
| Bundesliga | 3.20 | 3.78 / **1.18** | 9.76 / **3.05** | 9.47 / 2.96 | **67.9 / 53.3** · **68.1 / 59.2** · **69.7 / 51.4** |
| Ligue 1 | 2.83 | 3.72 / 1.31 | 9.45 / 3.33 | 9.03 / 3.19 | 59.0 / 54.5 · 53.4 / 54.2 · **54.7 / 46.0** |
| costante | | 1.48 | 3.61 | 3.20 | |

Le costanti sono misurate su leghe da 2.5–2.7 gol, e in una lega da 3.2 il riferimento sale
del 20% senza che corner e gialli salgano. Sbaglia due volte:

- **nella base del tabellone.** In LaLiga i gialli hanno scarto ≥ +10 nel 48% delle partite
  e finiscono in cima nel 43%, ma rendono **+3.8** punti sopra il giocarli alla cieca contro
  i +21.4 degli altri mercati allo stesso scarto. In Bundesliga succede il contrario: la base
  è così alta che corner, tiri e gialli non vengono quasi mai proposti. Col comportamento del
  `b40` la proposta migliore di LaLiga faceva +16.5 contro +16.1 (`z = −0.46`): il `b41` non
  ha peggiorato il totale, ma l'etichetta dei gialli promette quello che non rende;
- **nella previsione.** In Bundesliga i corner Over 9.5 previsti sono 60.5% contro 51.4%
  veri, i gialli Over 3.5 57.7% contro 53.3%, i tiri Over 8.5 63.1% contro 59.2%; in Ligue 1
  i corner 50.0% contro 46.0%.

**Le cure da poco non bastano.** Stimato su tre leghe e misurato sulla quarta: un
riferimento costante a partita (9.5–9.9 corner, 3.9–4.1 gialli) aggiusta la Bundesliga
(corner −0.0165 di logloss, `z = −2.33`) e rompe la Premier (+0.0064) e la Serie A
(+0.0028); più peso alla baseline di coppia (`MARKET_BASE_SHRINK` da 0.50 a 0.75 sui corner)
aggiusta la Bundesliga (−0.0123, `z = −3.3`) e peggiora la Premier (+0.0029). Il livello di
corner e gialli cambia davvero da lega a lega, e né i gol né la coppia lo sanno: serve la
frequenza di lega vera (vedi *Da fare*, punto 4). Misurata dopo, vale poco: vedi la sezione qui
sotto.

### Il riferimento di lega vero: misurato

**La domanda.** Se il riferimento di corner, tiri in porta e gialli fosse la frequenza vera della
lega, quanto migliorerebbero la previsione e il tabellone? Si ricostruisce dai CSV senza rilanciare
il motore. In `calcAdv` il lambda è `grezzo + (1 − c)·(rif − 2·baseline di coppia)`, quindi con un
altro riferimento `λ' = λ + (1 − c)·(rif' − rif)` (per tiri e gialli sul lambda prima dello
squilibrio, a cui poi si somma l'aggiustamento di prima). La base del tabellone è `1 − BN(linea;
rif', k della coppia)`. Prova di coincidenza: la P(Over) rifatta dal lambda e dal `k` del CSV sta
entro 0.16 punti da quella del CSV su 11.927 partite su 11.927, la base del tabellone entro 0.15
(sono i decimali del CSV). Il riferimento vero è la media dei reali delle ultime N partite della
stessa lega prima del giorno, presi dai CSV dei batch (`b48`, e `b52` per le quattro leghe). È il
campione che il motore dovrebbe scaricare. I bersagli sono le 2024/25 e 2025/26, che hanno una
stagione intera alle spalle: 3.485 partite delle cinque leghe e 4.467 delle sette. Solo
descrittivo: nessuna regola, perché niente entra nel motore.

**La previsione** (N = 200, `c` quello di `MARKET_BASE_SHRINK`, logloss dell'Over alla linea del
tabellone, in millesimi contro oggi):

| | corner Over 9.5 | tiri in porta Over 8.5 | gialli Over 3.5 |
|---|---|---|---|
| oggi, P(Over) prevista meno reale, in punti (Serie A, Premier, LaLiga, Bundesliga, Ligue 1) | +1.0 / +4.9 / +1.6 / +7.8 / +3.8 | −1.4 / +5.7 / −4.3 / +4.6 / +1.0 | +0.5 / +2.4 / −1.8 / +5.9 / +0.1 |
| riferimento vero, cinque leghe | −2.2 (`z = −1.15`); Bundesliga −13.6 | −0.7 (`z = −0.56`) | +0.3 (`z = +0.26`) |
| riferimento vero, sette leghe | −2.8 (`z = −1.95`); Eredivisie −10.8 | −0.3 (`z = −0.48`) | −3.8 (`z = −1.25`); Eredivisie −31.4 |

N fra 100 e 500 e `c` fra 0 e 0.75 non cambiano il quadro: sulle cinque leghe nessuna coppia arriva
a `z = −1.5` su nessun mercato, e `c` = 0 (il riferimento pieno) non fa meglio del `c` in uso (solo i
gialli sulle sette, di mezzo millesimo). Metà dello
sbaglio del riferimento arriva al lambda: in Bundesliga il riferimento dei corner sta 1.80 sopra il
vero e il lambda 0.88. Un livello sbagliato di qualche punto su un mercato al 50% costa pochi
millesimi. Dove sbaglia di molto (corner in Bundesliga, gialli in Eredivisie) la correzione vale,
altrove no.

**Il tabellone** (la proposta in cima a ogni partita, sopra il giocarla alla cieca):

| | cinque leghe (3.486) | sette leghe (4.468) |
|---|---|---|
| oggi | +16.5 | +12.3 |
| base vera (binomiale col riferimento vero) | +15.7 | +12.3 |
| base vera e previsione col riferimento vero | +15.9 | +12.4 |
| base = frequenza delle ultime 200, e previsione col riferimento vero | +16.2 | +12.6 |

Con la base vera corner, tiri e gialli finiscono in cima più spesso (dal 14 al 19–25% delle partite
sulle cinque) e rendono meno. Con base e previsione vere FORTE / GIOCABILE / MARGINALE rendono +15.2 /
+12.5 / +5.2 (35 / 803 / 1.566 proposte), oggi +21.0 / +10.8 / +8.5 (49 / 597 / 950). La base
sbagliata faceva da filtro. Il difetto vero di questi mercati è che le loro probabilità ordinano poco
(AUC 0.51–0.65), non la base.

**Esito.** Non entra nel motore. Costerebbe 100–300 chiamate per lega la prima volta, per pochi
millesimi sull'insieme e niente nel tabellone. Se si torna al campione di lega per la media NPxG
(vedi *Da fare*, punto 4), le frequenze vere arrivano gratis, e questa misura si rifà su dati nuovi
con una regola scritta prima.

### Chi fa più corner: la regola

Scritta il 16 ottobre 2026, prima di aprire i dati del test: dei corner delle due squadre nelle leghe del test, per questa
domanda, non si è letta nessuna riga. È una delle sei proposte a zero chiamate discusse con l'utente («parti con corner e
Shin»).

**Perché.** Il totale dei corner di una partita quasi non si prevede: dal `b76` vale quanto la frequenza della lega (AUC
0.54). Chi ne fa di più, invece, sì. Sulle 24 leghe dei batch (23.278 partite in copia conforme), dentro la lega:
- la differenza dei corner previsti (casa meno trasferta, righe `Corner` del CSV, colonna Previsto) correla 0.26 con la
  differenza vera;
- la differenza di Elo correla 0.32; il totale previsto, col totale vero, solo 0.08;
- i residui dei corner delle due squadre correlano −0.21: quando una squadra spinge, l'altra fa meno corner. Con due
  binomiali negative indipendenti la differenza verrebbe troppo stretta.

**Il modello.** Il totale si divide fra le due squadre:
- il totale è `T ~ BN(μ, kT)`, con `μ = c + b·(previsti casa + previsti trasferta)`;
- i corner di casa, dato `T`, sono una beta-binomiale `(T, s, φ)`, con
  `s = σ(a + b1·log(previsti casa / previsti trasferta) + b2·ΔElo/100)`;
- `ΔElo` è la riga `ELO Diff (H-A)` del CSV, senza vantaggio campo;
- previsti sotto 0.5 contano 0.5. Sotto 0.5 ci sono solo gli 0 delle squadre senza dati: 15 squadre-partita su 30.923.

Dalla distribuzione della differenza escono il corner 1X2 (casa più corner, stesso numero, trasferta più corner) e ogni
linea dell'handicap dei corner.

**L'esplorazione**, fuori lega (stimato su 23 leghe, misurato sulla 24ª).
- *Corner 1X2*, contro una frequenza fissa: −45.2‰ (`z = −23.8`), meglio in 24 leghe su 24; 2023/24–2024/25 −46.7‰, dal
  2025 −42.8‰.
- *Il confronto più duro*: contro la frequenza della lega presa col senno di poi sulle stesse partite fa −43.9‰.
- *Una logistica multinomiale* sulle stesse variabili fa lo stesso (−45.2‰): la beta-binomiale non perde niente, e dà
  anche l'handicap.
- *Chi porta il segnale*: da sola la differenza di Elo vale più dei corner previsti (AUC casa contro trasferta, senza i
  pari, 0.663 contro 0.634); insieme 0.672.
- *Calibrato per fascia*: la casa sopra la trasferta prevista al 31.1 / 45.6 / 55.4 / 65.0 / 78.0% esce il 30.7 / 46.8 /
  56.0 / 64.8 / 77.7%. Casa, pari, trasferta previsti 54.1 / 9.1 / 36.8%, reali 54.1 / 9.4 / 36.5%.
- *L'handicap della casa* a −2.5 / −1.5 / −0.5 / +0.5 / +1.5 / +2.5: previsto 35.7 / 44.7 / 54.1 / 63.2 / 71.6 / 78.9%,
  esce 35.4 / 44.5 / 54.1 / 63.5 / 72.2 / 79.2%. A −1.5 e +1.5, contro la loro frequenza, −41.9‰ e −36.2‰.

**Il candidato, con tutto fissato** (`REGOLA` in `strumenti/corner-differenza.py`, stimata su tutte le 24 leghe):
- `c` 5.3693, `b` 0.4597, `kT` 63.97, `a` 0.112, `b1` 0.5231, `b2` 0.1781, `φ` 13.843;
- le frequenze fisse, delle 24 leghe: casa più corner 54.10%, stesso numero 9.36%, trasferta più corner 36.55%; la casa
  a −1.5 44.45%, a +1.5 72.16%.

**I dati del test**: i batch del `b74` (`batch/lontane`, `batch/anno2026`, `batch/europa2526`), tolti i due file senza una
stagione alle spalle: circa 7.100 partite di 24 leghe. Lì si sono guardati i totali dei corner (descrittivo, `b74`), mai i
corner delle due squadre né chi ne fa di più.

**Il metro e quando passa.** La logloss del corner 1X2 contro la frequenza fissa, appaiata partita per partita. Passa se:
- scende con `z ≤ −2`;
- è meglio in più di metà delle leghe con almeno 100 partite;
- l'handicap della casa a −1.5 e +1.5, insieme, fa meglio delle sue frequenze fisse con `z ≤ −2`.

Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −13.

**Se passa.** Nello Scanner, a zero chiamate (corner previsti ed Elo ci sono già):
- nella card dei corner, il corner 1X2 e le linee dell'handicap;
- nel tabellone «più corner la casa», «più corner la trasferta» e l'handicap ±1.5. La base di lega sono le frequenze
  fisse, e le rese per fascia si misurano sulle 24 leghe e sul `b74` prima di mostrarle. Nel CSV le loro righe (chiavi
  nuove e i loro casi in `cmpTabHit`);
- il mega-prompt li dice, coi numeri dei corner.

Se non passa, niente cambia, e questa sezione dice perché.

**Descrittivi**, che non decidono: la calibrazione per fascia, le linee dell'handicap una per una, il confronto con la
frequenza della lega col senno di poi, ogni lega. `python3 strumenti/corner-differenza.py --prova batch/lontane
batch/anno2026 batch/europa2526` rifà il test; senza argomenti rifà l'esplorazione.

**Esito: passa.** 7.120 partite di 24 leghe, tutte con almeno 100 partite.

| | contro la frequenza fissa | `z` | leghe meglio |
|---|---|---|---|
| **corner 1X2** (il test) | **−48.7‰** | **−14.79** | 23 su 24 |
| guardia: handicap della casa −1.5 e +1.5, insieme | −80.8‰ | −14.85 | |

- *Più che nell'esplorazione* (−45.2‰). L'unica lega peggio è la 1. liga slovacca (+4.6‰, 191 partite); le migliori Saudi
  Pro League (−94.9‰), Challenge League (−83.2‰), Ligat ha'Al (−79.9‰).
- *Contro la frequenza della lega presa col senno di poi* sulle stesse partite: −40.9‰ (`z = −11.9`).
- *La taratura*, trovato dopo: qui la casa fa meno corner che nelle 24 leghe, e il modello la sopravvaluta di poco.
  Casa, pari, trasferta previsti 53.1 / 9.3 / 37.5%, reali 51.9 / 9.3 / 38.8%. Casa sopra la trasferta, previsto contro
  uscito, per fascia: 32.2 / 29.2, 45.5 / 42.9, 55.1 / 53.0, 64.8 / 64.0, 77.0 / 77.7.
- *L'handicap della casa*, previsto contro uscito: −2.5 34.5 / 33.0, −1.5 43.6 / 42.3, −0.5 53.1 / 51.9, +0.5 62.5 /
  61.2, +1.5 71.1 / 69.6, +2.5 78.6 / 77.8.

Entra nello Scanner come dice la regola, col `b84`.

**Le rese nel tabellone**, misurate prima di mostrarle (`python3 strumenti/corner-differenza.py --rese`). Le probabilità
sono fuori lega sulle 24 leghe (23.278 partite) e coi numeri della regola sul `b74` (7.120). La base di lega è la frequenza
fissa della regola; la resa è il reale meno la frequenza del mercato nella stagione del file, come per `EDGE_BANDS`.

| fascia | le quattro proposte, 24 leghe + `b74` | 24 leghe, sei proposte | `b74`, sei proposte |
|---|---|---|---|
| FORTE (≥ +20) | +26.6 ±0.9 (9.448) | +26.3 ±0.9 | +26.3 ±1.7 |
| GIOCABILE (≥ +10) | +13.7 ±0.7 (17.482) | +13.3 ±0.6 | +15.1 ±1.1 |
| MARGINALE (≥ +5) | +6.6 ±0.8 (14.810) | +7.0 ±0.7 | +6.5 ±1.3 |

- *Rendono quanto promettono*, come l'1X2 (+29.5 / +17.1 / +9.0) e al contrario del totale dei corner (FORTE +7.2).
- *Le quattro proposte*: più corner la casa (base 54.1%), più corner la trasferta (36.6%), casa −1.5 (44.5%), trasferta
  −1.5 (27.8%, cioè la casa a +1.5 che non copre). Ognuna ha uno scarto di almeno +5 nel 32–36% delle partite e di almeno
  +20 nel 7–8%, e per fascia rende uguale. Le due +1.5 (casa +1.5, trasferta +1.5) rendono uguale, ma ripetono le altre
  dalla parte opposta: fuori dal tabellone, dentro la card.
- *La prima proposta del tabellone*, solo descrittivo e sui tabelloni dei motori di allora: un corner va in cima nel 21%
  delle partite, e la resa della prima proposta passa da +12.40 a +12.56 sulle 24 leghe (+0.16 ±0.41) e da +10.34 a
  +10.81 sul `b74` (+0.47 ±0.74). Come per l'ordine per famiglia (`b50`): sale in cima un mercato che rende quanto quello
  che toglie.

**Nel motore (`b84`).** `window.CORNER_DIFF = 'si'` (`'no'` torna al `b83`), coi numeri di `CORNER_DIFF_REG`, uguali a
`REGOLA` dello strumento; `cornerDiff` fa la distribuzione della differenza come `differenza` dello strumento (sul banco,
le stesse probabilità al sesto decimale).
- *Gli ingressi*: i corner previsti delle due squadre come li legge `cmpExtractPrev` (le righe `Corner` del CSV, la stessa
  `_prevStat` del maestro) e la differenza di Elo senza vantaggio campo (`ELO Diff (H-A)`). Se manca uno dei tre, niente.
  Nessuna chiamata in più.
- *A schermo*: nella card «Corner, tiri e cartellini» due tabelline (`cor-diff`: più corner la casa, stesso numero, più
  corner la trasferta; `cor-hc`: l'handicap della casa da −2.5 a +2.5, con la trasferta alla linea opposta) e una nota.
- *Nel tabellone* le quattro proposte (chiavi `cdH`, `cdA`, `chH`, `chA`), famiglia `corner` di `EDGE_BANDS` con le rese
  qui sopra. Con le quote restano del motore, come i numeri. Nel mega-prompt una riga nella sezione 8, e il tabellone del
  prompt le porta da solo.
- *Il CSV* ha le righe `Corner: piu' la casa`, `stesso numero`, `piu' la trasferta`, `casa -1.5`, `casa +1.5` (col reale,
  la differenza dei corner) e `Corner: quota della casa (s)`; `cmpTabHit` sa cosa è uscito per le quattro chiavi.
- *Verificato*:
  - `python3 strumenti/corner-differenza.py --schermo <cartelle>` rifà dai corner previsti e dall'Elo del CSV quello che lo
    Scanner ha stampato: sul batch finto (89 partite) entro 0.098 punti, cioè l'arrotondamento del CSV; col controllo di
    potenza (`b1` spostato di 0.05) 0.885, e lo strumento esce con 1;
  - il banco, col motore `b83` come controllo (vedi *Il Comparatore stampa come lo Scanner*);
  - le schermate a 390px in scuro e in chiaro (`strumenti/schermate.js` ha ora la card dei corner aperta,
    `numeri-corner`): nessun errore, 0 px di scorrimento in ogni scheda.

### Lo squilibrio sui tiri in porta: registrato, passato, nel motore (`b42`)

Come i cartellini (vedi *Lo squilibrio e i cartellini*), ma col segno opposto: le partite
squilibrate hanno **più** tiri in porta di quanti il motore ne preveda, perché la squadra
forte tira di più di quanto la sua media dica. Correlazione fra `|ΔElo|` e il residuo (reale
meno previsto): +0.101 / +0.053 / +0.105 / +0.106 / +0.128 in Serie A / Premier / LaLiga /
Bundesliga / Ligue 1, positiva in 14 stagioni su 15.

Il coefficiente è stato scelto su Serie A, Premier e LaLiga (fuori lega: stimato su due e
misurato sulla terza, −0.0021 / −0.0019 / −0.0023 di logloss dell'Over 8.5, insieme `z =
−1.68`) e scritto qui **prima** di vedere Bundesliga e Ligue 1, con la regola: negativo su
tutte e due, e sulle cinque insieme `z ≤ −2`.

| lega di prova | differenza di logloss (Over 8.5) | `z` | per stagione |
|---|---|---|---|
| Bundesliga | −0.0046 | −2.21 | −0.0076 / +0.0004 / −0.0065 |
| Ligue 1 | −0.0045 | −2.26 | −0.0031 / −0.0055 / −0.0049 |
| le cinque insieme | −0.0029 | **−3.10** | — |

Passa. `lSot = lamOf('sot') + SOT_ELO_B · (|ΔElo| − scarto medio di lega)`, con
`SOT_ELO_B = 0.0030` e lo stesso cap del 30% dei cartellini (non morde: l'aggiustamento
vale ±0.27 tiri per deviazione standard di squilibrio). Stimato su tutte e cinque il
coefficiente sarebbe 0.0034: si spedisce il valore registrato, non quello rifatto a test
finito. Il CSV esporta `Tiri porta prima dello squilibrio`, `Tiri porta: aggiustamento` e
`al cap`. Si muovono i mercati dei tiri e il loro scarto nel tabellone, nient'altro: la
seconda stima dei gol usa i tiri previsti da `predictStat`, non questo lambda.

### Peso e scala dell'Elo insieme: il candidato registrato

**La misura.** Le sezioni `A/B PESO DELL ELO` e `A/B SCALA DELL ELO` si ricostruiscono per
qualunque coppia (`w`, `S`): `lgTarget = (1 − w)·lgModel + w·(S·ΔElo + HFA)/173.72`, e la
probabilità 1 contro 2 è `σ(lgTarget)` (prova di coincidenza a 0.75 / 1.25: entro 0.05).
Finora si era spazzata una manopola alla volta. Insieme, su 1673 partite senza pareggio di
Serie A e Premier (logloss 1 contro 2, ×10⁴, contro la coppia in uso):

| `S` \ `w` | 0.30 | 0.40 | 0.50 | 0.60 | 0.75 |
|---|---|---|---|---|---|
| 1.25 | +8.8 | −2.3 | −8.0 | −8.6 | **0** |
| 1.60 | −30.0 | −43.5 | −47.1 | −41.4 | −16.3 |
| 2.00 | −57.8 | **−62.9** | −51.0 | −23.3 | +44.7 |
| 2.50 | −70.1 | −50.5 | −3.3 | +68.3 | +215.1 |

C'è una cresta, non un punto: meno peso all'Elo e scala più alta. La regressione libera
(`y ~ a·lgModel + b·ΔElo/173.72 + c·HFA/173.72`) dice perché: `a` 0.93, `b` 0.58, `c` 0.28,
contro 0.25 / 0.94 / 0.75 in uso. **Il modello merita molto più peso di un quarto, e l'HFA
dell'Elo molto meno.** Il `b14` aveva fissato 0.75 quando la lega nei backtest era congelata
a 1.50/1.20 (vedi *La lega che non arrivava mai*): il modello era rotto, e l'Elo vinceva
per forza. Il `b35` l'aveva riconfermato spazzando `w` a `S` fisso, cioè lungo la riga 1.25
della tabella, dove l'ottimo è davvero piatto.

**Non è la trappola della scala.** Alzare `S` a `w` fisso sovra-scala un termine già
calibrato (vedi *La scala dell'Elo*). Qui `w·S`, il peso della differenza di rating, scende
da 0.94 a 0.80; sale il peso del modello e scende quello dell'HFA. Una sola temperatura sul
prodotto in uso vale meno della metà (miglior T 1.20: −0.0026, e la Premier non la vuole
oltre 1.15). La pendenza del prodotto finito va da 1.193 a 1.057: la combinazione giusta di
due stime parzialmente indipendenti ha pesi che sommano a più di uno.

**Il candidato: `ELO_1X2_W = 0.40`, `ELO_SCALE = 2.00`.** Scelto dentro la griglia e non sul
bordo (l'ottimo fine scivola verso `w` 0.25, `S` 2.6: è la cresta, e il bordo non si
spedisce). Contro 0.75 / 1.25:

- logloss 1 contro 2 −0.0063 sull'insieme (`z = −3.53`), e negativa in **6 stagioni su 6**: Serie A
  −0.0093 / −0.0114 / −0.0022, Premier −0.0031 / −0.0104 / −0.0017;
- fuori campione sulla griglia grossa: scelto sulla Serie A e misurato sulla Premier −0.0042
  (`z = −2.43`), scelto sulla Premier e misurato sulla Serie A −0.0043 (`z = −2.51`);
- effetti collaterali: l'Over non si muove (l'inclinazione tiene il totale), il GG sì perché
  il ramo di ruolo si inclina con gli stessi `w` e `S`: −0.0001 in Serie A, +0.0017 in
  Premier (`z = 2.33`); l'inclinazione massima stimata resta 0.49 contro il cap di 0.60;
  `pX` non cambia (entro 0.09 punti) e `log(m1/m2)` è 1.007–1.012 volte `lgTarget`, quindi
  tutto l'1X2 si ricostruisce offline.

**La regola, scritta prima di vedere LaLiga, Bundesliga e Ligue 1.** Su ciascuna delle tre,
export `b41` in copia conforme, la logloss 1 contro 2 del candidato contro 0.75 / 1.25 deve
essere negativa; sull'insieme delle tre `z ≤ −2`; nessuna lega con `z > +1`. Se passa si
spedisce nel `b42`, e insieme vanno rifatti sulle probabilità ricostruite delle cinque leghe
`CONF_1X2_TABLE` (le probabilità diventano meno timide, e la tabella le raddrizzava), le
soglie del pick e gli scarti dell'1X2 nel tabellone. Vanno riscritte anche card e prompt che
dicono «quando Elo e modello distano 10+ punti il verdetto lo decide l'Elo». Se non passa,
resta 0.75 / 1.25 e questa sezione dice perché.

**Il test, lega per lega** (logloss 1 contro 2, candidato contro 0.75 / 1.25):

| lega | partite senza pari | differenza | `z` | per stagione | esito |
|---|---|---|---|---|---|
| LaLiga | 840 | −0.0042 | −1.66 | −0.0097 / −0.0072 / +0.0039 | passa |
| Bundesliga | 680 | −0.0078 | −2.59 | −0.0094 / −0.0095 / −0.0046 | passa |
| Ligue 1 | 698 | **+0.0004** | +0.12 | −0.0023 / +0.0034 / −0.0002 | **non negativa: non passa** |
| le tre insieme | 2218 | −0.0039 | −2.37 | 7 stagioni su 9 negative | la soglia d'insieme passerebbe |
| le cinque insieme | 3891 | −0.0049 | −4.07 | — | solo descrittivo |

**Esito: non passa, resta 0.75 / 1.25.** La regola chiedeva un miglioramento in ciascuna
delle tre leghe, e in Ligue 1 non c'è. Non è un peggioramento (`z = +0.12`), ma la regola era
scritta apposta per non spedire un effetto che non regge ovunque, e cambiarla adesso vorrebbe
dire decidere dopo aver visto i dati.

**Perché in Ligue 1 no.** Il guadagno del candidato segue la timidezza del prodotto finito
(pendenza 1 contro 2 con la coppia in uso): Serie A 1.258 e −0.0076, Bundesliga 1.150 e
−0.0078, LaLiga 1.163 e −0.0042, Premier 1.133 e −0.0051, **Ligue 1 1.045 e +0.0004**. Dove
le probabilità sono già calibrate non c'è niente da raddrizzare. È una spiegazione trovata
dopo, quindi non conta come prova.

**Cosa resta.** Se si vuole un secondo giro: la stessa coppia, provata su leghe che non si
sono mai viste (Eredivisie, Liga Portugal, Championship, Süper Lig…), con la regola scritta
prima. In alternativa una soluzione che non ha bisogno di tarare due pesi: una temperatura sul
prodotto stimata sulla lega stessa, con lo stesso archivio che dà `leagueBaseRates`. Tutte e
due costano backtest nuovi.

**Il «4 su 5».** Il candidato migliora in quattro leghe su cinque, ma due sono quelle su cui
è stato scelto: le prove sono tre, e fanno due vittorie e un pari. Con la regola delle
formazioni (N−1 su N) sarebbe passato; la regola scritta per lui chiedeva tutte e tre, e
cambiarla dopo aver visto l'esito è l'errore che ha prodotto quattro falsi positivi. Non dice
nemmeno che l'Elo vale di più: il suo peso scende da 0.75 a 0.40, sale la scala della sua
differenza di rating (`w·S` da 0.94 a 0.80) e scende il peso del suo vantaggio campo. Quanto
vale, se è vero, sulle cinque leghe: prese da 52.8 a 53.1% (il pick cambia nel 3–5% delle
partite), selezione da 62.1 / 68.6 / 72.6 / 78.2 a 62.6 / 69.1 / 72.6 / 79.0% giocando metà,
30, 20 e 10% del calendario. È un ritocco della calibrazione, non un salto.

**Il secondo giro, registrato prima del batch `b47`.** Prima si corregge l'ingresso delle
neopromosse (*Le neopromosse*): i pesi dipendono dall'Elo che pesano. Poi, sull'Elo corretto,
si rispazza (`w`, `S`) sulle cinque leghe note e si sceglie fuori lega, dentro la griglia e non
sul bordo. La coppia scelta si prova su Eredivisie, Liga Portugal e Championship (tre
stagioni, mai guardate) con la regola di formazioni e stanchezza: logloss 1 contro 2 migliore
in almeno due leghe su tre, `z ≤ −2` sull'insieme, nessuna lega con `z > +1`, prese del pick
non in calo. Se passa, entra con `CONF_1X2_TABLE`, soglie del pick e scarti dell'1X2 rifatti
sulle probabilità ricostruite. **Il test del `b41` resta non passato**: questo è un test nuovo
su dati nuovi, non una rilettura del primo.

**Fissato prima di aprire le tre leghe (batch `b47`).** Sulle cinque leghe note la griglia dà lo
stesso punto sia con l'Elo in uso sia con B + C: **`w` 0.40, `S` 2.00**, dentro la griglia.
Con l'Elo in uso fuori lega −0.00492 (`z = −4.07`, scelto 0.40 / 2.00 in cinque fold su cinque),
prese 52.79 → 53.06%; sopra B + C −0.00262 (`z = −2.29`), prese 52.72 → 53.15%. La coppia si
prova sopra l'Elo che esce dal secondo passo delle neopromosse (B + C se passa, altrimenti
quello in uso), contro 0.75 / 1.25 sullo stesso Elo. «Prese non in calo» vuol dire, anche qui,
differenza appaiata non sotto −2 errori standard.

**Esito del secondo giro (sopra B + C, che è passato): non passa.** Eredivisie −0.00272 (`z =
−1.00`), Liga Portugal −0.00467 (`z = −1.70`), Championship +0.00125 (`z = +0.52`); insieme
−0.00135, `z = −0.89` contro il −2 richiesto; prese +0.09. Il verso è lo stesso delle cinque
leghe, ma su leghe mai viste l'effetto è la metà e non si distingue dal rumore. **Resta 0.75 /
1.25.** Il motore corretto per intero (B + C con 0.40 / 2.00) contro quello del `b47`, solo
descrittivo: −0.00211, `z = −1.06`.

In Bundesliga, a `S` fisso, anche il vecchio sweep di `w` dice 0.50 meglio di 0.75 (`z =
−1.75`); in Ligue 1 è piatto (0.5945 contro 0.5943). Su LaLiga la griglia, guardata solo
dopo il test, ha la stessa cresta: il minimo sta vicino
al candidato (−0.0042 a 0.40 / 2.00, −0.0045 a 0.30 / 2.50, sulla stessa cresta), e la pendenza del prodotto
finito passa da 1.163 a 1.051.

### Le tabelle col `b48`

Il `b48` sposta l'Elo di tutte le squadre quando una neopromossa entra più in basso, e con lui
tutte le probabilità dell'1X2 (il pick cambia in 202 partite su 5230). `CONF_1X2_TABLE`, le soglie
del pick e le fasce del tabellone erano misurate sul motore di prima: si rifanno col batch
automatico delle cinque leghe, stesse stagioni e stesse partite dei file `b41`/`b47`. **5230
partite su 5230 in copia conforme**, l'Elo rifatto dall'archivio identico su ogni file, 13 file in
71 minuti (più Premier e Serie A 2025/26 già fatti), nessuna chiamata fallita.

**Il `b48` sul motore vero**, contro il `b47` sulle stesse partite:

| lega | logloss 1 contro 2 | logloss 1X2 | prese | pendenza 1 contro 2 |
|---|---|---|---|---|
| Serie A | −0.00363 | −0.00218 | 52.91 → 52.73 | 1.249 → 1.151 |
| Premier | −0.00653 | −0.00394 | 52.78 → 52.69 | 1.120 → 1.012 |
| LaLiga | −0.00252 | −0.00182 | 54.23 → 53.17 | 1.150 → 1.064 |
| Bundesliga | −0.00558 | −0.00389 | 51.75 → 52.52 | 1.150 → 1.086 |
| Ligue 1 | +0.00026 | +0.00050 | 51.91 → 52.35 | 1.038 → 0.948 |
| insieme | −0.00367 (`z = −2.56`) | −0.00231 (`z = −2.08`) | 52.79 → 52.72 (±0.45) | 1.143 → 1.053 |

È quello che la ricostruzione dall'archivio aveva previsto (−0.00375, `z = −2.64`, Ligue 1 la sola
contraria): le misure del test erano quelle del motore.

**`CONF_1X2_TABLE`: resta.** Per fascia sulle cinque leghe (pick, p media, tabella, hit, ±2se):
< 40 756 / 37.8 / 37.0 / 36.4 / 3.5; 40–45 928 / 42.4 / 45.1 / 41.8 / 3.2; 45–50 808 / 47.4 /
51.9 / 50.2 / 3.5; 50–55 755 / 52.4 / 54.8 / 50.2 / 3.6; 55–60 604 / 57.3 / 57.6 / 58.4 / 4.0;
60–65 525 / 62.4 / 66.5 / 63.0 / 4.2; 65–70 374 / 67.3 / 71.0 / 68.2 / 4.8; ≥ 70 480 / 75.8 /
78.0 / 77.1 / 3.8. χ² 16.2 su 8 (`b47` sulle stesse partite 11.6); per lega 7.9 / 18.1 / 8.4 /
5.0 / 9.6, con la Premier fuori nella fascia 65–70 (58.3 contro 71.1). Le probabilità del `b48`
sono quasi calibrate da sole, e la tabella, che le alzava fra 40 e 55, ora le alza un po' troppo.
Ma fuori lega (tabella stimata su quattro leghe, Brier della confidence sulla quinta) nessuna
alternativa la batte: le probabilità nude −0.00043 (`z = −1.01`), una tabella rifatta +0.00007
(`z = +0.18`). Gli esiti non scelti sotto 37.6: hit/p 0.996 su 10.452 probabilità (`b47` 0.968),
contro lo 0.960 della tabella: un 11% mostra 10.6, trascurabile.

**Le soglie del pick: riscritte nella card.** Sopra ogni soglia c'è più calendario e un paio di
punti in meno di resa (tabella in *Stato attuale*). La card mostrava i numeri della Serie A del
`b41` (≥65 → 73.7%, 1 partita su 10); dal `b49` mostra le cinque leghe col `b48` (≥65 → 73.2%, 1
su 6.1). La selezione a pari quota del calendario (ordinando dentro ogni file di stagione) non
cambia fino al 20%: 62.0 / 69.3 / 71.8% contro 62.0 / 68.8 / 72.4% al 50 / 30 / 20% (bootstrap
appaiato 0.0 ±0.9, +0.5 ±1.3, −0.7 ±1.8). Al 10% sì: 76.2 contro 79.1% (−2.9 ±2.4). Le 72 partite
che entrano in quel 10% col `b48` sono per 69 contro una neopromossa, previste al 70.7% e vinte
al 55.1%; le 72 che escono sono per 70 senza neopromosse, previste al 67.1% dal `b47` e vinte al
75.7%. Su tutte le partite col pick contro una neopromossa il `b48` è calibrato per fascia (sotto
55: 46.5 previsto, 44.7 reale; 55–65: 59.9 e 61.0; ≥70: 76.6 e 77.7) tranne 65–70 (67.2 e 58.0,
119 partite, ±9.0), dove il `b47` era sotto in tre fasce su quattro. È un'osservazione trovata
dopo, su quattro quote guardate insieme: si rifà sulle tre leghe nuove prima di toccare niente
(vedi *Da fare*).

**`EDGE_BANDS`: le soglie restano, l'etichetta è da rifare per mercato.** Sulle cinque leghe,
guadagno sopra il giocarlo alla cieca (±2se, proposte):

| fascia | tutti | 1X2 | gol | numeri | `b47`, tutti |
|---|---|---|---|---|---|
| MARGINALE 5–10 | +6.1 ±1.1 (7765) | +8.0 ±1.9 (2680) | +3.5 ±1.7 (3457) | +8.2 ±2.4 (1628) | +6.1 |
| GIOCABILE 10–20 | +12.2 ±1.2 (6512) | +15.5 ±1.6 (3573) | +7.2 ±2.3 (1881) | +10.2 ±2.9 (1058) | +13.4 |
| FORTE ≥ 20 | +25.8 ±1.6 (3116) | +27.5 ±1.6 (2891) | +1.0 ±10.4 (92) | +7.2 ±8.0 (133) | +26.8 |

Monotone in tutte e cinque le leghe (FORTE / GIOCABILE / MARGINALE: Serie A +25.7 / +14.0 / +5.8,
Premier +25.5 / +9.5 / +6.1, LaLiga +25.4 / +12.3 / +7.3, Bundesliga +28.1 / +13.2 / +6.4, Ligue 1
+24.7 / +12.4 / +4.4). La proposta migliore di ogni partita rende +16.8 (±1.3; Serie A +18.8,
Premier +16.2, LaLiga +16.8, Bundesliga +16.9, Ligue 1 +15.0), in cima `1` 26%, `X2` 21%, gialli
16%, `2` 14%, Under 13%, `1X` 7%; almeno una FORTE o GIOCABILE nell'80% delle partite. I numeri
che l'etichetta mostrava (+24.6 / +14.8 / +6.3, Serie A `b38`) nel `b49` sono rimasti: rimpiazzarli
con la media delle cinque leghe (+25.8 / +12.2 / +6.1) avrebbe avvicinato i mercati gol e
allontanato l'1X2, e la media non è giusta per nessuno dei due. Dal `b50` l'etichetta è per
famiglia (vedi *Il tabellone per famiglia di mercato: la regola*).

### Il tabellone per famiglia di mercato: la regola

**Perché.** Col `b48` sulle cinque leghe, a parità di scarto il guadagno dipende dal mercato
(tabella in *Le tabelle col `b48`*): l'1X2 rende quanto lo scarto promette, i mercati gol la metà
o meno, quelli sui numeri in mezzo. Lo scarto dei gol è gonfiato perché le loro probabilità
discriminano poco (AUC 0.55), e quello dell'Under anche perché il livello dei gol è basso (l'Over
previsto sta sotto il reale). Il tabellone ordina e classifica per scarto grezzo: mette in cima
proposte che rendono meno di altre più in basso, e le etichetta con un guadagno che non hanno.

**Il candidato.** Il **guadagno atteso** di ogni proposta, `g = α + β·scarto` in punti, al posto
dello scarto: per ordinare, per le fasce (FORTE ≥ 20, GIOCABILE ≥ 10, MARGINALE ≥ 5, le stesse
soglie, ora sul guadagno atteso) e per l'etichetta, che dice il guadagno atteso di quella
proposta. `α` e `β` si stimano a minimi quadrati di `reale − base di lega` (in punti) su `scarto`,
dentro ogni gruppo. Due forme, e nient'altro:

- **F**, per famiglia: 1X2 (`1`, `X`, `2`, `1X`, `X2`, `12`), gol (Over 2.5, Under 2.5, Goal,
  NoGoal), numeri (corner, tiri in porta, gialli). Sei parametri.
- **M**, per mercato: una coppia (`α`, `β`) per ognuno dei tredici mercati. Ventisei parametri.

**Il metro.** Il guadagno della proposta in cima a ogni partita: reale meno la frequenza di quel
mercato nella stagione del file (il metro di *Il tabellone ordinava per la colonna sbagliata*;
col `b48` oggi +16.8 sulle cinque leghe). La differenza col tabellone di oggi si misura appaiata,
partita per partita. Descrittivi: guadagno delle proposte FORTE e GIOCABILE, quante partite ne
hanno almeno una, guadagno per fascia e famiglia.

**Primo passo, sulle cinque leghe (`b48`), fuori lega.** Parametri stimati su quattro leghe,
misurati sulla quinta. Fra F e M si sceglie quella col guadagno d'insieme più alto, ma M solo se
batte F di almeno un errore standard: a pari merito vince la forma con meno parametri. Il
candidato scelto va al secondo passo se il guadagno della prima proposta migliora rispetto
all'ordine per scarto in almeno quattro leghe su cinque e sull'insieme con `z ≥ +2`. L'idea viene
da queste leghe, quindi questo passo da solo non basta.

**Secondo passo, sulle tre leghe nuove.** Parametri stimati su tutte e cinque le leghe, e scritti
qui **prima** di aprire le tre leghe. Eredivisie, Liga Portugal e Championship 2023/24–2025/26:
dei loro file sono stati guardati copia conforme, Elo e formazioni, mai il tabellone. I file sono
del `b47`, cioè con le probabilità dell'1X2 di prima dell'ingresso delle neopromosse: il batch
`b48` di quelle leghe (vedi *Da fare*, la coda alta della selezione) sarà una seconda conferma.
Passa se il guadagno della prima proposta migliora in almeno due leghe su tre, sull'insieme con
`z ≥ +2`, e nessuna lega peggiora con `z < −1`. Se passa, entra nel motore (una tabella
`EDGE_GAIN` con `α` e `β`), e il CSV esporta il guadagno atteso di ogni proposta.

**Se non passa.** L'ordine resta per scarto. L'etichetta dice comunque, per ogni fascia, il
guadagno misurato **nella famiglia del mercato** (è una misura, non una scelta): un Over 2.5
FORTE mostra quello che rende davvero.

**Esito del primo passo: non passa.** Guadagno della prima proposta sulle cinque leghe `b48`,
fuori lega, contro l'ordine per scarto (oggi +16.8):

| lega | partite | oggi | F | differenza | `z` | prima proposta cambiata |
|---|---|---|---|---|---|---|
| Serie A | 1134 | +18.8 | +19.8 | +1.02 ±0.61 | +1.68 | 103 |
| Premier | 1135 | +16.2 | +16.7 | +0.52 ±0.73 | +0.71 | 180 |
| LaLiga | 1134 | +16.8 | +15.9 | −0.96 ±0.50 | −1.93 | 85 |
| Bundesliga | 912 | +16.9 | +17.4 | +0.46 ±0.76 | +0.60 | 137 |
| Ligue 1 | 915 | +15.0 | +14.5 | −0.47 ±0.65 | −0.73 | 86 |
| insieme | 5230 | +16.8 | +16.9 | +0.12 ±0.29 | +0.42 | 591 |

M fa lo stesso (+0.11 ±0.33, `z = +0.33`, tre leghe su cinque; M contro F −0.01 ±0.26), quindi
vince F per semplicità, e F non arriva né a quattro leghe su cinque né a `z ≥ +2`. Il secondo
passo non si fa: **i tabelloni delle tre leghe nuove restano non guardati**, buoni per un test
futuro. Parametri su tutte e cinque, per chi ci torna: F 1X2 `α` 0.0 `β` 1.041, gol 0.0 / 0.525,
numeri −0.74 / 1.062; in M l'Under ha `α` −3.0 e l'Over +3.0 (il livello basso dei gol), il
Goal +2.4 e il NoGoal −2.4.

**Perché non serve riordinare.** La prima proposta è quasi sempre dell'1X2 in tutti e due gli
ordini (`1`, `X2`, `2`, `1X` fanno il 68% oggi e il 77% col candidato). Dove il candidato toglie
dalla cima un mercato gol (Under in cima dal 13% al 4% delle partite), mette al suo posto un 1X2
con lo scarto più basso, che rende più o meno lo stesso. E la retta per famiglia non basta per i
numeri: le proposte che F manda in FORTE rendono +9.1 contro +23 attesi, perché lo scarto dei
gialli e dei corner dipende dal riferimento di lega sbagliato (vedi *Da fare*), non dalla
partita.

**Cosa è entrato nel motore (`b50`).** Solo l'etichetta: `EDGE_BANDS` porta per ogni fascia il
guadagno, ±2se e le proposte di ciascuna famiglia (misurati sulle cinque leghe `b48`, tabella in
*Le tabelle col `b48`*), e ogni riga del tabellone e del mega-prompt dice quello della sua: un
Goal MARGINALE «rende +3.5 punti (±1.7) sopra il giocarlo sempre (3457 proposte dei mercati gol)»,
un tiri in porta FORTE «+7.2 (±8.0), 133 proposte dei mercati sui numeri». La legenda della card
dice le cifre dell'1X2 e che gli altri mercati rendono molto meno. Ordine, fasce e verdetti sono
quelli di prima: il CSV non cambia.

**A 390px il tabellone usciva di lato.** L'intestazione «Scarto · quanto rende» non andava a capo
e allargava la tabella a 393 px dentro un riquadro di 340: la pagina restava a 0 px di
scorrimento, quindi il banco non lo vedeva. Dal `b50` l'intestazione va a capo, e il banco misura
anche le tabelle compatte dentro il loro riquadro (col vecchio tabellone fallisce: `card-verdetti`
53 px).

### Le tre leghe nuove col `b48`: la regola

Scritta prima del batch del motore `b51` (probabilità identiche al `b48`) su Eredivisie, Liga
Portugal e Championship 2023/24–2025/26, confrontato con i file `b47` delle stesse partite. Di
queste leghe sono stati guardati copia conforme, Elo, formazioni e l'Elo corretto ricostruito
fuori dal motore; mai la selezione del pick, le soglie, i mercati né il tabellone.

**1. La coda alta (decide la voce di *Da fare*).** Ordinando dentro ogni file di stagione per
probabilità del pick, la resa del 10% più alto del calendario, `b48` meno `b47` sulle stesse
partite, con l'errore dal bootstrap sulle partite (il metodo delle cinque leghe).
- **Confermata** se la differenza è sotto −2 errori standard **e** più di metà delle partite
  che entrano nel 10% col `b48` sono contro una neopromossa (squadra assente dalla stagione
  prima nell'archivio, entrata dal basso o, in Championship, dall'alto). Allora si cerca una
  correzione dell'ingresso, da provare su leghe mai viste.
- **Smentita** se la differenza è ≥ 0: la voce si chiude, il `b48` resta.
- **Non decisa** in mezzo: la voce si chiude lo stesso, scrivendo che il test aveva poca potenza
  (circa 3.500 partite: su un effetto come quello visto, ±3 punti di rumore) e riportando la
  stima delle otto leghe insieme, solo descrittiva.
- Descrittivo: la calibrazione del pick contro una neopromossa per fascia (< 55, 55–65, 65–70,
  ≥ 70), `b47` e `b48`.

**2. I numeri della card fuori dai cinque campionati.** Sulle tre leghe insieme:
- le soglie di `PICK_RESA` **reggono** se la resa a ≥ 50 / 55 / 60 / 65 / 70 sta ciascuna
  entro 2 errori standard dal numero della card; altrimenti la card deve dire che valgono per
  i cinque campionati;
- `CONF_1X2_TABLE` **regge** se il χ² sulle 8 fasce del pick sta sotto 15.5 (il 95° percentile
  a 8 gradi di libertà).

**3. Il `b48` sul motore vero**, solo descrittivo (il test è già passato sulla ricostruzione):
logloss 1 contro 2 e 1X2, prese, pendenza di calibrazione, contro il `b47`.

**4. I mercati, chiesti dall'utente**, solo descrittivi, per lega: AUC di `1`, `2`, `X`, Over
2.5 e Goal; Over 2.5 e Goal previsti contro reali; corner, tiri in porta e gialli previsti
contro reali e AUC. Dalle righe delle probabilità, **non** dalla sezione `TABELLONE`, che resta
non guardata per un test futuro.

**Esito (`b52`).** Batch automatico del `b51`, 9 file, 3495 partite su 3495 in copia conforme,
l'Elo rifatto dall'archivio identico su ogni file, nessuna chiamata fallita; stesse partite dei
file `b47`.

*1. La coda alta: non decisa.* Il 10% più alto prende il 78.2% col `b48` e il 78.4% col `b47`:
−0.3 punti, errore dal bootstrap 0.98, `z = −0.29`. Non è sotto −2se (serviva −2.0), non è ≥ 0.
Il test aveva meno rumore di quanto scritto (±2.0 a 2se invece di ±3), e l'effetto delle cinque
leghe (−2.9) sta a 1.7σ da quello visto qui: non si ripete, ma non si esclude. Entrano nel 10%
solo 25 partite (17 contro una neopromossa, il 68%), previste al 74.2% e vinte al 76.0%; ne
escono 25, previste al 71.9% dal `b47` e vinte all'80.0%. Le otto leghe insieme, solo
descrittivo: −1.8 (errore 0.91, `z = −2.03`), 97 partite entrate, 86 contro una neopromossa,
previste al 71.6% e vinte al 60.8%. La voce si chiude, l'ingresso resta quello del `b48`.
Calibrazione del pick contro una neopromossa (previste / vinte) sulle tre leghe: `b47` sotto il
55% 44.0 / 43.8, 55–65 59.6 / 59.6, 65–70 66.9 / 72.7, ≥ 70 75.8 / 82.6; `b48` 44.2 / 41.4, 59.5 /
60.8, 67.3 / 59.4 (32 partite, ±17), 77.5 / 79.2. Sulle otto l'unica fascia storta del `b48` resta
65–70 (151 partite, previste 67.2, vinte 58.3 ±8.0), fra due fasce calibrate: da tenere d'occhio,
non da correggere.

*2. I numeri della card: le soglie non reggono, la confidence nemmeno.*

| soglia | tre leghe nuove | ±2se | quota del calendario | card (cinque leghe) | esito |
|---|---|---|---|---|---|
| ≥50% | 62.8% | 2.4 | 45% | 61.7% | regge |
| ≥55% | 69.0% | 2.8 | 32% | 66.0% | fuori |
| ≥60% | 73.6% | 3.1 | 22% | 69.3% | fuori |
| ≥65% | 77.6% | 3.5 | 16% | 73.2% | fuori |
| ≥70% | 82.6% | 3.9 | 11% | 77.1% | fuori |

Per lega (≥50 / 55 / 60 / 65 / 70, e quota del calendario): Championship 57.1 / 64.8 / 73.5 / 75.8
/ 82.8% su 31 / 17 / 9 / 4 / 2%, Eredivisie 63.1 / 68.7 / 70.5 / 74.3 / 81.0% su 61 / 47 / 36 / 26
/ 18%, Liga Portugal 68.4 / 72.4 / 76.9 / 81.4 / 84.0% su 54 / 43 / 34 / 27 / 21%. Pick su tutte
46.3 / 53.7 / 55.0%, «sempre in casa» 43.8 / 44.5 / 42.6%. Come dice la regola, dal `b52` la card
e il prompt dicono che le soglie valgono per i cinque campionati (`PICK_RESA.leghe`) e riportano
quelle di queste tre (`PICK_RESA.fuori`: pick su tutte e resa a ≥ 55, la soglia con abbastanza
partite in ogni lega; la Championship ha 29 partite sopra il 70%).

`CONF_1X2_TABLE`: χ² 32.2 su 8 (soglia 15.5), **non regge**; per lega (Championship, Eredivisie,
Liga Portugal) 15.2 / 20.0 / 12.5. Per
fascia (pick, tabella, vinte, ±2se): < 40 619 / 37.1 / 34.7 / 3.8; 40–45 712 / 45.1 / 42.0 / 3.7;
45–50 592 / 51.9 / 44.8 / 4.1; 50–55 459 / 54.7 / 47.7 / 4.7; 55–60 329 / 57.8 / 58.1 / 5.4; 60–65
230 / 66.5 / 63.9 / 6.3; 65–70 174 / 71.1 / 66.7 / 7.1; ≥ 70 380 / 78.2 / 82.6 / 3.9. Lo sbaglio
grosso è fra il 45 e il 55%, uguale in tutte e tre le leghe (45–50: vinte 45.2 / 45.4 / 42.9
contro 51.9 mostrati), dove la tabella alza probabilità che già stanno sopra il vero. Descrittivo,
non era nella regola: la probabilità nuda ha un Brier più basso della tabella (+0.00137 per la
tabella, `z = +2.68`). La card della confidence lo dice dal `b52`; il candidato è in «Il passo
dopo».

*3. Il `b48` sul motore vero*, contro il `b47` sulle stesse partite:

| lega | logloss 1 contro 2 | ricostruzione (`b47`) | logloss 1X2 | prese | pendenza 1 contro 2 |
|---|---|---|---|---|---|
| Championship | −0.00029 (`z = −0.57`) | −0.00031 | −0.00011 | 46.29 → 46.29 | 0.900 → 0.892 |
| Eredivisie | +0.00044 (`z = +0.12`) | +0.00037 | +0.00051 | 53.95 → 53.74 | 1.144 → 1.035 |
| Liga Portugal | −0.00253 (`z = −0.78`) | −0.00271 | −0.00247 | 55.09 → 54.98 | 1.200 → 1.125 |
| insieme | −0.00068 (`z = −0.51`) | −0.00076 | −0.00056 | 50.62 → 50.53 (±0.53) | 1.082 → 1.020 |

Il motore vero fa quello che la ricostruzione dall'archivio aveva previsto. In Championship la
pendenza sta sotto 1 già col `b47`: lì le probabilità sono troppo aperte, non timide.

*4. I mercati* (righe delle probabilità; tra parentesi le cinque leghe, `b41`):

| | Championship | Eredivisie | Liga Portugal |
|---|---|---|---|
| AUC `1` / `2` / `X` (0.685–0.736 / 0.696–0.752 / 0.544–0.584) | 0.628 / 0.621 / 0.537 | 0.744 / 0.751 / 0.570 | 0.757 / 0.775 / 0.624 |
| AUC Over 2.5 / GG (0.541–0.598 / 0.483–0.557) | 0.574 / 0.559 | 0.560 / 0.533 | 0.599 / 0.538 |
| Over 2.5 previsto / reale (da −1.0 a −7.1) | 44.7 / 48.9 | 57.3 / 60.5 | 46.9 / 52.7 |
| Goal previsto / reale | 48.0 / 52.8 | 54.8 / 58.5 | 44.9 / 50.2 |
| gol a partita | 2.57 | 3.14 | 2.71 |
| corner Over 9.5: previsto / reale, AUC | 50.7 / 55.6, 0.547 | 61.5 / 56.7, 0.527 | 49.8 / 48.1, 0.553 |
| tiri in porta Over 8.5 | 40.7 / 40.6, 0.554 | 64.0 / 64.1, 0.550 | 47.1 / 45.1, 0.612 |
| gialli Over 3.5 | 54.8 / 54.1, 0.535 | 44.2 / 36.0, 0.546 | 65.4 / 69.6, 0.574 |

In Eredivisie e Liga Portugal, con poche squadre che dominano, l'1X2 discrimina più che nelle
cinque leghe; in Championship molto meno. I due muri dei gol ci sono tutti e due:
l'ordinamento è lo stesso (AUC 0.53–0.60) e il livello manca anche qui (Over sotto il vero di 3–6
punti). Il riferimento dei mercati sui numeri sbaglia da lega a lega come nelle cinque: i gialli
in Eredivisie stanno 8 punti sopra il vero, in Liga Portugal 4 sotto.

**Il passo dopo: la confidence nuda, registrato prima di aprire le quattro leghe.** Candidato
unico: la confidence dell'1X2 (del pick e degli esiti non scelti) uguale alla probabilità del
motore, al posto di `CONF_1X2_TABLE`. Si prova su 2. Bundesliga, First Division A (Belgio),
Premiership (Scozia) e Super League (Svizzera) 2023/24–2025/26, batch del motore in uso, leghe mai
aperte. Metro: Brier della confidence del pick, tabella contro probabilità nuda, appaiato partita
per partita. **Passa** se la nuda ha il Brier più basso in almeno tre leghe su quattro e
sull'insieme con `z ≤ −2`. Se passa, la confidence dell'1X2 diventa la probabilità
(`CONF_1X2_MODE = 'nuda'`, la tabella resta come manopola) e card e prompt lo dicono; se non
passa, la tabella resta e la card continua a dire che vale per i cinque campionati. Solo
descrittivi: le soglie di `PICK_RESA` e i mercati sulle quattro leghe.

**Esito del passo dopo (`b53`): passa.** Batch automatico del `b52`, 12 file, 3202 partite su 3202
in copia conforme, Elo rifatto dall'archivio identico su ogni file, nessuna chiamata fallita.
Alla prima giornata il motore salta le partite delle squadre senza storico nella lega (neopromosse
e retrocesse dalla serie sopra), come lo Scanner. Prova di coincidenza: la tabella applicata alla
probabilità del CSV, arrotondata, è la `Confidence Globale` entro 1 su 3202 partite su 3202.

| lega | partite | Brier tabella | Brier nuda | nuda meno tabella | `z` |
|---|---|---|---|---|---|
| 2. Bundesliga | 908 | 0.24253 | 0.24108 | −0.00145 | −1.44 |
| First Division A | 931 | 0.23878 | 0.23640 | −0.00238 | −2.33 |
| Premiership (Scozia) | 683 | 0.22525 | 0.22407 | −0.00118 | −1.03 |
| Super League (Svizzera) | 680 | 0.24445 | 0.24046 | −0.00399 | −3.41 |
| insieme | 3202 | | | −0.00220 | **−4.09** |

Quattro leghe su quattro e `z ≤ −2`: dal `b53` `CONF_1X2_MODE = 'nuda'`. La tabella sbaglia qui
come sulle tre leghe nuove: χ² 40.4 su 8, fra il 45 e il 55% mostra 51.9 / 54.8 e i pick escono
il 44.5 / 46.1%. Anche la probabilità nuda lì sta sopra il vero (47.4 / 52.4), ma di meno.

Descrittivi. Le soglie di `PICK_RESA` sulle quattro insieme reggono tutte (≥50 / 55 / 60 / 65 / 70:
59.4 / 66.2 / 69.9 / 73.6 / 78.7% su 44 / 29 / 19 / 12 / 7% del calendario; pick su tutte 48.8%,
«sempre in casa» 44.3%). Per lega, sopra il 55%: 2. Bundesliga 62.8% sul 16% (su tutte 45.4%),
First Division A 65.5% sul 35% (50.2%), Premiership 68.9% sul 41% (53.3%), Super League 66.1% sul
26% (47.1%): entrano in `PICK_RESA.fuori` come le tre leghe del `b52`.

| | 2. Bundesliga | First Division A | Premiership | Super League |
|---|---|---|---|---|
| AUC `1` / `2` / `X` | 0.619 / 0.602 / 0.518 | 0.698 / 0.687 / 0.557 | 0.732 / 0.710 / 0.598 | 0.624 / 0.633 / 0.536 |
| AUC Over 2.5 / GG | 0.509 / 0.525 | 0.562 / 0.542 | 0.521 / 0.561 | 0.573 / 0.535 |
| Over 2.5 previsto / reale | 54.9 / 59.1 | 53.6 / 52.1 | 49.5 / 55.6 | 53.9 / 59.0 |
| Goal previsto / reale | 56.8 / 59.3 | 53.8 / 54.5 | 48.0 / 51.8 | 55.7 / 61.8 |
| gol a partita | 3.01 | 2.75 | 2.83 | 3.03 |
| corner Over 9.5: previsto / reale, AUC | 60.6 / 57.4, 0.496 | 55.0 / 53.2, 0.484 | 57.8 / 62.8, 0.568 | 59.8 / 55.9, 0.524 |
| tiri in porta Over 8.5 | 58.3 / 55.0, 0.531 | 54.6 / 54.9, 0.563 | 50.0 / 46.4, 0.580 | 59.5 / 60.7, 0.535 |
| gialli Over 3.5 | 65.1 / 65.9, 0.570 | 54.3 / 52.1, 0.546 | 53.4 / 52.0, 0.571 | 62.9 / 63.8, 0.568 |

Le leghe equilibrate (2. Bundesliga, Super League) hanno l'1X2 che distingue poco, come la
Championship. L'Over resta sotto il vero in tre leghe su quattro (−4.2 / −6.1 / −5.1; il Belgio
+1.5), e in 2. Bundesliga non distingue niente (AUC 0.509). I corner non si prevedono in due leghe
su quattro (AUC sotto 0.5 in 2. Bundesliga e Belgio).

### Le quote dei bookmaker: la regola

Scritta prima di scaricare le quote e di confrontarle con qualunque risultato (dal file di Serie
A 2024/25 è stata letta solo l'intestazione).

**Perché.** Sulle dodici leghe il motore è calibrato e combinare tutto quello che calcola non
indovina di più (vedi *Cosa è già stato provato*, lo stacking): serve informazione nuova. Le quote
sono la candidata più forte, e sono pubbliche prima della partita. Lo Scanner non le ha: se
servono, l'utente le scrive a mano prima dell'analisi.

**I dati.** football-data.co.uk, 2023/24–2025/26: `mmz4281/{2324,2425,2526}/{I1,E0,SP1,D1,F1,E1,
N1,P1,B1,D2,SC0}.csv` e `new/SWZ.csv`. Ogni riga si aggancia a una partita dei CSV del Comparatore
(le 11.927 delle dodici leghe, probabilità del `b48`) per data, entro un giorno, e nomi delle
squadre; la prova di coincidenza è il punteggio, che deve essere uguale su almeno il 99% delle
partite agganciate, e si dice quante non si agganciano. Probabilità del mercato: la media delle
quote di chiusura (`AvgCH/AvgCD/AvgCA`; se manca, Pinnacle di chiusura `PSC*`, poi Bet365 di
chiusura `B365C*`), tolto il margine in proporzione (`1/quota` normalizzato). La chiusura è la
sola presente in tutte e dodici le leghe (la Svizzera ha solo quella) ed è quella che si vede a
ridosso del calcio d'inizio. Le quote di qualche giorno prima (`Avg*`) sono solo descrittive.

**Il test.** La combinazione del modello e del mercato: una logistica multinomiale su quattro
variabili, `log(p1/pX)` e `log(p2/pX)` del motore e del mercato, stimata su undici leghe e misurata
sulla dodicesima, contro il motore da solo sulle stesse partite. **Passa** se le prese del pick
migliorano con `z ≥ +2` sull'insieme (differenza appaiata partita per partita) e la logloss 1X2
migliora in almeno otto leghe su dodici. Se passa, lo Scanner avrà un campo per le quote (facoltativo:
senza quote il motore resta quello di oggi), e combinazione, soglie del pick e confidence si
rifanno sulle probabilità combinate. Se non passa, niente campo, e questa sezione dice perché.
Stimare su undici leghe e misurare sulla dodicesima basta: l'idea non viene da queste leghe, e la
combinazione ha nove parametri stimati su diecimila partite.

**Descrittivi**, detti comunque: le prese del pick del mercato da solo; la combinazione contro il
mercato da solo (se il modello aggiunge qualcosa alle quote); la selezione al 10 / 20 / 30 / 50%
del calendario per modello, mercato e combinazione; le quote di qualche giorno prima al posto
della chiusura.

**Esito (`b54`): passa, con margine largo.** `python3 strumenti/quote-bookmaker.py batch48 batch4`
rifà tutto in pochi secondi (scarica le quote se mancano). Delle 11.927 partite se ne agganciano
11.902 (25 non trovate), col punteggio uguale sul 100%; quote di chiusura `AvgC` su tutte e 11.902.

| | prese | differenza | `z` | logloss 1X2 | `z` | leghe meglio |
|---|---|---|---|---|---|---|
| motore | 51.04% | | | 0.99377 | | |
| **combinazione contro motore** (il test) | **52.99%** | **+1.95 ±0.56** | **+7.00** | −0.01772 | −10.14 | **12 su 12** |
| mercato da solo contro motore | 52.91% | +1.87 | +7.35 | −0.01660 | −12.21 | 12 su 12 |
| combinazione contro mercato | | +0.08 | +0.67 | −0.00113 | −1.93 | 7 su 12 |
| combinazione contro mercato ricalibrato | | +0.16 | +1.45 | −0.00009 | −0.33 | 8 su 12 |

Per lega, prese motore / mercato / combinazione: Serie A 52.8 / 54.5 / 54.7, Premier 52.8 / 54.9 /
55.0, LaLiga 53.2 / 55.3 / 54.7, Bundesliga 52.4 / 55.4 / 55.3, Ligue 1 52.3 / 53.3 / 53.6,
Championship 46.3 / 48.0 / 48.3, Eredivisie 53.6 / 55.6 / 55.9, Liga Portugal 55.1 / 57.3 / 57.6,
2. Bundesliga 45.4 / 48.1 / 48.2, First Division A 50.2 / 51.1 / 51.1, Premiership 53.3 / 53.6 /
53.4, Super League 47.1 / 49.7 / 50.0. Con le quote di qualche giorno prima (`Avg`, 11.222 partite,
la Svizzera non le ha): mercato +1.39, combinazione +1.57 (+1.44 coi coefficienti della chiusura).

**Il merito è del mercato, e il motore dato il mercato pesa meno di zero.** La combinazione vale
quanto il mercato ricalibrato da solo (logloss −0.00009, `z = −0.33`). Su 1 contro 2, dato il
mercato, il peso del motore è **−0.19 ±0.08** e quello del mercato 1.34 ±0.08, e il motore è
negativo in **12 leghe su 12**: dove il motore si discosta dal mercato, il risultato va ancora un
po' più dalla parte del mercato. Il mercato si allarga (1.34) perché togliere il margine in
proporzione sottostima i favoriti. Nelle 1.321 partite (11%) in cui motore e mercato indicano
esiti diversi il motore prende il 26.3%, il mercato il 43.1%, la combinazione il 42.6%; la
combinazione lì è calibrata (dice 41.0%, esce il 42.6%), come nelle altre (54.1 e 54.3%).

**Selezione** (prese nel 10 / 20 / 30 / 50% più sicuro, ordinando dentro ogni file di stagione):
motore 75.7 / 70.6 / 67.2 / 60.7%, mercato 79.0 / 73.2 / 69.0 / 63.4%, combinazione 78.1 / 73.2 /
69.2 / 63.2%. **Soglie con le quote** (fuori lega), con ±2se e quota del calendario: ≥70 78.6% ±2.0
su 14%, ≥65 74.7% ±1.8 su 20%, ≥60 71.1% ±1.6 su 27%, ≥55 67.5% ±1.4 su 37%, ≥50 64.0% ±1.3 su 49%;
su tutte 53.0% (probabilità media del pick 52.7%), «sempre in casa» 43.6%. **Valgono uguali dentro e
fuori dai cinque campionati** (≥55: 67.9 e 67.1%; ≥70: 78.7 e 78.4%), a differenza di quelle del
motore da solo. Per fascia la combinazione è calibrata: < 40 37.4 → 39.5, 40–45 42.4 → 43.2,
45–50 47.4 → 46.1, 50–55 52.4 → 52.6, 55–60 57.4 → 57.8, 60–65 62.4 → 61.5, 65–70 67.4 → 66.0,
≥ 70 78.1 → 78.6: la confidence con le quote è la probabilità combinata, senza tabella.

**Non batte il bookmaker.** Il margine medio sulle quote di chiusura è 5.7% (4.1–7.9%). Giocando
sempre il pick alla quota media di chiusura: motore −6.0% della posta, mercato −3.2%, combinazione
−2.9%. Giocando dove il motore dà a un esito più del mercato: 3+ punti 7.504 giocate, escono il
32.6% contro il 34.2% del mercato, −11.6%; 5+ punti −15.8%; 8+ punti −13.0%; 12+ punti −16.0%.

**Nel motore (`b54`).** Card «Con le quote del mercato» sotto l'Ensemble: tre campi (1, X, 2; la
virgola vale come punto), la tabella motore / mercato senza margine / con le quote, il pick con la
confidence e la soglia (`QUOTE_RESA`), l'avviso quando motore e mercato indicano esiti diversi, il
margine. Nel mega-prompt un blocco dopo il pick (vedi *Il mega-prompt*). La combinazione è
`QUOTE_COMB` (`W`, `b` sulle quattro variabili grezze, softmax; lo script li stampa e il JS li
riproduce al bit, scarto 6e-17). Senza quote non cambia niente: probabilità, tabellone, confidence
dell'1X2 e CSV restano quelli del motore, e il Comparatore non ha i campi. `aggiornaQuote` gira a
fine analisi e a ogni carattere scritto nei campi; «Cambia partita» li svuota.

### Le quote automatiche

**Perché.** Col `b54` le quote andavano scritte a mano. PitchAPI non le dà. football-data.co.uk sì,
per 30 delle 42 leghe di `leghe.json` (dal `b73` 34 delle 77): nei file di stagione (`mmz4281/{2627}/{I1}.csv`, e per le
leghe a calendario diverso `new/{SWZ}.csv` con tutte le stagioni) le partite giocate con le quote di
chiusura, nei file della settimana (`fixtures.csv`, `new_league_fixtures.csv`, quest'ultimo separato
da tabulazioni) le prossime con le quote di quando il file è pubblicato. Ma una pagina nel browser non
li può leggere: football-data non manda l'intestazione CORS (verificato). Passano quindi dal worker
Cloudflare che già fa da proxy a PitchAPI.

**Il worker.** `strumenti/worker-quote.js`, una funzione, `gestisciQuote(request)`: risponde solo
sulla strada `/quote/`, solo in GET (OPTIONS per il preflight), solo per i file dell'elenco
(`fixtures.csv`, `new_league_fixtures.csv`, `mmz4281/NNNN/XX.csv`, `new/XXX.csv`), con
`Access-Control-Allow-Origin: *` e la cache di Cloudflare (mezz'ora per i file della settimana, sei ore
per quelli di stagione). Ogni altra strada torna `null` e passa al resto del worker. Si aggiunge
incollando la funzione nel worker e, come prima riga del gestore delle richieste,
`const q = await gestisciQuote(request); if (q) return q;`. Il resto del worker non è nel repository.
Provato in Node contro football-data vero: i quattro tipi di file 200 con CORS, un altro file 404,
`OPTIONS` 204, `POST` 405, `/v1/...` e `/quote/../...` passano oltre.

**Lo Scanner.** A fine analisi `caricaQuoteAuto(lId, giorno, casa, trasferta)`, senza aspettarla
(`window.__QUOTE_AUTO` è la sua promessa). `QUOTE_FD` dice il codice di football-data di ogni lega
(18 dei file principali, 12 dei file `new`, tre lettere, con `QUOTE_PAESE`); chiede il file della
stagione della data (da luglio) e quello della settimana, tenuti in memoria per la sessione.
`trovaPartitaQuote` cerca fra le righe della lega entro un giorno dalla data: somiglianza dei nomi di
casa e di trasferta (accenti e ø, æ, ß, ł, ı tolti; FC, AC, CP, SS… e numeri e lettere singole
tolti; St, Sp, Weds, Utd sciolti; le sigle come «SG», «OH» contro le iniziali; prefissi di almeno 4
lettere come «Wolves» e «Wolverhampton»; sei alias, `QUOTE_ALIAS`), più 0.05 se il giorno è lo
stesso. Prende la migliore solo se tutte e due le squadre somigliano almeno 0.5 (`QUOTE_SIM_MIN`) e la
seconda sta almeno 0.3 sotto (`QUOTE_SIM_STACCO`): nel dubbio non prende niente. Quote in
quest'ordine: media di chiusura, Pinnacle di chiusura, Bet365 di chiusura, poi le stesse di prima
della partita. Riempie i campi **solo se sono vuoti**, e la riga sotto i campi dice quale partita e
quali quote ha preso; scrivere nei campi le sostituisce (e il prompt dice «scritte dall'utente»).
Quando non trova, lo dice: lega non coperta, partita non ancora nei file (le quote arrivano qualche
giorno prima), nessuna riga che somigli, due che somigliano, oppure il worker senza la strada.

**Quanto aggancia** (partita per partita, contro la riga vera trovata per data e punteggio):

| campione | giuste | sbagliate | non trovate |
|---|---|---|---|
| le 12 leghe del test, 11.902 partite (nomi guardati scrivendo le regole) | 11.900 | **0** | 2, due partite del Real Madrid a un giorno di distanza: nel dubbio niente |
| 18 leghe mai guardate, 2025/26: Serie B, League One e Two, LaLiga2, Ligue 2, Süper Lig, Grecia, Austria, Danimarca, Polonia, Russia, Svezia, Norvegia, Argentina, Brasile, Giappone, Liga MX, MLS (18 chiamate) | 6.158 prima degli alias, 6.339 dopo | **0** | 181 prima, 0 dopo |
| le 4 leghe del catalogo nuovo (`b73`): Super League cinese, Veikkausliiga e Premier Division irlandese 2025 e 2026, Liga I romena 2024/25 e 2025/26 | 1.736 | **0** | 0 |

Le 181 venivano da sei nomi davvero diversi (Başakşehir e Buyuksehyr, København e FC Copenhagen, AGF e
Aarhus, OB e Odense, Nizhny Novgorod e Pari NN, Hamarkameratene e HamKam), messi in `QUOTE_ALIAS`. Il
modo di sbagliare è «non trovata», non «sbagliata»: una squadra nuova con un nome molto diverso resta
senza quote automatiche, e la card dice di scriverle. `node strumenti/quote-nomi.js --leghe <id,…>
--stagione 2025/2026` rifà la prova su qualunque lega (una chiamata a PitchAPI e un file di
football-data per lega; esce con 1 se una partita è sbagliata).

**Il percorso vero.** In Chromium, col codice del worker come proxy locale e i file veri: Juventus –
Atalanta del 20/09/2026 (chiusura 1.62 / 3.93 / 5.16) e Lausanne – Lugano (3.58 / 3.53 / 1.92) prese
dai file di stagione, Granada – Andorra (LaLiga2) e Tijuana – Atlas (Liga MX) di questo weekend dai
file della settimana, una partita di Serie A fra un mese «non ancora nei file», una lega saudita «non
coperta». Sei chiamate per sei file, 0 px di scorrimento a 390px.

### Le quote per gli altri mercati: la regola

Scritta prima di leggere le quote dell'Over/Under accanto a qualunque risultato: delle colonne `>2.5`
si sono guardate solo le intestazioni, e del motore solo la ricostruzione della matrice dei gol, che
non usa i risultati.

**Cosa c'è.** Oltre all'1X2, football-data.co.uk ha solo l'Over/Under 2.5 e l'handicap asiatico, e
solo nei file principali (`mmz4281`, 18 leghe di `QUOTE_FD`); i file `new` (12 leghe, Svizzera
compresa) hanno solo l'1X2. Nessuno quota Goal/NoGoal, corner, tiri, cartellini, falli o risultati
esatti: quei mercati restano del motore, o si ricavano da una matrice.

**I dati.** Le partite del test del `b54` (stesso aggancio) delle undici leghe coi file principali:
la Svizzera esce. Probabilità dell'Over del mercato: `1/AvgC>2.5` e `1/AvgC<2.5` normalizzate (se
mancano Pinnacle di chiusura `PC`, poi Bet365 `B365C`). Il motore: le probabilità del CSV (motore
`b48`), e la sua matrice dei gol `DC(lambda di ruolo di casa e di trasferta, rho)` dalle righe
`Ambito: lambda … (ruolo)` e `Unita: rho stimato`. Prova di coincidenza: Over 1.5 / 2.5 / 3.5 e GG
ricostruiti stanno entro 0.075 punti da quelli del CSV su 11.927 partite su 11.927.

**Primo test, l'Over 2.5.** Logistica su `logit(pOver)` del motore e del mercato, stimata su dieci
leghe e misurata sull'undicesima, contro il motore da solo. **Passa** se la logloss dell'Over 2.5
migliora con `z ≤ −2` sull'insieme e in almeno otto leghe su undici. Se passa, lo Scanner ha due
campi per le quote dell'Over e dell'Under 2.5, riempiti da soli dalla stessa riga dell'1X2 quando il
file le ha, e mostra l'Over/Under con le quote.

**Secondo test, il Goal dalla matrice allineata.** La matrice allineata al mercato è il Dixon-Coles
col `rho` del motore e i due lambda scelti perché dia l'Over 2.5 della combinazione del primo test e
il `log(p1/p2)` della combinazione dell'1X2 del `b54`, tutte e due fuori lega. Nessun parametro
nuovo. **Passa** se la logloss del Goal dalla matrice allineata migliora rispetto al motore con `z ≤
−2` sull'insieme e in almeno otto leghe su undici. Se passa, con le quote il Goal/NoGoal esce da quella
matrice. Allo stesso modo si misurano l'Over 1.5 e l'Over 3.5 della matrice allineata: ciascuno
entra solo se migliora con `z ≤ −2` sull'insieme.

**Terzo test, con le sole quote dell'1X2.** Dove l'Over non è quotato (le leghe dei file `new`, o chi
scrive solo l'1X2), la matrice del motore inclinata come fa l'Elo (`eloTiltLambdas`): totale dei
lambda identico, `log(p1/p2)` della combinazione dell'1X2. Stesso metro sul Goal, su tutte e dodici
le leghe: **passa** con `z ≤ −2` sull'insieme e almeno otto leghe su dodici. Se passa, lì il Goal esce
dalla matrice inclinata; l'Over resta del motore, perché l'inclinazione non lo muove.

**Senza test.** Le doppie chance con le quote sono somme dell'1X2 con le quote, calibrato per fascia
(`b54`): entrano con lui, e se ne dice la calibrazione. Risultati esatti, multigol e handicap restano
del motore anche con le quote, e la card lo dice. Il tabellone resta del solo motore come dal `b54`:
rifarlo con le quote vuol dire rimisurare le rese per famiglia, ed è un test a parte.

**Descrittivi**, detti comunque: il mercato dell'Over da solo contro il motore e contro la
combinazione; il peso del motore dato il mercato; l'AUC dell'Over per lega (motore, mercato,
combinazione); le prese dell'Over/Under; la calibrazione del Goal per fascia; la resa giocando Over o
Under alla quota di chiusura, e dove il motore dà all'Over 3+ e 5+ punti più del mercato; le quote di
prima della partita (`Avg>2.5`, quelle che arrivano per le partite da giocare) al posto della
chiusura; la logloss del risultato esatto dalla matrice allineata.

**Esito (`b57`): i primi due passano, il terzo no.** `python3 strumenti/quote-gol.py batch48 batch4`
rifà tutto in mezzo minuto. Delle 11.902 partite del `b54`, 11.222 hanno le quote di chiusura
dell'Over (tutte `AvgC`); escono le 680 della Svizzera. La matrice del motore si ricostruisce entro
0.075 punti.

| test | partite | logloss, differenza | `z` | leghe meglio | esito |
|---|---|---|---|---|---|
| Over 2.5 con le quote contro motore | 11.222 | −0.01312 | −8.49 | 11 su 11 | **passa** |
| Goal dalla matrice allineata contro motore | 11.222 | −0.00675 | −6.00 | 11 su 11 | **passa** |
| Over 1.5 dalla matrice allineata | 11.222 | −0.00928 | −7.59 | 11 su 11 | entra |
| Over 3.5 dalla matrice allineata | 11.222 | −0.01114 | −6.76 | 10 su 11 | entra |
| Goal dalla matrice inclinata col solo 1X2 | 11.902 | +0.00355 | +4.36 | 3 su 12 | **non passa** |

Per lega (Serie A, Premier, LaLiga, Bundesliga, Ligue 1, Championship, Eredivisie, Liga Portugal, 2.
Bundesliga, First Division A, Premiership), Over: −0.0052 / −0.0059 / −0.0169 / −0.0338 / −0.0177 /
−0.0029 / −0.0147 / −0.0230 / −0.0105 / −0.0064 / −0.0204; Goal: −0.0055 / −0.0080 / −0.0131 / −0.0128
/ −0.0146 / −0.0014 / −0.0058 / −0.0050 / −0.0011 / −0.0017 / −0.0086. Il Goal col solo 1X2 peggiora
soprattutto in Premier (+0.0078), Eredivisie (+0.0094) e Liga Portugal (+0.0097).

**Anche qui il merito è del mercato.** Sui logit grezzi, su tutte le partite: intercetta +0.013,
motore +0.004, mercato 1.124. Il mercato da solo contro il motore fa −0.01322 (`z = −9.71`), la
combinazione contro il mercato +0.00010 (`z = +0.36`), e contro il mercato ricalibrato da solo perde
+0.00028 (`z = +4.68`, peggio in 11 leghe su 11): il peso del motore è rumore stimato. Si spedisce la
combinazione perché la regola diceva quella; la differenza è di tre decimillesimi. Il lato più
probabile dell'Over/Under esce il 55.6% col motore, il 58.9% col mercato e con le quote. **Il muro del
livello, con le quote, sparisce**: Over previsto 50.4% dal motore, 53.3% dal mercato, 54.0% con le
quote, reale 53.9%. Quello dell'ordinamento resta alto anche per il bookmaker: AUC dell'Over motore /
mercato / con le quote Serie A 0.552 / 0.576 / 0.576, Premier 0.573 / 0.578 / 0.577, LaLiga 0.598 /
0.640 / 0.640, Bundesliga 0.555 / 0.645 / 0.644, Ligue 1 0.541 / 0.617 / 0.616, Championship 0.575 /
0.586 / 0.583, Eredivisie 0.563 / 0.607 / 0.607, Liga Portugal 0.599 / 0.649 / 0.649, 2. Bundesliga
0.510 / 0.546 / 0.546, First Division A 0.561 / 0.599 / 0.599, Premiership 0.521 / 0.586 / 0.585.

**Non batte il bookmaker.** Giocando sempre il lato più probabile alla quota di chiusura: motore −5.6%
della posta, mercato −3.5%, con le quote −3.7% (margine medio 5.8%). Giocando il lato del motore dove
si discosta dal mercato di 3+ / 5+ / 8+ punti: −7.5% (7.354 giocate) / −9.9% (5.295) / −8.7% (2.930);
quando il motore dice Over con 5+ punti più del mercato, l'Over esce il 44.0% contro il 45.5% che dice
il mercato. Con le quote di prima della partita (`Avg>2.5`, coi coefficienti della chiusura) −0.01030
(`z = −7.08`), 11 leghe su 11.

**Il Goal allineato** sale di livello e ordina meglio, ma resta sotto il vero: previsto 52.0% (motore
50.8%), reale 54.7%; AUC 0.552 → 0.574; per fascia < 40 / 40–50 / 50–60 / ≥ 60 (652 / 3.843 / 4.941 /
1.786 partite) previsto 36.9 / 45.9 / 54.6 / 63.5, esce 42.3 / 48.8 / 57.5 / 63.8 (vedi *Da fare*). Il
risultato esatto dalla matrice allineata: logloss 2.9200 → 2.8872 (`z = −11.42`), solo descrittivo.
Le doppie chance con le quote sono calibrate per fascia (< 60 / 60–70 / 70–80 / ≥ 80, previste →
uscite): 1X 45.7 → 45.8, 65.5 → 64.7, 75.0 → 75.7, 87.5 → 87.2; X2 42.7 → 42.8, 64.8 → 64.5, 74.5 →
75.1, 86.4 → 85.4; 12 68.3 → 68.7, 73.7 → 73.6, 84.7 → 84.6 (sopra il 60%).

**Nel motore (`b57`).** Nella card due campi, `quota-ov` e `quota-un`, riempiti da soli dalla stessa
riga di football-data dell'1X2 (`QUOTE_COLONNE_OU`), solo se vuoti; la riga sotto i campi dice cosa ha
preso. Li hanno tutte le righe dei file principali (18 leghe: provato su Serie A 2025/26, 380 righe su
380, e sul file della settimana, 41 su 41), nessun file `new`, e la card lo dice. Con le quote
dell'1X2 compare la tabella delle doppie chance; con quelle dell'Over la tabella dei gol (motore,
mercato, con le quote): Over/Under 2.5 da `QUOTE_OU`, e con anche l'1X2 Over 1.5 e 3.5 e Goal/NoGoal
da `matriceAllineata` (bisezione annidata: dentro la divisione del totale per il `log(p1/p2)`, fuori
il totale per l'Over; `calcDCMatrix` del motore, 11×11 come lo script). Con le sole quote dell'1X2
la card dice che Goal e Over/Under restano del motore. Risultati esatti, multigol, handicap e
tabellone restano del motore (il tabellone con le quote arriva col `b58`; risultati esatti, multigol e
handicap dalla matrice allineata col `b62`). `window.__QUOTE_GOL` espone i numeri della matrice
allineata per il banco.

### Il tabellone con le quote: la regola

Scritta prima di leggere il tabellone con le quote. Del tabellone (sezione `TABELLONE` dei CSV) delle
sette leghe fuori dai cinque campionati (Championship, Eredivisie e Liga Portugal dal `b52`; 2.
Bundesliga, First Division A, Premiership scozzese e Super League svizzera dal `b53`) non si è mai
guardato niente, tranne, per leggerne il formato scrivendo questa regola, le prime righe di un file
(Championship 2023/24: le prime proposte di quattro partite). Delle cinque leghe il tabellone è stato
guardato nel `b49` e nel `b50`.

**Il candidato.** Il tabellone con le quote: stesse proposte, stesse basi di lega, stesse fasce
(`EDGE_BANDS` 20 / 10 / 5), stesso ordine per scarto, ma con le probabilità con le quote dove ci sono.
`1`, `X`, `2` dalla combinazione del `b54`, le doppie chance come loro somme; Over e Under 2.5 dalla
combinazione del `b57`, Goal e NoGoal dalla matrice allineata, solo dove ci sono le quote dell'Over
(altrimenti i mercati gol restano del motore, come nello Scanner); corner, tiri in porta e gialli del
motore. Tutte le combinazioni fuori lega, stimate senza la lega della partita. Nessun parametro nuovo.

**Il metro.** Quello del `b50`: il guadagno della proposta in cima a ogni partita, cioè reale meno la
frequenza di quel mercato nella stagione del file, appaiato partita per partita contro il tabellone del
motore.

**Passa** se sulle sette leghe insieme il guadagno della prima proposta migliora con `z ≥ +2`,
migliora in almeno cinque leghe su sette, e nessuna lega peggiora con `z < −1`. Se passa, lo Scanner
con le quote ridisegna il tabellone con quelle probabilità, dicendolo; le rese per fascia dell'1X2 e
dei gol si rimisurano sulle probabilità con le quote (dodici leghe per l'1X2, undici per i gol), e
l'etichetta di ogni proposta con le quote dice quelle, mentre i numeri restano del motore; anche il
tabellone del mega-prompt diventa quello con le quote. Se non passa, il tabellone resta del motore e
questa sezione dice perché.

**Descrittivi**, detti comunque: lo stesso confronto sulle cinque leghe; il guadagno per fascia e
famiglia con le quote, e se le fasce restano in ordine; quante partite hanno almeno una proposta
FORTE o GIOCABILE; quali mercati finiscono in cima; la resa alla quota di chiusura delle proposte
FORTE e GIOCABILE che hanno una quota (`1`, `X`, `2`, Over, Under), nei due tabelloni.

**Esito (`b58`): passa.** `python3 strumenti/quote-tabellone.py batch48 batch4` rifà tutto in mezzo
minuto. Prova di coincidenza su 11.902 partite: il tabellone del CSV è in ordine di scarto su tutte, il
suo `1` è quello della riga `1` del CSV, il suo reale quello del punteggio.

| lega (le sette del test) | partite | prima proposta, motore → con le quote | differenza | `z` | prima proposta cambiata |
|---|---|---|---|---|---|
| 2. Bundesliga | 908 | +7.7 → +10.9 | +3.19 | +2.00 | 500 |
| Championship | 1.646 | +8.6 → +9.2 | +0.67 | +0.66 | 684 |
| Eredivisie | 914 | +18.1 → +20.2 | +2.15 | +1.62 | 353 |
| First Division A | 928 | +16.3 → +17.0 | +0.63 | +0.47 | 406 |
| Liga Portugal | 913 | +17.5 → +19.6 | +2.07 | +2.16 | 210 |
| Premiership scozzese | 683 | +15.1 → +18.1 | +3.02 | +2.20 | 231 |
| Super League svizzera (solo 1X2) | 680 | +10.3 → +11.9 | +1.56 | +1.04 | 263 |
| **insieme** | 6.672 | +12.9 → +14.6 | **+1.73 ±0.97** | **+3.55** | 2.647 |

Meglio in sette leghe su sette, nessuna sotto `z = −1`. Sulle cinque leghe, solo descrittivo, +16.8 →
+19.2 (+2.43 ±1.03, `z = +4.70`): Bundesliga +4.80, Ligue 1 +3.39, LaLiga +1.90, Premier +1.48, Serie A
+1.22.

Rese per fascia su tutte le leghe (FORTE / GIOCABILE / MARGINALE), motore contro con le quote: 1X2 +27.7
/ +14.7 / +7.4 contro +28.6 / +14.3 / +7.5; gol +4.9 / +6.9 / +3.7 contro **+20.0 / +11.7 / +6.5**;
numeri del motore +7.6 / +7.0 / +4.9. Con le quote le fasce restano in ordine, e i gol cambiano natura:
lo scarto dei gol del motore rendeva poco perché le sue probabilità discriminano poco, quello con le
quote rende come promette. Sulle sette leghe con le quote 1X2 +28.2 / +13.1 / +7.7, gol +16.1 / +12.4 /
+6.1; sulle cinque 1X2 +28.9 / +15.8 / +7.3, gol +21.9 / +11.1 / +7.0. Almeno una proposta FORTE o
GIOCABILE: 76% delle partite col motore, 79% con le quote. In cima col motore `1` 25%, `X2` 19%,
gialli 15%, Under 13%, `2` 13%; con le quote `1` 23%, `X2` 23%, gialli 12%, `1X` 11%, `2` 11%, Under
9%.

**Non batte il bookmaker, ma perde meno.** Le proposte FORTE con una quota, giocate alla chiusura:
motore −3.6% della posta (3.107 giocate), con le quote −1.8% (3.840); FORTE e GIOCABILE −3.8% contro
−2.4%.

**Nel motore (`b58`).** `renderVerdetti` ora costruisce le proposte con `_vociVerdetti` e le disegna con
`_htmlVerdetti`; il tabellone del motore esce identico al `b57`. `aggiornaQuote`, con le quote
dell'1X2, rifà le proposte con le probabilità con le quote (`p1` … `p12`, e `pOv` … `pNG` se c'è
anche l'Over, con la stessa matrice allineata della card), le etichetta con `EDGE_BANDS_QUOTE`, le
scrive in `verdetti-body` e mette sopra la nota `verdetti-quote`; ogni proposta con le quote lo dice
sotto il nome. Cancellate le quote torna il tabellone del motore. `window.__VERDETTI` resta quello del
motore (lo legge il Comparatore); quello con le quote sta in `window.__VERDETTI_QUOTE`. Con le sole
quote dell'Over il tabellone resta del motore: il test aveva sempre anche l'1X2.

### Il motore contro il mercato

Chiesto dall'utente: «cosa aggiunge il motore? Che valore aggiunto mi dà rispetto a giocare la quotata meglio?».
Solo descrittivo, 11 ottobre 2026. `python3 strumenti/motore-mercato.py` rifà tutto in una ventina di minuti.

**Il metro**, lo stesso su ogni mercato che ha una quota:
- chi sta più vicino al vero (logloss), e quante volte esce il lato più probabile di ciascuno;
- cosa aggiunge il motore dato il mercato: motore + mercato contro il mercato ricalibrato, stimati fuori lega, e il
  peso del motore in una logistica col mercato;
- quando motore e mercato non sono d'accordo sul lato, chi ha ragione;
- quanto rende alla quota di chiusura giocare sempre la favorita del mercato, sempre il lato del motore, o il lato del
  motore solo dove il mercato dice il contrario.

Il motore è quello di oggi: 1X2 dal ramo completo, gli altri mercati dalla matrice di ruolo col livello dei gol del
`b63` (aggiunto sui CSV che non lo hanno; la matrice si rifà dal CSV entro 0.072 punti). I campioni:
- le undici leghe coi file principali di football-data, 2023/24–2025/26, quote di chiusura medie (`AvgC`);
- League One, League Two, Süper Lig 2023/24–2025/26 e il 2026/27 di dieci leghe, le stesse quote;
- i cinque campionati con le quote di chiusura di 1xBet (Footiqo): Goal e Over/Under da 0.5 a 4.5.

| mercato | partite | logloss motore / mercato | il motore aggiunge, dato il mercato | lato più probabile: motore / mercato | in disaccordo: quanto, ha ragione il motore / il mercato | alla chiusura: favorita / lato del motore / motore contro il mercato |
|---|---|---|---|---|---|---|
| 1X2, undici leghe | 11.222 | 0.9911 / 0.9744 | −0.30‰ (`z` −0.89), peso −0.21 ±0.07 | 51.3 / 53.1% | 10.9%: 26.1 / 42.7% | −3.1 / −5.8 / −23.1% |
| 1X2, campione nuovo | 4.849 | 1.0199 / 1.0048 | +0.65‰ (`z` +1.54) | 48.9 / 51.1% | 14.0%: 28.3 / 43.7% | −1.8 / −4.4 / −17.4% |
| Over/Under 2.5, undici leghe | 11.222 | 0.6797 / 0.6690 | +0.28‰ (`z` +4.67), peso +0.00 | 56.5 / 58.9% | 22.2%: 44.6 / 55.4% | −3.5 / −4.6 / −8.1% |
| Over/Under 2.5, campione nuovo | 4.849 | 0.6871 / 0.6756 | +0.42‰ (`z` +1.93) | 54.3 / 56.5% | 27.1%: 46.0 / 54.0% | −5.1 / −5.7 / −7.7% |
| handicap asiatico, undici leghe | 10.485 | 0.7091 / 0.6926 | −0.23‰ (`z` −0.96), peso −0.15 ±0.05 | 49.4 / 51.7% | 40.9%: 47.1 / 52.9% | −4.7 / −6.3 / −6.6% |
| handicap asiatico, campione nuovo | 4.528 | 0.7074 / 0.6931 | +0.06‰ (`z` +1.68) | 49.7 / 51.4% | 41.4%: 47.9 / 52.1% | −5.9 / −6.5 / −6.0% |
| Goal/NoGoal, 1xBet | 5.434 | 0.6871 / 0.6782 | +0.33‰ (`z` +1.46) | 55.0 / 56.7% | 22.7%: 46.1 / 53.9% | −4.1 / −4.4 / −6.0% |
| Over/Under 1.5, 1xBet | 5.434 | 0.5236 / 0.5161 | +0.13‰ (`z` +1.61) | 77.6 / 77.6% | mai | −2.0 / −2.0 |
| Over/Under 2.5, 1xBet | 5.434 | 0.6773 / 0.6657 | +0.46‰ (`z` +2.69) | 56.7 / 60.0% | 23.8%: 42.9 / 57.1% | −0.8 / −3.0 / −7.9% |
| Over/Under 3.5, 1xBet | 5.434 | 0.6098 / 0.5979 | +0.22‰ (`z` +0.86) | 68.5 / 68.4% | 5.0%: 50.6 / 49.4% | −3.2 / −2.1 / +7.7% ±13.0 (271 giocate) |

Over/Under 0.5 e 4.5 dicono lo stesso: il lato è sempre quello, la logloss del mercato è un po' più bassa.

**Cosa vuol dire.**
- *Su ogni mercato quotato il mercato sta più vicino al vero*, e il motore, dato il mercato, non aggiunge niente: il
  suo peso è zero o negativo, e la combinazione fa uguale o peggio del mercato ricalibrato da solo.
- *Giocare la favorita del mercato rende più che giocare il pick del motore*: sull'1X2 −3.1% della posta contro
  −5.8%, perché la favorita perde solo il margine. Dove i due non sono d'accordo (una partita su nove) la favorita del
  mercato vince il 42.7%, il pick del motore il 26.1%: seguire il motore lì perde il 23%.
- *Il mercato sceglie meglio anche le partite*: il 10 / 20 / 30% più sicuro per il motore esce il 76.6 / 71.7 / 67.1%,
  per il mercato il 79.1 / 73.9 / 69.6%.
- *Il valore del motore sta dove le quote non ci sono*:
  - le leghe senza quote automatiche (43 delle 77 del catalogo), dove le sue probabilità sono calibrate (vedi *Le
    leghe mai viste*);
  - i mercati che football-data non quota: gialli (AUC 0.59–0.65, meglio della frequenza della lega; con l'arbitro, in
    Serie A e LaLiga, −18.9‰ sul conteggio), falli, tiri in porta, i giocatori. Corner e rosso, dal `b76`, valgono quanto
    la frequenza della lega;
  - il tempo prima che le quote escano.
- Con le quote, lo Scanner usa già il mercato (`b54`, `b57`, `b58`, `b62`): il valore delle quote arriva all'utente
  attraverso quella strada, non attraverso il motore.

Se il motore batta il bookmaker sui gialli o sui corner non si può sapere senza le loro quote storiche (vedi *Le
quote di corner e cartellini: la regola*).

**Il 2026/27, e quanto del mercato sta nelle statistiche** (22 ottobre 2026, solo descrittivo). L'utente: «è impossibile
sbagliare così tanto». `python3 strumenti/mercato-stagione.py batch/2627b85 --r2` rifà tutto in un minuto e mezzo.

*Sulle 335 partite del 2026/27* (`batch/2627b85`, maestro del `b85`, quote di chiusura medie di football-data, tutte
agganciate col punteggio uguale):

| | partite | pick dello Scanner (probabilità media) | favorito del mercato (probabilità media) | logloss, Scanner meno mercato |
|---|---|---|---|---|
| giornate 1–5 | 228 | 51.8% (50.0) | 52.6% (52.2) | +11.5‰ ±18.6 |
| dalla 6ª | 107 | 57.9% (50.0) | 62.6% (52.5) | +23.7‰ ±26.0 |
| tutte | 335 | 53.7% (50.0) | 55.8% (52.3) | +15.4‰ ±15.2 |

- *Il bookmaker sbaglia quanto lo Scanner*: il suo favorito non vince nel 44% delle stesse partite. L'esito uscito aveva
  meno del 25% nel 16.1% delle partite per il mercato, nel 13.7% per lo Scanner.
- *Dove i favoriti sono diversi* (39 partite) vince quello del mercato 17 volte, quello dello Scanner 11, pareggio 11.
- *Le soglie*: col pick al 55% o più lo Scanner prende il 75.3% (97 partite), al 60% o più l'85.0% (60, previsto 68.7%);
  il mercato al 60% o più il 78.0% (82).
- *Per lega* lo scarto dal mercato sta dentro l'errore, tranne LaLiga (+50.6‰ ±32.0, pick 48.8 contro 57.0%). Lì il
  maestro è più prudente del mercato sulle tre grandi: Elche – Real Madrid 64% contro 79%, Levante – Barcellona 68% contro
  80%, Atlético – Osasuna 54% contro 73%.

*Quanto del mercato il maestro ricostruisce*, fuori lega sulle 16.071 partite delle 14 leghe dell'allenamento:
- l'1X2 del mercato per il 90% (R² del log 1 contro 2 0.904, correlazione 0.951), i lambda per l'85–87%;
- partita per partita fra maestro e mercato ci sono in mediana 3.7 punti sull'esito più distante, e oltre 10 punti nel
  7.3% delle partite.

Il resto è informazione che le statistiche delle partite giocate non hanno: infortuni, formazioni, mercato estivo,
notizie. Combinare tutto quello che il motore calcola non indovina di più (lo stacking, `b53`), e gli alberi fanno come
il ridge (vedi *Il maestro mercato: la regola*).

*Il maestro è timido coi favoriti netti.* Sulle 23.278 partite delle 24 leghe, col pick al 65% o più (2.422 partite)
prevede 72.4% ed esce il 76.1%; nelle altre fasce sta entro 2 punti. Una ricalibrazione sui risultati, fuori lega, lo
porta a 73.3 contro 74.2%, ma vale −0.13‰ di logloss (`z = −0.64`, 10 leghe su 22): il pick non cambia, cambia il numero
mostrato. Con i bersagli di Shin la fascia alta si raddrizzava e le altre si spostavano (test non passato).

**Quando lo Scanner e le quote non sono d'accordo** (24 ottobre 2026, solo descrittivo). L'utente: «se motore e quote non
sono d'accordo le sorprese escono più spesso? Possiamo analizzare un range di disaccordo?». `python3 strumenti/disaccordo.py
batch/disaccordo batch/2627b89` rifà tutto in pochi secondi.

*I dati*:
- il 2026 di Allsvenskan, Eliteserien, J. League, MLS, Liga Profesional e Série A brasiliana e il 2026/27 di Bundesliga
  austriaca, Superligaen e Liga MX. Batch automatico del `b90` (`batch/disaccordo`): 1.990 partite in copia conforme, Elo
  identico su ogni file, 20.668 chiamate. Leghe che il maestro non ha visto nell'allenamento, partite mai aperte per altro;
- agganciate alla chiusura media di football-data (file `new`) 1.767, col punteggio uguale (4 diverse, scartate). Del
  Giappone solo da agosto: football-data non ha la mezza stagione di febbraio–giugno 2026;
- in più il 2026/27 dei cinque campionati (`batch/2627b89`, 335 agganciate);
- il mercato è la chiusura col margine tolto in proporzione (margine medio 8.1% sulle leghe nuove, 6.1% sui cinque
  campionati).

*Per fascia di disaccordo*: lo Scanner meno il mercato, in punti, sulla probabilità del favorito del mercato (2.102 partite).

| lo Scanner sul favorito del mercato | partite | vince il favorito: mercato / Scanner / esce | vince lo sfavorito: mercato / Scanner / esce | il favorito alla chiusura |
|---|---|---|---|---|
| 8 punti o più sotto | 277 | 55.1 / 44.0 / **61.0** ±5.9 | 21.3 / 29.9 / **16.6** ±4.5 | +2.2% ±10.3 |
| 4–8 sotto | 425 | 51.8 / 46.0 / **54.1** ±4.8 | 23.3 / 27.8 / **21.2** ±4.0 | −4.1% ±8.9 |
| 1.5–4 sotto | 371 | 49.4 / 46.7 / **50.4** ±5.2 | 24.8 / 27.1 / **22.4** ±4.3 | −7.7% ±9.9 |
| d'accordo (±1.5) | 422 | 48.6 / 48.6 / **48.1** ±4.9 | 25.0 / 25.3 / **25.4** ±4.2 | −8.1% ±9.7 |
| 1.5–4 sopra | 300 | 47.2 / 49.9 / **43.3** ±5.7 | 25.6 / 24.2 / **28.7** ±5.2 | −16.2% ±11.4 |
| 4–8 sopra | 222 | 46.5 / 52.3 / **46.8** ±6.7 | 25.8 / 22.1 / **28.4** ±6.1 | −7.4% ±13.6 |
| 8 o più sopra | 85 | 44.4 / 54.9 / **48.2** ±10.8 | 27.5 / 20.4 / **23.5** ±9.2 | +0.1% ±23.1 |

- *Il risultato segue il mercato, non lo Scanner.* Dove lo Scanner vede più sorpresa delle quote (le prime due righe, un
  terzo delle partite) la sorpresa esce meno di quanto dicono le quote. Dove ne vede meno, un po' di più. I pareggi stanno
  entro 3 punti dal mercato in ogni fascia.
- *Dato il mercato, il disaccordo pesa contro lo Scanner.* Su 1 contro 2 (1.559 partite senza pari), `logit = a + b·log(p1/p2)
  del mercato + c·(Scanner meno mercato)`: `c` −0.31 ±0.20 (`z = −1.54`), sulle sole leghe nuove −0.36 ±0.22, col motore di
  prima del maestro −0.22 ±0.16. È lo stesso verso del motore `b48` su 11.902 partite (−0.19 ±0.08, negativo in 12 leghe su 12).
- *Coi favoriti diversi* (244 partite, l'11.6%): il pick dello Scanner vince il 30.7% ±5.9 (lo Scanner diceva 39.1, il
  mercato 32.1), il favorito del mercato il 36.9% ±6.2 (il mercato diceva 39.4), il pareggio il 32.0% (il mercato 28.8). Il
  pick dello Scanner vince quanto gli dà il mercato.
- *Giocare dove lo Scanner dà più del mercato* (l'esito con lo scarto più grande, alla chiusura): +0…+3 punti −9.5% ±10.2 (908
  giocate), +3…+5 −19.2% ±13.0, +5…+8 −17.5% ±13.4, +8…+12 +1.3% ±21.8 (199), +12 e oltre −38.4% ±37.1 (40). Sempre il
  favorito del mercato −6.4% ±4.2.
- *Il favorito del mercato dove lo Scanner vede 8 punti o più di sorpresa in più* rende +2.2% ±10.3, contro il −8% delle
  partite d'accordo. È una fascia scelta guardando, dentro il rumore, e la ricerca del `b58` non ha trovato fette dove il
  mercato si batte (vedi *Battere il bookmaker: la regola della ricerca*): per dirlo servono una regola scritta prima e
  partite nuove.
- *Per lega* lo Scanner sta più lontano dal vero del mercato in 12 leghe su 14: logloss 1X2 da −9.2‰ (Giappone) a +50.6‰
  (LaLiga), sulle leghe nuove +13.8‰ ±6.2.
- *Trovato strada facendo*: nel Brasile 2026 il clamp dell'HFA morde su 269 partite su 269 (grezzo 116–118, tenuto a 100).
  Col grezzo, sulle 199 partite senza pari, −2.0‰ ±4.8: dentro il rumore.

### Il rating dalle quote passate

Chiesto dall'utente il 24 ottobre 2026: «dobbiamo aumentare la percentuale di prese, facciamoci venire idee. Rianalizza
tutte le stats che possiamo trovare dall'API». Solo esplorazione: nessuna regola registrata, il motore non cambia.

**Cosa dà la PitchAPI**, guardato il 24 ottobre 2026 su Torino – Monza del 23/10 e Cagliari – Bologna del 24/10:
- `/matches/{id}`: arbitro, stadio, giornata (`round_name`), `has_playoff`. Prima del fischio arbitro e stadio sono vuoti.
- `/lineups`: modulo, allenatore, titolari con ruolo (`position_id`), posizione in campo e capitano, panchina. Prima del
  fischio c'è una formazione `predicted`, senza panchina.
- `/players`: per ogni giocatore il voto della partita (`rating_title`), minuti, xG, xA, xGOT, tiri, passaggi, duelli, falli;
  per il portiere parate e gol evitati (`goals_prevented`).
- `/advanced/players`: VAEP, PV, xT, xAG, xG chain e xG buildup per giocatore, ma nessun xG.
- `/advanced`, campi che il motore non legge: `high_turnovers`, `box_entries`, `buildup_attacks`, `direct_attacks`,
  `passes_per_sequence`.
- `/shots`, `/momentum`, `/h2h`; `/advanced/network` (la rete dei passaggi, con centralità e betweenness);
  `/heatmaps` (una griglia 16×12 per squadra e per giocatore).
- Non esistono (404): quote, infortuni, classifica, designazioni, pronostici, `/teams/{id}/players`, `/players/{id}/stats`.
  `/teams/{id}` e `/players/{id}` danno solo nome, ruolo e nazione.

Di questi, già misurati e senza guadagno: la pressione (`b82`, tolta nel `b83`), i tiri (qualità, palle inattive, portiere e
finalizzazione, vedi *Il rating di pressione: la regola*), gli scontri diretti, le formazioni per presenze (`b43`), la
stanchezza, il rating sugli xG. Le statistiche di squadra nuove di `/advanced` sono stile, e il maestro lo stile lo sa già
(spiega dal 55 al 95% delle variabili di questo tipo). Restano due idee nuove: un rating dalle quote delle partite già
giocate, e la qualità dell'undici dai voti dei giocatori.

**Perché le quote passate.** Il mercato sta più vicino al vero del motore su ogni mercato, ma le quote della partita arrivano
solo qualche giorno prima: per il weekend, di solito, il venerdì. Le quote di chiusura delle partite già giocate invece ci
sono sempre, nei file di stagione di football-data che lo Scanner già scarica per le quote automatiche. Il rating
(`strumenti/rating-quote.py`, nessuna chiamata alla PitchAPI) funziona così:
- per lega e in ordine di data, `log(p1/p2)` di chiusura `= R_casa − R_trasf + H`;
- dopo ogni giornata `R_casa += K·e`, `R_trasf −= K·e`, `H += 0.01·e`, con `e` la chiusura meno il previsto;
- a ogni stagione nuova i rating si stringono verso la media (`REG`), e chi entra parte dalla media delle squadre uscite;
- l'1X2 esce da una logistica su `(y, |y|)` stimata fuori lega.

`K` 0.06 / 0.12 / 0.20 / 0.30 / 0.40 / 0.50 / 0.60 fa −7.7 / −10.5 / −11.8 / −12.4 / −12.6 / −12.1 / −11.1‰ contro l'Elo:
l'ottimo è interno, scelto `K` 0.35 e `REG` 0.85.

**Sulle 18 leghe** dei file principali (i cinque campionati, Championship, League One e Two, Eredivisie, Liga Portugal, First
Division A, 2. Bundesliga, Premiership scozzese, Süper Lig, Grecia, Serie B, LaLiga2, Ligue 2), 2019/20–2026/27, con due
stagioni di rodaggio, fuori lega: 46.177 partite.

| | prese | logloss 1X2 | contro l'Elo | `z` | leghe meglio | R² sulla chiusura | 10 / 20 / 30 / 50% più sicuro |
|---|---|---|---|---|---|---|---|
| Elo dai risultati | 49.11% | 1.0152 | | | | 0.802 | 69.8 / 65.8 / 62.6 / 57.5 |
| **quote passate** | **50.35%** | 1.0026 | −12.67‰, prese +1.24 | −16.17 | 18 su 18 | **0.928** | 73.4 / 68.6 / 65.2 / 59.6 |
| quote di prima della partita | 50.58% | 0.9991 | −16.17‰, prese +1.46 | −20.65 | 18 su 18 | 0.966 | 74.0 / 69.0 / 65.6 / 60.1 |
| chiusura | 50.85% | 0.9957 | −19.57‰, prese +1.73 | −22.56 | 18 su 18 | 1 | 74.5 / 69.8 / 66.0 / 60.5 |

- *Fa quasi quanto le quote di prima della partita*, cioè quelle che lo Scanner prende dal file della settimana. Nelle prime
  5 giornate resta indietro (48.8% contro 49.9%), per il mercato estivo; dalla 6ª le raggiunge (50.6 contro 50.5%).
- *Contiene l'Elo*: dato il rating, l'Elo aggiunge −0.08‰ (`z = −1.15`).
- *Le quote della partita contengono lui*: chiusura più rating contro chiusura +0.00‰, quote di prima più rating −0.01‰.
  Con le quote della partita il rating non serve.
- *Nei cinque campionati* R² sulla chiusura 0.940, contro 0.859 dell'Elo e 0.977 delle quote di prima.

**Contro il maestro**, sul 2026/27 dei cinque campionati: batch automatico del `b89` (`batch/2627b89`), 340 partite in copia
conforme, Elo identico su ogni file, 7.516 chiamate. Agganciate a football-data 335 (`--maestro`).

| | R² sulla chiusura | prese | logloss contro il maestro |
|---|---|---|---|
| maestro | 0.888 | 53.73% | |
| quote passate | 0.900 | 56.72%, +2.99 ±3.25 (40 pick diversi) | −8.33‰ (`z = −0.94`) |
| maestro e quote passate, media dei log-odds | 0.927 (pesi 0.53 e 0.57) | 55.82%, +2.09 ±2.59 | −6.35‰ (`z = −1.77`) |
| quote di prima della partita | 0.975 | 55.52% | −11.78‰ |
| chiusura | 1 | 55.82% | −15.35‰ |

Il maestro e il rating sanno cose diverse: insieme ricostruiscono la chiusura meglio di ciascuno. Sulle prese 335 partite
sono poche (±3 punti).

**La qualità dell'undici** (`strumenti/undici.py`): `/lineups` e `/players` di tutte le partite concluse dei cinque campionati
dal 2024/25 (7.934 chiamate).
- *Il voto di un giocatore* è la media dei suoi voti nelle ultime 30 partite di lega, pesata coi minuti e ristretta verso la
  media della lega con 3 partite intere.
- *La qualità dell'undici* è la media degli 11 titolari. `d` è quella di oggi meno quella abituale (gli undici delle ultime 5
  partite, coi voti di oggi), casa meno trasferta.

Su 3.596 partite con le quote:
- *il mercato la usa*: sul residuo della chiusura rispetto al rating dalle quote passate il coefficiente di `d` è +1.73
  (`z = +29.1`), e spiega il 19% del residuo; rispetto alle quote di prima della partita +0.93 (`z = +24.7`), il 14%.
  L'indice per presenze del `b43` spiega l'11% (`z = −21.5`), e i due insieme il 24%;
- *sui risultati non sposta le prese*: col coefficiente del mercato, sopra le quote passate logloss −1.11‰ (`z = −1.20`) e
  prese 53.70 → 53.36%; sopra le quote di prima −0.26‰ e prese +0.06.

Le assenze cambiano di poco le probabilità e quasi mai il favorito. È la stessa cosa vista nel `b43`: là sui risultati il
segnale non si vedeva, qui sul mercato sì, e il motivo è che il mercato è un bersaglio molto meno rumoroso.

**Cosa vuol dire.**
- *Con le quote della partita* niente di quello che si può scaricare alza le prese: il mercato sa già il rating e l'undici.
- *Senza le quote della partita*, nelle 34 leghe di football-data, il rating dalle quote passate vale quasi quanto le quote del
  file della settimana, a zero chiamate. È il solo modo trovato per avvicinare il maestro al mercato. Sul 2026/27 va di pari
  passo col maestro, e i due insieme lo battono.
- *Nelle altre 43 leghe* le quote passate non ci sono.
- La qualità dell'undici serve, se mai, alle probabilità del maestro, non alle prese.

Per metterlo nello Scanner serve una regola registrata: la combinazione col maestro, coi pesi stimati sul mercato come il
maestro, provata sui risultati di leghe mai aperte per questa domanda. Registrata il 10 novembre 2026: vedi la sezione qui
sotto.

### Il rating dalle quote passate: la regola

Scritta il 10 novembre 2026, prima di aprire i dati del test. Delle quote di chiusura di Austria, Danimarca, Messico, Norvegia,
Svezia, MLS, Giappone, Argentina e Brasile dal 2023 al 2025 non si è letta nessuna riga per questa domanda, e nemmeno dei loro
risultati accanto al rating. L'utente l'ha chiesta dopo la proposta («Si vai»).

**Perché.** Senza le quote della partita lo Scanner usa il maestro, che ricostruisce l'1X2 del mercato per il 90%. Il rating
dalle quote di chiusura delle partite già giocate ne ricostruisce un'altra parte (vedi *Il rating dalle quote passate*). Le
quote della partita arrivano di solito pochi giorni prima; fino ad allora il rating c'è, il mercato no.

**L'esplorazione** (`python3 strumenti/quote-passate.py`, otto secondi, nessuna chiamata alla PitchAPI). Le partite in copia
conforme del batch del `b94` che il maestro non ha visto nell'allenamento, con le quote di chiusura di football-data scaricate
l'8 novembre (`batch/fd-nov`):
- Super League svizzera 2023/24–2026/27, Liga I romena 2025/26, il 2026 di Cina, Finlandia e Irlanda (file `new`);
- il 2026/27 delle leghe del maestro dopo il taglio: dal 3 ottobre, o tutto per Bundesliga, League One, League Two e Süper Lig.

Delle 2.345 partite, 2.211 hanno il rating. Delle altre, 132 hanno una squadra sotto le 6 partite e 2 non hanno quote.

| sul log(p1/p2) di chiusura | R² |
|---|---|
| il maestro | 0.848 |
| le quote passate | 0.886 |
| tutti e due | 0.901 |

- *La combinazione sul mercato*, a minimi quadrati sul log(p1/p2) di chiusura:
  - `a` −0.0147;
  - `b` 0.3599 sul maestro;
  - `c` 0.6533 sul rating.

  Togliendo una lega alla volta `b` va da 0.349 a 0.376, `c` da 0.640 a 0.662.
- *Sui risultati*, solo descrittivo, con `a`, `b`, `c` stimati senza la lega:
  - −4.03‰ di logloss contro il maestro (`z = −2.55`), meglio in 14 leghe su 19;
  - prese 49.12 → 49.71% (+0.59 ±0.95);
  - sulle cinque leghe mai viste dal maestro −4.15‰ (`z = −2.27`, 5 su 5), sul 2026/27 delle sue leghe −3.73‰ (`z = −1.19`);
  - la media 50/50 dei log-odds fa −3.69‰.
- *La calibrazione*: il pick per fascia (sotto il 45%, 45–55, 55–65, 65% e oltre), detto contro uscito, col candidato 40.4 →
  40.9, 49.5 → 51.0, 59.2 → 58.9, 70.2 → 73.3. Col maestro 40.4 → 41.6, 49.6 → 48.1, 59.2 → 59.5, 70.4 → 72.9.

**Il candidato, con tutto fissato** (`REGOLA` in `strumenti/quote-passate.py`):
- *Il rating* è quello di `strumenti/rating-quote.py`: `K` 0.35, `KH` 0.01, `REG` 0.85, `H` di partenza 0.35, fissati il 24
  ottobre sulle 18 leghe dei file principali.
  - Le quote sono quelle di chiusura (`AvgC`, poi Pinnacle, poi Bet365), col margine tolto in proporzione.
  - Contano solo le partite giocate prima del giorno.
  - Le stagioni sono `s−2`, `s−1` e `s` della partita, le tre del database dello Scanner.
- *Quando c'è*: le due squadre hanno almeno 6 partite con le quote in quella finestra. Altrimenti resta il maestro.
- *L'1X2*: `lg' = −0.0147 + 0.3599·log(p1/p2) del maestro + 0.6533·rating`. Il pareggio è quello del maestro; `1` e `2` si
  dividono il resto secondo `σ(lg')`.

**I dati del test** sono le partite in copia conforme di `batch/b94/livello` (motore `b94`, maestro del `b77`), circa 6.400:
- Bundesliga austriaca, Superligaen e Liga MX 2023/24–2025/26;
- Eliteserien, Allsvenskan e MLS 2023–2025;
- J. League 2024–2025;
- Liga Profesional argentina e Série A brasiliana 2025.

Le quote di chiusura vengono dai file `new` di football-data, scaricati dopo il commit di questa regola. Su queste partite si
sono guardati il livello dei gol (`b63`), il primo gol (`b75`), il rating sugli xG, il maestro (`b77`) e la pressione (`b82`),
mai le quote di chiusura. Il 2026 delle stesse leghe (`batch/disaccordo`) resta fuori: lì le quote sono già state confrontate
col maestro (vedi *Il motore contro il mercato*).

**Il metro e quando passa.** La logloss 1X2 del candidato contro quella del maestro, appaiata partita per partita, sulle
partite col rating. Passa se:
- scende con `z ≤ −2`;
- è meglio in più di metà delle leghe con almeno 100 partite col rating;
- le prese del pick non calano oltre −2 errori standard.

Con l'effetto dell'esplorazione, su circa 6.000 partite, ci si aspetta `z` intorno a −4; con metà dell'effetto, intorno a −2.

**Se passa.** Il candidato entra nello Scanner, con una manopola (`'no'` torna a prima). Vale senza le quote dell'1X2 della
partita, e solo nelle leghe con le quote automatiche (`QUOTE_FD`, 34). Allora:
- lo Scanner prende dal worker i file di football-data della finestra. Per le leghe dei file `new` basta uno; per le altre ne
  servono tre, ma quello della stagione lo prende già. Poi calcola il rating;
- i nomi delle squadre di football-data si agganciano a quelli della PitchAPI dalle partite già giocate (data e punteggio), come
  nel test;
- l'1X2 del verdetto, le doppie chance, il pick, il rischio sorpresa e le giocate usano il candidato. La matrice dei gol resta
  del maestro;
- con le quote della partita niente cambia: `QUOTE_COMB` riceve l'1X2 del motore;
- il Comparatore fa lo stesso, attraverso la strada `/quote/` del worker, e il CSV dice il rating e se è entrato. Altrimenti il
  Comparatore non stamperebbe più come lo Scanner. Il banco ha già un file di quote finto;
- si rimisurano `PICK_RESA`, `SORPRESA_TAB` e le rese dell'1X2 di `EDGE_BANDS`, che nelle leghe con le quote cambiano, e i
  numeri del maestro senza quote in `QUOTE_RESA`.

**Se non passa**, resta il maestro, e questa sezione dice perché.

**Descrittivi**, che non decidono:
- ogni lega;
- l'R² sulla chiusura del maestro, del rating e del candidato;
- la chiusura stessa contro il maestro;
- `a`, `b`, `c` stimati sul test.

`python3 strumenti/quote-passate.py --scarica-prova`, poi `--prova batch/b94/livello`, rifanno il test.

**Esito: passa.** Le quote dei file `new` sono state scaricate il 10 novembre 2026, dopo il merge della regola (PR #111). Delle
6.472 partite del test, 6.296 hanno il rating; delle altre, 125 hanno una squadra sotto le 6 partite e 51 non sono agganciate a
una riga di football-data con le quote.

| lega | partite | contro il maestro | `z` | prese, maestro → candidato |
|---|---|---|---|---|
| Superligaen | 519 | −10.38‰ | −3.72 | 49.9 → 50.5% |
| Liga MX | 666 | −6.69‰ | −2.01 | 50.8 → 51.4% |
| MLS | 1.568 | −5.41‰ | −2.85 | 47.6 → 47.1% |
| Liga Profesional | 497 | −4.56‰ | −1.39 | 40.8 → 41.0% |
| J. League | 737 | −4.54‰ | −1.88 | 45.0 → 45.3% |
| Allsvenskan | 695 | −4.30‰ | −1.50 | 49.4 → 50.8% |
| Série A brasiliana | 359 | −2.33‰ | −0.50 | 52.1 → 54.0% |
| Eliteserien | 694 | +0.37‰ | +0.14 | 54.8 → 53.6% |
| Bundesliga austriaca | 561 | +1.25‰ | +0.42 | 48.8 → 48.7% |
| **insieme** | **6.296** | **−4.26‰** | **−4.54** | 48.65 → 48.79% (+0.14 ±0.59) |

Le tre condizioni ci sono tutte: `z ≤ −2`, meglio in 7 leghe su 9 (tutte con almeno 100 partite), prese che non calano.
L'effetto è quello dell'esplorazione (−4.03‰).

Descrittivi:
- *l'R² sul log(p1/p2) di chiusura*: maestro 0.825, quote passate 0.877, candidato 0.891;
- *la chiusura stessa* contro il maestro fa −13.48‰ (`z = −7.95`), con le prese a +0.59 ±0.73. Il candidato chiude quasi un
  terzo della distanza fra il maestro e il mercato. Sulle prese nessuno dei due si muove di molto: qui anche il mercato prende
  appena mezzo punto più del maestro;
- *`a`, `b`, `c` stimati sul test*: +0.0049, 0.3298, 0.6852, vicini a quelli fissati.

Cosa vuol dire. Senza le quote della partita, il candidato porta le probabilità più vicino a quelle del mercato e al vero, e
indovina quanto il maestro. Serve a chi analizza le partite prima che escano le quote. Con le quote della partita non aggiunge
niente (vedi *Il rating dalle quote passate*). Nello Scanner dal `b96`: vedi qui sotto.

**Nello Scanner (`b96`).** Scelto dall'utente dopo il test («Si»). Come diceva la regola, «Se passa».
- *Quando entra*: senza le quote dell'1X2 della partita (con le quote vale il mercato, e `QUOTE_COMB` riceve l'1X2 del motore
  come prima), nelle 34 leghe di `QUOTE_FD`, col maestro acceso, e se le due squadre hanno almeno 6 partite con le quote di
  chiusura nella finestra. Altrimenti il verdetto è il maestro, e la card dei modelli e il mega-prompt dicono perché.
- *Da dove* (`quotePassate`, dentro `avviaScanner`, prima del maestro): i file di stagione di football-data dal worker (strada
  `/quote/`, gli stessi delle quote automatiche, in memoria per la sessione), tre per le leghe dei file principali (s−2, s−1 e s,
  la stagione dalla data come per le quote automatiche: da luglio) e il file `new` per le altre. Un file che non arriva entro 12
  secondi non c'è. Nessuna chiamata alla PitchAPI.
- *I nomi* (`_nomeFdQuotePassate`): per le due squadre, le partite già giocate dell'archivio di lega prima del giorno; per ognuna
  le righe di football-data col punteggio uguale entro un giorno, e fra più righe così quella coi nomi più simili (`_simNomi`
  delle quote automatiche, staccata di 0.3). Vince il nome delle ultime 12 partite, con almeno due voti e i due terzi.
- *Il rating* (`quotePassate`) è `rating_quote` di `strumenti/rating-quote.py` sulla finestra s−2..s: le righe in ordine di data
  come lo strumento, i giorni prima del taglio, il cambio di stagione con la regressione e il livello delle squadre uscite.
  - Se nel file c'è la riga della partita stessa (partita già giocata: il backtest, o un'analisi a posteriori), il taglio è il
    suo giorno e la stagione la sua, come nel test.
  - Se non c'è (la partita da giocare), il taglio è il giorno della partita e la stagione l'ultima con righe prima. Alla prima
    giornata di una stagione che il file non ha ancora, il rating resta quello di fine stagione, senza la regressione d'estate:
    le squadre nuove non hanno 6 partite e restano fuori, le altre restano un po' più lontane dalla media.
  - Le righe della stessa coppia entro tre giorni dalla data non entrano mai, per non leggere la partita stessa.
- *L'1X2* (`_QPr`): `lg' = −0.0147 + 0.3599·log(p1/p2) del maestro + 0.6533·rating`, pareggio del maestro, `1` e `2` secondo
  `σ(lg')`. Sono `m1`, `mX`, `m2`: verdetto, doppie chance, confidence, pick, rischio sorpresa, tabellone senza quote, giocate,
  «In breve» e la giornata. La matrice dei gol resta del maestro. `window.QUOTE_PASSATE = 'no'` torna al `b95`.
- *A schermo*: nella card dei modelli la riga «Maestro» (prima del rating), «Verdetto (maestro e quote passate)» e una nota
  (`mdl-qp`) col rating, le partite con le quote delle due squadre e quanto darebbe da solo su 1 contro 2. Nel mega-prompt, sezione
  1, l'1X2 del maestro prima del rating e la stessa nota; il prompt della giornata lo dice una volta nelle note. La card delle
  quote chiama «Senza quote» la riga che fino al `b95` diceva «Motore».
- *Il CSV*: le righe `Quote passate:` (vedi *Leggere un CSV del Comparatore*). Il Comparatore fa lo stesso giro: dal `b96` chiama
  `/quote/` (contratto, punto 11).

**Verificato.**
- *Il codice dello Scanner contro lo strumento del test*: le funzioni dello Scanner fatte girare in Node sui file di football-data
  di `batch/fd` e `batch/fd-nov`, con l'archivio di lega dei CSV del `b94` al posto della PitchAPI, contro `aggancia` e
  `rating_finestre` di `strumenti/quote-passate.py`. Sono 86 file del batch del `b94`, le leghe che hanno le quote di
  football-data: cinque campionati, sette leghe, inglesi e Turchia, le nove del livello, il 2026/27, Cina, Finlandia, Irlanda e
  Romania.
  - Su 23.999 partite il rating c'è da tutti e due, identico entro 9·10⁻¹⁶; su 820 non c'è per nessuno dei due (una squadra
    sotto le 6 partite).
  - Su 106 solo lo Scanner lo dà:
    - gli spareggi e i playoff di fine stagione che football-data non ha (Championship, League One e Two, Eredivisie, Austria,
      Belgio): la riga della partita non c'è, e lo Scanner taglia al giorno della partita;
    - le finali coi supplementari (MLS, Liga MX), dove il punteggio della PitchAPI non è quello di football-data e lo strumento,
      che aggancia per punteggio, non trova la riga;
    - i nomi di `QUOTE_ALIAS` (AGF, OB, FC København), che lo strumento non conosce.
  - Su 2 solo lo strumento: una squadra alla sua prima partita nell'archivio di lega (Forest Green, Rizespor), il cui nome lo
    Scanner non ha da dove agganciare.
  - Su 16 i due prendono strade diverse perché football-data cambia nome a una squadra a metà stagione (Dinamo Bucureşti nella
    Liga I 2025/26, HamKam nell'Eliteserien 2023). Lo Scanner tiene il nome della maggioranza delle ultime 12 partite.
- *Il banco*: la lega finta ha i file di football-data di tre stagioni (nomi un po' diversi, sempre gli stessi per squadra; quote
  di chiusura dai lambda veri con un po' di rumore). Il banco rifà il rating da capo in Node (`ratingAtteso`) e controlla che
  nello Scanner sia identico (nomi agganciati compresi), che il verdetto sia il maestro corretto coi numeri della regola, e che
  nel CSV del batch e dello sweep il rating entri dove deve e coincida al quarto decimale. Al `b96`: copia conforme in tutte le modalità, 0 scritture diverse su 209 e 0 righe del CSV su 134,
  il rating nel CSV in 84 partite su 89 e uguale a quello rifatto da capo. Controllo di potenza: su una copia con `REG` a 0.80 il
  banco fallisce nello Scanner e su 82 partite del CSV.
- *Il batch vero*: Superligaen e Serie A 2026/27, batch automatico del `b96` sulla PitchAPI vera (`batch/b96-prova`):
  - 192 partite su 192 in copia conforme, Elo rifatto identico in tutti e due i file;
  - il rating entra su 182 partite. Nelle altre 10 una squadra ha meno di 6 partite con le quote (8: le neopromosse alle prime
    giornate), o il suo nome non si aggancia (2: una neopromossa alla prima partita);
  - `python3 strumenti/quote-passate.py --schermo batch/b96-prova` rifà le 182 dai file di football-data: rating entro 0.00005,
    1X2 entro 0.08 punti, cioè l'arrotondamento del CSV. Su 7 (AGF, OB, FC København) lo strumento prende la riga coi nomi che ha
    scritto lo Scanner, perché quei nomi passano da `QUOTE_ALIAS`;
  - `maestro.py --schermo` e `corner-differenza.py --schermo` coincidono anche loro.

### Il confronto contro squadre simili

Chiesto dall'utente il 24 ottobre 2026: «dobbiamo affinare il confronto contro squadre simili. Usare più dati e soprattutto
vedere come si possa arrivare a pattern più certi». È la card «Partite simili (KNN) e moduli»: «Torino in casa contro squadre
simili a Monza», coi punti a partita in quelle partite (`getSimilarMatches`, 11 dimensioni, nucleo gaussiano largo quanto la
distanza mediana, emivita 106 giorni). Nello Scanner guarda solo le partite di ruolo fra le ultime 30, quindi una ventina, e
le simili efficaci sono circa 11. Solo esplorazione: il motore non cambia.

**Più dati, e il metro giusto** (`strumenti/simili.py`):
- *I dati*: `/stats` e `/advanced` di tutte le partite di lega di 11 campionati dal 2024/25. Sono i cinque campionati,
  Championship, Eredivisie, Liga Portugal, 2. Bundesliga, First Division A e Premiership scozzese: 17.183 chiamate, nessuna
  fallita, in `batch/stile`.
- *La storia*: per ogni squadra tutte le sue partite precedenti, anche dell'altra sede e delle stagioni prima. In mediana 36,
  invece di una ventina.
- *Lo stile* di ogni squadra prima di ogni partita è la media, con emivita di 106 giorni, di quello che ha fatto e concesso.
  Le partite simili si cercano sul profilo dell'avversario di allora.
- *Il residuo*: i punti veri meno quelli attesi dalla chiusura di football-data. La chiusura è ricalibrata su (`log(p1/p2)`,
  `|log(p1/p2)|`), stimata sulle 18 leghe dal 2019/20 al 2023/24, fuori dal campione: col margine tolto in proporzione i
  favoriti sono sottovalutati, e qualunque misura di forza sembrava battere il mercato per finta. In Serie A, prima della
  ricalibrazione, `z = +1.97`; dopo, `+0.82`.

Il campione sono 6.445 partite con la chiusura e il profilo delle due squadre: casa meno trasferta, su tutte le leghe insieme.

| cosa | correlazione | `z` | leghe col segno giusto |
|---|---|---|---|
| i punti contro le simili (il numero della card), sui punti della partita | +0.344 | +29.5 | 11 su 11 |
| gli stessi, insieme ai punti a partita su tutte | simili +1.32, tutte −0.18 | +7.4 e −0.9 | |
| i punti contro le simili, sul residuo del mercato | −0.006 | −0.5 | 4 su 11 |
| gli stessi, sul residuo dell'Elo dai risultati | +0.010 | +0.8 | |
| gli stessi, sul residuo del rating dalle quote passate | +0.002 | +0.1 | |
| il residuo contro le simili meno quello su tutte (la squadra rende meglio contro quel tipo di avversario che in generale) | +0.015 | +1.2 | 5 su 11 |
| lo stesso con un nucleo largo la metà (12.6 simili efficaci) | +0.015 | +1.2 | 6 su 11 |
| lo stesso con le sole partite nella stessa sede, come lo Scanner | +0.004 | +0.3 | 6 su 11 |
| il residuo su tutte (forma contro il mercato) | −0.020 | −1.6 | 3 su 11 |

- *Il numero della card misura la forza*, e meglio dei punti a partita: pesa di più le partite contro avversari di pari livello.
  Ma è forza che il mercato, l'Elo e il rating dalle quote passate hanno già. Il mercato la usa: rispetto al rating dalle quote
  passate si sposta nella sua direzione (`z = +5.4`, 11 leghe su 11).
- *Un rendimento particolare contro un tipo di avversario non si ripete.* Né col nucleo dello Scanner, né più stretto, né
  nella stessa sede.

**La risposta di ogni squadra allo stile dell'avversario.** Un modo più efficiente di usare gli stessi dati. Per ogni partita,
una ridge del residuo della squadra sullo stile dell'avversario (12 dimensioni: possesso, field tilt, PPDA, altezza difensiva,
velocità diretta, durata delle azioni, palle lunghe, cross, palle recuperate alte, recuperi entro 5 secondi, duelli aerei,
tocchi in area), dalle sue partite precedenti. La previsione per la partita di oggi è casa meno trasferta. Su 5.497 partite,
con 38 partite di storia in mediana, la correlazione col residuo di oggi va da −0.003 a +0.004 secondo la ridge (`z` da −0.2 a
+0.3). Nessuna squadra ha uno stile di avversario che le va storto in modo che si ripeta.

**Gli incastri di stile per tutte le squadre**: i 144 prodotti fra lo stile della casa e quello della trasferta, più i 24 stili da
soli, ridge stimata fuori lega su 7.392 partite.
- *Sui punti, contro il mercato*: R² sempre sotto zero, correlazione fra −0.012 e +0.007.
- *Il mercato li usa?* Sul residuo della chiusura rispetto al rating dalle quote passate gli stili da soli sì (correlazione
  +0.047, `z = +4.1`), gli incastri no (+0.009).

**Squadre simili fra loro: pareggi e gol.** Fra le partite con gli stili più simili (il 20%), pareggi +0.50 punti sopra la
chiusura (±2.36) e Over 2.5 −0.73 (±2.58). Fra le più diverse −0.37 e +1.87 (±2.47). Sulla distanza di stile `z` −0.56 e
+0.84. Lo stile medio delle due squadre, preso uno per uno sui 12, ha al massimo `z = +2.7`: il possesso, con più Over. Su 24
prove è quello che dà il caso.

**30 partite in casa e 30 in trasferta, invece di circa 15** (proposta dell'utente: scaricarne 60 solo per questa card).
Sulle 865 partite in cui tutte e due le squadre hanno almeno 30 partite precedenti nella stessa sede, il nucleo dello Scanner
con le ultime 15 di sede contro le ultime 30:
- *le simili efficaci* passano da 10.9 a 14.0, non a 30, perché l'emivita di 106 giorni pesa poco le partite di un anno e
  mezzo fa; l'errore del numero da circa ±0.40 a ±0.35 punti;
- *coi punti della partita* la correlazione sale da +0.288 a +0.309;
- *sul residuo del mercato* resta zero: −0.004 e +0.004;
- *il rendimento particolare contro quel tipo di avversario* ha il segno sbagliato in tutte e due: −0.088 e −0.076. Su 6.445
  partite era +0.015.

Nello Scanner costerebbe circa 15 partite di sede in più per squadra (60 chiamate), cioè la metà in più alla prima analisi, e la
finestra di 500 giorni andrebbe allargata per la sola card. Non c'è: vedi *Da fare*, la card del KNN.

**Le 30 partite invece della stessa sede, e altre metriche.** Chiesto dall'utente dopo la misura qui sopra: «valutiamo se
conviene contare le 30 partite in totale invece che per ruolo», e se altre metriche danno un profilo migliore. Zero chiamate.
`strumenti/simili-card.py` rifà la card come `getSimilarMatches`: il bersaglio, la deviazione del campione, la copertura, il
nucleo e l'emivita. Il campione sono le 4.112 partite in cui tutte e due le squadre hanno 30 partite di lega nei 500 giorni
prima. «Sede corretta» vuol dire che i punti di ogni partita si spostano dalla media della lega in quella sede alla media nella
sede di oggi.

| la card, casa meno trasferta | coi punti della partita | contro la card di oggi | i punti semplici delle stesse partite | simili efficaci, errore a schermo |
|---|---|---|---|---|
| oggi: la stessa sede, circa 15 partite | 0.294 | | 0.308 | 11.0, ±0.39 punti |
| tutte le 30 | 0.334 | +0.040 ±0.016, 11 leghe su 11 | 0.347 | 21.8, ±0.28 |
| tutte le 30, sede corretta | 0.338 | +0.044 ±0.016, 11 su 11 | 0.349 | 21.8, ±0.28 |
| tutte le 30, sede corretta, l'avversario dal suo profilo prima della partita | 0.351 | +0.058 ±0.018, 11 su 11 | 0.349 | 19.9, ±0.29 |

- *Le 30 in totale convengono, per la card*: legge la forza meglio e con meno rumore, in 11 leghe su 11. Non costa chiamate,
  perché lo Scanner le 30 partite le ha già. La sede corretta aggiunge poco (0.334 → 0.338).
- *La somiglianza non aggiunge niente ai punti semplici.* La card di oggi fa un po' peggio dei punti a partita delle stesse
  partite (0.294 contro 0.308, −0.014 ±0.011), perché pesa di più una parte di loro. Con le 30 è lo stesso (−0.012 ±0.009).
- *Le altre metriche*, tutte con le 30 e la sede corretta (coi punti della partita; sopra l'Elo e i punti semplici):
  - il profilo dell'avversario prima di quella partita, al posto dei suoi numeri in quella partita: 0.351, `z` +1.79. Raggiunge
    i punti semplici, non li supera. Costerebbe le statistiche di tutte le partite della lega (circa 700 chiamate a stagione):
    lo Scanner scarica solo le storie delle due squadre;
  - solo la forza (npxg e npxga) 0.348, le 12 di stile 0.349, il rating dalle quote passate dell'avversario 0.347, il suo Elo
    (zero chiamate) 0.342. Sopra l'Elo niente: `z` da −0.3 a +1.6;
  - sul residuo del mercato tutte fra −0.002 e +0.006.
- *Trovato strada facendo.* In `KNN_DIMS` tocchi in area, ingressi nell'ultimo terzo e recuperi entro 5" si leggono dalla
  squadra stessa (`own: 'tch_box'`…), non dall'avversario di allora come le altre otto dimensioni. Quella parte del confronto
  dice «partite in cui la squadra ha fatto tanto in area», non «avversari che fanno tanto in area». Prenderli dall'avversario non
  cambia niente (0.288 con la stessa sede, 0.335 con le 30): sono rumore in tutte e due le forme. Nella card sono corretti dal
  `b90`; nelle probabilità del KNN no.
- *Le probabilità del KNN*, che escono dagli xG contro le simili, con le 30 seguono meglio i gol: correlazione 0.370 → 0.406.
  Con l'avversario descritto dal suo profilo o dal suo rating, gli xG pesati per somiglianza aggiungono qualcosa agli xG
  semplici sopra l'Elo (`z` +3.4–3.8). Sono gli xG corretti per la forza degli avversari, cioè l'idea del rating sugli xG, che
  sopra il motore non ha passato il test (vedi *Il rating sugli xG: la regola*). Sul residuo del mercato zero (da +0.001 a
  +0.008).

**Cosa vuol dire.**
- Con più dati il quadro è certo, ma all'opposto di quello sperato: gli incastri fra squadre simili non ci sono, al livello che
  questi dati vedono. Il coefficiente è zero con un errore di ±0.2.
- Il numero della card è una misura della forza, utile da leggere ma già dentro il verdetto. Con una ventina di partite di
  ruolo e 11 simili efficaci ha un errore di circa ±0.4 punti a partita: le differenze che sembrano un pattern sono quasi tutte
  rumore. Con tutte le 30 partite l'errore scende a ±0.28, ma la somiglianza resta inutile: i punti a partita semplici delle
  stesse partite dicono lo stesso.
- Non alza le prese, né con le quote né senza.

**Nello Scanner (`b90`).** L'utente: «voglio solo che prenda le metriche giuste e magari altre per prendere le simili nelle
ultime 30. Sarà uno studio mio nel caso, però voglio che sia corretto», e che non incida da nessun'altra parte.

*La scelta*, sull'emulazione (`strumenti/simili-card.py`, stesse 4.112 partite, coi punti della partita):

| la card | coi punti | contro la card del `b89` | simili efficaci, errore |
|---|---|---|---|
| `b89`: la stessa sede, 11 numeri (tre della squadra) | 0.294 | | 11.0, ±0.39 |
| le 30, sede corretta, 11 numeri dell'avversario | 0.335 | +0.041 ±0.016, 11 leghe su 11 | 21.5, ±0.28 |
| **la stessa, più l'Elo dell'avversario con peso 1.5 (`b90`)** | **0.339** | **+0.045 ±0.016, 11 su 11** | 21.7, ±0.28 |
| la stessa, Elo con peso 3 / 6 / 12 | 0.341 / 0.343 / 0.345 | | |
| i punti semplici delle stesse 30, sede corretta | 0.349 | | |

Il peso dell'Elo non ha un ottimo interno: più pesa, più la card diventa la media semplice delle 30. Si è preso 1.5, il peso
delle due dimensioni più forti (NPxG fatti e concessi), così l'Elo è una dimensione fra le altre e non le schiaccia. L'Elo
dell'emulazione è rifatto dai punteggi di football-data; quello dello Scanner dall'archivio della PitchAPI.

*Cosa calcola* (`similiCard`, accanto a `getSimilarMatches`, zero chiamate):
- *le partite*: le ultime 30 di lega della squadra (`overall`), in casa e fuori;
- *le dimensioni* (`KNN_CARD_DIMS`): le 11 di `KNN_DIMS`, ma tocchi in area, ingressi nell'ultimo terzo e recuperi entro 5"
  dell'avversario (`opp_tch_box`, `opp_f3_entries`, `opp_cp_regains`), più il suo Elo prima di quella partita, peso 1.5;
- *il bersaglio*: per le 11 quello di sempre (la media dell'avversario di oggi, ristretta verso la sua sede), per l'Elo il suo
  Elo di oggi, quello della card dell'Elo;
- *il peso di ogni partita*: come `getSimilarMatches` (nucleo largo quanto la distanza mediana, emivita di 106 giorni,
  copertura). La deviazione di ogni dimensione è sulle 30;
- *i punti*: quelli di ogni partita più la media della lega nella sede di oggi meno quella nella sede di allora (`puntiSede`,
  sull'archivio prima del giorno, almeno 30 partite; senza, i punti restano quelli veri e la legenda non lo dice).

*Cosa serviva al motore*, tutte aggiunte che non cambiano nessun numero:
- `opp_tch_box` in `aggregaTeam`, dalle stesse fonti di `tch_box` (`/advanced`, poi `/stats`). `tch_box_ag`, solo da `/stats`,
  resta com'è perché lo usa `predictStat`;
- l'id della partita in `matchInfo`;
- `ELO.pre`: i due rating prima di ogni partita, presi nel ciclo di `buildGlobalElo` dopo la regressione dello stacco.

*A schermo*: il titolo senza «in casa» e «in trasferta»; sotto, le sei partite che pesano di più, ognuna con la sede, «simile»
(il nucleo, 100% alla stessa distanza dell'avversario di oggi) e «pesa» (la parte del numero che viene da lì: una partita molto
simile ma vecchia pesa poco), l'Elo dell'avversario di allora e cinque suoi numeri con lo scarto da quello di oggi; in fondo i
punti contro le simili col loro errore (±1.3/√n efficaci), quante partite valgono, e i punti su tutte le 30. La legenda dice
cosa entra e quanto vale. Fino al `b89` «somiglianza» era `exp(−d²/2)`, senza il nucleo, e la legenda diceva «5 dimensioni»
quando erano 11.

*Cosa non cambia*: le probabilità del KNN (riga «KNN Storico», doppie chance, Goal e Over del KNN, CSV), che restano su
`getSimilarMatches`, e il resto della card (i moduli).

*Verificato*:
- il banco col motore `b89`: 7 scritture diverse su 204, tutte della card (titoli, rendimento, liste, legenda), e nel CSV solo
  il certificato;
- un controllo nella pagina sulla lega finta, che rifà la card a mano (medie di sede dall'archivio, lato dell'avversario
  dall'archivio, Elo da `ELO.pre`, nucleo): su 6 casi punti, punti su tutte, ordine e pesi coincidono. Col lato dell'Elo
  sbagliato apposta fallisce su 6 su 6;
- le schermate a 390px (`strumenti/schermate.js` ha ora `numeri-simili`): nessun errore, 0 px di scorrimento.

`python3 strumenti/simili.py "ITA:Serie A=2024/2025,2025/2026,2026/2027" …` rifà tutto in un minuto sugli 11 campionati, dopo
`--scarica` e `strumenti/rating-quote.py --scarica`. `strumenti/simili-card.py`, con gli stessi argomenti, rifà le 30 partite e le altre metriche in un
minuto e mezzo.

### Il maestro mercato: la regola

Scritta l'11 ottobre 2026, prima di aprire le leghe del test: di quei file, per questa domanda, non si è letta nessuna
riga. Chiesta dall'utente: «io voglio migliorare il mio motore… sei tu che devi cercare in lungo e largo una soluzione».

**Cosa si è cercato prima**, sulle 12 leghe di `batch48` e `batch4` (solo esplorazione, nessuna regola):
- *Gol sottodispersi* (COM-Poisson, la varianza sotto la media). Dato il lambda la varianza dei gol è 0.96–0.97 della
  media, quasi Poisson: col parametro migliore (ν 1.05) il risultato esatto migliora di 0.43‰ e l'Over peggiora.
  Niente.
- *Pi-rating* (Constantinou e Fenton) al posto dell'Elo, e un Dixon-Coles di lega stimato ogni giorno sui gol. Sopra
  Elo e modello con pesi liberi aggiungono −0.98‰ (`z = −1.96`) e −0.03‰. I gol, l'Elo li sa già.
- *Il ritmo dei gol che cambia col punteggio e col minuto* (Dixon e Robinson, 1998), stimato sui minuti dei gol di 19.230
  partite di 24 leghe: chi è avanti di uno segna il 9% meno, e il ritmo sale del 50% dalla prima mezz'ora all'ultima.
  Contro la matrice di ruolo, fuori lega: risultato esatto −1.14‰ (`z = −2.20`), differenza reti −0.85‰. Poco.
- *Dove il motore perde contro il mercato.* La distanza è uguale in tutta la stagione: +10 / +26‰ per fascia di
  giornate, le prime 6 giornate non pesano più delle altre. Il mercato non sa solo i mercati estivi: valuta meglio le
  squadre sempre.

**L'idea.** Il mercato è un bersaglio molto meno rumoroso del risultato: una partita finisce 1, X o 2, il mercato dice
quanto valeva. Si stima come il mercato pesa quello che il motore già sa, e poi lo si usa senza quote. Tecnicamente è
una distillazione: una regressione ridge dalle variabili del motore alle quantità del mercato, invece che ai risultati.
Il motore non vede le quote: le impara una volta, e poi fa da solo.

**L'esplorazione**, sulle 14 leghe coi file principali di football-data (`batch48`, `batch4`, `batch/2627`,
`batch/nuove`: 16.071 partite con le quote di chiusura di 1X2 e Over 2.5), fuori lega, contro il motore:

| | 1X2 | prese | risultato esatto | Over 2.5 | Goal | differenza reti |
|---|---|---|---|---|---|---|
| imparando dal mercato, 65 variabili | −4.20‰ (`z = −6.11`), 14 su 14 | 50.58 → 51.27% | −12.93‰ (`z = −9.9`), 14 su 14 | −4.19‰ (11 su 14) | −3.40‰ (13 su 14) | −6.14‰ (14 su 14) |
| la stessa cosa sulle 12 leghe, con tutte le 233 righe del CSV | −5.37‰ | 51.04 → 51.81% | | | | |
| imparando dai risultati, 233 righe | −1.65‰ (`z = −1.27`) | | | | | |
| il mercato stesso (il tetto) | −17.40‰ | | −33.47‰ | −10.68‰ | −5.17‰ | −22.25‰ |

- Con le stesse variabili, imparare dal mercato vale tre volte imparare dai risultati, e non si adatta al rumore.
- Chiude un quarto della distanza dal mercato sull'1X2 e il 40% sul risultato esatto.
- *Nel tempo*: allenato sul 2023/24–2024/25 e misurato dopo (5.691 partite), 1X2 −4.13‰ (`z = −3.45`), risultato
  esatto −14.45‰ (`z = −6.6`).
- *Le formazioni* (peso, gol e cambi degli assenti, allenatore) le pesa anche il mercato, ma valgono poco: senza, l'1X2
  passa da −4.54 a −4.16‰. Nello Scanner prima del fischio sono spesso solo probabili, e il backtest le ha sempre
  confermate: fuori dal candidato, come il riposo (−4.20 senza nessuno dei due).
- Il ridge fa come gli alberi (gradient boosting −5.42‰ sull'1X2, −12.27‰ sull'esatto). Il pi-rating non aggiunge
  niente. L'1X2 ricavato dai lambda imparati vale meno di quello imparato direttamente (−3.33 contro −4.54‰). Una
  ritaratura sui risultati aggiunge −0.25‰, una scala sui lambda niente: fuori dal candidato.

**Il candidato, con tutto fissato** (`strumenti/maestro.py`, numeri in `strumenti/maestro_regola.json`, stimati su
tutte le 16.071 partite):
- *Le variabili*, 65, tutte del motore e tutte nel CSV:
  - log-odds dell'Elo e del modello, differenza Elo, HFA, rating delle due squadre;
  - i lambda di ruolo (col livello del `b63`) e completi, `rho`, il lambda dai tiri in porta, i rigori;
  - attacco e difesa delle due squadre, le medie gol di lega, la pendenza dell'Elo;
  - le partite di ruolo e della serie dell'Elo;
  - differenza e somma delle statistiche previste delle due squadre (NPxG, xG, xGOT, tiri in porta, corner, possesso,
    tocchi in area, big chances e sprecate, gol, xG da palla inattiva, falli, gialli, field tilt, PPDA, ingressi
    nell'ultimo terzo, altezza difensiva);
  - Over 2.5, Goal e 1 contro 2 della matrice di ruolo, e l'1X2 del motore.

  Standardizzate con media e deviazione dell'allenamento; una variabile mancante prende la mediana dell'allenamento.
- *Le uscite*, quattro, con la ridge (`α` 10): `T1 = log(p1/pX)` e `T2 = log(p2/pX)` dell'1X2 del mercato senza
  margine (in proporzione), e il log dei due lambda della matrice allineata a 1X2 e Over 2.5 del mercato (`b57`).
- *Senza quote*: 1X2 = softmax(T1, 0, T2); gol = Dixon-Coles 11×11 coi due lambda `exp(T3)`, `exp(T4)` e il `rho` del
  motore, da cui risultato esatto, Over/Under, Goal, multigol, handicap.

**I dati del test**: i risultati delle partite in copia conforme di `batch/livello` (9 leghe: Bundesliga austriaca,
Superligaen, Liga MX, Eliteserien, Allsvenskan, MLS, J. League, Liga Profesional, Série A brasiliana) e dei tre batch del
`b74` (`batch/lontane`, `batch/anno2026`, `batch/europa2526`: 25 leghe, fuori la Super League 1 greca 2025/26 e la
Saudi Pro League 2023/24). Circa 13.600 partite di 34 leghe, nessuna fra quelle dell'allenamento. Non servono quote: si
misura sul risultato.

**Il metro e quando passa.** Appaiato partita per partita contro quello che il motore stampa oggi.
- *1X2*: logloss dell'1X2 del maestro contro quello del motore. Passa con `z ≤ −2`, meglio in più di metà delle leghe con
  almeno 100 partite, e le prese del pick che non calano oltre −2 errori standard.
- *Gol*: logloss del risultato esatto della matrice del maestro contro la matrice di ruolo del motore. Passa con `z ≤ −2`
  e meglio in più di metà delle leghe con almeno 100 partite, se Over 2.5 + Goal insieme non peggiorano sull'insieme.

Sono due test, e ognuno decide per sé.

**Se passano.** Nello Scanner una manopola (`MAESTRO`, che a `'no'` torna a oggi) e le 65 variabili calcolate dalle
stesse variabili da cui le prende il CSV:
- *se passa l'1X2*: l'1X2 del verdetto, le doppie chance e le confidence vengono dal maestro;
- *se passano i gol*: la matrice dei gol, cioè Over/Under, Goal, multigol, risultato esatto, handicap e tempi dei gol.

Va rimisurato, sulle probabilità nuove, tutto quello che ne dipende:
- `PICK_RESA` (soglie e rese per lega) e `SORPRESA_TAB`;
- le rese del tabellone senza quote (`EDGE_BANDS`, 1X2 e gol) e la retta della confidence dei binari;
- `QUOTE_COMB` e `QUOTE_OU`, che combinano il motore col mercato.

Se uno dei due non passa, quella parte resta com'è, e questa sezione dice perché.

**Descrittivi**, che non decidono: Over 1.5, 2.5, 3.5, Goal e differenza reti uno per uno; ogni lega; la taratura del
pick per fascia; il pareggio previsto; Over e Goal previsti contro il reale. `python3 strumenti/maestro.py --prova
batch/livello batch/lontane batch/anno2026 batch/europa2526` rifà il test; `--allena` rifà i numeri del candidato.

**Esito: passano tutti e due.** 13.592 partite di 33 leghe, tutte con almeno 100 partite. La regola diceva 34 contando
anche la Super League greca, che però aveva esclusa: i dati sono quelli descritti.

| test | maestro contro motore | `z` | leghe meglio | esito |
|---|---|---|---|---|
| 1X2 | −4.37‰ | −5.30 | 25 su 33 | **passa** (prese 48.71 → 48.95%, +0.24, `z = +1.15`) |
| risultato esatto | −13.41‰ | −8.88 | 31 su 33 | **passa** (guardia Over 2.5 + Goal −5.44‰, `z = −3.76`) |

Gli altri mercati della matrice, solo descrittivi:

| mercato | maestro contro motore | `z` | leghe meglio |
|---|---|---|---|
| Over 1.5 | −2.96‰ | −3.77 | 29 su 33 |
| Over 2.5 | −3.50‰ | −3.79 | 26 su 33 |
| Over 3.5 | −4.24‰ | −4.51 | 25 su 33 |
| Goal | −1.93‰ | −2.69 | 24 su 33 |
| differenza reti | −8.14‰ | −7.80 | 28 su 33 |

Sono i numeri dell'esplorazione (1X2 −4.20, esatto −12.93‰) su leghe che il maestro non ha mai visto, lontane da
quelle dell'allenamento: Asia, Americhe, seconde serie europee.

Descrittivi:
- *1X2 per lega*: peggio in 8 leghe su 33. Le più lontane sono la Liga 1 peruviana (+12.3‰) e la Challenge League
  svizzera (+12.3‰), su 244 e 178 partite. Le più vicine al motore sono la Superligaen (+1.3‰) e la Liga I (+1.0‰).
- *Gol per lega*: peggio sul risultato esatto solo in Colombia (+23.7‰) e in Perù (+19.3‰), dove peggiorano anche Over
  e Goal (+14 / +22‰). Trovato dopo, senza spiegazione: due leghe sudamericane a calendario solare, con una stagione sola.
- *La taratura del pick*: col maestro sotto il 45% previsto 40.2 ed esce 40.6; 45–55% 49.7 e 50.2; 55–65% 59.2 e 58.4;
  sopra il 65% 71.0 ed esce 76.0. Il motore: 40.4 e 40.6, 49.6 e 48.7, 59.2 e 57.7, 70.7 e 73.6. In cima restano tutti e
  due timidi.
- *Il pareggio* previsto 26.1% (motore 25.8%), reale 25.6%.
- *Over 2.5* previsto 51.5% (motore 53.1%), reale 52.8%; *Goal* 53.1% (motore 54.3%), reale 54.7%. Il maestro sta un
  punto e mezzo sotto il vero, il motore mezzo punto sopra, e il maestro prevede meglio lo stesso: ordina meglio.

Si mette nello Scanner (`b77`), con quello che la regola diceva di rimisurare.

**Nel motore (`b77`).** `window.MAESTRO = 'si'` (`'no'` torna al `b76`), coi numeri di `MAESTRO_REG`, uguali a
`strumenti/maestro_regola.json`.
- *Dove.* Il blocco sta fra l'ensemble del motore (`m1e`, `mXe`, `m2e`) e l'1X2 stampato (`m1`, `mX`, `m2`).
- *Le variabili.* Ognuna viene dalla stessa variabile da cui il Comparatore scrive la riga del CSV: `__ELO_DEBUG_OVER`,
  `__UNIT_DEBUG`, `__SCOPE_DEBUG`, `__GOALS_DEBUG`, `__ELO_TREND`, i lambda di ruolo e completi, la matrice di ruolo
  del motore. Le statistiche previste sono quelle di `cmpExtractPrev`, con la sua media che dà `null` su un elenco
  vuoto: quella del motore dà 0, e su una squadra senza partite di ruolo lo Scanner leggeva 0 dove il CSV aveva la
  media generale.
- *Le statistiche previste* (`__PRED_STATS`) ora si calcolano prima del maestro: non dipendono dall'1X2.
- *Le uscite.* Col maestro acceso:
  - 1X2, doppie chance e confidence vengono dal maestro;
  - la matrice dei gol `dcMat`, e con lei `lamH_mix`/`lamA_mix`, multigol, handicap, risultati esatti, il totale dei
    tempi dei gol e il primo gol, viene dai suoi lambda;
  - Goal e Over del tabellone e dei badge escono da `probsFromMatrix(dcMat)`;
  - i badge delle doppie chance prendono le doppie chance del verdetto (`m1 + mX`…), non più quelle del Dixon-Coles di
    ruolo.
- *Le card del motore.* «Ruolo e generale» e i modelli restano la descrizione dei rami del motore, e la spunta non
  c'è più. La card dei modelli ha due righe nuove: «Ensemble del motore» accanto a «Verdetto (maestro)», e il verdetto
  per doppie chance, Goal e Over.
- *Le quote.* `__QUOTE_CTX` porta l'1X2 del motore (`pm`), che resta l'ingresso di `QUOTE_COMB`, e i lambda del
  maestro (`lam`).
- *Il CSV.* Esporta l'1X2 e i lambda di ruolo del motore prima del maestro (righe `Maestro: …`, da `__MAESTRO_DEBUG`).
  Lo strumento li legge al posto di `1`, `X`, `2` e `Ambito: lambda … (ruolo)`, che dal `b77` sono del maestro: così si
  può riallenare dai CSV nuovi.

**Rimisurato**, con le previsioni fuori lega sulle leghe dell'allenamento e coi numeri registrati sulle altre
(`python3 strumenti/maestro.py --rimisura`):
- `PICK_RESA`: tabella in *Stato attuale*. In `fuori` restano 34 leghe con almeno 50 partite col pick sopra il 55%:
  - escono K League 1 (49), Serie B brasiliana (32), 1. liga slovacca (45), USL Championship (48) e la Liga de Primera
    cilena (45);
  - entra la Premier Division irlandese (50).

  Dal `b95` sono 37: rientrano K League 1, Liga de Primera cilena e USL Championship, e il 2026 delle leghe a calendario solare
  è rifatto con le partite fino al 31 ottobre (vedi *Il ristudio del batch del `b94`*).
- `SORPRESA_TAB`, sulle stesse 23.278 partite. Il maestro ha già messo nelle probabilità il disaccordo fra modello ed
  Elo: residuo dello sfavorito −0.54 ±1.46 col disaccordo, −0.87 ±0.59 con l'accordo (col motore +2.39 e −0.29).
  ALTO resta solo con lo sfavorito al 35% o più e il disaccordo (36.0% su 652 partite, una su 35).
- `EDGE_BANDS`, 1X2 e gol, sui cinque campionati (FORTE / GIOCABILE / MARGINALE, guadagno sopra il giocarlo sempre):
  - 1X2 +29.5 / +17.1 / +9.0 (motore +27.6 / +15.5 / +8.3);
  - gol +24.3 ±11.6 (55 proposte) / +13.2 ±3.5 (744) / +6.8 ±1.9 (2.801), contro +0.3 / +7.4 / +3.1 del motore;
  - i numeri non cambiano;
  - la proposta in cima rende +16.97 contro +16.78.
- *La retta dei binari* regge: errore massimo 1.7 punti per fascia (70–80%: retta 76.1, esce 74.5). Resta.
- `QUOTE_RESA`:
  - il pick del motore senza quote ora esce il 51.7% (era 51.0);
  - motore e mercato non sono d'accordo nell'8.8% delle partite (era 11.1), e lì il maestro prende il 28.3%, il mercato
    il 42.1%.
- `QUOTE_OU_RESA`: il lato più probabile dell'Over/Under senza quote esce il 57.6% (era 56.5% sulle stesse partite; il
  55.6% del `b57` era senza il livello dei gol).
- Restano com'erano:
  - `QUOTE_COMB`, `QUOTE_OU` (il motore pesa 0.004), la matrice allineata, `SORPRESA_QUOTE_TAB`, `EDGE_BANDS_QUOTE` e
    `TAB_QUOTE_RESA`: con le quote vale il mercato, e `QUOTE_COMB` riceve sempre l'1X2 del motore;
  - il ROI di `QUOTE_OU_RESA.valore` (giocare dove il motore si discosta dal mercato) è del `b57` e non è rimisurato.

**Verificato.** `python3 strumenti/maestro.py --schermo <cartella>` rifà dalle variabili del CSV, coi numeri della
regola, l'1X2 e i lambda che lo Scanner ha stampato. Sul batch finto del `b77` (89 partite) stanno entro 0.094 punti e
0.0025, cioè l'arrotondamento del CSV. Controllo di potenza: con un coefficiente spostato di 0.05 escono 2.15 punti, e lo
strumento esce con 1.

### Il maestro coi bersagli di Shin: la regola

Scritta il 16 ottobre 2026, prima di aprire i dati del test: per questa domanda, delle leghe del test non si è letta
nessuna riga. È una delle sei proposte a zero chiamate discusse con l'utente («parti con corner e Shin»).

**Perché.** Il maestro (`b77`) impara dal mercato l'1X2 di chiusura col margine tolto in proporzione (`1/q` normalizzato).
Così il favorito risulta meno probabile di quanto è, e il maestro ne eredita la timidezza. Sulle 14 leghe del maestro:
- sopra il 65% il mercato in proporzione prevede 73.5% ed esce il 77.2%;
- il maestro, fuori lega, ha pendenza 1 contro 2 di 1.12 sui risultati: sopra il 65% prevede 73.0% ed esce il 76.3%;
- sulle 24 leghe dà agli sfavoriti in media 0.8 punti di troppo.

Il metodo di Shin toglie il margine supponendo che il bookmaker si difenda da una quota `z` di scommettitori informati, e
carica più margine sugli sfavoriti. Per ogni partita `z` si trova per bisezione, finché le tre probabilità sommano a 1.

**L'esplorazione**, sulle 14 leghe del maestro (16.071 partite), fuori lega, sui risultati, contro il maestro del `b77`:
- *A, solo i bersagli dell'1X2* (`T1`, `T2` da Shin, i lambda come prima): 1X2 −0.51‰ (`z = −3.03`), meglio in 10 leghe
  su 14, prese +0.02 punti. La pendenza scende da 1.12 a 1.06, e sopra il 65% prevede 73.6% ed esce il 75.0%;
- *B, anche i lambda* della matrice allineata col `log(p1/p2)` di Shin: stesso 1X2, ma risultato esatto +0.47‰ (`z =
  +2.14`) e Goal +0.48‰ (`z = +3.92`). Scartata;
- *il metodo della potenza* sui bersagli dell'1X2: −0.53‰, ma `z = −2.16` e solo 7 leghe su 14;
- *nella card delle quote* niente: `QUOTE_COMB` ricalibra già (vedi *Cosa è già stato provato*).

**Il candidato, con tutto fissato**: il maestro della variante A, `strumenti/maestro_regola_shin.json` (`python3
strumenti/maestro-shin.py --allena`, stimato su tutte le 16.071 partite). Le variabili, le medie, le deviazioni, le mediane
e le colonne dei due lambda sono identiche a `maestro_regola.json`. Cambiano solo le due colonne di `T1` e `T2`. Senza
quote, 1X2 = softmax(`T1`, 0, `T2`) come nel `b77`.

**I dati del test**: le 33 leghe del test del maestro (`batch/livello`, `batch/lontane`, `batch/anno2026`,
`batch/europa2526`; 13.592 partite). Lì si sono misurati il maestro (`b77`) e la pressione (`b82`), mai il margine.

**Il metro e quando passa.** La logloss 1X2 sui risultati, maestro di Shin contro quello del `b77`, appaiata partita per
partita. Passa se:
- scende con `z ≤ −2`;
- è meglio in più di metà delle leghe con almeno 100 partite;
- le prese del pick non calano oltre −2 errori standard.

I gol non cambiano: i lambda sono gli stessi. Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −2.8: il test è
al limite della potenza.

**Se passa.** Nello Scanner `MAESTRO_REG` prende le colonne di `T1` e `T2` di Shin, con una manopola che torna al `b77`. Si
rimisura quello che dipende dall'1X2 del maestro: `PICK_RESA`, `SORPRESA_TAB`, le rese dell'1X2 di `EDGE_BANDS`, e i numeri
del maestro senza quote in `QUOTE_RESA`. Con le quote non cambia niente: `QUOTE_COMB` riceve l'1X2 del motore. Se non
passa, resta il `b77`, e questa sezione dice perché.

**Descrittivi**, che non decidono: ogni lega, la taratura del pick per fascia, lo sfavorito previsto contro quello che
vince. `python3 strumenti/maestro-shin.py --prova batch/livello batch/lontane batch/anno2026 batch/europa2526` rifà il
test; senza argomenti rifà l'esplorazione.

**Esito: non passa.** 13.592 partite di 33 leghe, tutte con almeno 100 partite:
- 1X2 −0.14‰ (`z = −0.81`), meglio in 16 leghe su 33;
- prese 48.95 → 48.97%;
- il risultato esatto è identico (i lambda sono gli stessi).

Resta il maestro del `b77`.

*Perché, trovato dopo.* Sulle leghe del test il maestro del `b77` non era timido con gli sfavoriti: li dava al 25.53%, e
vincono il 25.52%. Quello di Shin li dà al 25.10%, cioè un po' troppo sicuro. Per fascia del pick, previsto contro uscito:

| pick | `b77` | Shin |
|---|---|---|
| sotto il 45% | 40.2 / 40.6 | 40.3 / 40.3 |
| 45–55% | 49.7 / 50.2 | 49.6 / 49.4 |
| 55–65% | 59.2 / 58.4 | 59.2 / 57.7 |
| sopra il 65% | 71.0 / 76.0 | 71.4 / 73.4 |

Shin raddrizza la fascia alta e sposta le altre: la timidezza vista sulle 14 leghe del mercato non si ripete lontano da lì.

### Il rating di pressione: la regola

Scritta l'11 ottobre 2026, prima di aprire i dati del test: dei tiri e della pressione delle leghe del test non si è letta
nessuna riga (lo scarico è ancora in corso). Cercata per migliorare il maestro senza quote, dopo il `b77`.

**I dati nuovi.** `strumenti/tiri.py --scarica` prende dalla PitchAPI, per ogni partita dell'archivio di lega dei batch:
- i tiri uno per uno (`/shots`: minuto, xG, xGOT, situazione, porta, area, giocatore);
- la curva di pressione (`/momentum`: un valore al minuto, positivo quando spinge la casa);
- i gol degli eventi (`/events`).

Una chiamata per endpoint e per partita, in `batch/tiri` e `batch/eventi`, fuori da git; rilanciare riprende. La pressione
c'è dal 2023/24 in tutte le 14 leghe del maestro; nel 2022/23 dal 25 al 70% delle partite, prima quasi mai.

**L'esplorazione**, sulle 14 leghe del maestro (16.071 partite con le quote), fuori lega: il maestro con le variabili nuove
contro il maestro, sul risultato.

| variabili, dalle ultime 30 partite delle due squadre | 1X2 | `z` | risultato esatto |
|---|---|---|---|
| NPxG contati dai tiri | +0.01‰ | +0.67 | +0.10‰ |
| xG per stato del punteggio (pari, avanti, dietro, per 90') | −0.02‰ | −0.49 | −0.01‰ |
| qualità dei tiri (xG per tiro, occasioni da 0.3 o più, numero di tiri) | −0.20‰ | −1.38 | −0.22‰ |
| palle inattive | −0.02‰ | −0.57 | −0.04‰ |
| portiere e finalizzazione (gol meno xGOT, gol meno xG) | +0.00‰ | +0.25 | +0.01‰ |
| pressione media | −0.86‰ | −4.24 | −0.71‰ |
| pressione a punteggio pari | −0.74‰ | −3.74 | −0.57‰ |
| rating sugli xG, corretto per l'avversario (passo 0.05) | −0.31‰ | −2.50 | −0.42‰ |
| **rating di pressione, corretto per l'avversario (passo 0.15)** | **−1.46‰** | **−5.16** | **−1.67‰** |

- Stato del punteggio, qualità dei tiri e palle inattive il maestro li sa già: le 65 variabili spiegano dal 55 al 95% della
  loro varianza. Portiere e finalizzazione non si ripetono, come già misurato.
- La pressione no: è il dominio del campo minuto per minuto, che né gli xG né l'Elo misurano. Corretta per l'avversario
  passando per tutte le partite della lega, come l'Elo, vale quasi il doppio della media delle due squadre.
- Contro il mercato non aggiunge niente (fuori lega +0.08‰, peso dato il mercato +0.04): le quote la sanno già. Serve dove le
  quote non ci sono, cioè al maestro.

**Il candidato, con tutto fissato** (`strumenti/pressione.py`, numeri in `strumenti/pressione_regola.json`):
- *Il rating.* Per ogni lega, in ordine di orario sull'archivio del database: la pressione della partita (la media della
  curva) ~ `R_casa − R_trasf + H`. Dopo ogni partita con la pressione, con `e` = pressione meno prevista: `R_casa += 0.15·e`,
  `R_trasf −= 0.15·e`, `H += 0.03·e`. `H` parte da 3.5, i rating da 0; le partite senza pressione non muovono niente.
- *La variabile* è `R_casa − R_trasf` prima della partita. Manca se una delle due squadre ha meno di 6 partite con la
  pressione nell'archivio.
- *Il maestro con la pressione*: 66 variabili (le 65 del `b77` più questa), ridge `α` 10, stimato su tutte le 16.071
  partite, con la variabile alla mediana dove manca (il 4%). Per deviazione standard del rating (10.2 punti di pressione)
  sposta `T1` di +0.101, `T2` di −0.086, i log dei due lambda di +0.053 e −0.053.
- *Dove la variabile manca* resta il maestro del `b77`.

Con la definizione della regola, fuori lega:
- 1X2 −1.21‰ (`z = −4.77`, 13 leghe su 14), risultato esatto −1.22‰ (`z = −3.97`, 12 su 14), Over 2.5 + Goal 0.00‰;
- il passo 0.05 / 0.10 / 0.15 / 0.20 / 0.30 dà −0.73 / −1.12 / −1.21 / −1.16 / −0.94‰: ottimo interno;
- nelle due metà −1.25‰ (2023/24–2024/25, `z = −3.96`) e −1.12‰ (dal 2025/26, `z = −2.65`); allenato fino al 2024/25 e
  misurato dopo −1.17‰ (`z = −2.68`);
- prese 51.27 → 51.58% (`z = +2.94`). Il rating correla 0.79 con la differenza di Elo.

**I dati del test**: le 33 leghe del test del maestro (`batch/livello`, `batch/lontane`, `batch/anno2026`,
`batch/europa2526`, 13.592 partite). Dei loro risultati si è guardato il maestro; tiri e pressione mai. Dove una lega non ha
la pressione il rating manca, e lì resta il maestro.

**Il metro e quando passa**, appaiato partita per partita contro il maestro del `b77`; due test, ognuno decide per sé.
- *1X2*: logloss. Passa con `z ≤ −2`, meglio in più di metà delle leghe con almeno 100 partite col rating, e le prese del
  pick che non calano oltre −2 errori standard.
- *Gol*: logloss del risultato esatto. Passa con `z ≤ −2` e meglio in più di metà delle stesse leghe, se Over 2.5 + Goal
  insieme non peggiorano.

Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −4 se la pressione c'è quasi ovunque, intorno a −3 se c'è su
metà delle partite.

**Se passano.** Nello Scanner:
- la pressione media di ogni partita di lega del database: una chiamata a `/matches/{id}/momentum` per partita la prima
  volta (circa 1.100 per una lega da 20 squadre con tre stagioni), tenuta nel browser come un numero per partita; dopo,
  solo le partite nuove;
- il rating e il maestro con la pressione, con una manopola (`'no'` torna al `b77`);
- il Comparatore fa lo stesso (una chiamata in più per partita d'archivio nel batch) e il CSV esporta il rating;
- si rimisura quello che dipende dal maestro: `PICK_RESA`, `SORPRESA_TAB`, `EDGE_BANDS` per 1X2 e gol.

Se non passano, resta il `b77`, e questa sezione dice perché.

**Descrittivi**, che non decidono: la copertura e le differenze per lega; Over 1.5, 2.5, 3.5, Goal e differenza reti; il
confronto sulle sole partite col rating. `python3 strumenti/pressione.py` rifà l'esplorazione, `--allena` i numeri del
candidato, `--prova batch/livello batch/lontane batch/anno2026 batch/europa2526` il test (dopo `strumenti/tiri.py --scarica`).

**Esito: passano tutti e due.** Lo scarico è finito il 12 ottobre 2026 (55.224 partite d'archivio, nessuna fallita;
l'ultimo giro 12.651 chiamate). Il test è sulle 13.592 partite delle 33 leghe. Il rating c'è sul 56.3% di loro: la
PitchAPI dà i tiri di tutte, ma la curva di pressione solo in 13 leghe (vedi sotto).

| test | con la pressione contro il maestro | `z` | leghe meglio (su 13 con almeno 100 partite col rating) | esito |
|---|---|---|---|---|
| 1X2 | −0.54‰ | −2.56 | 10 | **passa** (prese 48.95 → 48.93%, `z = −0.25`) |
| risultato esatto | −0.65‰ | −2.66 | 10 | **passa** (guardia Over 2.5 + Goal −0.08‰, `z = −1.88`) |

- *Sulle sole partite col rating* (7.648): 1X2 −0.95‰ (`z = −2.56`). Nell'esplorazione era −1.21‰: l'effetto c'è,
  un po' più piccolo, come ci si aspettava con la copertura a metà (`z` atteso intorno a −3).
- *Gli altri mercati*, descrittivi: Over 1.5 −0.04‰, Over 2.5 −0.07‰, Over 3.5 −0.07‰, Goal −0.01‰, differenza reti
  −0.55‰ (`z = −2.32`, 9 leghe su 13). Come nell'esplorazione, la pressione sposta chi vince, non quanti gol.
- *Per lega*, 1X2 / esatto in per mille: Eliteserien −2.25 / −2.41, J. League −2.05 / −1.52, Superligaen −2.03 /
  −1.24, Saudi Pro League −1.86 / −2.41, MLS −0.72 / −0.85, Liga MX −0.71 / −1.14, Série A brasiliana −0.55 / −1.91,
  Argentina −0.44 / −0.32, Allsvenskan −0.21 / −1.31. Peggio sull'1X2: A-League +0.49, Indian Super League +0.38,
  Bundesliga austriaca +0.18. La K League 1 ha il rating sul 22% (−0.23 / +0.07).
- *Dove manca la pressione.* In 20 leghe su 33 `/momentum` torna vuoto su ogni partita, mentre `/shots` c'è:
  - le leghe nuove del catalogo del `b73`: HNL, 1. Liga ceca, 1. Division danese, 3. Liga, Ligat ha'Al, Eerste
    Divisie, Liga I, Super Liga serba, Challenge League, 1. liga slovacca, Veikkausliiga, Premier Division irlandese;
  - il 2026 delle Americhe e dell'Asia: Serie B brasiliana, Cile, Colombia, Ecuador, Perù, USL Championship, Super
    League cinese, K League 2.

  Nel 2023 di MLS, Liga MX, Eliteserien e Allsvenskan, e nel 2023/24 di A-League e Bundesliga austriaca, c'è su un
  terzo-metà delle partite. Lì il maestro resta quello del `b77`.

**Dove c'è la curva: la prova.** Entrare costa una chiamata a `/matches/{id}/momentum` per ogni partita del database, e in
una lega dove la curva non c'è non serve a niente. L'utente ha scelto di guardarlo prima. `python3
strumenti/momentum-copertura.py` prende, per ogni lega e stagione di `leghe.json`, l'archivio e sei partite concluse a
intervalli regolari (una partita già in `batch/tiri` non costa niente), e scrive `batch/momentum-copertura.json`. Il 12
ottobre 2026:
- *la curva c'è in 42 leghe su 77*: i cinque campionati, Championship, League One e Two, 2. Bundesliga, Eredivisie, Liga
  Portugal, Belgio, Scozia, Svizzera, Austria, Danimarca, Turchia, Champions, Europa e Conference League, i Mondiali; MLS,
  Liga MX, Brasile, Argentina, Eliteserien, Allsvenskan, J. League, A-League, Indian Super League, Saudi Pro League, Grecia;
  dal 2025/26 LaLiga2, Ligue 2, Serie B, Challenger Pro League, Ekstraklasa, Russia, Egitto, Sudafrica e Thailandia; la K
  League 1 solo dal 2026;
- *comincia quasi ovunque a metà del 2022/23* (sui batch, nel 2022/23 dal 25 al 70% delle partite, nel 2021/22 da 0 a 6
  partite per lega), nelle leghe a calendario solare nel 2023;
- *non c'è mai* nelle altre 35: quasi tutte le leghe nuove del `b73`, Cina, Colombia, Cile, Perù, Ecuador, Serie B
  brasiliana, USL, K League 2, Finlandia, Irlanda e le altre.

**Nel motore (`b82`, tolto nel `b83`).** `window.PRESSIONE = 'si'` (`'no'` torna al `b81`), coi numeri di `PRESSIONE_REG`, uguali a
`strumenti/pressione_regola.json` (le 65 variabili sono quelle di `MAESTRO_REG`, la 66ª il rating).
- *Dove.* `PRESSIONE_DAL` dice, per le 42 leghe, l'anno d'inizio della prima stagione con la curva su almeno il 5% delle
  partite (dai batch dove ci sono, altrimenti dalla prova: almeno 2 partite su 6). Nelle altre leghe nessuna chiamata, e il
  maestro è quello del `b77`.
- *Lo scarico* (`pressioneLega`, dopo l'Elo in `avviaScanner`). Le partite concluse della lega, col punteggio, prima del
  giorno da prevedere (`_isPast`), dalla stagione di `PRESSIONE_DAL`. Per ognuna che manca, `/matches/{id}/momentum`: la
  media dei valori della curva, o niente se la curva è vuota o se l'API risponde 404. Quattro chiamate alla volta; al primo
  429 il ritmo scende a 8 al secondo e si aspetta il `Retry-After`. Una chiamata che fallisce sei volte non si tiene: si
  riprova alla prossima analisi, e la riga `Pressione: chiamate senza risposta` del CSV la conta. Una curva vuota si tiene
  solo per le partite di più di tre giorni fa.
- *La cache* sta in `PRES_CACHE` (`window.__PRES_CACHE`) e in `localStorage` (`scanner_pres_<lega>`, un numero per partita,
  senza scadenza: una partita giocata non cambia). Per una lega da 20 squadre circa 25 KB.
- *Il rating* (`ratingPressione`) è quello della regola: in ordine di orario e id, `e = x − (R_casa − R_trasf + H)`, poi
  `R_casa += 0.15·e`, `R_trasf −= 0.15·e`, `H += 0.03·e`, `H` da 3.5; il valore è `R_casa − R_trasf`, e manca se una delle
  due squadre ha meno di 6 partite con la curva. Le partite di altre squadre del giorno stesso, escluse da `_isPast`, non lo
  cambiano: toccano solo i rating delle loro squadre e `H`.
- *Il maestro.* Col rating, i 67×4 coefficienti di `PRESSIONE_REG` e la 66ª variabile `(rating − media) / sd`; senza,
  `MAESTRO_REG` come nel `b77`. `window.__PRESSIONE_DEBUG` dice tutto (lega attiva, partite, curve, chiamate, rating, partite
  con la curva delle due squadre), `__MAESTRO_DEBUG.pres` se il maestro l'ha usato.
- *A schermo.* Sotto «1X2 per modello» una riga dice se il verdetto usa la pressione e con quale rating (`mdl-pres`), o
  perché no; il mega-prompt lo dice accanto al maestro. Nell'anello dell'analisi un passo in più, «Pressione della lega»,
  con le partite scaricate.
- *Il Comparatore* fa lo stesso (è lo stesso codice), e il CSV esporta le righe `Pressione:` (attiva, rating, partite con
  la curva delle due squadre e della lega, chiamate senza risposta, maestro con la pressione) e, nell'archivio in fondo al
  file, la colonna `PRESSIONE MEDIA`, da cui il rating si rifà fuori dal motore.
- *Una differenza col test, voluta.* Il test ha usato la pressione di tutte le partite dell'archivio; il motore non chiede
  quelle prima di `PRESSIONE_DAL`, dove la curva c'è su 0–6 partite per lega. Dove l'archivio comincia prima (il 2023/24 dei
  campionati europei, il 2024 di MLS) il rating può cambiare di poco rispetto a quello del test; per le partite di oggi
  l'archivio comincia dopo `PRESSIONE_DAL`, e non cambia niente.

**Rimisurato nel `b82`** col maestro con la pressione, fuori lega sulle leghe dell'allenamento e coi numeri registrati sulle altre
(`python3 strumenti/pressione.py --rimisura`, quattro minuti; la pressione c'è sul 78% delle 30.398 partite):
- `PICK_RESA`, cinque campionati: ≥70 / 65 / 60 / 55 / 50 79.1 / 76.2 / 72.0 / 66.6 / 63.1% su 9 / 16 / 25 / 36 / 50% del
  calendario (col `b77` 79.1 / 76.0 / 72.2 / 67.4 / 62.8% su 9 / 16 / 24 / 35 / 49%), su tutte 53.3% come prima. Dentro
  l'errore. Lega per lega cambiano solo quelle con la curva; in `fuori` entra la K League 1 (50 partite sopra il 55%), 35
  leghe.
- `SORPRESA_TAB`, 23.278 partite di 24 leghe: col disaccordo lo sfavorito vince 1.05 punti meno del previsto (±1.45), con
  l'accordo 0.89 meno (±0.59). Sopra il 35% lo sfavorito vince il 37.1% con l'accordo (350 partite) e il 33.3% col
  disaccordo (604): ALTO ora vuol dire lo sfavorito al 35% o più, una partita su 24 (col `b77` solo col disaccordo, una su
  35).
- `EDGE_BANDS`, cinque campionati: 1X2 +29.5 / +16.9 / +9.2 (col `b77` +29.5 / +17.1 / +9.0), gol +24.0 / +12.4 / +6.6
  (+24.3 / +13.2 / +6.8); la proposta in cima +17.16 (`b77` +16.97). I numeri restano del `b49`.
- *La retta dei binari* regge: errore massimo 1.9 punti per fascia (90–100%, 371 probabilità). Resta.
- Restano del `b77` `QUOTE_RESA` e `QUOTE_OU_RESA` (il maestro senza quote contro il mercato), e tutto quello che si
  misura con le quote.

**Verificato nel `b82`.**
- *Il banco* ha una curva finta (`/momentum`, un valore al minuto, il 5% delle partite senza curva e il 3% con un 404). Lo
  Scanner e il Comparatore danno lo stesso rating, e il banco lo rifà dalla colonna `PRESSIONE MEDIA` dell'archivio con la
  regola scritta da capo: 89 partite su 89 identiche; senza una curva cambiano 78 (controllo di potenza).
- *`python3 strumenti/pressione.py --schermo <cartella>`* rifà rating e maestro dai CSV con la regola: sul batch finto 89
  partite, rating identico, 82 col maestro con la pressione, 1X2 entro 0.089 punti e lambda entro 0.0023 (l'arrotondamento
  del CSV). Con un coefficiente della pressione spostato di 0.05 l'1X2 esce di 4.1 punti, e lo strumento esce con 1.
  `maestro.py --schermo` ora salta le partite dove il maestro ha usato la pressione.
- *Sulla PitchAPI vera*, Juventus – Atalanta del 20/09/2026 (Serie A 2026/27), browser vuoto: 1.050 chiamate in 1 minuto e
  42 secondi, di cui circa 800 curve (le partite concluse del 2024/25, del 2025/26 e del 2026/27 prima del 20 settembre).
  La curva c'è su 805 partite; il rating casa meno trasferta è +9.0, con la curva su 80 e 80 partite delle due squadre, e il
  verdetto usa il maestro con la pressione. Nessun errore, 0 px di scorrimento in ogni scheda.
- *Il rilevatore di impeccable* sulle pagine analizzate della partita vera ha trovato una cosa che la lega finta non mostra:
  la nota «Con le quote» della card dei risultati esatti (`matrice-quote`, del `b62`) aveva il bordo spesso a sinistra. Ora è
  una `details` come la nota del tabellone con le quote (`qnota`); dopo, 0 segnalazioni. Questa correzione resta nel `b83`.

**Tolto nel `b83`.** L'utente, letto cosa voleva dire in uso: «Togli sta cosa, un minuto e mezzo e chiamate in più per
nulla che me ne faccio?». Il conto:
- *il costo*, alla prima analisi di ogni lega con la curva: circa 1.100 chiamate e un minuto e mezzo in più (1.050 chiamate e
  1 minuto e 42 secondi su Juventus – Atalanta), poi solo le partite nuove; in un batch circa 1.900 chiamate in più per tre
  stagioni di una lega, un quarto del batch, contro le 100.000 al giorno del worker;
- *il guadagno*: −0.54‰ di logloss 1X2 sulle 33 leghe del test (−0.95‰ dove c'è la curva), le prese del pick ferme (48.95
  → 48.93%), le soglie e le rese del tabellone dentro l'errore, e con le quote niente, perché il mercato la pressione la sa
  già.

Dal `b83` il codice è quello del `b81`: nessuna chiamata a `/momentum`, il maestro del `b77` in tutte le leghe, `PICK_RESA`,
`SORPRESA_TAB` ed `EDGE_BANDS` del `b77`, il CSV senza le righe `Pressione:` né la colonna `PRESSIONE MEDIA`, il banco
senza la curva finta. Restano:
- la nota «Con le quote» della card dei risultati esatti rifatta come `details`;
- all'apertura, lo Scanner cancella le curve salvate nel browser dal `b82` (`scanner_pres_<lega>`);
- gli strumenti (`strumenti/pressione.py`, `strumenti/pressione_regola.json`, `strumenti/momentum-copertura.py`) e le
  misure di questa sezione.

Per rimetterla, il codice del `b82` è al commit `dd6617d`. Avrebbe senso solo se la curva costasse meno: per esempio se la
PitchAPI desse la pressione media nell'archivio di lega, senza una chiamata per partita.

### Battere il bookmaker: la regola della ricerca

Scritta prima di guardare le quote di prima della partita e le quote massime accanto ai risultati,
e prima di cercare sottoinsiemi. Chiesta dall'utente: «noi dobbiamo fare meglio dei bookmaker».

**Da dove si parte.** Contro le quote di chiusura il motore non aggiunge niente: dato il mercato pesa
meno di zero sull'1X2 (12 leghe su 12) e zero sull'Over; giocare dove si discosta ha perso l'11–16%
(1X2) e il 7.5–9.9% (Over/Under); anche le proposte migliori con le quote perdono l'1.8% alla
chiusura. Battere il bookmaker vuol dire una giocata con valore atteso positivo **al prezzo che si
prende**. Restano tre strade, e con questi dati si possono provare.

**I dati.** Le 11.902 partite del `b54`, probabilità del motore `b48` (1X2, e Over 2.5 dalla sua
matrice). Dai file di football-data: quote di qualche giorno prima (`Avg`, media; `Max`, la migliore;
per 1X2 e Over/Under, undici leghe: la Svizzera non le ha) e di chiusura (`AvgC`, `MaxC`). Probabilità
eque tolto il margine in proporzione. **Esplorazione sulle stagioni 2023/24 e 2024/25, conferma sul
2025/26**, che per nessuna di queste domande si guarda prima della conferma. Il valore di una giocata
alla chiusura, `CLV = p_chiusura_equa × prezzo − 1`, è il guadagno atteso se la chiusura è giusta: ha
molto meno rumore del risultato, e un CLV positivo è il segno di un vantaggio vero. Il risultato
(ROI) si riporta sempre accanto.

**Domanda 1: il motore anticipa il mercato?** Fra le quote di qualche giorno prima e la chiusura il
mercato si muove. Se il motore sa qualcosa che le quote di prima non sanno, il mercato gli va dietro.
- *1a, l'informazione*: la pendenza della mossa del mercato, `log(pC1/pC2) − log(pE1/pE2)`, su
  `log(pM1/pM2) − log(pE1/pE2)` (M il motore, E le quote di prima, C la chiusura); lo stesso
  sull'Over coi logit. **Passa** se sul 2025/26 la pendenza è positiva con `z ≥ 2` (1X2 e Over
  sono due test).
- *1b, i soldi*: si gioca, alle quote medie di prima, l'esito (uno per partita fra `1`, `X`, `2`,
  e uno fra Over e Under) a cui il motore dà almeno `t` punti più delle quote di prima; `t` fra 3, 5,
  8 e 12, scelto sull'esplorazione col CLV medio più alto. **Passa** se sul 2025/26 il CLV medio è
  positivo con `z ≥ 2`. Lo stesso al prezzo migliore (`Max`) è un secondo test.

**Domanda 2: il prezzo migliore, senza motore.** Il consenso dei bookmaker (le quote medie senza
margine) è quasi calibrato; il prezzo migliore fra tutti a volte lo supera. Si gioca l'esito quando
`Max × p_consenso_equa − 1 ≥ m`, con `m` fra 0, 2, 4 e 6%, scelto sull'esplorazione. Due test: alle
quote di prima (CLV rispetto alla chiusura, **passa** con CLV medio positivo e `z ≥ 2` sul 2025/26), e
alla chiusura (`MaxC` contro il consenso `AvgC`: lì il CLV non esiste, **passa** con ROI positivo e
`z ≥ 2` sul 2025/26). Si dice anche quanto spesso `Max` coincide con l'exchange (`BFE`), che si paga
con una commissione.

**Domanda 3: dove il motore sa qualcosa che la chiusura non sa.** Sottoinsiemi scritti adesso:
lega; parte della stagione (prime 5 giornate, 6–19, dalla 20ª); una neopromossa in campo; la
favorita del mercato (sotto il 45%, 45–60, oltre il 60%); quanto motore e mercato sono lontani su 1
contro 2 (sotto 5 punti, 5–10, oltre 10); motore ed Elo d'accordo o no sul favorito; `/advanced`
presente o no. Per ognuno, sull'esplorazione, il peso del motore dato il mercato su 1 contro 2
(logistica a due variabili, come nel `b54`). Un sottoinsieme passa all'esame se il peso è positivo con
`z ≥ 3`; **è confermato** se sul 2025/26 il peso resta positivo con `z ≥ 2`. Per i confermati si
riportano CLV e ROI giocando il lato del motore alla chiusura. Se nessuno arriva a `z ≥ 3`
sull'esplorazione, la risposta è «da nessuna parte, con questi dati».

**Cosa non si può provare qui.** Corner, tiri, cartellini, falli, Goal/NoGoal: nessuna quota storica
nei file (servirebbero fonti a pagamento, da verificare). Le quote di pochi minuti prima del fischio:
football-data ha quella di chiusura e una di qualche giorno prima.

**Esito: nessun vantaggio sul bookmaker.** `python3 strumenti/quote-valore.py batch48 batch4` rifà
tutto in mezzo minuto. Esplorazione 7.934 partite, conferma 3.968; con le quote di prima e di
chiusura 11.222.

| domanda | scelto sull'esplorazione | conferma 2025/26 | esito |
|---|---|---|---|
| 1a, il mercato va dove dice il motore (1 contro 2) | pendenza +0.0038 (`z = +0.57`) | +0.0098 (`z = +1.10`) | non passa |
| 1a, idem sull'Over | −0.0128 (`z = −2.41`) | +0.0139 (`z = +1.97`) | non passa (e cambia segno) |
| 1b, giocare il motore alle quote medie di prima | `t` = 3: CLV −5.27% | CLV −6.54% (`z = −67`), ROI −10.4% | non passa |
| 1b, idem al prezzo migliore | `t` = 12: CLV −0.99% | CLV −1.28% (`z = −3.2`), ROI −2.5% | non passa |
| 2, prezzo migliore contro consenso, alle quote di prima | `m` = 6%: CLV +11.0%, ROI −22.3% | CLV +15.1% (`z = +12.4`), **ROI −34.1%** (`z = −2.1`) | passa alla lettera, **smentito** (sotto) |
| 2, idem alla chiusura | `m` = 0: ROI −2.4% | ROI −9.9% (`z = −2.5`) | non passa |
| 3, sottoinsiemi col peso del motore > 0 | nessuno a `z ≥ 3` (il più alto: 2. Bundesliga +0.15, `z = +0.51`) | — | da nessuna parte |

**La domanda 2 «passa» per un difetto del metro.** Le giocate scelte sono quasi tutte sfavoriti (quota
mediana 11, il 91% sopra 5.0), e la probabilità equa di chiusura tolta in proporzione li sopravvaluta:
è il bias favorito-sfavorito che il `b54` aveva già misurato (il mercato va allargato ×1.34). Rifatto
dopo, con la chiusura ricalibrata fuori lega come il mercato ricalibrato del `b54`: CLV **−8.7%**
invece di +15.1%; uscite 26 contro 27.5 attese dalla chiusura ricalibrata e 32.4 da quella in
proporzione. In esplorazione il ROI peggiora quanto più il «valore» sale (m = 0 / 2 / 4 / 6%: −7.5 /
−15.9 / −13.9 / −22.3%). È una spiegazione trovata dopo, ma i numeri non lasciano dubbi: non è un
vantaggio. Il prezzo migliore di prima coincide con l'exchange (`BFE`) nel 13% dei casi.

**Sottoinsiemi** (esplorazione, peso del motore dato il mercato su 1 contro 2): tutti negativi o dentro
il rumore; sull'insieme −0.166 (`z = −1.95`). I più negativi: nessuna neopromossa −0.274 (`z =
−2.56`), motore e mercato distanti 5–10 punti −0.389 (`z = −2.49`), giornate 6–19 −0.320 (`z =
−2.19`), statistiche avanzate assenti −0.318 (`z = −2.11`). Dove il motore sembra fare meglio delle
quote è il caso: su 1 contro 2 dato il mercato il suo peso non è positivo in nessuna delle 27 fette
scritte prima.

**Cosa resta, per battere il bookmaker.** Con questi dati niente. Restano da provare, e servono dati
che non abbiamo: i mercati che nessun file storico quota (corner, cartellini, tiri: sono quelli dove il
motore discrimina di più rispetto ai gol, gialli AUC 0.57–0.65, e dove i bookmaker potrebbero essere
meno precisi), con quote storiche a pagamento; le quote a pochi minuti dal fischio contro la
formazione confermata. Ogni prova con la sua regola, e col CLV calcolato sulla chiusura
**ricalibrata**, non in proporzione.

### Le debolezze delle quote: la regola

Chiesta dall'utente: «controllare eventuali debolezze delle quote rispetto alle nostre probabilità,
troviamo una relazione come con l'Elo». La domanda è se, a quote di chiusura uguali, qualcosa che i
nostri dati sanno vedere sposta l'esito. Motore, modello, Elo, disaccordo modello/Elo, `pX` del motore e
Over del motore erano già misurati (dato il mercato pesano zero o meno), quindi esclusi.

**La regola**, scritta prima di guardare i dati. Le 11.902 partite del `b54` con le quote di chiusura
(`AvgC`, margine tolto in proporzione); per l'Over/Under undici leghe. Esplorazione sul 2023/24 e
2024/25, conferma sul 2025/26 guardata solo per chi passa. Per ogni candidato, una logistica `esito ~
logit(mercato) + candidato` (standardizzato): 1 contro 2 sulle partite senza pari, pareggio sul
`logit(pX)`, Over 2.5 sul `logit(pOver)`. Passa all'esame con `|z| ≥ 3` (dodici prove), è confermato con
`z ≥ 2` nello stesso verso. I candidati sono dodici, nient'altro. Sull'1X2: il margine del rating sugli
xG (`strumenti/rating-xg.py`); la fortuna nelle ultime 5 e 10 (differenza reti meno differenza di xG,
casa meno trasferta); i punti nelle ultime 5; il riposo (`min(giorni, 7)`); la coppa europea nei 4 giorni
prima; la neopromossa; la differenza di xG nelle ultime 10. Sul pareggio: il margine del rating in valore
assoluto e il totale dei lambda del motore. Sull'Over: la fortuna sui gol (gol fatti e subiti meno xG
fatti e subiti, ultime 10, le due squadre) e gli xG totali delle ultime 10.

**Esito del primo giro: nessuno passa.** Esplorazione 7.934 partite (coefficiente per deviazione
standard del candidato, `z`, leghe nello stesso verso):

| candidato | mercato | coefficiente | `z` | leghe |
|---|---|---|---|---|
| fortuna ultime 10 | 1 contro 2 | −0.092 | −2.69 | 10 su 12 |
| margine del rating sugli xG | 1 contro 2 | +0.290 | +2.42 | 9 su 12 |
| riposo | 1 contro 2 | −0.054 | −1.65 | 8 su 12 |
| fortuna ultime 5 | 1 contro 2 | −0.052 | −1.60 | 10 su 12 |
| fortuna sui gol | Over 2.5 | −0.040 | −1.51 | 7 su 11 |
| punti nelle ultime 5 | 1 contro 2 | −0.060 | −1.44 | 10 su 12 |
| neopromossa, coppa europea, xG recenti, rating e lambda sul pareggio, xG totali sull'Over | | | fra −0.45 e +0.25 | |

Fortuna e forma recenti vanno tutte nello stesso verso: chi ha raccolto più di quanto ha creato vince un
po' meno di quanto dicono le quote. È il verso classico, ma sotto la soglia.

**Il secondo giro**, scritto dopo il primo e prima di guardare i dati: i due candidati più forti,
fortuna ultime 10 (verso atteso negativo) e rating sugli xG (positivo), su 6.152 partite senza pari mai
usate per questa domanda (il 2025/26 delle dodici leghe; League One, League Two e Süper Lig
2023/24–2025/26, quote `E2`, `E3`, `T1`). Passa con `|z| ≥ 2` nel verso atteso e lo stesso verso in tre
blocchi su quattro.

| | esplorazione | test | `z` | blocchi nel verso atteso (12 leghe 2025/26, League One, League Two, Süper Lig) | esito |
|---|---|---|---|---|---|
| fortuna ultime 10 | −0.092 | −0.047 | −1.53 | 3 su 4 (−0.045 / +0.027 / −0.070 / −0.164) | **non passa** |
| rating sugli xG | +0.290 | −0.053 | −0.58 | 1 su 4 | **non passa** |

Coi coefficienti dell'esplorazione, sui dati del test, la fortuna non migliora la previsione del mercato
ricalibrato (−0.01‰, `z = −0.01`) e il rating la peggiora (+1.33‰, `z = +2.09`). Solo descrittivo, su
tutti i dati insieme (compresi quelli su cui è stata scelta, quindi un po' gonfiata): la fortuna vale
−0.067 per deviazione standard (`z = −2.93`), e nel 10% di partite più estreme (più di 1.08 gol a partita
di differenza) sposta circa 2.8 punti di probabilità, quanto il bookmaker trattiene su una partita
equilibrata. Anche fosse vera, non lascerebbe guadagno.

**Dove resta qualcosa.** Sull'1X2 e sull'Over/Under le quote di chiusura sanno già quello che sanno i
nostri dati. L'unico terreno aperto resta quello dei mercati senza quote storiche (corner, cartellini).
`python3 strumenti/quote-debolezze.py batch48 batch4 --prova batch/nuove` rifà tutto in un paio di minuti.

### Le quote di corner e cartellini: la regola

Scritta prima di avere le quote. **La fonte**: Footiqo (quote di chiusura di 1xBet per corner e
cartellini, 60+ leghe, fino a cinque stagioni; gratis per lega dal sito, o in un file a pagamento).
Le colonne esatte (quali linee, come conta i cartellini) si leggono all'arrivo, senza guardare i
risultati accanto alle quote.

**I dati.** Le 11.927 partite delle dodici leghe (motore `b48`), agganciate per data e nomi come le
quote di football-data. Prova di coincidenza: i corner totali di Footiqo uguali ai nostri su almeno il
95% delle partite agganciate; per i cartellini si dice quante coincidono coi nostri gialli, e se Footiqo
conta anche i rossi. Probabilità del motore su qualunque linea: `1 − BN(floor(linea); atteso, k)` dalle
righe `Corner tot (atteso)`, `Dispersione corner (k)`, `Gialli tot (atteso)`, `Dispersione gialli (k)`
(`--` è Poisson), con la prova di coincidenza sulle linee che il CSV già riporta. Probabilità del
mercato: Over e Under tolto il margine in proporzione, poi **ricalibrata** fuori lega (una logistica sul
logit del mercato). Una linea per partita e per mercato: quella con le quote più vicine alla pari.

**Primo test, l'informazione** (corner e cartellini separati, due test): logistica su logit del
mercato e logit del motore, stimata su undici leghe e misurata sulla dodicesima, contro il mercato
ricalibrato da solo. **Passa** se la logloss migliora con `z ≤ −2` sull'insieme e in almeno otto leghe
su dodici.

**Secondo test, i soldi** (solo se il primo passa, per quel mercato): esplorazione sulle stagioni
2023/24 e 2024/25, conferma sul 2025/26. Si gioca il lato (Over o Under) a cui la combinazione del
primo test dà almeno `t` punti più del mercato ricalibrato, `t` fra 3, 5 e 8, scelto sull'esplorazione
col ROI più alto, alla quota di chiusura di 1xBet. **Passa** se sul 2025/26 il ROI è positivo con `z ≥
2`. Alla chiusura il CLV non esiste: conta il ROI.

**Descrittivi**: AUC del motore e del mercato per lega; peso del motore dato il mercato; margine
medio di 1xBet su questi mercati; lo stesso sui tiri in porta, se Footiqo li quota.

Se il primo test non passa, anche corner e cartellini sono un mercato in cui il bookmaker sa più del
motore, e la ricerca con questi strumenti è finita; se passano tutti e due, lo Scanner avrà i campi
per le quote di corner e cartellini, come per l'1X2.

**Aggiornamento, prima di avere i dati.** Aperto `footiqo.com`: sul sito gratuito le quote sono solo 1X2,
Over/Under gol da 0.5 a 4.5 e Goal/NoGoal (1xBet, chiusura); quelle di corner e cartellini sono solo nel
Premium (€59.99, file `Footiqo_Premium_Corners_Cards_Odds.xlsx`, fogli `Corners_Closing_Odds` e
`Cards_Closing_Odds`), per i mercati corner e **gialli**, e solo per i cinque campionati, Champions ed
Europa League. Di conseguenza: il primo test passa con `z ≤ −2` sull'insieme e in almeno **quattro
leghe su cinque**, stimato su quattro e misurato sulla quinta. Se i dati coprono meno di tre stagioni, il
secondo test si fa fuori lega invece che per stagione (`t` scelto su quattro leghe, ROI misurato sulla
quinta, a turno), sempre con ROI positivo e `z ≥ 2` sull'insieme. Un file gratuito di prova (Premier
2025/26, anche corner e cartellini) si chiede con un indirizzo email: serve a leggere colonne e linee,
non a guardare risultati.

### I mercati della matrice con le quote: la regola

Scritta prima di aprire i dati del test: il batch è partito, e dei suoi file non si è letta nessuna
riga. Chiesta dall'utente con «torniamo alle predizioni». Sono le due voci di *Da fare* sulla strada
con le quote, che dal `b55` è quella di tutti i giorni in 30 leghe.

**Oggi.** Con le quote dell'1X2 e dell'Over 2.5, Over 1.5, 2.5, 3.5 e Goal/NoGoal escono dalla
matrice allineata (`b57`). Risultati esatti, multigol e handicap asiatico restano della matrice del
motore, e il Goal allineato sta sotto il vero (51.9% contro 54.7% sulle undici leghe).

**I candidati.**

- **A.** Risultati esatti, multigol e handicap asiatico dalla matrice allineata, quando ci sono le
  quote dell'1X2 e dell'Over. Nessun parametro nuovo.
- **B.** Il Goal della matrice allineata ricalibrato, `pGG' = σ(a + b·logit(pGG))`, e il NoGoal `1 −
  pGG'`. `a` e `b` sono stimati a massima verosimiglianza sulle 11.222 partite delle undici leghe del
  `b57`, con la matrice allineata come la calcola lo Scanner (`QUOTE_COMB` e `QUOTE_OU` in uso):
  **`a` = +0.12317, `b` = 0.83776**. Lì il Goal medio passa da 51.9 a 54.6% (reale 54.7%); per fascia
  (allineata, ricalibrata, esce) < 40 36.9 / 41.9 / 40.9, 40–50 45.9 / 49.6 / 48.7, 50–60 54.6 / 56.9
  / 57.9, ≥ 60 63.5 / 64.3 / 64.1.

**I dati del test**, mai aperti:

- League One, League Two e Süper Lig 2023/24–2025/26, dal batch automatico del motore `b61`
  (probabilità dell'1X2 e matrice del motore identiche al `b48`), in copia conforme. Nel 2023/24 il
  database ha una sola stagione alle spalle, perché `leghe.json` parte dal 2022/23: lo Scanner fa lo
  stesso.
- Le partite già giocate del 2026/27 nelle dieci leghe coi file principali di football-data che hanno
  la stagione in `leghe.json`: le undici del `b57` tranne la Bundesliga.

Quote di chiusura di football-data (`AvgC`, poi Pinnacle, poi Bet365), agganciate come nel `b54`, con
la prova di coincidenza sul punteggio. Le probabilità con le quote si calcolano coi coefficienti dello
Scanner, non ristimati: si misura quello che l'utente vede. I blocchi sono quattro: League One,
League Two, Süper Lig, il 2026/27.

**Il metro**, appaiato partita per partita contro quello che lo Scanner mostra oggi:

1. *Risultati esatti*: logloss del punteggio sulla matrice 11×11. Una partita con più di 10 gol di
   una squadra esce da questa misura.
2. *Multigol*: la somma delle logloss della distribuzione dei gol totali (0, 1, …, 5, 6 o più) e di
   quella dei gol di ciascuna squadra (0, 1, 2, 3 o più). Ogni fascia multigol dello Scanner è una
   somma di queste.
3. *Handicap asiatico*: logloss della differenza reti (−3 o meno, −2, −1, 0, +1, +2, +3 o più). Ogni
   linea dell'handicap è una somma di queste.
4. *Goal*: logloss del Goal ricalibrato (B) contro quello della matrice allineata.

**Passa**, ciascuno dei quattro per sé, se sull'insieme la logloss migliora con `z ≤ −2` e migliora in
almeno tre blocchi su quattro. A entra per i mercati che passano (1, 2, 3), B se passa il 4.

**Se passano.** A: con le quote dell'1X2 e dell'Over, le card dei risultati esatti, del multigol e
dell'handicap usano la matrice allineata, e lo dicono; il mega-prompt anche. B: il Goal/NoGoal con le
quote (card, tabellone con le quote, prompt) passa per la ricalibrazione, e le rese della famiglia gol
di `EDGE_BANDS_QUOTE` si rimisurano sulle undici leghe con quel Goal. Il Comparatore non cambia (non
ha le quote), e senza quote non cambia niente.

**Descrittivi**, detti comunque. Sugli stessi dati: le prese dell'1X2 con le quote contro motore e
mercato, e la logloss dell'Over 2.5 con le quote contro il motore (la conferma del `b54` e del `b57`
su dati mai visti); Over 1.5 e 3.5 della matrice allineata; la calibrazione del Goal per fascia prima
e dopo B. Sulle undici leghe, dove i candidati sono nati, le stesse misure (solo descrittive):
risultati esatti −0.0336 (`z = −11.74`), multigol −0.0528 (`z = −12.47`), handicap −0.0202 (`z =
−8.77`), tutti e tre in 11 leghe su 11. `python3 strumenti/quote-matrice.py --allena batch48 batch4
--prova batch/nuove batch/2627` rifà tutto.

**Esito (`b62`): A passa su tutti e tre i mercati, B no.** Batch automatico del `b61`: League One,
League Two e Süper Lig 2023/24–2025/26 (9 file, 4.327 partite, un'ora, 25.705 chiamate, nessuna
fallita) e il 2026/27 di dieci leghe (10 file, 552 partite, 26 minuti), tutte in copia conforme, l'Elo
rifatto dall'archivio identico su ogni file. Delle 4.879 partite se ne agganciano 4.849, col punteggio
uguale su tutte; 30 non trovate (5 per stagione di League One e League Two); quote dell'Over di
chiusura `AvgC` su tutte. Prova di coincidenza della matrice del motore: 0.072 punti.

L'aggancio del `b54` qui non bastava: la co-occorrenza dei nomi, su cinque giornate, pareggia e
scambia le squadre (Premier 2026/27: 1 partita su 48; in tutto 4.642 agganciate e 10 col punteggio
diverso). `quote-matrice.py` conta la co-occorrenza solo fra partite vicine col punteggio uguale: 4.849
e nessuna diversa. Sulle undici leghe dà le stesse 11.222 partite di prima. La prova resta, perché un
nome sbagliato rompe il punteggio di tutte le partite di quella squadra. Il verdetto è lo stesso con
l'aggancio vecchio (`z` −8.44 / −8.78 / −4.81 / −0.46).

| test | League One (1.638) | League Two (1.641) | Süper Lig (1.018) | 2026/27 (552) | insieme | `z` | esito |
|---|---|---|---|---|---|---|---|
| risultati esatti, allineata contro motore | −0.0322 | −0.0347 | −0.0630 | −0.0331 | −0.0396 | −8.60 | **passa** |
| multigol | −0.0541 | −0.0500 | −0.0947 | −0.0451 | −0.0602 | −8.93 | **passa** |
| handicap asiatico | −0.0135 | −0.0175 | −0.0262 | −0.0141 | −0.0176 | −4.80 | **passa** |
| Goal ricalibrato contro allineato | +0.0009 | −0.0007 | −0.0009 | −0.0033 | −0.0005 | −0.57 | **non passa** |

**Perché B no.** Sulle undici leghe il Goal allineato stava 2.8 punti sotto il vero, qui 2.0 (51.9%
contro 53.9%), e la ricalibrazione lo porta a 54.6%: 0.7 sopra. Per fascia (allineata, ricalibrata,
esce): < 40 (81 partite) 37.8 / 42.7 / 35.8, 40–50 46.5 / 50.2 / 48.5, 50–60 54.1 / 56.5 / 56.4, ≥ 60
63.2 / 64.0 / 64.1. Lo scarto del Goal allineato cambia da lega a lega, e una correzione unica non lo
segue.

**Descrittivi, sugli stessi dati.** Il `b54` e il `b57` reggono su dati mai visti: prese dell'1X2
motore 48.94%, mercato 51.10%, con le quote 50.86% (logloss 1.01988 / 1.00476 / 1.00391); Over 2.5
con le quote contro il motore −0.0180 (`z = −7.66`), Over 1.5 della matrice allineata −0.0104 (`z =
−5.43`), Over 3.5 −0.0132 (`z = −5.27`), Goal allineato contro motore −0.0115 (`z = −6.60`), tutti in
4 blocchi su 4. Goal medio motore 48.7%, allineato 51.9%, reale 53.9%.

**Nel motore (`b62`).** Due funzioni condivise, `_mercatiMatrice(mat)` (i sei risultati esatti più
probabili, le fasce multigol, le linee dell'handicap) e `_htmlMatrice(M, hName)` (lo stesso HTML di
prima): il motore le usa con la sua matrice e scrive con `safeHtml` come prima, e le variabili che
legge l'hook (`mgTot`, `ahData`) restano quelle del motore, quindi il CSV non cambia.
`aggiornaQuote`, con le quote dell'1X2 e dell'Over, riscrive la card «Risultati esatti, handicap e
multigol» con la matrice allineata (`_matriceCard`, `innerHTML` diretto) e mette in cima la nota
`matrice-quote` coi numeri di `MATRICE_QUOTE_RESA`; senza, rimette la matrice del motore
(`calcDCMatrix` coi lambda di ruolo e il `rho` del contesto delle quote, cioè `dcRole`). La card delle
quote lo dice. Il mega-prompt non porta questi mercati (dice solo di non pronosticare un risultato
esatto), quindi non cambia. Il banco controlla i dieci casi delle quote: con 1X2 e Over la card è
quella della matrice allineata, rifatta nella pagina con le funzioni dello Scanner, e c'è la nota;
negli altri casi è identica a quella del motore.

### Le quote del Goal: la regola

Scritta prima di guardare le quote di Footiqo accanto ai risultati: delle tabelle scaricate si sono letti
solo i nomi, le date e, per l'aggancio, le quote dell'1X2 e dell'Over 2.5. Chiesta dall'utente: «se invece
lasciassi lo spazio per le quote goal no goal ecc?».

**Oggi.** Con le quote dell'1X2 e dell'Over 2.5 (football-data, `b57`) Goal/NoGoal, Over 1.5 e Over 3.5
escono dalla matrice allineata. Il Goal allineato sta sotto il vero (undici leghe 52.0% contro 54.7%; leghe
del `b62` 51.9 contro 53.9), e la sua ricalibrazione non ha passato il test (`b62`). football-data le quote
del Goal non le ha.

**La fonte.** Footiqo, parte gratuita. Le condizioni d'uso (15 agosto 2025) permettono l'uso personale e
vietano la ridistribuzione e lo scraping a ritmo abusivo. Per lega ci sono le quote di chiusura di 1xBet
di 1X2, Over/Under da 0.5 a 4.5 e Goal/NoGoal, dal 2015/16, ma solo per dieci competizioni: i cinque
campionati, Champions, Europa e Conference League, Nations League e Libertadores. Si è fatta una
richiesta per tabella, quella che la pagina fa col menu «All»: 15 richieste in tutto. I file stanno in
`batch/footiqo/`, fuori da git. La tabella delle quote non ha il punteggio.

**I dati.** Le partite dei cinque campionati dei CSV con le quote di chiusura di 1X2 e Over 2.5 di
football-data: 2023/24–2025/26 (`batch48`) e le giocate del 2026/27 (`batch/2627`, senza la Bundesliga),
5.436 in tutto. Si agganciano a Footiqo per data (entro un giorno) e nomi: 5.434, 2 non trovate (Ligue 1
2025/26). La prova di coincidenza non usa i risultati:
- `log(p1/p2)` di 1xBet contro la media di football-data: correlazione 0.998, scarto mediano 0.050,
  3 partite oltre 0.5;
- logit dell'Over 2.5: correlazione 0.992.

Margine medio di 1xBet: 1X2 3.05%, Goal/NoGoal 5.24%. Il Goal di queste partite contro i risultati è già
stato guardato (`b57`), le quote del Goal mai.

**Primo test, il Goal.** Probabilità del mercato: `1/BTTSY` e `1/BTTSN` normalizzate. Il candidato è
`σ(a + b·logit(Goal del mercato) + c·logit(Goal allineato))`, nella forma di `QUOTE_OU` (`stima2` di
`quote-gol.py`), stimata su quattro leghe e misurata sulla quinta. Si confronta col Goal allineato come lo
mostra lo Scanner: matrice allineata con `QUOTE_COMB` e `QUOTE_OU` in uso, quote di football-data. Metro:
logloss del Goal, appaiata partita per partita. **Passa** se migliora con `z ≤ −2` sull'insieme e in almeno
quattro leghe su cinque (il 2026/27 sta con la sua lega).

**Secondo test, Over 1.5 e Over 3.5**, due test, ognuno per sé. Lo stesso del primo, con le quote
`O15`/`U15` e `O35`/`U35` di 1xBet, contro l'Over 1.5 e 3.5 della matrice allineata. Stesse soglie. Over
0.5 e 4.5 solo descrittivi.

**Terzo test, la matrice a tre vincoli**, solo se il primo passa. È la matrice allineata a 1X2 e Over 2.5
come oggi, più il Goal del primo test (coefficienti fuori lega). Il terzo parametro è il `rho` del
Dixon-Coles:
- le quattro celle che corregge stanno tutte sotto i 2.5 gol, e la loro somma non cambia, quindi l'Over
  2.5 resta quello;
- sposta il Goal attraverso l'1-1;
- `log(p1/p2)` cambia appena, e si riallinea.

Bisezione su `rho` dentro `[max(−1/λH, −1/λA), min(1/(λH·λA), 1)]`, coi lambda riallineati a ogni passo.
Dove il Goal non si raggiunge `rho` resta al bordo, e si dice quante volte. Metro: i tre del `b62`
(logloss di risultati esatti, multigol, handicap) contro la matrice allineata di oggi. Ognuno passa con
le stesse soglie.

**Se passano.**
- *Il primo*: nella card delle quote due campi per le quote di Goal e NoGoal, da scrivere a mano
  (football-data non le ha, e Footiqo copre solo i cinque campionati). Con le quote dell'1X2, dell'Over e
  del Goal, Goal/NoGoal della card, del tabellone con le quote e del prompt escono dalla combinazione, coi
  coefficienti stimati su tutte e cinque le leghe (`QUOTE_GG`).
- *Il secondo*: lo stesso per l'Over/Under 1.5 e 3.5.
- *Il terzo*: con le quote del Goal, risultati esatti, multigol e handicap della card escono dalla
  matrice a tre vincoli.

Le rese della famiglia gol di `EDGE_BANDS_QUOTE` si rimisurano sulle cinque leghe col Goal nuovo: se le
fasce restano in ordine e dentro i 2se, restano i numeri del `b58`. Se non passano, lo Scanner non ha i
campi, e questa sezione dice perché.

**Descrittivi**, detti comunque, che non decidono:
- il mercato del Goal da solo (in proporzione) contro il Goal allineato, e contro la matrice allineata
  ricalibrata fuori lega (quanto è livello e quanto ordinamento);
- il peso della matrice allineata, dato il mercato;
- livello previsto contro reale e calibrazione per fascia di Goal allineato, mercato e combinazione;
- AUC per lega;
- lo stesso con la matrice allineata alle quote di 1xBet invece che a quelle di football-data;
- la resa giocando alla chiusura di 1xBet il lato più probabile del Goal, e dove la matrice allineata si
  discosta dal mercato di 3+ e 5+ punti.

**Esito: nessuno dei tre passa.** `python3 strumenti/quote-goal.py` rifà tutto in un paio di minuti
(`--scarica` riprende le tabelle da Footiqo); il terzo test, che qui non si è fatto, ne prende altri sette.
5.434 partite, con le quote di Goal/NoGoal e dell'Over/Under 1.5 e 3.5 su tutte; matrice del motore entro
0.072 punti dal CSV.

| test | logloss, con la sua quota meno allineata | `z` | leghe meglio | esito |
|---|---|---|---|---|
| Goal | −1.69‰ | −1.73 | 3 su 5 | **non passa** |
| Over 1.5 | +0.11‰ | +0.45 | 1 su 5 | **non passa** |
| Over 3.5 | +0.90‰ | +3.00 | 2 su 5 | **non passa** (peggiora) |
| matrice a tre vincoli | | | | non fatto: chiedeva che passasse il primo |

Il Goal per lega (Bundesliga, LaLiga, Ligue 1, Premier, Serie A): +0.38 / −5.23 / +1.13 / −2.78 /
−0.88‰.

**La matrice allineata ordina il Goal meglio della sua quota.** AUC allineata contro mercato, in cinque
leghe su cinque:

| lega | allineata | mercato |
|---|---|---|
| Bundesliga | 0.602 | 0.593 |
| LaLiga | 0.610 | 0.603 |
| Ligue 1 | 0.568 | 0.566 |
| Premier | 0.561 | 0.559 |
| Serie A | 0.555 | 0.542 |

Stimata su tutte e cinque, la combinazione dà al mercato −0.16 e all'allineata +1.04: dato l'allineata, il
mercato non aggiunge niente. La quota del Goal porta solo il livello:

| Goal | allineata | mercato | combinazione | reale |
|---|---|---|---|---|
| media | 51.7% | 54.2% | 55.1% | 55.1% |
| fascia 40–50: prevista → esce | 45.7 → 48.6 | 46.5 → 46.5 | | |
| fascia 50–60: prevista → esce | 54.6 → 58.3 | 54.6 → 54.9 | | |

Per fascia l'allineata sta 3–5 punti sotto il vero; il mercato è calibrato fra il 40 e il 60%.
Ricalibrare l'allineata fuori lega fa meglio della combinazione col mercato (+0.37‰ per la
combinazione, `z = +2.52`). Ma quella ricalibrazione, provata su leghe nuove nel `b62`, non ha passato il
test, perché lo scarto del livello cambia da lega a lega.

Descrittivi, che non decidono:
- il mercato in proporzione contro l'allineata: −1.44‰ (`z = −1.54`, 3 su 5);
- la matrice allineata alle quote di 1xBet invece che a quelle di football-data: +0.33‰ (`z = +0.82`), e la
  combinazione col Goal contro quella −2.02‰ (`z = −1.87`);
- Over 1.5 previsto (allineata / mercato / combinazione) 77.0 / 75.8 / 77.6% contro 77.6% reale; Over 3.5
  32.3 / 33.0 / 31.8% contro 31.8%;
- Over 0.5 e 4.5: il mercato fa peggio dell'allineata (+4.41‰ e +1.54‰);
- margine di 1xBet: Goal/NoGoal 5.24%, Over/Under 1.5 4.38%, 2.5 3.51%, 3.5 4.16%;
- giocando sempre, alla chiusura di 1xBet, il lato più probabile del Goal: −4.1% ±2.3;
- dove l'allineata si discosta dal mercato di 3+ punti: −2.0% ±4.0 (2.344 giocate); di 5+: +1.6% ±6.9
  (736). Rumore.

**Cosa cambia.** Nello Scanner niente: nessun campo per le quote del Goal, dell'Over 1.5 o del 3.5. Con le
quote dell'1X2 e dell'Over 2.5 la matrice allineata ordina il Goal come la sua quota, o meglio. La quota
del Goal ne correggerebbe solo il livello (circa 3 punti nei cinque campionati), e vale −1.7‰, sotto la
soglia.

**Trovato dopo.** La parte gratuita di Footiqo ha anche, per i cinque campionati dal 2015/16, l'arbitro di
ogni partita e i corner e i gialli per tempo: vedi *Da fare*, i cartellini.

### L'handicap della matrice allineata: la regola

Scritta prima di aprire i dati del test: delle quote dell'handicap delle partite del test si sono lette solo le
intestazioni dei file. Chiesta dall'utente dopo i controlli del 7 ottobre 2026 («registrare l'handicap»).

**Perché.** Con le quote dell'1X2 e dell'Over 2.5, handicap, risultati esatti e multigol della card escono dalla
matrice allineata (`b62`). Alla linea dell'handicap del mercato quella matrice dà al favorito un margine troppo
largo, da tutte e due le parti:

| linea (casa) | partite | allineata | mercato | esce |
|---|---|---|---|---|
| −1.50 | 407 | 54.4% | 49.9% | 46.2% |
| −1.00 | 513 | 54.2% | 50.0% | 49.5% |
| −0.75 | 1.065 | 53.2% | 50.2% | 50.7% |
| +0.75 | 457 | 46.1% | 50.0% | 50.2% |
| +1.00 | 211 | 45.5% | 50.4% | 50.2% |

Quote di chiusura dell'handicap asiatico di football-data (`AHCh`, `AvgCAHH`/`AvgCAHA`), margine tolto in
proporzione; la copertura si misura sulle mezze puntate decise, il nulla escluso (`strumenti/quote-handicap.py`).

**L'esplorazione**, sulle 11 leghe coi file principali (`batch48`, `batch4`): 11.222 partite con le quote di 1X2 e
Over, 10.485 anche con quelle dell'handicap. Il candidato stringe la differenza reti: `P'(x, y) ∝ P(x, y) ·
exp(−κ·(x − y)²)`, poi la matrice si riallinea agli stessi bersagli, quindi 1X2 e Over 2.5 non cambiano. `κ` su una
griglia da 0 a 0.10, scelto fuori lega sulla logloss della differenza reti (7 classi, da −3 a +3): **0.03 in 11
fold su 11**. Contro la matrice allineata di oggi:

| mercato | logloss | `z` | leghe meglio |
|---|---|---|---|
| handicap, alla linea del mercato | −2.02‰ | −5.31 | 11 su 11 |
| differenza reti | −4.36‰ | −5.16 | 11 su 11 |
| risultato esatto | −4.21‰ | −3.49 | 7 su 11 |
| multigol | −3.86‰ | −5.44 | 7 su 11 |
| Goal | −1.38‰ | −2.24 | 7 su 11 |

- *Per stagione*, l'handicap migliora di −1.73 / −2.28 / −2.04‰.
- *Le linee* si spostano: a −1.5 da 54.4 a 51.5%, a +0.75 da 46.1 a 47.8%.
- *Contro la quota dell'handicap* la matrice corretta fa +0.24‰ (`z = +0.52`): vale quanto il mercato.
- *Il Goal* passa da 51.9 a 55.1% (reale 54.7%), i pareggi da 22.7 a 24.1% (reali 25.7%).
- *La scelta di `κ`*: in campione la logloss dell'handicap scende fino a 0.06 (−2.61‰), ma da 0.045 in su
  risultati esatti e differenza reti peggiorano. Si sceglie sulla differenza reti, di cui l'handicap è fatto.

**Il candidato**, con tutto fissato: `κ = 0.03` (`KAPPA` in `strumenti/quote-kappa.py`), sul Dixon-Coles 11×11 col
`rho` del motore, coi lambda riallineati dalla bisezione annidata di `matriceAllineata` agli stessi bersagli di oggi:
il `log(p1/p2)` di `QUOTE_COMB` e l'Over 2.5 di `QUOTE_OU`. Nessun altro parametro.

**I dati del test** sono le partite del test del `b62`: League One, League Two e Süper Lig 2023/24–2025/26 (batch del
`b61`) e il 2026/27 giocato di dieci leghe (`batch/2627`), 4.849 partite con le quote di 1X2 e Over; si usano quelle
che hanno anche le quote di chiusura dell'handicap. Nel `b62` su queste partite si è misurata la matrice allineata
contro quella del motore (risultati esatti, multigol, differenza reti, Goal ricalibrato); il `κ` mai, e le quote
dell'handicap non sono mai state aperte. I blocchi sono quattro: League One, League Two, Süper Lig, il 2026/27.

**Il metro.** La logloss della copertura dell'handicap alla linea del mercato, matrice corretta contro allineata,
appaiata partita per partita. **Passa** se:
- migliora con `z ≤ −2` sull'insieme;
- migliora in almeno 3 blocchi su 4;
- risultati esatti e multigol non peggiorano sull'insieme.

Con l'effetto dell'esplorazione, su circa 4.000 partite con l'handicap ci si aspetta `z` intorno a −3.

**Se passa.** Nello Scanner `matriceAllineata` prende il `κ`, con una manopola che a 0 torna a prima. Con le quote
cambiano:
- la card di risultati esatti, handicap e multigol;
- Goal/NoGoal, Over 1.5 e Over 3.5, nella card delle quote e nel tabellone.

1X2 e Over 2.5 con le quote no. Si rimisurano le rese dei gol di `EDGE_BANDS_QUOTE` e i numeri di
`MATRICE_QUOTE_RESA`, e il banco rifà la matrice allineata col `κ`. Senza quote, e nel Comparatore, niente cambia.

**Se non passa**, resta tutto com'è e questa sezione dice perché.

**Descrittivi**, che non decidono: differenza reti; Goal (livello e fasce); Over 1.5 e 3.5; pareggi; le linee una
per una; la matrice corretta contro la quota dell'handicap. `python3 strumenti/quote-kappa.py` rifà
l'esplorazione, `python3 strumenti/quote-kappa.py --prova batch/nuove batch/2627` il test.

**Esito: non passa.** 4.849 partite con le quote di 1X2 e Over, 4.528 anche con quelle dell'handicap. La matrice
del motore si ricostruisce entro 0.072 punti dal CSV.

| | League One (1.526) | League Two (1.545) | Süper Lig (941) | il 2026/27 (516) | insieme | `z` |
|---|---|---|---|---|---|---|
| **handicap** (il test) | −0.91‰ | −0.94‰ | +0.52‰ | −1.93‰ | **−0.74‰** | **−1.59** |
| risultato esatto (guardia) | +0.33‰ | +1.97‰ | −10.04‰ | −5.27‰ | −1.93‰ | −1.14 |
| multigol (guardia) | −2.23‰ | −1.09‰ | −0.13‰ | −5.44‰ | −1.77‰ | −1.79 |

Meglio in 3 blocchi su 4, con le guardie a posto, ma `z` resta lontano da −2. L'effetto c'è e va nel verso giusto,
ma è un terzo di quello dell'esplorazione (−2.02‰). **Resta tutto com'è**: la card dell'handicap con le quote
continua a dare al favorito un margine troppo largo.

Descrittivi:
- differenza reti −1.48‰ (`z = −1.15`, 3 blocchi su 4); Goal −1.08‰ (`z = −1.26`, 4 su 4);
- la matrice corretta contro la quota dell'handicap −0.84‰ (`z = −1.25`);
- Goal previsto 51.9 → 54.8%, reale 53.9%: qui la correzione lo porta un punto sopra;
- pareggi 24.0 → 25.5%, reali 25.4%; Over 1.5 e 3.5 fermi (75.5 e 29.8%, reali 75.1 e 29.0%);
- le linee si spostano come nell'esplorazione: a −1.0 da 53.7 a 51.3% (ne esce il 49.5%), a +0.75 da 45.8 a 47.4%
  (ne esce il 49.1%).

### La matrice con le quote e il pareggio: la regola

Scritta l'11 novembre 2026, prima di aprire i dati del test: delle partite del test, per questa domanda, si sono letti solo
i punteggi delle stagioni che fanno da archivio al `rho` dell'esplorazione. Viene dal controllo delle formule del `b97`
(«il verdetto e la matrice dei gol non descrivono la stessa partita»), dopo «Sistema tutto il sistemabile» dell'utente.

**Oggi.** Con le quote dell'1X2 e dell'Over 2.5 lo Scanner mostra l'1X2 di `QUOTE_COMB`. Goal, Over 1.5 e 3.5, risultati
esatti, multigol e handicap escono dalla matrice allineata (`b57`, `b62`): un Dixon-Coles col `rho` del motore e i due
lambda scelti perché dia l'Over 2.5 e il `log(p1/p2)` con le quote. Il pareggio con le quote non è un vincolo: la matrice ha
il suo, e quindi anche il suo `1` e il suo `2`. L'handicap −0.5 non è l'`1` a schermo.

**Lo strumento** (`python3 strumenti/quote-coerenza.py`, due minuti) lavora sui soli file di football-data, senza CSV del
Comparatore e senza PitchAPI. Due cose dello Scanner lì mancano, e hanno un sostituto:
- *l'1X2 e l'Over del motore dentro `QUOTE_COMB` e `QUOTE_OU`*: al loro posto sta il mercato stesso, coi pesi del motore
  sommati a quelli del mercato. Dato il mercato il motore pesa poco (`b54`, `b57`);
- *il `rho` del motore*: rifatto dai punteggi di football-data come `estimateRho`, sulle stagioni s−2, s−1 e s prima del
  giorno, con le medie gol piatte di `computeLeagueParams`.

Il sostituto regge: il `κ` 0.03 del 7 ottobre, rifatto così sulle stesse 11 leghe, dà handicap alla linea −1.95‰ (coi CSV
−2.02), differenza reti −4.23 (−4.36), risultato esatto −4.05 (−4.21), multigol −3.73 (−3.86).

**L'esplorazione**, sulle 11 leghe coi file principali, 2023/24–2025/26: 11.285 partite con le quote di chiusura di 1X2 e
Over 2.5, 10.546 anche con quelle dell'handicap.

*Quanto distano oggi*:

| | con le quote | matrice allineata | uscito |
|---|---|---|---|
| pareggio | 25.65% | 22.76% | 25.68% |
| `1` | 43.46% | 45.09% | 43.46% |
| `2` | 30.89% | 32.15% | 30.86% |
| pareggio, favorita sotto il 45% | 29.89% | 26.40% | 29.57% |
| pareggio, favorita al 60% o più | 18.34% | 16.37% | 18.44% |

- Il pareggio della matrice sta sotto quello con le quote nel 99% delle partite, in media di 2.90 punti; l'`1` dista in
  media 1.64 punti.
- L'1X2 con le quote batte l'1X2 della matrice di 2.61‰ (`z = −3.70`, fra leghe −3.58, 10 leghe su 11).
- *Dove sbaglia la matrice*: la differenza reti è troppo larga. Previsto contro uscito: scarto di 1 gol 36.33 e 37.84%, di
  2 gol 22.18 e 20.66%, di 3 o più 18.73 e 15.83%; 1-1 10.56 e 11.96%, 2-2 4.67 e 6.12%, 0-0 6.38 e 6.17%.

*I candidati*, contro la matrice di oggi, in per mille (`z` per partita):

| | risultato esatto | multigol | differenza reti | handicap alla linea | Goal |
|---|---|---|---|---|---|
| R, raking: 1, X, 2 e Over/Under riscalati fino ai quattro numeri con le quote | −3.01 (−4.06) | −0.16 | −2.19 (−3.07) | −1.11 (−3.13) | −1.36 |
| `κ` da solo, scelto fuori lega (0.02 in 11 fold su 11) | −4.41 (−5.51) | −3.18 | −3.71 (−6.58) | −1.46 (−5.77) | −1.37 |
| **KR: `κ` e poi il raking**, `κ` scelto fuori lega (0.02 in 11 su 11) | **−6.00 (−5.62)** | −3.10 (−4.77) | −5.01 (−5.90) | −1.89 (−4.18) | −1.71 (−2.83) |
| il `κ` della partita che dà il pareggio con le quote (in media 0.063) | +7.83 | −2.35 | +1.07 | −1.92 | +0.18 |
| il `rho` della partita che dà il pareggio con le quote (in media −0.142) | +0.99 | +2.97 | −0.93 | −1.23 | −1.60 |

- *KR*: fra leghe `z` −3.81 sul risultato esatto e −6.49 sulla differenza reti; meglio in 10, 10, 11, 11 e 8 leghe su 11.
  Over 1.5 −0.11‰, Over 3.5 +0.03‰.
- *KR contro i suoi pezzi*: contro il `κ` da solo −1.59‰ sul risultato esatto (`z = −2.98`); contro il raking da solo
  −2.99‰ (`z = −3.92`).
- *Il `κ` col raking, in campione*, sul risultato esatto: 0.01 −5.34, 0.02 −6.00, 0.03 −5.16, 0.045 −1.41, 0.06 +4.97.
  L'ottimo è interno. Gli altri metri lo vogliono più alto: differenza reti 0.03, multigol 0.03–0.045, handicap alla linea
  0.045–0.06. Si sceglie sul risultato esatto, che è la matrice intera.
- *Per stagione* (2023/24, 2024/25, 2025/26), risultato esatto: −4.72 / −6.18 / −7.09‰.
- *Previsto con KR*, e uscito: pareggi 25.65 e 25.68%; scarto di 1 gol 36.45 e 37.84, di 2 gol 21.49 e 20.66, di 3 o più
  16.40 e 15.83; Goal 55.09 e 54.67 (oggi 52.00); Over 3.5 32.63 e 31.30 (oggi 32.40).
- *Alla linea dell'handicap*: a −1.5 il mercato dice 49.9%, la matrice di oggi 54.5%, KR 52.0% (esce il 46.0%); a +0.75
  50.0, 46.2 e 48.6% (esce il 50.2%).
- *Perché non il `κ` o il `rho` della partita*: da soli devono chiudere tutti e 2.9 i punti di pareggio, e deformano il
  resto. Il `κ` porta gli scarti da 3 gol al 13.2% (usciti 15.8), il `rho` lo 0-0 al 7.8% (uscito 6.2).

**Il candidato, con tutto fissato** (`kr` in `strumenti/quote-coerenza.py`). Con le quote dell'1X2 e dell'Over 2.5:
1. `P`, l'1X2 con le quote, e `ov`, l'Over 2.5 con le quote, restano quelli di oggi.
2. `M(x, y) ∝ DC(λH, λA, rho del motore)(x, y) · exp(−0.02·(x − y)²)`, 11×11, coi due lambda della bisezione annidata di
   `matriceAllineata` scelti perché `M` dia `ov` e `log(P1/P2)`.
3. Raking, 60 giri: le tre regioni (casa, pari, trasferta) riscalate a `P`, poi le due fasce (sopra e sotto 2.5 gol)
   riscalate a `ov`.

Un solo parametro, `κ = 0.02`. Dopo il raking la matrice dà `1`, `X`, `2` e Over 2.5 con le quote entro 10⁻⁷.

**I dati del test**, dai file di football-data (già in `batch/fd`):
- le 18 leghe dei file principali, stagioni 2019/20–2022/23;
- Grecia, Serie B, LaLiga2 e Ligue 2, 2023/24–2025/26.

Circa 29.000 partite con le quote di chiusura di 1X2 e Over 2.5. Di queste partite si sono guardati l'1X2 delle quote
(`rating-quote.py`) e, tutte insieme, la calibrazione delle 22 giocate dalla matrice allineata con `rho` −0.05
(`giocate.py`). Mai la matrice risultato per risultato, né un candidato. Restano fuori, solo descrittivi:
- le 11 leghe 2023/24–2025/26, che sono l'esplorazione;
- League One, League Two e Süper Lig 2023/24–2025/26 e il 2026/27, aperti per il `κ` nel test del 7 ottobre.

**Il metro e quando passa.** La logloss del risultato esatto (matrice 11×11), KR contro la matrice allineata di oggi,
appaiata partita per partita. Decidono tutti e due gli `z`. Passa se:
- `z ≤ −2` per partita e `z ≤ −2` con l'errore fra leghe;
- migliora in più di metà delle leghe;
- differenza reti e handicap alla linea del mercato migliorano sull'insieme;
- nessuno fra multigol, differenza reti, handicap alla linea, Goal, Over 1.5 e Over 3.5 peggiora con `z ≥ +2`.

Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −9; con un terzo dell'effetto, come successe al `κ`, intorno a
−3.

**Se passa.** Nello Scanner, con le quote dell'1X2 e dell'Over, la matrice è KR:
- Goal/NoGoal, Over 1.5 e 3.5 della card delle quote e del tabellone con le quote;
- risultati esatti, multigol e handicap della card, e le combo delle giocate;
- con le quote l'handicap −0.5 diventa l'`1` a schermo.

Una manopola torna alla matrice di oggi. Si rimisurano le rese dei gol di `EDGE_BANDS_QUOTE` e `MATRICE_QUOTE_RESA`, e il
banco rifà la matrice nuova. Senza quote, e nel Comparatore, niente cambia: il verdetto senza quote contro la matrice del
maestro resta in *Da fare*, e vuole i CSV. Quando ci saranno batch nuovi, lo stesso confronto si rifà come lo calcola lo
Scanner, col motore dentro: solo descrittivo.

**Se non passa**, resta la matrice di oggi, e questa sezione dice perché.

**Descrittivi**, che non decidono: ogni lega e ogni stagione; il `κ` da solo e il raking da solo; KR contro i suoi pezzi;
previsto e uscito per pareggi, scarti e Goal; le linee dell'handicap; le partite già aperte per il `κ`.
`python3 strumenti/quote-coerenza.py --prova` rifà il test; senza argomenti rifà l'esplorazione, con `--terzo` anche il `κ`
e il `rho` della partita.

**Esito: passa** (19 dicembre 2026). 30.563 partite di 18 leghe (le 18 dei file principali 2019/20–2022/23, Grecia, Serie B,
LaLiga2 e Ligue 2 2023/24–2025/26), KR contro la matrice allineata di oggi, in per mille:

| | risultato esatto | multigol | differenza reti | handicap alla linea | Goal | Over 1.5 | Over 3.5 |
|---|---|---|---|---|---|---|---|
| KR meno oggi | **−2.85** | −1.88 | −2.53 | −0.94 | −0.82 | +0.04 | +0.05 |
| `z` per partita | **−4.96** | −5.57 | −5.50 | −4.11 | −2.51 | +0.79 | +1.13 |

- Fra leghe `z = −2.49`, meglio in 12 leghe su 18: tutte le condizioni ci sono. Peggio in Bundesliga (+7.0‰), Premier
  (+3.2), Championship (+3.2), League One (+2.2), First Division A (+1.4) e 2. Bundesliga (+1.1).
- Per stagione, risultato esatto: −3.85 / −2.68 / −1.52 / −0.84‰ dal 2019/20 al 2022/23; −7.23 / −6.61 / −7.23‰ per le quattro
  leghe del 2023/24–2025/26.
- I pezzi: il `κ` da solo −2.68‰, il raking da solo −0.81‰; KR contro il `κ` da solo −0.17‰ (`z = −0.63`), contro il raking
  da solo −2.04‰ (`z = −4.81`). Quasi tutto il guadagno è il `κ`; il raking porta la coerenza col verdetto.
- Previsto con KR e uscito: pareggi 27.66 e 26.74%; scarto di 1 gol 37.60 e 39.31, di 2 20.93 e 20.18, di 3 o più 13.82 e
  13.78; Goal 52.05 e 51.46%. Il pareggio con le quote, qui, sta 0.9 punti sopra quello uscito.
- Le partite già aperte per il `κ` (6.347): risultato esatto −1.37‰ (`z = −1.04`).
- Le rese dei gol nel tabellone con le quote, sulle 18 leghe 2019/20–2026/27 (48.195 partite), FORTE / GIOCABILE / MARGINALE:
  oggi +20.1 / +11.3 / +6.4, con KR +20.0 ±2.7 (1.133 proposte) / +11.7 ±0.8 (13.131) / +6.2 ±0.6 (29.282).

Nello Scanner non c'è ancora: il codice fatto il 19 dicembre (manopola `MATRICE_QUOTE`, `matriceQuote` e `rakingMatrice`,
banco e invarianti in `formule.js`) è andato perso col container prima del commit. Va rifatto (vedi *Da fare*).

## Formazioni e assenze

**Perché.** Il pick sbaglia il 47.2% delle partite: 25.6 punti sono pareggi, 21.6 vittorie
dello sfavorito. Forma, riposo, momento dell'Elo e fortuna sotto-xG non anticipano niente
(vedi *Cosa è già stato provato*): quello che il motore sa già dal passato, le probabilità lo
contengono. L'informazione nuova, se c'è, è chi scende in campo. PitchAPI dà la formazione
della partita prima del fischio: probabile fino a 48 ore prima (`confirmed: false`, con un
`lineup_type` come `lastStarting11`), confermata a ridosso del calcio d'inizio
(`confirmed: true`); per le 26 leghe ricostruite da Opta solo quella confermata, circa 30
minuti prima. Nel backtest la formazione di una partita giocata è quella reale, cioè quella
confermata: si prendono **solo i titolari**, perché panchina, cambi e marcatori sono dopo il
fischio.

**Cosa calcola il `b43`.** I `/lineups` dello storico il motore li scaricava già e ne usava
solo il modulo, quindi l'undici abituale costa zero chiamate. Per ogni squadra
`storicoFormazioni` tiene, dalle partite di `overall`: la quota di presenze da titolare di
ogni giocatore nelle ultime 10 formazioni (`LINEUP_WINDOW`), la rosa (in campo o in panchina
nelle ultime 5, `LINEUP_SQUAD_WINDOW`), i gol di ogni giocatore dagli `/events` dello storico,
il capitano più frequente, l'allenatore dell'ultima formazione e da quante partite c'è.
`partitaBersaglio` trova l'id della partita nell'archivio di lega, o con `/date/{giorno}?status=all`
se non c'è (le partite da giocare); `formazioneBersaglio` ne legge i titolari (dalla
`RAW_CACHE` se c'è, altrimenti una chiamata, tenuta in cache solo se confermata).
`indiciFormazione`:

| indice | definizione |
|---|---|
| titolari abituali assenti | giocatori con quota ≥ 0.5 (`LINEUP_REGULAR`) ancora in rosa che oggi non partono |
| peso degli assenti | la quota degli assenti divisa per quella di tutti gli abituali: 0 è l'undici tipo, 0.4 mezza squadra cambiata |
| gol degli assenti | quota dei gol di squadra dello storico segnati dagli abituali assenti |
| cambi dall'ultima | titolari dell'ultima partita che oggi non partono |
| capitano assente, allenatore nuovo, partite con l'allenatore | dall'ultima formazione dello storico contro quella di oggi |

Sotto le 5 formazioni in archivio (`LINEUP_MIN_HIST`) gli indici restano vuoti. Un titolare
fuori da cinque partite non è più in rosa, quindi non conta come assente: la squadra si è già
adattata, e l'Elo e gli xG lo sanno. Conta chi manca **oggi**.

**Non entrano nelle probabilità.** Il `b43` li mostra (card «Formazioni e stanchezza»,
che dice se la formazione è probabile o confermata; dal `b61` anche i nomi degli abituali assenti,
vedi *La grafica dello Scanner*) e li esporta (sezione CSV `FORMAZIONI`), niente altro. Col motore `b42` caricato il banco vede diverse solo quella card, le venti righe
del CSV e il certificato.

**Il leakage.** La partita bersaglio entra solo coi titolari, l'allenatore e `confirmed`.
Sul banco, drogando panchina e marcatori della partita bersaglio (quattro gol di un giocatore
di panchina) gli indici e l'1X2 restano identici al bit; drogando tre titolari e l'allenatore
gli indici cambiano (assenti 1 → 4, peso 0.08 → 0.35, allenatore nuovo) e l'1X2 resta
identico, come deve finché non li usa.

**La regola, scritta prima del batch.** Si rifanno le cinque leghe col `b43`, stesse stagioni,
una per file, in copia conforme. **Un solo indice primario**: la differenza fra il peso degli
assenti di casa e di trasferta, aggiunta al log-odds bersaglio, `lgTarget + b·(pesoH − pesoA)`,
con `b` stimato fuori lega (su quattro leghe, misurato sulla quinta). **Passa** se la logloss
1 contro 2 migliora in almeno quattro leghe su cinque, sull'insieme con `z ≤ −2`, e le prese
del pick non scendono. Gol degli assenti, cambi dall'ultima e allenatore nuovo sono secondari:
tre prove in più, quindi contano solo con `z ≤ −3`. Sui mercati gol (Over e GG col gol degli
assenti) è solo descrittivo. Se passa, entra nel motore con il `b` stimato, e **solo con la
formazione confermata**: con quella probabile l'indice resta a schermo e non sposta niente.
Se non passa, la card resta come informazione e questa sezione dice perché.

**Esito (batch `b47`, cinque leghe, 5230 partite, 3891 senza pari): non passa.** Il
coefficiente ha lo stesso segno in tutti e cinque i fold (−0.25 … −0.46: la squadra che manca
di più rende di meno), ma l'effetto è quasi nullo:

| indice | Serie A | Premier | LaLiga | Bundesliga | Ligue 1 | insieme | prese |
|---|---|---|---|---|---|---|---|
| **peso degli assenti** (primario) | −0.00001 | −0.00156 (`z = −2.25`) | −0.00012 | −0.00009 | −0.00014 | −0.00041, `z = −0.72`, 5 su 5 | 52.79 → 52.52% |
| gol degli assenti | −0.00065 | −0.00236 | +0.00023 | −0.00199 | −0.00095 | −0.00112, `z = −1.41` | 52.79 → 52.87% |
| cambi dall'ultima | +0.00026 | −0.00070 | −0.00047 | −0.00026 | −0.00003 | −0.00025, `z = −0.64` | 52.79 → 52.56% |
| allenatore nuovo | +0.00013 | +0.00088 | −0.00004 | +0.00002 | −0.00007 | +0.00020, `z = +1.29` | invariate |

La soglia d'insieme (`z ≤ −2`) è lontana e le prese scendono; i secondari non arrivano a −3. La
card resta come informazione. **Descrittivo, trovato dopo:** nelle prime cinque giornate gli
«abituali assenti» sono anche i ceduti d'estate (4.5 a partita contro 3.5 dopo, indice più
disperso: sd 0.256 contro 0.179). Dalla sesta giornata, in campione, il coefficiente è −0.81 e
la logloss −0.0021 (`z = −1.88`): meglio, ma stimato sugli stessi dati.

**Il secondo giro, registrato prima di aprire le tre leghe nuove.** Lo stesso indice primario,
usato solo quando tutte e due le squadre hanno già giocato cinque partite di lega della
stagione (prima, correzione zero), col coefficiente fissato adesso a **−0.81** (le cinque leghe,
dalla sesta giornata). Si prova su Eredivisie, Liga Portugal e Championship 2023/24–2025/26,
batch `b47`, di cui finora sono stati guardati solo copia conforme ed Elo: passa se la logloss
1 contro 2 migliora in almeno due leghe su tre, `z ≤ −2` sull'insieme, prese del pick non in
calo. Niente secondari. Se passa, entra nel motore solo con la formazione confermata.

**Esito del secondo giro: non passa.** Eredivisie +0.00032, Liga Portugal −0.00016,
Championship +0.00031; insieme +0.00019 (`z = +0.16`), una lega su tre. L'indice delle
formazioni è chiuso: con la formazione confermata in mano il motore non prevede meglio.

### La formazione probabile

**Cosa dà l'API prima della confermata.** Fino a 48 ore prima una formazione con
`confirmed: false` e un `lineup_type`; la documentazione cita come esempio `lastStarting11`,
cioè l'undici dell'ultima partita ricopiato. Con quella «chi manca» mostra solo chi mancava
già l'ultima volta: un infortunio o una squalifica arrivati dopo non ci sono. Gli indici si
calcolano lo stesso, ma dal `b46` la card lo dice: «probabile: è l'ultimo undici», con una
nota che invita a rilanciare l'analisi a ridosso del calcio d'inizio. Con una probabile di
altro tipo la card dice che gli indici sono indicativi, perché il backtest li misura solo
sulle confermate (per le partite giocate l'API restituisce solo la formazione reale).

**Il confronto con la probabile.** `ricordaProbabile` salva nel browser
(`localStorage`, chiave `scanner_prob_<id partita>`, dieci giorni) i titolari di ogni lato
ancora non confermato. Quando lo stesso lato arriva confermato, `confrontoProbabile` dice chi
era nella probabile e non parte (**fuori**) e chi parte senza esserci (**dentro**), con quante
ore prima era stata vista: sono i cambi dell'ultimo momento, cioè le sorprese che il resto
del motore non può vedere. Il riquadro «Rispetto alla probabile» dice «salvata» finché la
formazione è probabile, e non compare se la probabile non era mai stata vista.

**Solo a schermo, mai nel CSV né in `__LINEUP_DEBUG`**: dipende da quando e su quale
dispositivo si è aperto lo Scanner, quindi non è riproducibile, e un backtest non può
misurarlo. Verificato su un banco modificato in cui la prima risposta di `/lineups` è una
probabile `lastStarting11` e la seconda la confermata: al primo giro «probabile: è l'ultimo
undici» e «salvata», al secondo «fuori … · dentro …», a 390px nessuno scorrimento laterale. Il
banco di parità normale non lo esercita (le sue formazioni sono tutte confermate).

### La stanchezza

**Perché le coppe.** Il riposo misurato nel `b42` contava solo le partite di lega, e non diceva
niente (+0.04 punti di prese): una squadra che ha giocato in Champions il mercoledì risultava
riposata da una settimana. Dal `b44` `archivioCoppe` carica Champions, Europa e Conference
League della stagione della partita (`UEFA_IDS`, tre chiamate con `status=all`, in memoria per
la sessione; se un archivio non arriva non si mette in cache e la riga del CSV lo dice). Gli id
delle squadre sono gli stessi fra le leghe, quindi le partite europee si agganciano da sole.

**Cosa calcola** `indiciStanchezza`, per squadra, da date e stato delle partite (mai dai
punteggi):

| indice | definizione |
|---|---|
| giorni di riposo | dall'ultima partita ufficiale conclusa, lega o coppa europea, filtrata con `_isPast` |
| giorni di riposo dalla lega | lo stesso contando solo la lega: è la misura vecchia, per confronto |
| partite in 14 giorni | partite ufficiali concluse nei 14 giorni prima |
| giorni dalla coppa europea | dall'ultima partita europea conclusa della stagione |
| giorni alla coppa europea | alla prossima partita europea in calendario |

**Il calendario è un'informazione legittima, il risultato no.** La prossima partita europea
si usa solo per la data, che è pubblica prima. Resta un caso limite: una partita a eliminazione
diretta esiste solo se la squadra si è qualificata, e il sorteggio può essere arrivato dopo la
data da prevedere. Dentro 5 giorni non può succedere (fra l'ultima partita di un turno e la
prima del successivo passano settimane), quindi nella regola l'indice «dopo» si usa solo come
flag entro 4 giorni.

**Cosa non vede.** Le coppe nazionali, che non sono in `leghe.json` (vedi *Da fare*), e le
nazionali: dopo una sosta il riposo di lega è lungo, ma i titolari hanno giocato.

**La regola, scritta prima del batch.** Indice primario, uno solo: il vantaggio di riposo,
`min(riposoH, 7) − min(riposoA, 7)` (oltre una settimana non c'è stanchezza da recuperare: il
tetto è una definizione, fissata adesso), aggiunto al log-odds bersaglio con un coefficiente
stimato fuori lega. **Si misura sopra le formazioni**: se l'indice delle formazioni passa, la
stanchezza deve migliorare il modello che lo contiene già, perché una squadra stanca ruota, e
la rotazione la formazione confermata la vede; contarla due volte sarebbe l'errore del
vantaggio campo contato due volte. Passa con le stesse soglie delle formazioni: logloss 1
contro 2 migliore in almeno quattro leghe su cinque, `z ≤ −2` sull'insieme, prese del pick non
in calo. Secondari, con `z ≤ −3`: partite in 14 giorni (differenza), coppa europea entro 4
giorni prima, coppa europea entro 4 giorni dopo (il turnover preventivo). Sui gol solo
descrittivo.

**Esito (batch `b47`, cinque leghe): non passa, nemmeno per poco.** Le formazioni non sono
entrate, quindi si è misurata sopra `lgTarget`. Il vantaggio di riposo peggiora la logloss
fuori lega in tutte e cinque le leghe (+0.00007 / +0.00009 / +0.00010 / +0.00060 / +0.00111;
insieme +0.00036, `z = +2.68`), col coefficiente che cambia segno da un fold all'altro (−0.016
… +0.021). Secondari: partite in 14 giorni +0.00038 (`z = +1.43`), coppa entro 4 giorni prima
+0.00035 (`z = +1.86`), dopo +0.00016 (`z = +0.75`). Il riposo di sola lega, rifatto per
confronto, +0.00088 (`z = +3.26`). Contare le coppe europee non ha acceso nessun segnale: il
calendario, nelle cinque leghe, le probabilità lo sanno già o non conta.

## Gli indisponibili

**Cosa fa (`b87`).** Chiesto dall'utente: «una tab in cui metto gli indisponibili selezionandoli (tipo con delle
caselline che un click si barrano)». In Squadre c'è la sotto-scheda «Indisponibili», fra Formazioni e Giocatori: una
lista per squadra con una casella per giocatore. Un tocco lo segna, e il nome si barra.

- *Chi c'è.* La rosa delle ultime 5 formazioni dello storico (titolari e panchina, come `LINEUP_SQUAD_WINDOW`), più
  chi è nella formazione di oggi. Sono in ordine di partite da titolare nelle ultime 10, divisi in «Titolari abituali»
  (almeno 5 su 10, `LINEUP_REGULAR`) e «Altri della rosa».
- *Accanto a ogni nome*: le partite da titolare, i gol nello storico, `XI` se è nella formazione di oggi, `C` se è il
  capitano. Se è segnato ma sta nella formazione confermata, una riga ambra lo dice.
- *La testa di ogni squadra* dice quanti ne sono segnati e quanto pesano sull'undici abituale (la stessa misura di
  `indiciFormazione`).
- *Da dove vengono.* Dallo storico che il motore scarica già (`storicoFormazioni`): nessuna chiamata in più. Dal `b87`
  `_luSide` tiene anche i nomi della panchina, che prima non servivano.
- *Dove restano.* Nel browser, per partita (`scanner_indisp_<casa>_<trasferta>_<giorno>`), dieci giorni come la
  formazione probabile. Rifacendo l'analisi o tornando sulla partita nella giornata i segni ci sono ancora; «Azzera» li
  toglie.

**La ricerca (`b89`).** Chiesta dall'utente: «I nomi degli indisponibili sono difficili da trovare. Dovrebbe esserci una
barra in alto per squadra così mettendo poche lettere li trovo facilmente». Sopra la lista di ogni squadra c'è un campo
di ricerca.
- *Come cerca.* Ogni parola scritta deve stare nel nome. Maiuscole, accenti, apostrofi e trattini non contano, e ø, æ, ß,
  ł, ı, đ valgono o, ae, ss, l, i, d (`_nomeCerca`): «ode» trova Ødegaard, «ndi» N'Dicka, «lau mar» Lautaro Martínez.
- *Cosa resta.* Restano le righe che corrispondono, i gruppi senza nessuna spariscono, e senza nessuno trovato lo dice una
  riga. L'altra squadra non cambia.
- *Come si usa.* La x accanto pulisce il campo e ci rimette il cursore, per cercare il prossimo; Invio chiude la tastiera.
  Sul telefono il campo resta attaccato sotto la barra in alto mentre si scorre la lista della sua squadra (`position:
  sticky`).
- *Cosa ricorda.* Il testo resta se la sotto-scheda si ridisegna (Azzera, una nuova analisi della stessa partita) e si
  azzera cambiando partita (`INDISP_CERCA`). I segni restano quelli di prima: la ricerca nasconde le righe, non le toglie.

**Cosa non fa: le probabilità non cambiano.** Sapere chi manca dall'undici abituale non ha migliorato la previsione
del motore: l'indice delle formazioni del `b43`, su 5.230 partite con la formazione confermata, ha il verso giusto in
5 leghe su 5 ma vale −0.00041 di logloss (`z = −0.72`), e il secondo giro sulle tre leghe nuove +0.00019 (vedi
*Formazioni e assenze*). Con le quote il mercato le assenze le sa già. Per farle entrare nelle probabilità serve una
regola registrata, per esempio le assenze pesate per valore (vedi *Da fare*). La sotto-scheda lo dice.

**Nel mega-prompt.** Con almeno un segnato, la sezione 4 (rischi) ha una riga per squadra, con nomi, partite da
titolare, gol, il peso sull'undici abituale e sui gol, e la misura qui sopra. Si chiede di parlarne come rischio e nel
racconto, senza spostare probabilità o verdetti. Senza segnati la riga non c'è. È il segnaposto `@@INDISP@@`, riempito
da `testoIndisp()`. Ogni casella riscrive il prompt (`riscriviPrompt`, che rimette insieme `__PROMPT_BASE` e le parti
delle quote salvate in `__PROMPT_PARTI`). Formazioni e assenze calcolate dal motore restano fuori dal prompt, come
scelto nel `b51`: ci va solo quello che l'utente segna.

**Fuori dal motore.** `renderIndisponibili` e `testoIndisp` stanno fuori dal giro del motore, scrivono con `innerHTML`
diretto e cercano i nodi con `querySelector` e `instanceof Element` (contratto, punto 12). Il Comparatore non ha la
sotto-scheda e non ha segni: il CSV e le scritture a schermo non cambiano.

**Il banco.** Segna due giocatori col click e controlla:
- che si barrino e che il prompt li dica;
- che dopo una nuova analisi della stessa partita i segni restino, e le probabilità siano le stesse;
- che tolti i segni il prompt torni identico a prima, senza `NaN` né segnaposto.

Dal `b89` prova anche la ricerca della casa:
- tre lettere dal mezzo di un nome, in maiuscolo, lasciano solo le righe che le contengono, quel nome compreso, e la
  trasferta intera;
- lettere che non ci sono lasciano solo l'avviso, senza i titoli dei gruppi;
- il testo resta se la sotto-scheda si ridisegna, e la x lo pulisce e rimette tutte le righe.

Misura anche la sotto-scheda a 390px, e da qui i controlli a segmenti (`.seg-x`) e le righe della lista dentro il loro
spazio: con la quarta voce «Ruolo e generale» usciva dal riquadro, ora le voci sono a 12.5 px.

Controllo di potenza su una copia con due guasti (`ROOT=<copia>`): il prompt non riscritto al click, e il controllo a
segmenti a 9 px di margine. Il banco fallisce su tutti e due. Al `b89`, su una copia dove la ricerca non nasconde
nessuna riga, il banco fallisce («la ricerca non lascia solo chi ha quelle lettere»).

## Le statistiche dei giocatori

**Cosa mostra.** La card «Giocatori — le ultime 30 partite», col bottone: per ogni giocatore
della rosa di oggi e per un mercato scelto con le pastiglie (falli subiti ≥ 1/2/3, falli commessi
≥ 1/2, tiri ≥ 1/2/3, tiri in porta ≥ 1/2, ammonito, segna, assist, gol o assist, contrasti
vinti ≥ 2) le partite da titolare sulle ultime 30 di campionato della squadra, la media, e
quante volte ha raggiunto la soglia nelle sue ultime 5 da titolare e in tutte. Le partite
sono le stesse 30 dello storico del motore (`matchList` di `aggregaTeam`), quindi solo
campionato, e passano da `_isPast` come tutto il resto.

**Da dove.** `/matches/{id}/players` per ogni partita dello storico (`fetchPlayersRaw`, in
memoria per la sessione, circa 60 chiamate la prima volta); titolari dai `/lineups` e gialli
dagli `/events` già in `RAW_CACHE`. La risposta è un elenco di giocatori con gruppi di
statistiche (`top_stats`, `attack`, `defense`, `duels`); `_statiGiocatore` li appiattisce e
`PLAYER_STATS` cerca ogni dato per chiave e, se manca, per etichetta. Le chiavi dei tiri
(`total_shots`, `shot_accuracy`, dove `value` sono i tiri in porta) vengono dalla
documentazione; quelle di falli e contrasti (`fouls`, `was_fouled`, `tackles_won` e varianti)
**no**: sono le più probabili, e la card avvisa se un dato c'è su meno di metà delle righe.
Valori mancanti come nel resto del motore: un conteggio assente con il suo gruppo presente è
0, con il gruppo assente (il portiere non ha `duels`) la riga esce dalla media.

**Su quali partite si conta.** Solo quelle da titolare (se la formazione della partita manca,
quelle con almeno 45 minuti): una scommessa sul giocatore si fa su un titolare, e un ingresso
al 80' abbassa la frequenza senza dire niente. Solo la rosa di oggi: chi è nella formazione
della partita (`XI`) o ha giocato in una delle ultime 5. L'ordine usa `(riusciti + 1) / (partite +
2)`, perché un 2 su 3 non passi davanti a un 15 su 24; la percentuale a schermo resta quella
grezza.

**Cosa non è.** Una frequenza, non una probabilità: non sa niente dell'avversario, dei minuti
che giocherà, della posizione. Le ultime 5 sono cinque partite, e nel motore le medie brevi
non hanno mai previsto meglio della lunga (47 metriche su 47, vedi *Scanner in uso*): la card
lo dice, e la colonna da guardare è quella di tutte. Non è misurata contro il reale (vedi *Da
fare*).

**Fuori dal giro del motore, apposta.** Il bottone chiama `caricaGiocatori()` dopo l'analisi,
che lascia in `window.__PLAYER_CTX` le partite e le formazioni: il Comparatore non la esegue,
quindi i batch non pagano le chiamate e il confronto Scanner/Comparatore non cambia (una sola
scrittura nuova, il messaggio iniziale). Il banco la verifica a parte, premendo il bottone.

## Registro delle costanti

| costante | valore | tipo | da dove viene |
|---|---|---|---|
| `ENS_W` dc / mk / ol | 0.70 / 0.30 / 0.00 | stimata `b20` | griglia leave-one-league-out su 1743 partite, OL a 0 in 4 fold su 5. Vale −0.0013 di logloss, `z = −2.03`: pulizia più che guadagno. Sulle 24 leghe (23.278 partite, dopo il `b67`) il peso del Markov è piatto fra 0.3 e 0.6 (logloss 1.00957 a 0.30, 1.00952 a 0.50), scelto fuori lega 0.5 ma contro 0.30 +0.05‰ (`z = +0.73`): resta |
| `ENS_SCOPE_W` | 1 | stimata `b21` | 1133 partite, logloss 1.0113 → 1.0071, monotono in 3 leghe su 3, `z = −3.96`, fuori campione 1.0 in 3 fold su 3. Solo 1X2 |
| `ELO_1X2_W` | 0.75 | stimata `b14`, riconfermata `b35` e `b41` a `S` fisso | 5 leghe, 1743 partite: w 0 → 0.50 a +5.02σ, ottimo a 0.75. `b35` (Serie A 1882, ramo giusto): ottimo interno piatto fra 0.50 e 0.75, estremi peggiori a 2σ. `b41` (1134 in copia conforme): idem. Spazzata **insieme a `ELO_SCALE`** su Serie A e Premier la coppia 0.40 / 2.00 vale −0.0063 (`z = −3.53`), 6 stagioni su 6, ma nel test registrato Ligue 1 non migliora (+0.0004): non passa. Vedi *Peso e scala dell'Elo insieme* |
| `ELO_SCALE` | 1.25 | stimata `b30`, confermata `b35` e `b41` a `w` fisso; la coppia con `w` non ha passato il test (`b41`) | pendenza di calibrazione dell'Elo 1.235 (`z = 3.13`); fuori campione 1.20–1.35 in 7 fold su 7; `b35`: 1.25 batte 1.00 a `z = 3.92`; `b41`: a `z = 3.55`, Elo a 1.119 ±0.089. Applicata alla sola differenza di rating, non all'HFA. Dal `b97` si sa perché serve: l'Elo stima il punteggio atteso e qui serve l'1 contro 2, e fra i due c'è per definizione un fattore 1.36–1.40. Non è sotto-dispersione (vedi *La scala dell'Elo*) |
| `ELO_INGRESSO` / `ELO_RITORNO` / `ELO_PENDENZA` | `'uscite'` / 180 / `'netta'` | procedura senza parametri stimati (`b48`); 180 è una definizione | registrata prima del batch `b47`; cinque leghe −0.00375, `z = −2.64`, residuo delle neopromosse da −7.3 a −0.5 punti; tre leghe nuove −0.00076, nessuna oltre `z = +1`. 180 sta fra la pausa più lunga dentro una lega (106 giorni) e il ritorno più breve (454). Vedi *Le neopromosse* |
| `ELO_GAP_THRESHOLD` / `TAU` / `ASY` | 45 / 360 / 0.9 | `τ` scelto dove smette di costare (`b30`) | la logloss cala in modo monotono fino a τ infinito; da 360 in su il guadagno residuo è 0.0005. Non misurato sulla pausa estiva (33 partite) |
| K dell'Elo | 30 sotto le 15 partite, poi 20 | a mano, verificato `b30` | alzare K porta la pendenza a 1 ma peggiora la logloss oltre 40/28: si tara la conversione, non il rating. Torna col `b97`: la pendenza sopra 1 non diceva che il rating è stretto |
| clamp dell'HFA | [30, 100], con ≥50 partite | paracadute misurato, inerte (`b41`) | 0 righe su 1134 in copia conforme (`lgN` ≥ 760). Il 27.6% del `b35` erano archivi corti (< 600 partite), che lo Scanner in produzione non ha. Alternativa esposta e inutile: `ELO_HFA_MODE = 'shrink'`, `ELO_HFA_PRIOR` 65, `ELO_HFA_K` 200 (−0.00027, `z = −1.25`). Nella Série A brasiliana 2026 (`batch/disaccordo`) morde su 269 partite su 269, col grezzo a 116–118: senza il tetto −2.0‰ ±4.8 su 1 contro 2, dentro il rumore. Sul batch del `b94`, fuori dai cinque campionati, morde su 4.276 partite su 31.444 (21 file di 17 leghe: 2.997 tenute a 100, 1.279 a 30); col grezzo al suo posto +1.06‰ ±1.21 su 3.113 partite senza pari, meglio in 4 leghe su 17: non è inerte, ma non costa (vedi *Il ristudio del batch del `b94`*) |
| `ELO_TILT_MAX` | 0.60 | paracadute misurato | mai toccato; inclinazione massima osservata 0.215 fino al `b35`, 0.49 in copia conforme (`b41`, storico 30), 0.49 stimata anche col candidato |
| `SHRINK_K` | 4 | misurata `b35`–`b37`, riconfermata `b41` | 12 e 28 peggiori a 5σ; sotto 4 migliora l'1X2 (−0.0016, `z = −3.03`) ma i gol pagano +0.0056. `b41`, copia conforme e zero clamp: a 2 l'1X2 −0.00069 (`z = −3.30`), la somma +0.00155; Premier −0.00079 (`z = −3.42`) e +0.00136; LaLiga −0.00052 e +0.00025; Bundesliga −0.00052 e +0.00321 (`z = 3.40`); Ligue 1 +0.00001 e +0.00087 |
| `SHRINK_LAM_K` | 3 | a mano, misurata `b37` e `b41` | `b37`: ottimo del Brier Over fra 5 e 8, `z = −1.82`, segno ribaltato nel 2022/23. `b41`: in Serie A monotono fino a 20, miglior `z = −1.99` a 5, 3 stagioni su 3; in Premier il 2023/24 si ribalta (+0.00131 a 5, +0.0081 a 20); in LaLiga piatta a 5 e peggio da 8 in su; in Bundesliga meglio a 5 (`z = −2.69`, 3 stagioni su 3); in Ligue 1 meglio a 5 (`z = −1.26`). Tre leghe sì, una no, una ribaltata: resta 3 |
| `GOALS_SOT_W` | 0.50 | stimata `b12`, confermata `b14` e `b41` | AUC Over 2.5 da 0.554/0.495/0.501 a 0.572/0.514/0.521; cinque leghe +2.18σ. `b41` in copia conforme: la Serie A punisce 0 (+0.0066, `z = 2.03`), la Premier punisce 1 (+0.0062, `z = 2.30`), LaLiga e Ligue 1 hanno l'ottimo a 0.50, la Bundesliga fra 0.25 e 0.50 |
| `SORPRESA_TAB` | 6 fasce dello sfavorito × accordo / disaccordo fra modello ed Elo: partite, vince lo sfavorito, pareggio, vince il favorito | misurata `b64`, rimisurata `b77` sulle probabilità del maestro (fuori lega): col maestro il disaccordo non aggiunge più niente (residuo −0.54 ±1.46); il `b82` l'aveva rimisurata col maestro con la pressione, il `b83` torna a questa; rimisurata `b96` col maestro fuori lega e il rating dalle quote passate dove c'è (22.463 partite su 23.278: residuo col disaccordo −0.85 ±1.45, ALTO 518 partite, lo sfavorito vince il 37.3%) | 23.278 partite in copia conforme di 24 leghe (batch `b48`–`b62`, 2023–2026), `strumenti/sorpresa.py`; col disaccordo lo sfavorito vince +2.39 ±1.49 punti oltre il previsto, uguale nelle due metà delle leghe. Non tocca le probabilità: è la frequenza detta dall'avviso. Vedi *L'avviso di sorpresa* |
| `SORPRESA_QUOTE_TAB` | 5 fasce dello sfavorito con le quote × tutte / accordo / disaccordo fra modello ed Elo: partite, vince lo sfavorito, pareggio, vince il favorito | misurata `b70`, accordo e disaccordo dal `b71` | 11.902 partite di 12 leghe con le quote di chiusura, probabilità con `QUOTE_COMB`; fuori lega la stessa entro 0.3 punti. Il disaccordo modello/Elo pesa poco (30% o più: 30.7 contro 31.5%). Con le soglie di sempre il rischio con le quote non arriva ad ALTO. `strumenti/sorpresa-quote.py`, sezione 5. Vedi *L'avviso di sorpresa*, «Con le quote» |
| `GOALS_LEVEL` | 1.051 | stimata e registrata `b62`, nel motore `b63` | gol/lambda di ruolo su 16.254 partite di quindici leghe (2023/24–2025/26), stabile per stagione (1.044–1.061) e per fonte degli xG; fuori lega Over 2.5 −2.74‰ (`z = −4.80`) e Goal −2.69‰ (`z = −6.27`), 13 leghe su 15. Test registrato su nove leghe mai aperte, 6.472 partite: −3.80‰ (`z = −2.99`), 6 su 9. Vedi *Il livello dei gol: la regola* |
| `PRIMO_GOL_QUOTA` / `PRIMO_GOL_FISSA` | `'fissa'` / 0.268, 0.446 | misurata, test registrato `b75` | la quota media dei gol nei primi 30 e 45 minuti su 4.496 partite di dodici leghe dal 2025/26 (`QUOTA_FISSA` di `strumenti/primo-gol.py`); test su 11.633 partite di 36 leghe mai aperte per questa domanda: −7.30‰ (`z = −4.93`), 29 leghe su 36. `'squadre'` torna alla quota dei minuti dei gol delle due squadre. Vedi *La card del primo gol: la regola* |
| `MAESTRO` / `MAESTRO_REG` | `'si'` / 65 variabili, medie, deviazioni, mediane e i 66×4 coefficienti di `strumenti/maestro_regola.json` | stimati `b77` sul mercato, test registrato | ridge (`α` 10) dalle variabili del motore all'1X2 e ai lambda del mercato di chiusura, 16.071 partite di 14 leghe coi file principali di football-data; test sui risultati di 33 leghe mai usate (13.592 partite): 1X2 −4.37‰ (`z = −5.30`, 25 su 33), risultato esatto −13.41‰ (`z = −8.88`, 31 su 33). `'no'` torna al `b76`. Vedi *Il maestro mercato: la regola* |
| `NUMERI_CORREZIONI` / `NUMERI_REG` | `'si'` / 21 parametri, uguali a `REGOLA` di `strumenti/numeri-correzioni.py` | stimati sull'esplorazione, test registrato `b76` | stimati sulle 1.743 partite del 2025/26 dei cinque campionati (`batch/numeri`), fuori lega dove serve; test su 3.976 partite mai aperte per Numeri (`batch/numeri-prova1`, `-prova2`): passano tutti e 17, da `z` −2.7 a −17.1, e il KNN 1X2 su 25.168 partite di 42 leghe (−21.9‰, `z` −14.9). `'no'` torna al `b75`. Vedi *Le card di Numeri: la regola* |
| `CORNER_DIFF` / `CORNER_DIFF_REG` | `'si'` / `c` 5.3693, `b` 0.4597, `kT` 63.97, `a` 0.112, `b1` 0.5231, `b2` 0.1781, `φ` 13.843, corner previsti sotto 0.5 a 0.5; basi fisse casa / pari / trasferta 54.1 / 9.36 / 36.55%, casa −1.5 44.45%, +1.5 72.16% | stimati sull'esplorazione, test registrato `b84` | massima verosimiglianza su 23.278 partite di 24 leghe; test sui batch del `b74` (7.120 partite di 24 leghe): corner 1X2 −48.7‰ contro la frequenza fissa (`z = −14.79`, 23 su 24), handicap ±1.5 −80.8‰. Uguali a `REGOLA` di `strumenti/corner-differenza.py`; `'no'` torna al `b83`. Vedi *Chi fa più corner: la regola* |
| `QUOTE_PASSATE` / `QUOTE_PASSATE_REG` | `'si'` / `a` −0.0147, `b` 0.3599, `c` 0.6533; rating `K` 0.35, `KH` 0.01, `REG` 0.85, `H0` 0.35, finestra s−2..s, almeno 6 partite con le quote a squadra; 12 secondi per i file | `a`, `b`, `c` stimati sul mercato (esplorazione), il rating fissato il 24 ottobre 2026 sulle 18 leghe dei file principali; test registrato; nel motore `b96` | il test sulle 6.296 partite di `batch/b94/livello`: −4.26‰ di logloss 1X2 contro il maestro (`z = −4.54`), 7 leghe su 9, prese +0.14 ±0.59. Uguali a `REGOLA` di `strumenti/quote-passate.py` e a `rating_quote` di `strumenti/rating-quote.py`. `'no'` torna al `b95`. Vedi *Il rating dalle quote passate: la regola* |
| `ARBITRO` / `ARBITRO_REG` | `'si'` / `b` 0.96 in Serie A e 0.72 in LaLiga, `K` 10, ultime 80 partite dell'arbitro, media della lega nei 365 giorni prima con almeno 50 partite | `b` stimati sul 2023/24–2024/25 (Footiqo), test registrato; nel motore `b85` | il test sul 2025/26 e il 2026/27 (850 partite): conteggio dei gialli −18.9‰ (`z = −3.37`), meglio in tutte e due. Col rapporto dalla tabella della PitchAPI (`arbitri.json`, 3.940 partite dal 2021/22) sulle stesse partite −18.5‰ (`z = −2.97`). `'no'` torna al `b84`. Vedi *Gli arbitri e i gialli: la regola* |
| `SOT_PER_GOAL` | 3.25 | misurata | LaLiga 3.19, Premier 3.04, Serie A 3.33. Tocca solo il livello |
| `GOALS_SOT_CAP` | 0.20 | paracadute misurato | morde nello 0.18% |
| `OL_BETA` / `T1` / `T2` | 2.056 / −0.475 / +0.671 | stimata `b20` | massima verosimiglianza su 1743 partite, leave-one-league-out, sulla variabile di **ruolo** (media +0.196). Peso 0 |
| `CARDS_ELO_B` / cap | −0.0035 / ±30% | stimata `b16` | 1743 partite, 5 leghe, −5.8σ, omogeneo (p = 0.914), ottimo interno del Brier. In copia conforme (`b41`) il residuo dei gialli dopo la correzione non correla più con lo squilibrio (−0.010 / +0.044 / +0.026 / +0.053) |
| `SOT_ELO_B` / cap | +0.0030 / ±30% (lo stesso dei cartellini) | stimata e registrata `b41`, nel motore `b42` | scelta su Serie A, Premier e LaLiga fuori lega (−0.0021, `z = −1.68`), scritta prima di Bundesliga e Ligue 1: −0.0046 e −0.0045, le cinque insieme `z = −3.10`. Sulle cinque sarebbe 0.0034: si tiene il valore registrato. Il cap non morde |
| `MARKET_SHRINK_K` | cor 0.07 · sot 0.30 · yel 0.10 · fouls 0.15 | stimata `b12` | Brier su 1133 partite, tre leghe |
| `MARKET_BASE_SHRINK` | cor 0.50 · sot 0.55 · yel 0.75 · fouls 1.00 | stimata `b12`, `sot` ritoccata `b15` | affidabilità della baseline di coppia; `sot` 0.75 → 0.55 al minimo del Brier |
| `MARKET_PER_GOAL` | cor 3.61 · sot 3.20 · yel 1.48 · fouls null | misurata | variazione fra leghe: corner 1.1%, tiri 8.7%, gialli 14.7%, falli 28% (quindi null). In copia conforme (`b41`) corner e gialli **non crescono coi gol**: per gol i gialli vanno da 1.18 (Bundesliga) a 1.67 (LaLiga), i corner da 3.05 a 3.66. Il riferimento sbaglia fino a 18 punti la base del tabellone e 9 la previsione (corner in Bundesliga): vedi *Le altre quattro leghe* |
| `STAT_SHRINK_TABLE` | 51 voci, default 0.50 | stimata `b5` | vedi *Le statistiche previste* |
| `STAT_SHRINK_LEGACY` | 0.35 | storica | il `k` a cui valgono OL e correzione residuale |
| `CONF_1X2_TABLE` | `[0,0]` + 8 fasce | stimata `b38`, riconfermata `b41` e `b49` | resa del pick per fascia, 1882 partite di Serie A post-`b30`; `b41`, 1134 in copia conforme: 8 fasce su 8 dentro 2se; Premier χ² 11.2 su 8, LaLiga 7.7, Bundesliga 7.1, Ligue 1 5.2. Il punto `[0,0]` (`b41`) serve gli esiti non scelti: hit/p 0.939 / 1.000 / 0.943 / 0.993 / 0.963 in Serie A / Premier / LaLiga / Bundesliga / Ligue 1, contro 0.960 della tabella. `b49` (motore `b48`, 5230 partite): χ² 16.2 su 8, ma fuori lega né le probabilità nude (−0.00043 di Brier, `z = −1.01`) né una tabella rifatta (+0.00007) la battono; esiti non scelti hit/p 0.996. Vedi *Le tabelle col `b48`*. `b52`, tre leghe nuove: χ² 32.2 su 8, **non regge** fuori dai cinque campionati, e la probabilità nuda la batte (Brier +0.00137 per la tabella, `z = +2.68`). **Dal `b53` non è in uso**: resta come manopola (`CONF_1X2_MODE = 'tabella'`) |
| `CONF_1X2_MODE` | `'nuda'` | procedura, decisa da un test registrato (`b53`) | la confidence dell'1X2 è la probabilità del motore. Registrato prima di aprire 2. Bundesliga, First Division A, Premiership e Super League: la nuda batte la tabella in quattro leghe su quattro, −0.00220 di Brier, `z = −4.09`. `'tabella'` torna a `CONF_1X2_TABLE`, `'retta'` alla retta del `b37` |
| `QUOTE_COMB` | `W` 3×4, `b` 3 | stimata `b54` | logistica multinomiale sulle quattro variabili grezze `log(p1/pX)`, `log(p2/pX)` del motore e del mercato (quote di chiusura `AvgC`, margine tolto in proporzione), 11.902 partite di dodici leghe, `C = 1` sulle variabili standardizzate e riportata alla scala grezza. Il test registrato (fuori lega): prese +1.95, `z = +7.00`, logloss meglio in 12 leghe su 12. Si rifà con `strumenti/quote-bookmaker.py`, che stampa `W` e `b` identici. Usata solo quando l'utente scrive le quote |
| `QUOTE_FD` / `QUOTE_PAESE` / `QUOTE_ALIAS` | 34 leghe; 16 paesi; 6 nomi | tabelle (`b55`; Cina, Finlandia, Irlanda e Romania dal `b73`) | codici di football-data delle leghe di `leghe.json` che ha, verificati scaricando i file; gli alias dai nomi che non si somigliano nelle 18 leghe provate. Le quattro del `b73`: 1.736 partite su 1.736, nessun alias. Vedi *Le quote automatiche* |
| `QUOTE_SIM_MIN` / `QUOTE_SIM_STACCO` | 0.5 / 0.3 | a mano, misurate (`b55`) | nessuna partita sbagliata su 11.902 delle dodici leghe e 6.339 di diciotto leghe mai guardate; sono le soglie che fanno preferire «non trovata» a una partita dubbia |
| `EDGE_BANDS_QUOTE` | FORTE / GIOCABILE / MARGINALE: 1X2 +28.6 / +14.3 / +7.5 (±1.0; 6.700 / 7.988 / 8.022 proposte), gol +20.0 / +11.7 / +6.5 (±4.7 / 1.5 / 1.2; 371 / 4.023 / 6.862) | misurata `b58` | resa sopra il giocarlo alla cieca delle proposte del tabellone con le quote, per fascia di scarto, sulle probabilità con le quote fuori lega: dodici leghe per l'1X2, undici per i gol. In ordine in tutte e due le famiglie. I numeri non hanno quote e restano in `EDGE_BANDS`. `strumenti/quote-tabellone.py` la stampa |
| `TAB_QUOTE_RESA` | 6.672 partite di 7 leghe: prima proposta +12.9 → +14.6; cinque campionati +16.8 → +19.2; FORTE con una quota alla chiusura −1.8% | misurata `b58` | la nota del tabellone con le quote e il prompt la leggono da qui |
| `QUOTE_OU` | intercetta 0.01328 · motore 0.0036 · mercato 1.12404 | stimata `b57` | logistica su `logit(pOver 2.5)` del motore e del mercato (chiusura `AvgC`, margine tolto in proporzione), 11.222 partite di undici leghe, `C = 1` sulle variabili standardizzate e riportata alla scala grezza. Test registrato fuori lega: −0.01312 di logloss, `z = −8.49`, 11 leghe su 11. Il peso del motore è zero: la combinazione è il mercato allargato. `strumenti/quote-gol.py` la stampa identica; il JS riproduce la matrice allineata dello script entro 4e-13 |
| `MATRICE_QUOTE_RESA` | 4.849 partite, 4 blocchi, `z` risultati esatti −8.60 · multigol −8.93 · handicap −4.80 | misurata `b62` | il test registrato dei mercati della matrice con le quote (vedi *I mercati della matrice con le quote: la regola*); la nota della card «Risultati esatti, handicap e multigol» la legge da qui |
| `QUOTE_OU_RESA` | 11.222 partite, 11 leghe · lato più probabile: motore 55.6 (dal `b77`, col maestro, 57.6), mercato 58.9, con le quote 58.9% · giocando dove il motore si discosta −7.5 / −9.9% · sempre −3.7% | misurata `b57` | la card e il blocco gol del mega-prompt la leggono da qui |
| `QUOTE_COLONNE_OU` | chiusura `AvgC`, `PC`, `B365C`, poi `Avg`, `P`, `B365` (`>2.5` / `<2.5`) | tabella `b57` | le colonne dell'Over/Under nei file principali di football-data (Pinnacle è `PC`, non `PSC` come nell'1X2); ci sono su ogni riga delle 18 leghe provate e dei file della settimana, mai nei file `new` |
| `QUOTE_RESA` | tutte 53.0 · soglie ≥70 / 65 / 60 / 55 / 50: 78.6 / 74.7 / 71.1 / 67.5 / 64.0% su 14 / 20 / 27 / 37 / 49% del calendario · disaccordo 1321 partite, motore 26.3%, mercato 43.1% (dal `b77` col maestro: motore 51.7%, disaccordo 1046 partite, maestro 28.3%, mercato 42.1%; dal `b96` col maestro e le quote passate: 52.3%, disaccordo 785 partite, 30.1% contro 39.9% del mercato) | misurata `b54`, il pick senza quote rimisurato `b77` e `b96` | combinazione stimata su undici leghe e misurata sulla dodicesima, 11.902 partite; soglie uguali nei cinque campionati e nelle altre sette (≥55: 67.9 e 67.1%). La card delle quote e il mega-prompt la leggono da qui |
| `PICK_RESA` | dal `b96`, col maestro (fuori lega) e le quote passate: tutte 53.7 · casa 43.0 · soglie ≥70 / 65 / 60 / 55 / 50: 79.8 / 76.4 / 72.4 / 67.7 / 64.2% su 9 / 16 / 25 / 36 / 50% del calendario; nelle leghe di `fuori` con le quote passate (22 su 37) rifatte le stesse stagioni. Dal `b77`, col maestro: tutte 53.3 · casa 43.0 · soglie ≥70 / 65 / 60 / 55 / 50: 79.1 / 76.0 / 72.2 / 67.4 / 62.8% su 9 / 16 / 24 / 35 / 49% del calendario; `fuori` 34 leghe. Fino al `b76`: tutte 52.7 · soglie 77.1 / 73.2 / 69.3 / 66.0 / 61.7% su 9 / 16 / 26 / 38 / 52% | misurata `b49`, rimisurata `b77` (fuori lega); il `b82` l'aveva rimisurata col maestro con la pressione, il `b83` torna a questa | cinque leghe col motore `b48`, 5230 partite (tabella in *Stato attuale*). Dal `b51` una sola copia: la card delle soglie e il mega-prompt la leggono da qui. Si rifà con le tabelle, a ogni motore che sposta l'1X2. Dal `b52` porta `leghe` (le cinque, per id) e `fuori` (Championship 46.3 e 64.8% su 17%, Eredivisie 53.7 e 68.7% su 47%, Liga Portugal 55.0 e 72.4% su 43%: pick su tutte e a ≥55, 3495 partite col `b48`), perché sulle tre leghe nuove le soglie ≥55 / 60 / 65 / 70 escono dai 2se (vedi *Le tre leghe nuove col `b48`: la regola*). Dal `b53` `fuori` ha anche 2. Bundesliga (45.4 e 62.8% su 16%), First Division A (50.2 e 65.5% su 35%), Premiership scozzese (53.3 e 68.9% su 41%) e Super League svizzera (47.1 e 66.1% su 26%), 3202 partite col motore `b52`. Dal `b56` porta anche `cinque`, le cinque leghe una per una nella stessa forma (tabella in *Stato attuale*): con `fuori` scrive la nota di lega in cima all'analisi. Dal `b74` `fuori` ha 38 leghe (le 31 nuove dai batch del `b61`, del `b62` e del `b73`, quelle con almeno 50 partite col pick sopra il 55%; tabella in *Le leghe mai viste*), e ogni lega porta anche le stagioni e le partite sopra il 55%, da cui la nota di lega e il prompt calcolano il ±2se Dal `b95` `fuori` ha 37 leghe: rientrano K League 1, Liga de Primera cilena e USL Championship, e il 2026 delle leghe a calendario solare è rifatto con le partite fino al 31 ottobre |
| retta dei mercati binari | −5.06 + 1.091·p | stimata, riconfermata `b38` e `b41` | 22.584 proposte, errore massimo 2.4 punti; `b41` 7938 proposte, 2.5 |
| `EDGE_BANDS` | ≥20 / ≥10 / ≥5, guadagno per famiglia (`b50`) | stimata `b38`, riconfermata `b41` e `b49`, per famiglia dal `b50` | 28.230 proposte: +24.6 / +14.8 / +6.3 punti, monotono, segno concorde in 5 stagioni su 5. `b41` (copia conforme): +25.6 / +15.6 / +4.8 sulle 13.148 proposte con base del `b40`, +25.0 / +14.9 / +5.7 sulle 14.742 del `b41`, monotono in 3 stagioni su 3; Premier (≥20 / 10–20 / 5–10) +27.4 / +10.7 / +6.0, LaLiga +25.0 / +13.7 / +7.3, Bundesliga +28.7 / +14.0 / +5.5, Ligue 1 +26.4 / +13.4 / +5.0. `b49` (motore `b48`, cinque leghe): +25.8 / +12.2 / +6.1, monotono in 5 leghe su 5; per famiglia 1X2 +27.5 / +15.5 / +8.0, gol +1.0 / +7.2 / +3.5, numeri +7.2 / +10.2 / +8.2. Dal `b50` l'etichetta mostra questi, per famiglia, con ±2se: 1X2 ±1.6 / ±1.6 / ±1.9 (2891 / 3573 / 2680 proposte), gol ±10.4 / ±2.3 / ±1.7 (92 / 1881 / 3457), numeri ±8.0 / ±2.9 / ±2.4 (133 / 1058 / 1628). Dal `b63` i gol, rifatti col livello dei gol: +2.3 ±12.8 (61) / +6.8 ±2.6 (1445) / +4.4 ±1.7 (3279). Dal `b96` l'1X2 col maestro (fuori lega) e le quote passate: +30.4 ±1.6 (2574) / +16.9 ±1.4 (3644) / +8.6 ±1.7 (2832); sulle stesse partite il maestro da solo +29.7 / +17.1 / +8.6, la proposta in cima +16.1 → +17.6. Dal `b77`, col maestro (fuori lega): 1X2 +29.5 ±1.6 (2463) / +17.1 ±1.4 (3692) / +9.0 ±1.7 (2912), gol +24.3 ±11.6 (55) / +13.2 ±3.5 (744) / +6.8 ±1.9 (2801); i numeri restano del `b49`. Il `b82`, col maestro con la pressione, aveva 1X2 +29.5 / +16.9 / +9.2 e gol +24.0 / +12.4 / +6.6; il `b83` torna a quelle del `b77`. Dal `b84` la famiglia `corner` (chi fa più corner, quattro proposte), sulle 24 leghe fuori lega e sul `b74` coi numeri della regola: +26.6 ±0.9 (9448) / +13.7 ±0.7 (17482) / +6.6 ±0.8 (14810). Ordinare per guadagno atteso invece che per scarto: no (vedi *Il tabellone per famiglia di mercato: la regola*) |
| minimo di `leagueBaseRates` | 200 partite | paracadute misurato `b38` | guadagno piatto fra 50 e 500; in produzione arrivano 900+ partite |
| emivita | 106 giorni | a mano | uguale nei due file |
| storico per squadra (`history-limit`) | 30 | scelta dell'utente (`b40`) | il batch base dell'utente e lo storico delle tarature `b24`–`b38`; fino al `b39` lo Scanner stampava a 15. Il Comparatore lo legge dallo Scanner in tutte le modalita' |
| a priori di lega | avgH 1.50 / avgA 1.20 sotto 30 partite; `rho` −0.11 sotto 100 | a priori | si spengono da soli; `lgN` dice se sono attivi |
| `RESID_ALPHA` | 0 | spenta per misura `b3`/`b5` | residuo contro errore dell'ensemble: +0.015 su 716 partite |
| `RESID_GAMMA` | 0.678 | **sbagliata** | il `b5` ha misurato 0.360: vedi *Da fare* |
| `GOALS_UNIT_FIX` | 0 | spenta per misura `b22` | vedi *Il disallineamento di unita nel lambda* |
| `LEAGUE_HALFLIFE_DAYS` | 0 | non stimata, dichiarata | un backtest decide: vedi *Da fare* |
| `ROLE_SCOPE_INDEPENDENT` | 0 | misurata `b26` | A/B appaiato, 1133 partite: 0.0002 di logloss |
| `CMP_K_LIST` (Comparatore) | [4, 2, 1] | strumento `b36` | il primo valore deve restare il `SHRINK_K` del motore |
| `LINEUP_WINDOW` / `LINEUP_SQUAD_WINDOW` / `LINEUP_REGULAR` / `LINEUP_MIN_HIST` | 10 / 5 / 0.5 / 5 | definizione di una misura (`b43`) | non entrano nelle probabilità: dicono chi è un titolare abituale e chi è ancora in rosa. Se l'indice passa la regola, vanno rimisurati prima di diventare costanti del motore. Vedi *Formazioni e assenze* |

## Le costanti messe a mano

In statistica le costanti fissate a priori sono legittime solo di tre tipi. Classificala
prima di scriverla nel codice.

- **Tipo 1, il numero è la procedura.** `n/(n+k)` è empirical Bayes (James-Stein), e il `k`
  va stimato dai dati. L'emivita è una media mobile esponenziale. La regressione dell'Elo
  dopo l'inattività è un'approssimazione grezza di Glicko. La binomiale negativa è testo da
  manuale.
- **Tipo 2, l'a priori con la data di scadenza.** `avgH 1.50 / avgA 1.20` sotto le 30
  partite, `rho −0.11` sotto le 100: si spengono appena i dati bastano. Devono però essere
  **osservabili** (vedi *La lega che non arrivava mai*).
- **Tipo 3, il paracadute, legittimo finché è inerte.** Un cap non è un parametro finché non
  morde; quando morde **diventa** il modello, in silenzio. Va misurato quanto morde e
  mostrato il grezzo accanto al valore usato (controllo P). Il clamp sull'HFA mordeva sul
  27.6% dei vecchi backtest, ma solo su archivi che lo Scanner non ha: in copia conforme 0% nei cinque campionati. Fuori morde
  sul 13.6% delle partite del batch del `b94`, e lì il grezzo non fa meglio (vedi *Il ristudio del batch del `b94`*).

**Fuori classifica**, trovati nel motore e tolti: `Math.max(2, ...)` in `negBinK`; la media
geometrica in `calcAdv`, cioè shrinkage zero deciso non scrivendolo (pendenza 0.47); e
`_base` chiamata «baseline di lega» quando è di coppia. Il valore più pericoloso non è quello
scritto male, è quello **non scritto**, o scritto con il nome sbagliato.

**Una stima invecchia quando cambia ciò che sta a monte.** `OL_BETA` e soglie erano stimate
bene ed erano sbagliate, perché la loro variabile era passata allo scope `role`. Accanto al
campione va scritta la forma della variabile.

**La forma canonica** per aggiungere un grado di libertà al motore:

1. La costante è esposta su `window` con un default che **riproduce esattamente il
   comportamento precedente**.
2. Il CSV esporta **tutte le quantità che servono a ricostruirla** (non il risultato con la
   costante accesa, ma i pezzi da cui si ricompone ogni suo valore).
3. **Un solo backtest** spazza tutto l'intervallo, offline.
4. Si sceglie **fuori campione** (leave-one-league-out), non sul minimo in-sample.
5. Il valore scelto va nel *Registro delle costanti* con campione, `z` e fold.

`ENS_SCOPE_W`, `GOALS_SOT_W` ed `ELO_1X2_W` sono stati decisi così. `ROLE_SCOPE_INDEPENDENT`
rompe il punto 2 (cambia quali partite si scaricano) e ha richiesto due giri appaiati.

## Trappole: non rifarle

Tutte già successe. Accanto a ogni «corretto» c'è dove guardare per riverificarlo: una voce
di questo elenco è stata a lungo falsa proprio perché nessuno sapeva dove controllarla.

**Nel modello**

- **Il vantaggio campo contato due volte**: dati di sola casa più un moltiplicatore 1.10
  (v9.4), poi di nuovo nell'Ordered Logit (`b20`). Vedi *Convenzioni del motore*. E una terza
  volta nel KNN, trovato nel `b97`: la difesa della trasferta divisa per la media che la
  trasferta segna invece di quella che subisce. Non ancora corretto (vedi *Da fare*). Quando un
  numero di ruolo si divide per una media di lega, chiedersi di quale sede è la media.
- **Elo calcolato a ritroso**: il trend usciva col segno invertito. Ora è cronologico, di
  lega, a somma zero (controllo M: media 1500 senza pause e senza squadre entrate).
- **1X2 in Poisson senza `rho`** mentre i risultati esatti usavano Dixon-Coles: ora una
  matrice sola.
- **Una correzione espressa come rapporto non si trasporta su un'altra baseline.**
  `goalsSotCorrection` torna una scala contro il totale che le passi: il `b19` applicava la
  scala del ruolo anche ai lambda completi. Ora ogni blocco ha la sua (`_GC`, `_GCo`).
- **`_base` è di coppia.** Vedi *La baseline di coppia*.
- **Una previsione fatta da media + scarto va scomposta prima di ritararla**: guardare la sd
  delle componenti, non solo la pendenza.
- **Una diagnosi giusta non rende giusta la cura.** `GOALS_UNIT_FIX`, `ELO_SCALE` a 1.60,
  `SHRINK_K` sotto 4: tre volte si è aggiustato un numero prendendo il prestito dal conto di
  un altro. Prima di accendere una correzione, misurare quanto sposta e contro cosa divide.
- **Un componente con peso 0 va tenuto giusto**: l'Ordered Logit a schermo, la diagnostica
  della correzione residuale nel CSV.
- **Prima di misurare un grado di libertà, scrivere per quale strada arriva al numero che si
  guarda.** `SHRINK_LAM_K` e `ROLE_SCOPE_INDEPENDENT` sono stati sospettati sull'1X2 senza
  avere un percorso fin lì; `grep` lo dice in un secondo.
- **Due costanti dichiarate insieme non invecchiano insieme**: delle due rette della
  confidence ne era sbagliata una sola.
- **Il lambda è inversamente proporzionale alla base di lega**: una base troppo alta lo
  abbassa. Scrivi la formula prima di dedurre un segno.
- **Una probabilità alta non è un'informazione, lo scarto dal base rate sì**, e il base rate
  va preso dalla lega, non dal campione su cui l'hai misurato.
- **Una tabella misurata su un sottoinsieme vale solo lì.** `CONF_1X2_TABLE` era misurata sul
  pick e si applicava a tutti e tre gli esiti: sotto il primo punto restava piatta, e un 11%
  mostrava 36 per tre build. Accanto a una calibrazione va scritto su quali valori è stata
  misurata, e cosa fa fuori da lì.
- **Una guardia contro un valore «strano» può spegnere un mercato.** `isFinite(kk)` scartava
  la `k` infinita, che per `negBinPMF` è Poisson e non un errore: i gialli restavano senza
  base sul 73% delle partite. «BASE DI LEGA ASSENTE» sembrava un caso raro; contare quante
  righe lo dicono costa una riga di Python.
- **Un rating che stima il punteggio atteso non è un log-odds 1 contro 2.** L'Elo si aggiorna
  sul risultato contato 1, ½, 0; il motore usa la sua differenza come `log(p1/p2)`. Fra i due
  c'è per definizione un fattore 1.36–1.40. Dal `b30` al `b96` questo file ha chiamato quel
  fattore «sotto-dispersione del rating». Prima di spiegare una pendenza diversa da 1, controllare che
  le due quantità siano la stessa. Vedi *La scala dell'Elo*.
- **Una misura che non può dare un altro esito non è una misura.** «Spegnere `rho` sposta
  l'Over 2.5 di +0.0 punti» era scritto come una falsificazione, ed è un'identità: le celle che
  `rho` corregge stanno tutte sotto 2.5 e la loro somma non cambia. Prima di misurare un
  effetto, chiedersi se la formula gli lascia la possibilità di esistere.
- **Spostare un pezzo di una distribuzione e tenerne fermo un altro la rende incoerente.** Dal
  `b96` il rating sposta `log(p1/p2)` e il pareggio resta quello di prima; la matrice dei gol
  resta quella del maestro mentre l'1X2 cambia. Ogni pezzo è misurato, l'insieme non descrive
  più una partita sola. Vedi *Da fare*, «Il verdetto e la matrice dei gol».

**Nei dati**

- **Array delle metriche compattati saltando i `null`**, `out.n` uguale alla lista richiesta
  invece che ai match con dati, `avg_3/5/10` che pescavano match più vecchi per riempire i
  buchi: tutti corretti, tutti facili da reintrodurre.
- **Non normalizzare un valore prima di aver provato tutte le sue fonti.** Vedi *I fallback
  che non scattavano mai*.
- **Una metrica condivisa fra le due squadre non è di squadra.** Vedi *Le metriche che non
  erano di squadra*.
- **Punteggi nulli contati come 0-0** in `computeLeagueParams` ed `estimateRho` (`?? 0`): ora
  quelle partite si saltano. La stessa riga era rimasta in `buildGlobalElo` e in `aggregaTeam`
  fino al `b96`: la prima correzione ne aveva sistemate due su quattro. Un difetto trovato in
  una funzione si cerca per testo in tutto il file (`grep '?? 0'`, `'|| 0'`), non a memoria.
- **`RAW_CACHE` che memorizzava anche le risposte vuote**: un buco di rete diventava «nessun
  dato» per sempre. Il Comparatore patcha la riga; nello Scanner il rischio resta.
- **Un taglio temporale dedotto da un orario è forte quanto il formato dell'orario.** Vedi
  *L'orario non è affidabile*.
- **Un valore di ripiego plausibile è più pericoloso di un errore**: 1.50/1.20 per sedici
  build, l'HFA a +100 per tre. Un fallback deve dire su quante osservazioni è prodotto.
- **«Nessun dato» si conta, non si deduce dal valore.** `_timeDecayDates` restituisce 0 quando
  non ha valori, e per le metriche additive 0 è un valore vero: fino al `b67` `predictStat`
  stampava «previsto 0» e usava un concesso 0. Il controllo giusto è `nValid > 0`.

**Fra i due file**

- **Due copie della stessa costante divergono, sempre.** `CMP_DC_SHRINK_TABLE` rimasta ai
  valori pre-`b5`, `_calibConf1X2` scritta due volte, `SHRINK_LAM_K = 3` cablata in
  `cmpRunMatch`. Il Comparatore legge dal motore e tiene la propria copia solo come rete,
  dicendolo nel log.
- **Una correzione applicata in un file va applicata in tutti e due.** `aerials` corretto in
  `ADV_SPEC` e non in `CMP_NEW_SPEC`: per tre build il CSV ha confrontato una quantità di
  squadra (14.5) con una di partita (28.4).
- **Quando una costante sceglie un ramo, ogni strumento di misura a valle va riletto quel
  giorno stesso.** Vedi *Il peso dell'Elo si misurava sul ramo sbagliato*.
- **Lo stesso parametro con due default in due file.** Lo Scanner stampava con 15 partite di
  storico, il batch e lo sweep del Comparatore partivano da 30: per quattordici build ogni
  backtest grande ha misurato un'altra macchina, e il verdetto di parita' all'iniezione
  guardava un campo diverso da quello che il batch usava. Il default si legge da una parte
  sola (lo Scanner) e si controlla al momento del giro, non all'apertura.
- **Un batch che carica tre stagioni ne elabora tre.** L'intervallo di default copriva tutto
  il database, quindi il file di una stagione conteneva anche le due precedenti, rifatte con
  meno storico. Una partita e' confrontabile con lo Scanner solo col database della SUA
  stagione. Il 27.6% di clamp dell'HFA su cui si ragionava da tre build veniva da lì (e dalle
  stagioni troppo vecchie per avere due stagioni alle spalle): in copia conforme è 0%.
- **Dopo un ciclo di giri, `window` e' dell'ultimo giro.** Vale per i `__*_DEBUG`, per
  `_V97_probs`, per `__CONF_MK` e `__VERDETTI`: si legge dall'oggetto risultato.
- **Una costante tarata sul predittore del Comparatore non vale per lo Scanner.**
  `RESID_GAMMA` era 0.56 sul predittore del Comparatore (scope `overall`) e 0.678 su quello
  dello Scanner (scope `role`, baseline `_base`): un bias costante verso la trasferta. Se tari
  su un predittore, verifica sulla diagnostica dell'altro.

**Etichette e DOM**

- **Assegnare un valore a una `<select>` senza l'`<option>` non fa niente**, senza errori
  (`sel-league`, `b18`). Se si passa configurazione via DOM, verificare che abbia attecchito.
- **Un'etichetta va presa dai dati che descrive, non dallo stato del momento.** Tre volte: la
  lega presa dalla dropdown (vedi *L'etichetta di lega letta dal DOM*), il suffisso
  `_ruoloIndip` del file preso dall'interruttore all'export, il marcatore della scala nel
  titolo di riga. Gli export si accumulano: un'etichetta che descrive righe va calcolata
  **dalle righe**. Una quarta nel `b66`, dall'altra parte: il nome della lega scritto dal motore,
  preso dal menu (nel Comparatore ha l'id come testo) e poi dal catalogo (nel Comparatore è vuoto).
  Quello che il motore scrive deve venire da quello che il Comparatore gli passa: la lega arriva
  come id, e il suo nome no.
- **Un numero misurato sull'insieme non vale per le sue parti.** «FORTE, rende +24.6» era giusto
  in media e sbagliato per quasi ogni riga: +27.5 sull'1X2, +1.0 sui mercati gol. Un'etichetta
  che promette una resa va misurata sul gruppo a cui la si mostra.
- **Una guardia `if (!el)` nel Comparatore è sempre falsa.** Il suo `getElementById` torna un
  fantasma per gli id che non ha. La grafica del `b59` si difendeva così, e dentro il Comparatore
  chiamava `MutationObserver.observe` sul fantasma: l'iniezione si fermava e il banco aspettava il
  motore per sempre. Vedi il contratto, punto 12.
- **Quello che non passa da `safeTxt`/`safeHtml` il banco non lo vede.** Il mega-prompt ha
  detto «2963 partite» dal `b27` al `b50`, e «nei mercati dei mercati gol» nel `b50`, con il banco
  verde. Dal `b51` il banco ne controlla la forma; il contenuto si rilegge a mano.
- **L'ordine nel DOM non è l'ordine in cui si legge.** L'elenco della giornata era in ordine di
  orario, e il banco lo confermava; ma sul computer stava in una griglia a due colonne riempita per
  righe, e chi legge una colonna dall'alto in basso vedeva le partite saltare. Un elenco da leggere
  in ordine va in una colonna, o in colonne riempite dall'alto (`columns`), mai in una griglia a righe.
- **Pagina a 0 px non vuol dire tabella dentro lo schermo.** Il tabellone è uscito di lato di 53
  px dentro il suo riquadro per chissà quante build, con lo scorrimento della pagina a 0. Il
  banco misura anche le tabelle compatte, ma solo quelle dello Scanner.
- **Un numero a schermo che nessuna misura rilegge invecchia in silenzio.** La nota di lega in cima
  all'analisi leggeva `LEAGUE_STATS`, una tabella del primo caricamento del file (prima del `b2`):
  fino al `b55` diceva «Serie A · il modello rende bene qui, 49.8% sul segno, 74.5% con confidence 60+»,
  contro il 52.7% del `b48` e una confidence che dal `b53` è la probabilità. E la nota della
  confidence, HTML fisso, diceva ancora «viene da una TABELLA». Dal `b56` la nota di lega legge
  `PICK_RESA`, la stessa costante della card delle soglie e del mega-prompt.
- **Il CLV si calcola sulla chiusura ricalibrata, non in proporzione.** Togliere il margine in
  proporzione dà agli sfavoriti troppa probabilità: nella ricerca sul prezzo migliore le giocate a
  quota 11 avevano CLV +15.1% in proporzione e −8.7% ricalibrato, con ROI −34%. Un metro scritto
  prima può essere sbagliato: se il risultato lo contraddice, lo si dice e si guarda perché.
- **Una misura nuova si rifà prima su un numero vecchio.** Le rese per fascia del `b58` davano ai
  gol del motore +15.4 dove il `b49` aveva +1.0: in Python una `lambda` definita in un ciclo legge la
  variabile del ciclo quando la si chiama, non quando la si scrive, e prendeva la frequenza alla cieca
  dal file dell'ultima partita. Il test non ne era toccato, le rese sì. Rifatte le rese del motore
  sulle cinque leghe (+0.3 / +7.4 / +3.1 contro +1.0 / +7.2 / +3.5 del `b49`), il difetto si è visto.
- **Le etichette di riga del CSV devono essere uniche**, e vanno lette come sono scritte: un
  parser che cerca `Unita: media gol trasferta` non trova `Unita: media gol trasf.` e legge
  `null` senza avvisi.

**Nel metodo**

- **Non leggere mai l'AUC dei mercati gol aggregata fra leghe** (l'aggregato dava 0.531 dove
  dentro le leghe era 0.495 e 0.500).
- **Prima di spiegare una differenza fra leghe o stagioni, misurare se esiste.** Con ~350
  partite l'errore standard di una correlazione è ~0.053 e quello di una pendenza ~0.19. Test
  di omogeneità, poi la spiegazione. Vedi *Il modello non fallisce in una lega più che in
  un'altra*.
- **Un test che verifica un'assenza porta con sé il caso in cui la presenza si vede**
  (controllo di potenza).
- **«Verificato» vale solo per i dati con cui hai verificato.** Quando un test genera i propri
  dati, elencare i formati che l'API potrebbe restituire e passarli tutti.
- **Un banco sintetico risponde alle domande di struttura** («esiste un percorso?»), **non a
  quelle di direzione** («in che verso si muove?»).
- **Minimizzare il solo errore di calibrazione porta a shrinkage estremi**: una previsione
  piatta è perfettamente calibrata e vale zero. L'arbitro è il Brier, con la pendenza come
  controllo.
- **Il profilo di stile di un avversario va calcolato escludendo la partita in esame**:
  `poss` e `field_tilt` delle due squadre sono complementari.
- **Qui la chiave della PitchAPI la aggiunge il proxy dell'ambiente.** Una pagina che si dimentica la API key
  funziona nelle prove dell'ambiente cloud e non sul telefono (la home del `b78`). Una pagina nuova che chiama la
  PitchAPI si prova con una PitchAPI finta che risponde 401 senza la chiave giusta.
- **Calibrato non vuol dire informativo contro il mercato.** Il motore è calibrato (pick al 51.7%,
  esce il 51.0%), eppure dato il mercato il suo peso è negativo in 12 leghe su 12: dove si discosta
  dalle quote sbaglia più delle quote. Una differenza fra motore e mercato non è un valore da
  giocare (−11 / −16% della posta).
- **Uno `z` per partita non dice se l'effetto regge in una lega nuova.** Tratta le partite come
  indipendenti e l'effetto come uguale dappertutto. Il livello dei gol (`b63`) è passato con
  `z = −2.99` su 6.472 partite; coi suoi nove effetti per lega, da −10.0‰ a +15.7‰, lo stesso
  conto con l'errore fra leghe dà `z = −1.49`. La regola chiedeva anche due terzi delle leghe
  ed è passata al limite, 6 su 9: i due numeri dicevano la stessa cosa. Dal `b97` si stampano
  tutti e due (`qb.zeta_leghe`).

## Disciplina di calibrazione

Prima di cambiare una costante:

1. **Misura sul CSV del backtest**, non a occhio.
2. **Guarda la pendenza di `reale ~ previsto`, non solo la MAE**: >1 sotto-disperso, <1
   sopra-disperso.
3. **Smorza la stima verso il valore vecchio in proporzione al suo errore standard.**
4. **Verifica su due metà del periodo** (o su due leghe). Un effetto che c'è solo in una metà
   non è un effetto. Il segno deve reggere ovunque: è la regola che ha evitato quattro falsi
   positivi.
5. **Diffida di un miglioramento monotono senza ottimo interno**: di solito stai solo
   affilando.
6. **Controlla la collinearità prima di aggiungere una feature «residuale»**: il segnale utile
   sta nelle metriche che il motore non usa già per i lambda.
7. **Guarda bias e AUC insieme, per lega**: il Brier mescola livello e ordinamento.
8. **Accanto allo `z` per partita, lo `z` con l'errore fra leghe.** `qb.zeta_leghe(d, leghe)` in
   `strumenti/quote-bookmaker.py`: la media divisa per `√(G/(G−1) · Σ S_g²)/N`, con `S_g` la
   somma degli scarti dalla media dentro la lega `g`. Se l'effetto è uguale in tutte le leghe i
   due `z` coincidono; se cambia da lega a lega il secondo scende, ed è quello che dice cosa
   aspettarsi su una lega mai vista. Una regola nuova li riporta tutti e due, e dice prima quale
   decide.

I suggerimenti presi da fuori vanno verificati sul CSV prima di essere incollati: più di una
volta erano tarati sulla convenzione sbagliata di `k`.

## Cosa è già stato provato

Da leggere **prima** di proporre un miglioramento: quasi tutte le idee ovvie sono già state
misurate.

| idea | esito | numeri |
|---|---|---|
| Correzione residuale dell'1X2 (GCA, conduzioni in area, passaggi progressivi) | **no** | il segno si ribalta fra aprile (+0.336) e marzo (−0.174); con `RESID_GAMMA` misurato bene +0.015 su 716 partite |
| `min(npxg)` per il GG | **no** | 0.584 in Serie A, 0.494 in LaLiga |
| `interceptions` invertita sui gol | **no** | il segno si ribalta sulle altre due leghe |
| Breakdown SCA, o SCA totale col segno meno, sui gol | **no** | 0.588 LaLiga / 0.484 Premier; 0.584 / 0.467 / 0.505 |
| Altezza difensiva (`sum_defx`) sull'Over | **debole** | 0.9σ, e la metrica ha pendenza 0.06 |
| Ritoccare i pesi dell'ensemble | **quasi niente** | −0.0013, `z = −2.03`, una lega discorde. Adottato per pulizia |
| Correggere le soglie dell'Ordered Logit | **sul modello sì, sull'ensemble no** | bias sull'`1` da +6.8 a −0.1, ma l'ensemble si muove di 0.0001: l'OL mangia lo stesso NPxG del Dixon-Coles |
| `rho` come causa del bias dell'Over | **non può esserlo, per costruzione** (`b97`) | le quattro celle che `rho` corregge (0-0, 1-0, 0-1, 1-1) stanno tutte sotto 2.5 e la loro somma non cambia: l'Over 2.5 e le linee sopra non dipendono da `rho` (50.6375% con `rho` 0, −0.05 e −0.15). Il «+0.0 punti» del `b22` era un'identità, non una misura. `rho` muove pareggio, Goal, Over 1.5 e risultati esatti. Stimato vale fra −0.001 e −0.043, ma la stima è distorta e rumorosa: vedi *Da fare* |
| Distribuzione dei gol a coda più grassa | **falsificata, di segno sbagliato** | il totale gol è sottodisperso: var/media 0.849 / 0.895 / 0.975 |
| La forma della distribuzione come causa del livello | **no** | col lambda riscalato ai gol veri il residuo non è distinguibile da zero (z = 1.3 e 0.85) |
| `GOALS_UNIT_FIX` | **diagnosi giusta, cura sbagliata** | vedi *Il disallineamento di unita nel lambda* |
| Affilare le probabilità (temperatura) | **no** | il Brier peggiora oltre T ≈ 1.1 |
| Attacco/difesa stimati su tutta la lega invece che su 15 partite | **no** | AUC 0.681 contro 0.680; mescolato 0.688 contro lo 0.690 che l'Elo dà già |
| Rendere il campione di ruolo indipendente | **no** | vedi *Il campione di ruolo è un sottoinsieme* |
| Abbassare `SHRINK_K` sotto 4 | **no** | vedi *Le due costanti dello shrinkage*; rifatto in copia conforme nel `b41`, stesso esito |
| Il guadagno di `SHRINK_K` sull'1X2 viene dal clamp dell'HFA | **falsificato** (`b41`) | in copia conforme il clamp non morde mai e il guadagno resta (`z = −3.30` a `k = 2`): è vero, ma i gol lo pagano |
| La regola dell'HFA: pavimento o shrinkage | **indifferente** (`b41`) | il pavimento non morde su 0 righe su 1134; shrinkage −0.00027, `z = −1.25` |
| Alzare `SHRINK_LAM_K` | **no** (`b41`) | Serie A e Bundesliga lo vorrebbero (`z = −1.99` e `−2.69` a 5), la Premier 2023/24 ribalta il segno (+0.0081 a 20), LaLiga peggiora da 8 in su. È la manopola del livello dei gol, e il livello manca per una ragione diversa in ogni lega |
| Spostare `GOALS_SOT_W` da 0.50 | **no** (`b41`) | la Serie A punisce 0, la Premier punisce 1, LaLiga e Bundesliga hanno l'ottimo a 0.50 o poco sotto |
| `SHRINK_K` giù e `SHRINK_LAM_K` su per compensare | **non torna** | l'escursione utile di `SHRINK_LAM_K` (0.9 punti di Over) non paga gli 1.5 che `SHRINK_K` a 1 toglie |
| Alzare `ELO_SCALE` oltre 1.25 **a `w` fisso** | **no** | la logloss migliora fino a 1.60, ma a 1.25 l'Elo è già calibrato (1.092): si sovra-scalerebbe il termine giusto per compensare quello sbagliato. Insieme a `w` è un'altra cosa: vedi *Peso e scala dell'Elo insieme* |
| Alzare il K dell'Elo | **no** | vedi *Registro delle costanti* |
| Applicare la regressione dell'Elo fra l'ultima partita e la data da prevedere | **no** | peggiora: 0.5743 → 0.5745, sulle partite post-stacco 0.5068 → 0.5124 |
| Prevedere quali partite finiscono pari | **no** | `pX` ha AUC 0.487 (±0.020); anche `−|p1−p2|` e `−max(p1,p2)` stanno a 0.495–0.498. In copia conforme (`b41`) 0.562, ma lo scarto non supera mai +7.1: non si gioca |
| Soglia sul pareggio «alla Champions» (X se nessuno supera il 43%) | **no** | corregge il conteggio dei pareggi ma sceglie le partite a caso (22.8% contro 25.9% alla cieca). La colonna ▲▼ di quella classifica è un artefatto del calendario |
| Prevedere meglio le stats | **al tetto** | 26 metriche su 47 al 90% del tetto `sqrt(ICC)` |
| Calibrare le stats sullo stile dell'avversario | **si fa già** | il «concesso» di `predictStat` lo fa; un indice composito aggiunge +0.001 |
| Sistemare il KNN | **ridondante** | pesare per somiglianza batte la media semplice, ma media × concesso batte la somiglianza su 10 metriche su 10. Toglierlo, non aggiustarlo |
| Medie brevi (ultime 3, ultime 5) | **mai meglio della lunga** | 47 metriche su 47 |
| Abbassare i `k` dei mercati sui numeri | **cura sbagliata** | la dispersione veniva dalla baseline di coppia (sd 8:1 sullo scarto); vedi *La baseline di coppia* |
| Squilibrio della partita su corner e tiri | **corner no, tiri sì** (`b42`) | tiri: registrato e passato su Bundesliga e Ligue 1, nel motore come `SOT_ELO_B` (vedi *Lo squilibrio sui tiri in porta*); corner fuori lega `z = −0.55`, la Premier peggiora, la Bundesliga +0.002 di correlazione |
| Peso e scala dell'Elo insieme (0.40 / 2.00 al posto di 0.75 / 1.25) | **non passato** (`b41`) | −0.0063 su Serie A e Premier, test registrato: LaLiga −0.0042, Bundesliga −0.0078, Ligue 1 +0.0004. Il guadagno segue la timidezza del prodotto, che in Ligue 1 non c'è. Vedi *Peso e scala dell'Elo insieme* |
| Riferimento dei mercati sui numeri costante a partita invece che ancorato ai gol | **no** (`b41`) | stimato su tre leghe e misurato sulla quarta: corner Bundesliga −0.0165 ma Premier +0.0064 e Serie A +0.0028. Il livello cambia con la lega, non coi gol |
| Più peso alla baseline di coppia nei mercati sui numeri (`MARKET_BASE_SHRINK`) | **no** (`b41`) | corner a 0.75: Bundesliga −0.0123, Premier +0.0029. Stessa ragione |
| Ricalibrare la confidence a retta | **sostituita da una tabella** | vedi *La confidence* |
| Arretrare il taglio temporale a `x-1` | **no** | vedi *L'orario non è affidabile* |
| Ordinare il tabellone per probabilità grezza | **no** | guadagno piatto (+1.4 … +7.1) contro monotono per scarto |
| Ordinare il tabellone per guadagno atteso per famiglia o per mercato (`α + β·scarto`) | **no** (`b50`) | regola registrata; fuori lega sulle cinque leghe `b48` la prima proposta rende +0.12 ±0.29 in più (`z = +0.42`), tre leghe su cinque, LaLiga −0.96. Al posto dei gol sale un 1X2 che rende uguale. Resta l'etichetta per famiglia. Vedi *Il tabellone per famiglia di mercato: la regola* |
| Anticipare le sorprese con forma (punti nelle ultime 5), momento dell'Elo (ultime 5), giorni di riposo **di sola lega**, fortuna (gol − NPxG, ultime 10), NPxG recenti | **no** (`b42`); il riposo si rifà con le coppe europee (`b44`, vedi *La stanchezza*) | 5230 partite, fuori lega (stimato su quattro leghe, misurato sulla quinta), sopra `lgTarget`: logloss 1 contro 2 −0.0000 / −0.0001 / +0.0001 / −0.0012 (`z = −1.40`) / −0.0020 (`z = −1.85`), prese +0.13 / +0.10 / +0.04 / +0.17 / +0.06 punti; tutte insieme +0.31. Il riposo conta solo le partite di lega: le coppe non sono nell'archivio |
| L'indice delle formazioni (peso dei titolari abituali assenti, `b43`) | **no** (`b47`) | 5230 partite, fuori lega: −0.00041 di logloss, `z = −0.72`, stesso segno in 5 leghe su 5 ma prese 52.79 → 52.52%. Dalla sesta giornata −0.0021 in campione (`z = −1.88`): secondo giro registrato sulle tre leghe nuove. Vedi *Formazioni e assenze* |
| La stanchezza con le coppe europee (`b44`) | **no** (`b47`) | vantaggio di riposo peggiore fuori lega in 5 leghe su 5 (+0.00036, `z = +2.68`); partite in 14 giorni e coppa entro 4 giorni prima o dopo, niente. Vedi *La stanchezza* |
| Peso e scala dell'Elo, secondo giro (0.40 / 2.00 sopra l'Elo corretto) | **no** (`b48`) | tre leghe mai viste: −0.00135, `z = −0.89`, Championship peggiore. Vedi *Peso e scala dell'Elo insieme* |
| La coda alta della selezione contro le neopromosse (col `b48` il 10% più alto perde 2.9 punti sulle cinque leghe) | **non decisa, chiusa** (`b52`) | regola registrata sulle tre leghe nuove: −0.3 ±2.0 (confermata sotto −2se, smentita da 0 in su); otto leghe insieme −1.8 ±1.8, solo descrittivo. L'ingresso del `b48` resta. Vedi *Le tre leghe nuove col `b48`: la regola* |
| Indovinare più risultati combinando tutto quello che il motore calcola (stacking, `b53`) | **no** (`b53`) | 12 leghe, 11.927 partite, addestrato su undici e misurato sulla dodicesima. Logistica sulle sole probabilità: +0.08 ±0.18 punti di prese; coi sei modelli, `lgModel`, `lgElo`, ΔElo e HFA (19 feature): +0.22 ±0.40, ma logloss −0.0029 (`z = −2.89`, una calibrazione, non prese); con 67 feature (lambda, tiri, pendenze, neopromosse, formazioni, riposo, classifica della stagione): −0.13 ±0.51, e comincia a giocare `X` (388 volte) perdendo; gradient boosting +0.30 ±0.55. La selezione nemmeno: 10 / 20 / 30 / 50% più sicuro +0.5 / +0.7 / −0.1 / +0.6 (±1.7 / 1.2 / 0.9 / 0.7). Il modello è calibrato (probabilità media del pick 51.7%, prese 51.0%): l'informazione del motore è sfruttata |
| Il pareggio col modello di Davidson, `pX = ν√(p1·p2) / (p1 + p2 + ν√(p1·p2))`, al posto della `pX` del motore (solo descrittivo) | **no** | 11.927 partite di dodici leghe, `ν` stimato fuori lega (0.78): logloss 1X2 +0.63‰ (`z = +1.45`), 4 leghe su 12; con un secondo parametro sull'esponente +0.36‰. AUC del pareggio 0.557 → 0.553. La `pX` del motore è un po' timida (pendenza 1.19) ma la forma di Davidson non la raddrizza |
| La Poisson bivariata (Karlis–Ntzoufras): una parte comune `λ3` ai gol delle due squadre, `X = X1 + X3`, `Y = X2 + X3`, marginali uguali al motore (solo descrittivo) | **no** | la correlazione fra i residui dei gol di casa e di trasferta è +0.002: non c'è dipendenza da modellare. `λ3` fuori lega 0–4% del lambda minore; risultato esatto +0.06‰, Goal −0.10‰, Over +0.02‰ |
| Una temperatura sull'1X2 per lega, `σ(T·log(p1/p2) + a)` stimata sulla stagione prima della stessa lega (l'alternativa rimasta in *Peso e scala dell'Elo insieme*) | **no** (solo descrittivo) | 7.954 partite, walk-forward: logloss 1X2 +3.59‰ (`z = +3.57`), meglio in 1 lega su 12, prese 50.33 → 50.25%. `T` non è stabile da una stagione all'altra della stessa lega (LaLiga 1.51 poi 1.05, Championship 0.77 poi 1.04): una stagione di una lega è troppo poco per stimarla |
| La quota del pareggio e l'Elo: prevedere o giocare la `X` (solo descrittivo) | **dicono la stessa cosa** | 11.222 partite di undici leghe con le quote di chiusura: la probabilità del pareggio del mercato è quasi solo quanto è equilibrata la partita (correlazione −0.90 col suo `log(p1/p2)`, −0.79 con lo squilibrio dell'Elo). AUC del pareggio: mercato 0.580, motore 0.559, Elo 0.555. Dato il mercato, né lo squilibrio dell'Elo (+0.08‰), né la `pX` del motore (−0.00‰), né il disaccordo modello/Elo (+0.11‰) aggiungono niente, fuori lega. Giocare `X` alla chiusura: sempre −3.3%; i due sottoinsiemi sopra lo zero (Elo equilibrato +1.5% ±7.7, disaccordo +1.0% ±7.4), riguardati su 4.849 partite mai usate per questo, fanno −8.2% e −14.9% (tutte −8.5%): era rumore |
| L'Elo e le quote dell'1X2: quanto vanno d'accordo, e se l'accordo si gioca (solo descrittivo) | **d'accordo sì, un vantaggio no** | 11.902 partite di dodici leghe, chiusura: il `log(p1/p2)` del mercato correla 0.920 con `lgElo` (R² 0.85; `lgModel` 0.911, l'1X2 finito del motore 0.939), da 0.80 a 0.96 secondo la lega; stesso favorito nell'86.8% delle partite. Dove non sono d'accordo vince il favorito del mercato: 61.6% delle partite senza pari. A pari probabilità del mercato l'accordo dell'Elo non alza la resa del favorito (+1.1 ±0.9 punti d'accordo, +2.2 ±2.5 in disaccordo). AUC 1 contro 2 mercato 0.771, Elo 0.742; dato il mercato l'Elo pesa −0.146 ±0.055, negativo in 12 leghe su 12 (fuori lega −0.33‰, `z = −1.09`). Giocare `1` o `2` dove l'Elo dà 3 / 5 / 8 / 12+ punti più del mercato: −12.4 / −14.6 / −15.3 / −12.4% della posta. `strumenti/sorpresa-quote.py` |
| L'avviso di sorpresa contro le quote, e saltare nelle partite ALTO le proposte dalla parte del favorito (solo descrittivo) | **il mercato lo sa già; toglierle no** | ALTO contro il mercato ricalibrato +1.3 ±2.3 punti allo sfavorito, dato il mercato il disaccordo +0.01‰; lo sfavorito delle ALTO alla chiusura −4.7%. Nel tabellone del motore le proposte sul favorito nelle ALTO rendono 3.5 punti meno del promesso, ma toglierle abbassa la prima proposta di 1.5 punti (7 leghe su 24). Vedi *L'avviso di sorpresa*, «Contro le quote e nel tabellone» |
| Le debolezze delle quote: rating sugli xG, fortuna e forma recenti, riposo, coppe europee, neopromosse, dato il mercato (regola registrata, due giri) | **no** | primo giro, dodici candidati: nessuno arriva a `z` ±3 (fortuna ultime 10 −2.69, rating sugli xG +2.42); secondo giro sui due più forti, 6.152 partite mai usate per questo: fortuna −0.047 (`z = −1.53`), rating −0.053 (si ribalta). La fortuna, se vera, sposta 2.8 punti di probabilità nel 10% più estremo: quanto il margine. Vedi *Le debolezze delle quote: la regola* |
| Un rating delle squadre sugli xG di tutte le partite di lega, combinato con l'1X2 (regola registrata) | **no** | esplorazione su dodici leghe −5.53‰ di logloss 1 contro 2 fuori lega (`z = −3.95`), +0.75 punti di prese; test su dieci leghe mai aperte −2.00‰ (`z = −1.19`), 5 leghe su 10, prese +0.00. Lo stesso rating sui gol non aggiunge niente; la media degli xG delle due squadre, anche corretta per l'Elo degli avversari, è il peso del modello visto da un'altra parte. Vedi *Il rating sugli xG: la regola* |
| Il Goal con le sole quote dell'1X2 (matrice del motore inclinata a totale fermo) | **no** (`b57`) | registrato prima, dodici leghe: +0.00355 di logloss, `z = +4.36`, peggio in 9 leghe su 12. Senza le quote dell'Over il Goal resta del motore |
| Battere il bookmaker con le quote di prima, il prezzo migliore o un sottoinsieme in cui il motore sa di più (ricerca registrata) | **no** | esplorazione 2023/24–2024/25, conferma 2025/26: il mercato non va dove dice il motore (pendenza 1 contro 2 +0.0098, `z = +1.10`); giocare il motore alle quote di prima CLV −6.5% (al prezzo migliore −1.3%); il prezzo migliore contro il consenso «passa» col CLV in proporzione (+15.1%) ma ricalibrato è −8.7%, ROI −34%; nessuna delle 27 fette ha il peso del motore positivo a `z ≥ 3`. Vedi *Battere il bookmaker: la regola della ricerca* |
| Le quote del Goal, dell'Over 1.5 e del 3.5 (Footiqo, 1xBet, chiusura) insieme alla matrice allineata (regola registrata) | **no** | 5.434 partite dei cinque campionati, fuori lega: Goal −1.69‰ (`z = −1.73`, 3 su 5), Over 1.5 +0.11‰, Over 3.5 +0.90‰. La matrice allineata ordina il Goal meglio della sua quota (AUC più alta in 5 leghe su 5; dato l'allineata il mercato pesa −0.16): la quota ne correggerebbe solo il livello (51.7 → 55.1%). Vedi *Le quote del Goal: la regola* |
| Un coefficiente unico dell'arbitro sui gialli per tutte e cinque le leghe (esplorazione 2023/24–2024/25) | **no** | fuori lega −1.06‰ sull'Over 3.5 (`z = −0.91`), meglio in 2 leghe su 5: in Serie A e LaLiga l'effetto è forte, in Bundesliga, Premier e Ligue 1 nell'esplorazione non c'è. Per lega in Serie A e LaLiga sì (test passato). Vedi *Gli arbitri e i gialli: la regola* |
| Ricalibrare il Goal della matrice allineata con le quote (`σ(a + b·logit)`, stimata sulle undici leghe) | **no** (`b62`) | registrato prima, 4.849 partite mai viste: −0.0005 di logloss, `z = −0.57`, la League One peggiora. Lì il Goal allineato sta 2.0 punti sotto e la ricalibrazione lo porta 0.7 sopra |
| Stringere la differenza reti della matrice allineata con le quote (`P·exp(−κ·(x−y)²)`, `κ = 0.03`, riallineata a 1X2 e Over) | **no** (regola registrata, 7 ottobre 2026) | esplorazione sulle 11 leghe: handicap −2.02‰ (`z = −5.31`, 11 su 11), risultati esatti −4.21‰, multigol −3.86‰; test su 4.528 partite mai usate per questa domanda: handicap −0.74‰ (`z = −1.59`, 3 blocchi su 4), risultati esatti −1.93‰, multigol −1.77‰. Verso giusto, un terzo dell'effetto. Vedi *L'handicap della matrice allineata: la regola* |
| Correggere il livello dei gol col rapporto gol/NPxG (di lega o delle due squadre) invece che con un fattore costante | **non aggiunge niente** (`b63`) | fuori lega su quindici leghe: lega −2.56‰ sull'Over, coppia −2.75‰, costante −2.74‰. Sulle stagioni lo sbaglio segue il rapporto (correlazione −0.69), ma partita per partita il rapporto stimato prima della data non lo prevede meglio di una costante. Vedi *Il livello dei gol: la regola* |
| La frequenza vera di lega come riferimento di corner, tiri e gialli | **vale poco** | ricostruita dai CSV: previsione −2.2‰ sui corner delle cinque leghe (`z = −1.15`), bene solo dove sbagliava di molto (Bundesliga corner, Eredivisie gialli); tabellone +16.5 → +15.7…+16.2. Vedi *Il riferimento di lega vero: misurato* |
| Giocare l'Over o l'Under dove il motore si discosta dal mercato | **no** (`b57`) | 11.222 partite, chiusura: scarto 3+ punti 7.354 giocate, −7.5% della posta; 5+ −9.9%; 8+ −8.7%. Il lato più probabile sempre giocato: motore −5.6%, mercato −3.5%, con le quote −3.7% (margine 5.8%) |
| Giocare il lato del motore invece della favorita del mercato, mercato per mercato (solo descrittivo) | **no** | 1X2, Over/Under 0.5–4.5, handicap asiatico, Goal, su tre campioni (11.222, 4.849 e 5.434 partite): il mercato sta più vicino al vero su ogni mercato, e dato il mercato il motore pesa zero o meno. Sull'1X2 la favorita alla chiusura rende −3.1%, il pick del motore −5.8%, il lato del motore dove il mercato dice il contrario −23.1%. Vedi *Il motore contro il mercato* |
| Giocare dove il motore dà a un esito più del mercato (le «value bet» del motore) | **no** (`b54`) | 11.902 partite, quote medie di chiusura: motore sopra il mercato di 3+ punti 7.504 giocate, escono il 32.6% contro il 34.2% del mercato, −11.6% della posta; 5+ −15.8%, 8+ −13.0%, 12+ −16.0%. Dato il mercato il motore pesa −0.19 ±0.08 (1 contro 2), negativo in 12 leghe su 12. Anche il pick sempre giocato perde: motore −6.0%, mercato −3.2%, con le quote −2.9% (margine medio 5.7%) |
| Il Markov al posto del Dixon-Coles, o con più peso nell'ensemble (solo descrittivo) | **sono lo stesso modello** | 23.278 partite di 24 leghe: logloss 1X2 1.0098 tutti e due (lambda completi, dopo l'Elo), log(p1/p2) correlato 0.9998; il Markov dà il pareggio 1.5 punti più alto del Dixon-Coles (26.7% contro 25.5% veri). Peso nell'ensemble piatto fra 0.3 e 0.6, fuori lega contro lo 0.30 +0.05‰ (`z = +0.73`). Elo + Markov a pesi liberi vale quanto Elo + DC (−2.97 contro −2.91‰). Vedi *Markov, Dixon-Coles ed Elo* |
| Il vantaggio campo di ogni squadra (scarto casa/trasferta della sua differenza reti dalla media di lega, ristretto con `n/(n+20)`), sopra l'1X2 (solo descrittivo) | **no** | 17.337 partite senza pari di 24 leghe, dall'archivio, fuori lega: −0.07‰ (`z = −0.62`), 13 leghe su 24; casa e trasferta separate −0.03‰. Il vantaggio campo vero è quello della lega, che il motore ha già |
| Gli scontri diretti (differenza reti dei precedenti nell'archivio, corretta per il campo) (solo descrittivo) | **no, peggiora** | 17.337 partite: +0.07‰ (`z = +2.70`), 10 leghe su 24; con almeno due precedenti +0.10‰ |
| Una taratura dell'1X2 per giornata (prime 5, 6–10, resto) (solo descrittivo) | **no** | +0.06‰ fuori lega: le prime giornate non sono più timide né più sicure delle altre |
| La motivazione di fine stagione (ultime 6 giornate, chi può ancora cambiare zona) (solo descrittivo) | **contro il motore sì, contro il mercato no** | 2.671 partite senza pari: −3.43‰ fuori lega (`z = −2.05`), 15 leghe su 24; dato il mercato −0.03 (`z = −0.26`). Pareggi vicini al previsto. Quando nessuna delle due ha obiettivi si segna di più (3.16 gol a partita, 2.81 quando li hanno tutte e due): l'Over 2.5 esce il 62.6% contro il 59.4% del mercato, ma dato il mercato non aggiunge niente (`z = +0.26`). Vedi *Da fare* |
| Restringere il totale dei lambda di ruolo, che è troppo largo (pendenza dei gol veri sul lambda totale 0.71) (solo descrittivo) | **vale un millesimo** | Over 2.5 + Goal −0.97‰ (`z = −2.43`), 18 leghe su 24, `c` 0.7 verso la media della lega-stagione presa col senno di poi; per vederlo su partite nuove ne servirebbero circa 30.000. Vedi *Il Dixon-Coles contro i risultati reali* |
| La quota del tempo dai minuti dei gol delle due squadre (card «Primo gol») | **peggio di una quota fissa**, sostituita nel `b75` | esplorazione, 4.496 partite di dodici leghe dal 2025/26: gol prima del 30' +3.2‰, Over 0.5 nel primo tempo +2.6‰ (`z` +2.2 e +2.6), peggio in 9 leghe su 12. Test registrato su 11.633 partite di 36 leghe: la quota fissa −7.30‰ (`z = −4.93`), 29 leghe su 36. Vedi *La card del primo gol* |
| Il disaccordo fra modello ed Elo come segnale di sorpresa | **è il candidato Elo visto da un'altra parte** (`b42`) | fuori lega −0.0037 (`z = −2.47`), prese +0.57 punti, Ligue 1 di nuovo contraria (+0.0020). Nelle 717 partite (14%) in cui modello ed Elo indicano favoriti diversi il pick prende il 37.7% (41.4% col disaccordo in regressione), contro il 55.2% delle altre. A parità di partite giocate la selezione non migliora (top 20%: 72.8 contro 73.2%) |
| Le sorprese per periodo dell'anno: mese, fase della stagione, dopo le soste, turni infrasettimanali, feste (solo descrittivo, 16 ottobre 2026) | **solo dicembre, e il mercato lo sa già** | 23.278 partite delle 24 leghe, sfavorito del maestro. Fase (giornate 1–5, 6–10, fino a metà, seconda metà, ultime 6): χ² 1.9 su 4 attorno alla media. Dopo le soste per le nazionali +0.3 ±2.2 punti, turni infrasettimanali −1.3 ±1.1, 20 dicembre – 7 gennaio −2.4 ±2.6. Mese: χ² 21.0 su 11. Spicca dicembre: lo sfavorito vince il 21.2% contro il 24.4% previsto, 2.6 punti sotto il resto dell'anno (±2.0), in tutti e tre i dicembri (−5.0 / −1.5 / −3.0) e in 11 leghe su 15; pareggi normali. Contro le quote di chiusura dicembre sta −0.9 ±2.4 rispetto al resto dell'anno: lo sanno già. Scelto fra 12 mesi: da provare, se serve, su un dicembre nuovo |
| Il maestro coi bersagli dell'1X2 tolti alla Shin invece che in proporzione (regola registrata) | **no** | esplorazione sulle 14 leghe del maestro −0.51‰ (`z = −3.03`, 10 su 14), pendenza 1 contro 2 da 1.12 a 1.06; test sulle 33 leghe del test del maestro −0.14‰ (`z = −0.81`), 16 su 33. Lì il maestro del `b77` non era timido con gli sfavoriti (25.53% previsti, 25.52% vinti). Vedi *Il maestro coi bersagli di Shin: la regola* |
| La diagonale gonfiata di Karlis–Ntzoufras (`δ` sui pareggi da 1-1 in su) sopra la matrice del maestro (solo descrittivo) | **quasi niente: il maestro ha chiuso il buco** | 23.278 partite delle 24 leghe, fuori lega `δ` 0.08–0.10: risultato esatto −0.42‰ (`z = −1.89`), Goal −0.28‰, Over 2.5 +0.16‰ (`z = +4.54`). Pareggi della matrice 24.4 → 25.6% contro 25.5% reali. Sulla matrice del `b63` valeva −1.80‰. Vedi *Da fare* |
| Il disaccordo fra lo Scanner e le quote come segnale di sorpresa (solo descrittivo) | **no, al contrario** | 2.102 partite di 14 leghe, chiusura di football-data: dove lo Scanner crede al favorito del mercato 8 punti o più meno delle quote (277 partite) il favorito vince il 61.0%, contro il 55.1% del mercato e il 44.0% dello Scanner; dato il mercato il disaccordo pesa −0.31 ±0.20 su 1 contro 2. Coi favoriti diversi il pick dello Scanner vince il 30.7%, il favorito del mercato il 36.9%. Vedi *Il motore contro il mercato*, «Quando lo Scanner e le quote non sono d'accordo» |
| Un rating delle squadre dalle quote di chiusura delle partite già giocate, quando le quote della partita non ci sono ancora (esplorazione, poi test registrato) | **sì, test passato** (vedi *Le cose che hanno retto*) | 46.177 partite di 18 leghe dal 2019/20, fuori lega: prese 49.11 (Elo) → 50.35%, logloss −12.67‰ (`z = −16.17`), 18 leghe su 18; quote di prima della partita 50.58%, chiusura 50.85%. R² sulla chiusura 0.928 (Elo 0.802). Sul 2026/27 dei cinque campionati R² 0.900 contro 0.888 del maestro, 0.927 insieme. Con le quote della partita non aggiunge niente. Vedi *Il rating dalle quote passate* |
| Il confronto contro squadre simili con più dati: il KNN su tutta la storia, i residui sul mercato, la risposta di ogni squadra allo stile dell'avversario, gli incastri di stile, pareggi e gol fra squadre simili (solo esplorazione) | **no** | 6.445 partite di 11 campionati dal 2024/25, storia mediana di 36 partite: i punti contro le simili misurano la forza (correlazione +0.344) ma sul residuo del mercato −0.006 (`z = −0.5`), dell'Elo +0.010; il rendimento particolare contro un tipo di avversario +0.015 (`z = +1.2`, 5 leghe su 11); la risposta allo stile da −0.003 a +0.004; 144 incastri fuori lega R² sotto zero; pareggi e Over fra stili simili dentro ±2.5 punti. Vedi *Il confronto contro squadre simili* |
| La card «contro squadre simili» con tutte le 30 partite invece della stessa sede, e con altre metriche per dire chi è simile: il profilo dell'avversario prima della partita, solo la forza, lo stile, il rating dalle quote passate, l'Elo (solo esplorazione) | **le 30 sì per la card (nella card dal `b90`), la somiglianza no** | 4.112 partite di 11 campionati: coi punti della partita 0.294 → 0.338 con le 30 e la sede corretta (+0.044 ±0.016, 11 leghe su 11), errore a schermo ±0.39 → ±0.28; la card fa un po' peggio dei punti semplici delle stesse partite (0.294 contro 0.308), e la metrica migliore li raggiunge (0.351 contro 0.349); sopra l'Elo `z` ≤ +1.8, sul residuo del mercato fra −0.002 e +0.006. Tre delle 11 dimensioni di `KNN_DIMS` leggono la squadra stessa invece dell'avversario: correggerle non cambia niente. Vedi *Il confronto contro squadre simili* |
| La qualità dell'undici in campo dai voti dei giocatori (`/players`), contro quella abituale (solo esplorazione) | **il mercato sì, le prese no** | 3.596 partite dei cinque campionati dal 2024/25: sul residuo della chiusura coefficiente +1.73 (`z = +29.1`, R² 0.19); sui risultati, col coefficiente del mercato, logloss −1.11‰ (`z = −1.20`), prese −0.33 (`z = −1.36`). Vedi *Il rating dalle quote passate* |
| Mostrare l'incertezza della stima, o allargare le probabilità quando i dati sono pochi (poche partite di ruolo, una squadra nuova nell'Elo) (solo descrittivo, 25 ottobre 2026) | **non serve: lì il maestro è già calibrato** | 2.330 partite in copia conforme (`batch/disaccordo`, `batch/2627b89`). In 307 partite c'è una squadra con meno di 6 partite di ruolo o con meno di 15 nell'Elo: lì il pick è previsto al 49.8% ed esce il 51.5% (±5.7), pendenza 1 contro 2 0.94 ±0.39. Con la copertura piena 48.4 e 48.8%, 1.05 ±0.17. Integrare l'incertezza sui lambda renderebbe le probabilità più piatte e i gol più dispersi: le prime sono già calibrate, i secondi già un filo sottodispersi. `strumenti/copertura.py` |
| Togliere il margine dell'1X2 alla Shin o con la potenza invece che in proporzione, nella card delle quote (solo descrittivo) | **no: `QUOTE_COMB` ricalibra già** | 16.071 partite di 14 leghe, chiusura. Crudo, contro la proporzione: potenza −0.85‰, Shin −0.75‰ (la proporzione sottovaluta i favoriti: sopra il 65% prevede 73.5, esce 77.2). Ricalibrato fuori lega, come fa `QUOTE_COMB`: −0.02‰ e −0.03‰. Per i bersagli del maestro è un'altra cosa: vedi *Il maestro coi bersagli di Shin: la regola* |

**Le cose che hanno retto**, in ordine di quanto valgono:

| idea | numeri |
|---|---|
| **L'Elo che inclina i lambda dell'1X2** (`b13`–`b14`) | +5σ, replicato su due leghe mai usate per tarare |
| **Il tabellone per scarto dal base rate** (`b38`) | +16.7 punti sulla proposta migliore, walk-forward +18.8, monotono in 5 stagioni; in copia conforme +17.6 (`b40`) e +18.9 (`b41`), monotono in 3 stagioni su 3 |
| **La scala dell'Elo 1.25** (`b30`) | logloss 1-contro-2 0.5836 → 0.5743, `z = −3.54`, 6 fold su 7 |
| **`ENS_SCOPE_W = 1`** (`b21`) | −0.0042 di logloss, `z = −3.96`, 3 leghe su 3 |
| **Lo squilibrio sui cartellini** (`b16`) | AUC 0.562 → 0.593, stesso segno in 5 leghe |
| **`sum_sot` sull'Over 2.5** (`b9`–`b12`) | l'unica feature sopravvissuta a tre leghe |
| **L'ingresso delle neopromosse nell'Elo** (`b48`) | residuo delle neopromosse da −7.3 ±2.6 a −0.5 punti; logloss 1 contro 2 −0.0037 (`z = −2.64`) su cinque leghe, confermato non peggiore su tre leghe mai viste |
| **Il tabellone con le quote** (`b58`) | registrato prima, sulle sette leghe di cui il tabellone non era mai stato guardato: la proposta in cima +12.9 → +14.6 punti sopra il giocarla alla cieca (+1.73 ±0.97, `z = +3.55`), 7 leghe su 7; cinque campionati +16.8 → +19.2 |
| **Il livello dei gol** (`b63`, `GOALS_LEVEL = 1.051`) | registrato prima, 6.472 partite di nove leghe mai aperte: Over 2.5 + Goal −3.80‰ (`z = −2.99`), 6 leghe su 9; Over previsto 49.0 → 52.3% contro 52.8% reale |
| **Risultati esatti, multigol e handicap dalla matrice allineata** (`b62`) | registrata prima, 4.849 partite mai viste: −0.0396 / −0.0602 / −0.0176 di logloss (`z = −8.60 / −8.93 / −4.80`), 4 blocchi su 4 |
| **Le quote dell'Over e la matrice allineata** (`b57`) | registrata prima, 11.222 partite di undici leghe, fuori lega: Over 2.5 −0.0131 di logloss (`z = −8.49`), Goal −0.0068 (`z = −6.00`), Over 1.5 −0.0093, Over 3.5 −0.0111; 11 leghe su 11 (l'Over 3.5 10). Il livello dei gol, con le quote, torna: Over previsto 54.0% contro 53.9% reale |
| **Le quote del mercato nell'1X2** (`b54`) | registrata prima, 11.902 partite di dodici leghe, fuori lega: prese 51.04 → 52.99% (+1.95, `z = +7.00`), logloss −0.01772, dodici leghe su dodici. Il guadagno è del mercato: il motore, dato il mercato, pesa meno di zero |
| **La confidence dell'1X2 uguale alla probabilità** (`b53`) | registrata prima, su quattro leghe mai aperte: Brier −0.00220, `z = −4.09`, quattro leghe su quattro; sulle tre leghe del `b52` −0.00137 (`z = −2.68`) |
| **La quota fissa del primo gol** (`b75`) | registrata prima, 11.633 partite di 36 leghe mai aperte per questa domanda: somma delle logloss del gol prima del 30' e dell'Over 0.5 nel primo tempo −7.30‰ (`z = −4.93`), 29 leghe su 36; la card diventa calibrata |
| **Il rating di pressione nel maestro** (nello Scanner nel `b82`, tolto nel `b83`: costava troppe chiamate) | registrato prima, 13.592 partite di 33 leghe, pressione su 7.648: 1X2 −0.54‰ (`z = −2.56`), risultato esatto −0.65‰ (`z = −2.66`), meglio in 10 leghe su 13 |
| **L'arbitro nei gialli, Serie A e LaLiga** (nello Scanner dal `b85`) | registrato prima, 850 partite del 2025/26 e del 2026/27: conteggio dei gialli −18.88‰ (`z = −3.37`), Over 3.5 −13.44‰ (`z = −2.85`), meglio in 2 leghe su 2 |
| **Il rating dalle quote passate insieme al maestro** (test registrato del 10 novembre 2026; nello Scanner dal `b96`) | senza le quote della partita, combinazione stimata sul mercato (0.36 al maestro, 0.65 al rating): sulle 6.296 partite di `batch/b94/livello` −4.26‰ di logloss 1X2 contro il maestro (`z = −4.54`), 7 leghe su 9, prese +0.14 ±0.59 |
| **Chi fa più corner** (test registrato del 16 ottobre 2026; nello Scanner dal `b84`) | il totale dei corner diviso fra le due squadre con una beta-binomiale (corner previsti ed Elo): sui batch del `b74`, 7.120 partite, corner 1X2 −48.7‰ contro una frequenza fissa (`z = −14.79`), 23 leghe su 24; handicap ±1.5 −80.8‰ |
| **Lo squilibrio sui tiri in porta** (`b42`) | registrato prima di vedere due leghe e passato su tutte e due; cinque leghe −0.0029 di logloss dell'Over 8.5, `z = −3.10`, positivo in 14 stagioni su 15 |

## La baseline di coppia

`_base[k]` è la media di tutti i valori visti nelle partite di quella squadra, prodotti e
concessi insieme: contiene un **effetto coppia**, non solo il livello della lega
(`corr(sum_sot previsto, baseline) = +0.841`). Per `predictStat` va benissimo; usata come
media di lega ha svuotato tre modifiche di fila:

1. **`b9`, un rapporto contro se stesso.** `sum_sot / (2 × lg)` cancellava la variazione fra
   partite: AUC Premier 0.534 → 0.469.
2. **`b10`, previsioni troppo larghe.** Se `pred ≈ lg × (…)` e `lg` varia con la coppia,
   l'effetto coppia entra due volte: pendenze 0.60 / 0.30 / 0.64 sui mercati sui numeri.
3. **`b11`, abbassare `k`.** Inutile: la sd di `2·lg` stava 8:1 (corner), 11:1 (tiri), 3:1
   (gialli) su quella dello scarto che `k` governa.

La causa: `_base` è una media di ~30 partite e metà della sua varianza è rumore di stima (la
pendenza gira attorno a 0.5, che è la sua affidabilità). La cura: restringere **la
baseline** verso un riferimento davvero di lega (i gol di `computeLeagueParams`), che è
`MARKET_BASE_SHRINK` per i numeri e la media di lambda per i gol.

**Regola**: prima di usare una quantità come «media di lega», chiedersi su quali partite è
calcolata. Le uniche quantità davvero di lega sono quelle costruite su
`globalLeagueMatchesCache`: `LG` e l'Elo.

## La lega che non arrivava mai

Fino al `b17` il Comparatore passava la lega al motore con `setV('sel-league', lId)` su una
`<select>` **senza `<option>`**: no-op silenzioso, `lId === ''`. Quindi
`computeLeagueParams` ripiegava su avgH 1.50 / avgA 1.20 ed `estimateRho` su −0.11, **in ogni
lega e in ogni partita di backtest**. L'Elo invece funzionava, perché la sua guardia
(`if (_chosenLeagueId && ...)`) si spegneva sul vuoto: è per questo che era l'unica cosa che
batteva il modello. Lo Scanner in produzione non aveva il problema.

Ogni backtest fino al `b17` ha misurato un motore con 2.70 gol e `rho −0.11` fissi. Da
rivedere, in ordine: `SOT_PER_GOAL` e `MARKET_PER_GOAL` (ancorati a `LG.avgH + LG.avgA`),
`MARKET_SHRINK_K`, `MARKET_BASE_SHRINK`, `GOALS_SOT_W`, `CARDS_ELO_B`. Meno esposti
`ELO_1X2_W` e `STAT_SHRINK_TABLE`. Solo la Serie A è stata rifatta (vedi *Da fare*).

Ora `setV` crea l'`<option>`, verifica che il valore abbia attecchito e ferma il batch; il
CSV esporta `Unita: partite di lega usate` (`LG.n`) e `Unita: rho stimato`; `cmpRunMatch`
si ferma se `lgN = 0`.

## Il disallineamento di unita nel lambda

```
attH = shrink(npxg_casa / LG.avgH)       NPxG diviso la media GOL
defA = shrink(npxga_trasf / LG.avgH)
lamH = LG.avgH · attH · defA · (1 + pen) + pxH
```

Gli NPxG escludono i rigori e stanno sotto i gol: tutti e otto i moltiplicatori
attacco/difesa stanno **sotto 1** in tutte le leghe misurate (prodotti fra 0.76 e 0.91). Ma
la contrazione verso la media di lega ne restituisce +12.3%, e il lambda finale esce a
−2.5% / −5.0% / +0.3% dai gol veri: il difetto è **già compensato a valle**.

**`GOALS_UNIT_FIX` resta 0.** La correzione del `b17` divide per `_baseN`, la baseline NPxG
**di coppia**, che correla 0.77–0.87 col lambda (la trappola della baseline di coppia), e il
livello sfonderebbe a 2.87–3.65 gol contro 2.43–2.75 veri. Il codice resta come
documentazione eseguibile di un difetto noto. **Non accenderla senza aver prima sostituito
`_baseN` con una media NPxG di lega.**

La conseguenza che conta oggi: lo shrinkage fa **due mestieri** (regolarizza le stime e
compensa il disallineamento), quindi `SHRINK_K` e `SHRINK_LAM_K` non sono manopole libere.

La compensazione non è completa: il lambda di ruolo resta in media il 5% sotto i gol veri. Dal `b63`
`GOALS_LEVEL = 1.051` corregge il livello medio con un fattore misurato, non la radice: vedi *Il livello
dei gol: la regola*.

## I mercati gol: due muri

**L'ordinamento.** Il lambda del Dixon-Coles correla **+0.087** col totale dei gol, uguale in
tutte le leghe (omogeneità Q = 6.14 su 4 gdl, p = 0.19). L'AUC dell'Over 2.5 sta fra 0.51 e
0.60. Nessuna feature provata lo sposta tranne `sum_sot`. Il candidato serio rimasto è la
forma della distribuzione dei tiri (`/shots`): dieci tiri da 0.10 e due da 0.50 danno lo
stesso lambda ma distribuzioni diverse.

**Il livello.** Tre ipotesi falsificate (`rho`, sovradispersione, forma della distribuzione:
vedi *Cosa è già stato provato*). Riscalando il lambda ai gol veri della lega il bias
dell'Over si chiude del tutto in LaLiga e il resto non è distinguibile da zero. Resta
**la base di lega**: `computeLeagueParams` è una media **piatta** su tutte le stagioni
caricate, l'unica stima del motore che non decade, e il lambda le è inversamente
proporzionale.

| lega | base usata | gol reali 25/26 | lambda contro reale |
|---|---|---|---|
| LaLiga | 2.637 | 2.698 | −2.5% |
| Premier | 3.041 | 2.754 | −5.0% |
| Serie A | 2.548 | 2.426 | +0.3% |

Sul campione in copia conforme (Serie A, `b40`), stagione per stagione:

| stagione | base piatta | base emivita 106 | gol reali | lambda dell'Over contro reale | Over previsto contro reale |
|---|---|---|---|---|---|
| 2023/24 | 2.692 | 2.603 | 2.607 | −6.1% | −5.0 punti |
| 2024/25 | 2.600 | 2.628 | 2.557 | −3.3% | −3.2 |
| 2025/26 | 2.548 | 2.435 | 2.426 | +0.3% | −1.9 |

Il lambda dell'Over è `Ambito: lambda casa/trasf. (ruolo)`, già dopo la scala dei tiri. Più
manca il lambda, più manca l'Over, ma con il lambda giusto (2025/26) mancano ancora 1.9 punti:
il livello del lambda non è tutto. Da qui `LEAGUE_HALFLIFE_DAYS` (vedi *Da fare*).

**I sei mercati, sull'ensemble del `b22`** (1133 partite, tre leghe):

| mercato | base | detto | bias | AUC | AUC LaLiga / Premier / Serie A |
|---|---|---|---|---|---|
| `1` (= `X2`) | 43.4% | 41.9% | −1.6 | **0.694** | 0.699 / 0.675 / 0.702 |
| `2` (= `1X`) | 30.6% | 31.3% | +0.7 | **0.694** | 0.669 / 0.675 / 0.725 |
| `X` (= `12`) | 25.9% | 26.8% | +0.9 | 0.531 | 0.591 / 0.488 / 0.523 |
| `Goal` | 52.6% | 50.1% | −2.5 | 0.551 | 0.514 / 0.535 / 0.553 |
| `Over 2.5` | 50.3% | 47.0% | −3.4 | 0.549 | 0.573 / 0.513 / 0.522 |

Le doppie chance sono complementi degli esiti singoli: stessa AUC, stesso Brier, nessuna
informazione in più.

## Il livello dei gol: la regola

Scritta prima di lanciare il batch delle leghe del test. Chiesta dall'utente: «voglio usare la
matematica», cioè migliorare il motore senza appoggiarsi alle quote.

**Perché.** Il lambda di ruolo, quello da cui escono i mercati gol (Over/Under, Goal, multigol,
risultati esatti, handicap), sta sotto i gol veri. Sulle quindici leghe dei batch (`b48`, `b52`,
`b61`, 2023/24–2025/26, 16.254 partite) gol/lambda vale **1.051**: 1.061 / 1.047 / 1.044 per stagione,
1.051 con gli NPxG e 1.049 con l'xG di riserva, 1.055 in casa e 1.046 in trasferta, per lega da 0.973
(First Division A) a 1.104 (Bundesliga), sopra 1 in 14 leghe su 15. L'Over 2.5 previsto sta 3.9 punti
sotto il vero, il Goal 4.4. Sulle 55 stagioni-lega lo sbaglio segue il rapporto gol/NPxG della lega
(`λ/gol ≈ (gol/NPxG)^−0.58`, correlazione −0.69): è il disallineamento di unità (vedi *Il
disallineamento di unita nel lambda*). Ma partita per partita, stimato su quattordici leghe e misurato
sulla quindicesima (2024/25–2025/26, 10.623 partite), il rapporto non serve:

| correzione del lambda di ruolo | Over 2.5 | `z` | Goal | `z` | leghe meglio (Over / Goal) |
|---|---|---|---|---|---|
| fattore costante | −2.74‰ | −4.80 | −2.69‰ | −6.27 | 13 / 13 su 15 |
| col rapporto gol/NPxG di lega (ultime 300 partite) | −2.56‰ | −4.33 | −2.51‰ | −5.65 | 13 / 13 |
| col rapporto delle due squadre (ultime 30, ristretto) | −2.75‰ | −4.63 | −2.70‰ | −6.05 | 13 / 13 |

Il rapporto di lega costerebbe una chiamata per partita di lega; quello delle due squadre è gratis ma
non aggiunge niente al fattore costante. Dopo il fattore l'Over sta 1.0 punti sotto il vero, il Goal
2.2: il resto del Goal è la forma della matrice, non il livello.

**Il candidato.** `GOALS_LEVEL = 1.051`: i due lambda di ruolo moltiplicati per 1.051 prima della
matrice dei gol del motore (`dcRole`), quindi Over/Under, Goal, multigol, risultati esatti, handicap e i
mercati gol del tabellone senza quote. I lambda completi, e quindi l'1X2, non cambiano. Nessun altro
parametro.

**I dati del test**, mai aperti: batch automatico del motore in uso (`b62`), in copia conforme, delle
stagioni con due stagioni alle spalle in `leghe.json`: Bundesliga austriaca, Superligaen danese e Liga
MX 2023/24–2025/26; Allsvenskan, Eliteserien e MLS 2023–2025; J. League 2024–2025; Liga Profesional
argentina e Série A brasiliana 2025.

**Il metro.** Per partita, la somma delle logloss di Over 2.5 e Goal della matrice di ruolo, col
fattore contro senza, ricostruita dal CSV (lambda di ruolo e `rho`), con la prova di coincidenza sulle
righe Over 2.5 e GG del CSV. **Passa** se sull'insieme migliora con `z ≤ −2` e migliora in almeno due
terzi delle leghe che arrivano con almeno 100 partite.

**Se passa.** `GOALS_LEVEL` entra nel motore come manopola (`window.GOALS_LEVEL`, 1 torna a prima), il
CSV esporta il fattore, e si rimisurano sulle probabilità corrette le rese della famiglia gol di
`EDGE_BANDS` (il tabellone senza quote) e la retta della confidence dei mercati binari. Con le quote non
cambia quasi niente: nell'Over con le quote il motore pesa 0.0036. Se non passa, resta tutto com'è e
questa sezione dice perché.

**Descrittivi**, detti comunque: Over 1.5 e 3.5, risultati esatti, multigol e handicap; il bias
dell'Over e del Goal prima e dopo, per lega; gol/lambda per lega.

**Esito (`b63`): passa, al limite sul numero di leghe.** Batch automatico del `b62`: Bundesliga
austriaca, Superligaen e Liga MX 2023/24–2025/26 (Liga MX: PitchAPI ha un torneo per stagione),
Eliteserien, Allsvenskan e MLS 2023–2025, J. League 2024–2025, Argentina e Brasile 2025. 22 file,
6.472 partite, tutte in copia conforme, l'Elo rifatto dall'archivio identico su ogni file, 42.239
chiamate e nessuna fallita. Prova di coincidenza della matrice del motore: 0.072 punti.

| lega | partite | Over 2.5 + Goal | gol/lambda | Over previsto − reale, prima → dopo | Goal, prima → dopo |
|---|---|---|---|---|---|
| Eliteserien | 715 | −9.07‰ | 1.100 | −7.3 → −4.0 | −3.1 → −0.7 |
| Superligaen | 574 | −9.88‰ | 1.065 | −5.6 → −2.3 | −6.0 → −3.5 |
| MLS | 1.581 | −10.00‰ | 1.071 | −6.4 → −3.1 | −5.0 → −2.5 |
| Liga MX | 667 | −3.62‰ | 1.056 | −4.1 → −0.8 | −2.0 → +0.4 |
| J. League | 756 | −3.63‰ | 1.044 | −3.7 → −0.6 | −2.2 → +0.3 |
| Allsvenskan | 715 | −3.00‰ | 1.049 | −4.0 → −0.7 | −1.4 → +1.1 |
| Bundesliga austriaca | 582 | +1.03‰ | 1.013 | −1.6 → +1.6 | −0.6 → +1.9 |
| Série A brasiliana | 374 | +5.67‰ | 0.994 | +0.7 → +3.9 | +1.2 → +3.7 |
| Liga Profesional | 508 | +15.68‰ | 0.880 | +5.7 → +8.6 | +5.7 → +8.0 |
| **insieme** | 6.472 | **−3.80‰ (`z = −2.99`)** | 1.045 | −3.8 → −0.5 | −2.3 → +0.2 |

Meglio in 6 leghe su 9, il minimo che la regola chiedeva. Il fattore costante è giusto in media (qui
gol/lambda 1.045, sulle quindici leghe 1.051), ma dove il lambda era già alto lo alza ancora:
l'Argentina, che segna poco, peggiora di 15.7‰. Descrittivi: Over 2.5 −2.86‰ (`z = −3.52`), Goal
−0.93‰ (`z = −1.51`), Over 1.5 −0.35‰, Over 3.5 −1.64‰ (`z = −1.99`), risultati esatti −2.55‰ (`z =
−2.46`), multigol −5.20‰ (`z = −2.58`), handicap +0.10‰ (il fattore non tocca la differenza reti).

**Rimisurati sulle cinque leghe (`b48`) col fattore**, come la regola chiedeva:

- rese della famiglia gol di `EDGE_BANDS` (FORTE / GIOCABILE / MARGINALE): +2.3 ±12.8 (61 proposte) /
  +6.8 ±2.6 (1.445) / +4.4 ±1.7 (3.279), contro +0.3 / +7.4 / +3.1 senza fattore rifatte con lo stesso
  strumento (il `b49` diceva +1.0 / +7.2 / +3.5: la differenza è la frequenza alla cieca corretta nel
  `b58`). Dentro l'errore; l'etichetta del tabellone dal `b63` dice questi;
- la retta della confidence dei binari (`−5.06 + 1.091·p`) regge: errore massimo per fascia 2.6 punti
  su tutti i binari (2.7 senza fattore). Resta;
- la proposta in cima al tabellone: +16.78 → +16.63 (−0.15 ±0.53). L'Under in cima passa dal 13 al 7%
  delle partite: era gonfiato dal livello basso.

**Nel motore (`b63`).** `window.GOALS_LEVEL = 1.051` (1 torna a prima), applicato ai due lambda di ruolo
dopo l'inclinazione dell'Elo, subito prima di `dcRole`. Si muove tutto quello che esce dal ramo di
ruolo: Over/Under, Goal, multigol, risultati esatti, handicap, i mercati gol del tabellone senza quote,
la card dei tempi dei gol, e le colonne di ruolo dell'1X2 (modelli DC e Markov di ruolo, «Quote
implicite — Dixon-Coles di ruolo»), che nell'1X2 finale pesano zero. Il verdetto 1X2 e le sue confidence
non cambiano (verificato: 29 numeri a schermo su 154 cambiano, nessuno del verdetto). Il CSV esporta
`Ambito: livello dei gol (fattore gia' nei lambda di ruolo)`: dal `b63` i lambda di ruolo del CSV hanno
il fattore dentro, e `strumenti/livello-gol.py` lo toglie per misurare. Con le quote non cambia quasi
niente (il motore pesa 0.0036 nell'Over con le quote). Il Comparatore segue da solo: legge il motore, e
il certificato conta la manopola nuova. Non è la cura della radice: il disallineamento di unità resta, e
una media NPxG di lega lo toglierebbe lega per lega (vedi *Da fare*, punto 4).

## Il rating sugli xG: la regola

Scritta prima di aprire le leghe del test. Chiesta dall'utente: «indovinare più partite ed avere più
alert su possibili upset. Abbiamo adesso qualche milione di dati ma non abbiamo idee».

**Perché.** Tre quarti dell'1X2 vengono dall'Elo, e l'Elo impara dai gol: un 1-0 con un tiro vale
quanto un 1-0 dominato. Gli xG di ogni partita sono meno rumorosi dei gol. Il motore li usa già, ma
solo come medie delle due squadre, senza sapere contro chi sono stati fatti; l'Elo invece corregge per
l'avversario, perché passa per tutte le partite della lega. Manca un rating che faccia le due cose.

**L'esplorazione**, sulle dodici leghe già studiate (i CSV di `batch48`, `batch4` e `batch/2627`, dove
ogni partita porta i suoi xG veri). Per lega e in ordine di data, un rating lineare: margine di xG
previsto = `R_casa − R_trasf + H`; dopo ogni giornata, con `e` = margine vero − previsto, `R_casa += K·e`,
`R_trasf −= K·e`, `H += KH·e`. Una squadra che entra in una stagione parte dalla media dei rating delle
squadre uscite (come l'Elo dal `b48`); la prima stagione di ogni lega è solo rodaggio. Poi una
logistica 1 contro 2 su `lgTarget` del motore e sul margine previsto, stimata su undici leghe e misurata
sulla dodicesima (6.315 partite senza pari), contro il motore:

| variante | logloss 1 contro 2 | `z` | leghe meglio |
|---|---|---|---|
| **motore + rating sugli xG** (`K` 0.05, `KH` 0.01) | **−5.53‰** | **−3.95** | 10 su 12 |
| lo stesso rating, ma sui gol | +0.24 … +0.36‰ | +1.0 … +1.5 | — |
| solo il rating sugli xG, senza motore | −4.57‰ | −2.33 | 9 su 12 |
| modello, Elo e HFA con pesi liberi (il candidato del `b41` visto da un'altra parte) | −3.59‰ | −2.86 | 9 su 12 |
| il rating sugli xG sopra i pesi liberi | −2.25‰ | −2.37 | 9 su 12 |
| la media degli xG delle due squadre (ultime 30, emivita 106), anche corretta con l'Elo degli avversari, sopra i pesi liberi | −0.16‰ | −0.34 | — |

Quello che il rating aggiunge non è il peso del modello (i pesi liberi hanno già fallito due test, vedi
*Peso e scala dell'Elo insieme*) e non viene dallo storico delle due squadre: sta nel passare per tutte
le partite della lega, come fa l'Elo. Griglia: `K` 0.015–0.12, `KH` 0–0.04, regressione fra le stagioni
0.6–1.0, peso dei gol nel margine 0 / 0.3 / 0.6 / 1, xG, NPxG o tiri in porta. Meglio l'xG (NPxG
−4.98‰, tiri in porta peggio), nessun peso ai gol, nessuna regressione; `K` fra 0.04 e 0.08 è piatto
(−5.36 / −5.53 / −5.44 / −4.93‰), scelto 0.05, dentro la griglia. Sulle partite della terza stagione il
rating fatto su tre stagioni fa −4.26‰, su due −3.88‰, su due partendo dall'Elo −4.38‰, sulla sola
stagione partendo dall'Elo −3.41‰. Prese fuori lega +0.75 ±0.50 punti (50.25 → 51.00%, pick cambiato in
659 partite su 8.506), logloss 1X2 −3.98‰ (`z = −3.84`); il 20% più sicuro del calendario 69.6 → 71.3%.

**Il candidato**, con tutto fissato adesso (`strumenti/rating-xg.py`): il rating come sopra, `K` 0.05,
`KH` 0.01, `H` di partenza 0.3, dagli xG di `/stats` di tutte le partite di lega delle tre stagioni del
database, e l'1X2 da

`lg' = 0.31000·lgTarget + 1.03668·margine − 0.03559`

(stimati su tutte le dodici leghe dell'esplorazione), cioè il log-odds 1 contro 2 che l'inclinazione
dell'Elo dà ai lambda completi; `pX` resta quella del motore. Nel test la probabilità di pareggio è quella
del CSV e `1` e `2` si dividono il resto secondo `σ(lg')`.

**I dati del test**: le dieci leghe con almeno due stagioni fra i batch del `b61` e del `b62`, League
One, League Two e Süper Lig 2023/24–2025/26, Bundesliga austriaca, Superligaen e Liga MX 2023/24–2025/26,
Eliteserien, Allsvenskan e MLS 2023–2025, J. League 2024–2025; la prima stagione di ognuna è rodaggio.
Argentina e Brasile, una stagione sola, restano fuori. Di queste leghe si sono guardati i mercati gol
(`b62`, `b63`) e, solo descrittivi, quante volte vincono il pick, lo sfavorito e il pareggio; il rating
mai.

**Il metro.** La logloss 1 contro 2 sulle partite senza pari, col rating e coi coefficienti scritti qui,
contro il motore (`σ(lgTarget)`), appaiata partita per partita. **Passa** se sull'insieme migliora con
`z ≤ −2`, migliora in almeno 7 leghe su 10, e le prese del pick (1X2 intero) non calano oltre il rumore
(differenza appaiata non sotto −2 errori standard).

**Se passa.** Il rating entra nel motore: gli xG di `/stats` di ogni partita di lega del database (una
chiamata per partita la prima volta, circa 1.100 per una lega da 20 squadre, poi tenuti nel browser: una
partita finita non cambia), il margine previsto e `lg'` al posto di `lgTarget` nel ramo completo, una
manopola che torna a prima, il CSV che esporta il margine. Si rifanno sulle probabilità nuove le soglie
del pick (`PICK_RESA`) e le rese dell'1X2 nel tabellone. Se non passa, resta tutto com'è e questa
sezione dice perché.

**Descrittivi**, detti comunque: prese per lega; la selezione al 10 / 20 / 30 / 50% del calendario;
logloss 1X2; quante volte vince lo sfavorito quando ha il 25, 30, 35% o più, col motore e col rating
(vedi *L'avviso di sorpresa*).

**Esito: non passa.** `python3 strumenti/rating-xg.py --prova batch/nuove batch/livello`, 6.509 partite
(4.879 senza pari) delle dieci leghe, rodaggio escluso.

| lega | senza pari | logloss 1 contro 2 | prese |
|---|---|---|---|
| Eliteserien | 371 | −9.82‰ | 53.1 → 54.3% |
| League Two | 810 | −6.44‰ | 46.8 → 47.3% |
| Süper Lig | 475 | −5.58‰ | 53.1 → 53.9% |
| Liga MX | 373 | −5.45‰ | 52.9 → 52.3% |
| MLS | 797 | −2.84‰ | 48.1 → 47.5% |
| Bundesliga austriaca | 289 | +1.10‰ | 47.9 → 48.2% |
| League One | 829 | +1.51‰ | 49.3 → 50.2% |
| Superligaen | 283 | +1.83‰ | 51.0 → 50.5% |
| Allsvenskan | 371 | +1.83‰ | 50.8 → 49.6% |
| J. League | 281 | +11.72‰ | 49.2 → 46.6% |
| **insieme** | 4.879 | **−2.00‰ (`z = −1.19`)** | 49.73 → 49.73% (±0.65) |

Meglio in 5 leghe su 10 contro le 7 richieste, `z` lontano da −2, prese ferme: **resta tutto com'è.**
L'effetto c'è ma è un terzo di quello dell'esplorazione, e cambia molto da lega a lega. Solo
descrittivo, trovato dopo: stimati sulle dieci leghe i coefficienti sarebbero 0.57 sul motore e 0.67 sul
margine (nell'esplorazione 0.31 e 1.04), e per lega il peso del margine va da −0.09 (J. League, che ha
una sola stagione di rodaggio) a 1.66 (Eliteserien); rifatti fuori lega fra le dieci darebbero −2.13‰
(`z = −1.92`). Logloss 1X2 −1.45‰ (`z = −1.15`); il 10 / 20 / 30 / 50% più sicuro del calendario 65.6 /
62.6 / 60.2 / 56.2% col motore, 67.4 / 62.2 / 60.6 / 57.1% col rating. Lo sfavorito col 30% o più
(32% delle partite) vince il 31.9% col motore (previsto 32.9), il 32.1% col rating (33.1): le sorprese
il motore le conta già giuste.

## L'avviso di sorpresa

Chiesto dall'utente insieme a «indovinare più partite»: «avere più alert su possibili upset». Non è un
cambiamento delle probabilità: è una frequenza misurata, detta dove si decide.

**La misura.** `python3 strumenti/sorpresa.py batch48 batch4 batch/2627 batch/nuove batch/livello`, sulle
23.278 partite in copia conforme dei batch (24 leghe, 2023–2026, l'1X2 del motore è lo stesso dal
`b48`). Lo sfavorito è il meno probabile fra `1` e `2`; il disaccordo è il segno di `lgModel` diverso da
quello di `lgElo` nel ramo completo (17.4% delle partite).

| sfavorito | partite | vince lo sfavorito (previsto) | pareggio | vince il favorito | col disaccordo: partite, sfavorito, favorito | con l'accordo |
|---|---|---|---|---|---|---|
| sotto il 15% | 3.263 | 10.1% (10.7) | 17.2% | 72.8% | 3 | 3.260, 10.1%, 72.7% |
| 15–20% | 3.373 | 18.8% (17.6) | 23.7% | 57.5% | 30 | 3.343, 18.8%, 57.5% |
| 20–25% | 4.607 | 22.7% (22.6) | 26.7% | 50.6% | 174, 23.6%, 44.3% | 4.433, 22.7%, 50.8% |
| 25–30% | 5.297 | 27.4% (27.5) | 28.2% | 44.4% | **713, 33.0%, 40.3%** | 4.584, 26.5%, 45.0% |
| 30–35% | 5.541 | 32.3% (32.4) | 27.5% | 40.2% | **2.170, 34.3%, 37.6%** | 3.371, 31.1%, 41.8% |
| 35% o più | 1.197 | 37.6% (35.8) | 27.8% | 34.6% | **960, 38.9%, 33.6%** | 237, 32.5%, 38.4% |

Per fascia le probabilità sono calibrate: il motore le sorprese le conta già giuste. A pari
probabilità, col disaccordo lo sfavorito vince **+2.39 punti** più del previsto (±1.49, 4.050
partite), con l'accordo −0.29 (±0.59): +2.33 (±2.13) nelle dodici leghe dove il disaccordo era stato
guardato (`b42`) e +2.44 (±2.10) nelle altre dodici. È il peso del modello che l'1X2 non gli dà (vedi
*Peso e scala dell'Elo insieme*): come correzione delle probabilità non ha passato i test, come
frequenza misurata regge.

**Nello Scanner (`b64`).** `SORPRESA_TAB` porta la tabella; `rischioSorpresa` sceglie la fascia dello
sfavorito e la cella col disaccordo o con l'accordo (se ha almeno 150 partite, altrimenti la fascia
intera; senza `lgModel` o `lgElo` la fascia intera). Il livello lo decide la frequenza della cella:
sfavorito al 33% o più **ALTO**, dal 25% **medio**, sotto **basso**. ALTO è quindi disaccordo con lo
sfavorito al 25% o più (circa una partita su sei), oppure lo sfavorito al 35% o più quando manca l'Elo.
Dal `b77` la tabella è rifatta sulle probabilità del maestro, e ALTO vuol dire **due cose insieme**:
- lo sfavorito al 35% o più, cioè una partita quasi alla pari;
- modello ed Elo che indicano favoriti diversi.

Lì lo sfavorito vince il 36.0% (652 partite, circa una su 35). Le altre celle restano sotto il 33%: col disaccordo
fra il 30 e il 35% il 32.2%, con l'accordo dal 35% il 31.0%. Senza `lgModel` o `lgElo` basta lo sfavorito al 35%
(34.4%). Con le quote dell'1X2 ALTO non esce mai.

**Col maestro l'avviso ripete la probabilità** (22 ottobre 2026, solo descrittivo). L'utente, letto il 2026/27: «secondo
me sbagliamo qualcosa». Sulle 23.278 partite delle 24 leghe, col maestro fuori lega sulle leghe dell'allenamento:
- *il disaccordo non dice più niente*: lo sfavorito vince 0.54 punti meno del previsto col disaccordo (±1.46) e 0.87 meno
  con l'accordo (±0.59). Col motore di prima erano +2.39 e −0.29: il maestro il disaccordo l'ha già messo nelle
  probabilità;
- *ALTO è una partita alla pari*: nella cella lo sfavorito è previsto al 35.7% e vince il 36.0%, il favorito è previsto al
  37.0% e vince il 35.0%. Fra le due squadre ci sono in media 1.3 punti;
- *la cella ALTO esiste per caso*: sopra il 35% il disaccordo vince il 36.0% (652 partite), l'accordo il 31.0% (326), +5.1
  ±6.4 (`z = +1.59`). La differenza viene dall'accordo, che sta sotto il previsto (−4.69 ±5.12), non dal disaccordo
  (+0.33 ±3.76).

ALTO dice quindi «lo sfavorito ha il 35% o più», cosa che il pick a schermo dice già. Il nome promette altro: che un
favorito vero rischi più di quanto dice la sua probabilità. Nessuna misura l'ha trovato (forma, riposo, fortuna sotto-xG,
rating sugli xG, mesi e fasi della stagione: vedi *Cosa è già stato provato*). Cosa farne lo decide l'utente: vedi *Da
fare*.

Trovato insieme, al contrario: col maestro i favoriti netti vincono più del previsto. Con lo sfavorito sotto il 15% (2.772
partite) lo sfavorito è previsto all'11.0% e vince il 9.0% (±1.1); il favorito è previsto al 71.3% e vince il 75.0%. È lo
stesso visto sulle 33 leghe del test del maestro (pick sopra il 65%: 71.0 previsto, 76.0 uscito). Il maestro coi bersagli
di Shin, che lo raddrizzava, non ha passato il test (vedi *Il maestro coi bersagli di Shin: la regola*).

Il riquadro dice lo sfavorito, la sua probabilità, se modello ed Elo sono d'accordo, e le tre frequenze
della cella; il mega-prompt lo mette per primo fra i rischi calcolati. Non passa per il CSV: livello e
cella si rifanno dalle righe `1`, `X`, `2` e dai due log-odds del ramo completo, come fa lo strumento.
Si rifà la tabella quando cambia l'1X2 del motore.

**Contro le quote e nel tabellone** (solo descrittivo, dopo il `b67`). `python3 strumenti/sorpresa-quote.py
batch48 batch4 --tutte batch/2627 batch/nuove batch/livello`, con `SORPRESA_TAB` letta da `scanner.html`.

- *Contro le quote* (11.902 partite delle dodici leghe, chiusura). Le partite ALTO sono il 14.8%: lo
  sfavorito del motore vince il 34.9%, contro il 32.9% del motore (+2.0 ±2.3) e il 33.6% del mercato
  ricalibrato (+1.3 ±2.3, dentro il rumore). Nel 41% delle ALTO il mercato ha già come favorita la
  squadra che il motore dà sfavorita. Dato il mercato, il segno del disaccordo non aggiunge niente
  all'1X2 (+0.01‰, `z = +0.12`, 6 leghe su 12). Giocare lo sfavorito delle ALTO alla quota di chiusura:
  −4.7% ±6.4 (medio −7.4%, basso −18.6%: il margine pesa di più sulle quote alte). Il pick del motore
  nelle ALTO esce meno della sua probabilità: sotto il 45% il 35.5% contro il 39.0% (1.616 partite),
  fra il 45 e il 50% il 37.0% contro il 46.7% (135); le ALTO sono lo 0.2% delle partite col pick sopra
  il 50%, quindi la selezione già non le gioca.
- *Il tabellone del motore* (23.278 partite di 24 leghe, i mercati gol rifatti col livello dei gol del
  `b63`, matrice entro 0.072 punti). La prima proposta rende +6.9 ±1.5 nelle ALTO, +7.6 nelle medio,
  +18.0 nelle basso: le ALTO e le medio sono partite equilibrate, con scarti piccoli. L'effetto proprio
  dell'avviso è sulle proposte 1X2 **dalla parte del favorito** (il favorito secco e la sua doppia
  chance): nelle ALTO rendono 3.5 punti meno di quanto promette lo scarto (±1.6, 3.467 proposte, 21
  leghe su 24), nelle medio −0.4, nelle basso +0.5. Quelle dalla parte dello sfavorito e la `X` rendono
  quanto promettono (+0.7 ±2.2). Un 1X2 GIOCABILE nelle ALTO rende +9.4 ±2.2 (scarto medio 13.1),
  contro il +15.5 dell'etichetta. Toglierle non conviene: rendono meno del promesso ma più delle
  alternative, e senza di loro la prima proposta scende di 1.5 punti (±1.2, meglio in 7 leghe su 24).
  La doppia chance dello sfavorito nelle ALTO esce il 62.9% (prevista 60.6%); giocata sempre +0.5 ±1.6,
  proposta dal tabellone (28%) +7.8 ±2.9 con scarto medio 7.5. Lo sfavorito secco proposto (12%) +12.0
  ±4.5 con scarto 7.1, su 480 proposte: troppo poche per dirlo.
- *Il tabellone con le quote* (dodici leghe): nelle ALTO la prima proposta passa da +7.4 ±2.3 (motore)
  a +11.4 ±2.2, e le proposte dalla parte del favorito rendono quanto promettono (−0.1 ±2.6 contro −3.2
  ±2.3 del motore). Il mercato il disaccordo lo conosce già: con le quote non c'è niente da correggere.

È lo stesso segnale della tabella (+2.4 punti allo sfavorito) visto dal tabellone, misurato sulle stesse
partite: non è una conferma indipendente. Vedi *Da fare*, l'etichetta delle proposte sul favorito.

**Sul 2026/27** (22 ottobre 2026, solo descrittivo). Chiesto dall'utente: quando esce ALTO, e come va nelle prime
giornate. Batch automatico del `b85` sul 2026/27 giocato dei cinque campionati (`batch/2627b85`), 335 partite in
copia conforme; le undici partite in cui una neopromossa gioca la sua prima partita il motore le salta, come lo Scanner.
`python3 strumenti/sorpresa-giornate.py batch/2627b85` lo rifà in un secondo.

| | partite | ALTO | vince lo sfavorito: ALTO / medio / basso | probabilità media dello sfavorito |
|---|---|---|---|---|
| giornate 1–5 | 228 | 5 | 2 su 5 / 27.5% / 19.4% | 35.5 / 30.7 / 17.9 |
| dalla 6ª | 107 | 5 | 2 su 5 / 27.8% / 10.4% | 35.7 / 30.3 / 18.1 |
| tutte | 335 | 10 | 4 su 10 / 27.6% (±6.8) / 16.6% (±6.0) | 35.6 / 30.6 / 18.0 |

- ALTO esce una partita su 34, come sulle 24 leghe, e nelle prime giornate non più spesso: una per giornata, sommando i
  cinque campionati. Le dieci partite ALTO finiscono con 4 sorprese, 2 pareggi e 4 vittorie del favorito: troppo poche
  per dire altro.
- Medio e basso stanno dentro l'errore della loro cella.
- Delle 19 partite con lo sfavorito al 35% o più, 9 hanno modello ed Elo d'accordo, e restano medio.
- ALTO per lega: Ligue 1 5 su 61, Premier 3 su 68, LaLiga e Bundesliga 1, Serie A 0 su 69.

**Il rischio sorpresa contro le quote, col maestro** (26 ottobre 2026, solo descrittivo). L'utente: «nelle partite con
sorpresa media o alta le quote hanno effettivamente una presa minore?». Sulle 2.102 partite di *Il motore contro il mercato*,
«Quando lo Scanner e le quote non sono d'accordo», col livello calcolato come lo Scanner (`python3 strumenti/disaccordo.py
batch/disaccordo batch/2627b89`, sezione 5):

| livello senza quote | partite | vince il favorito delle quote: quote / ricalibrate / esce | pareggio: quote / esce | vince lo sfavorito: quote / esce | il favorito alla chiusura |
|---|---|---|---|---|---|
| basso | 933 | 57.6 / 60.9 / **59.8** ±3.2 | 23.7 / 22.0 | 18.6 / **18.2** ±2.5 | −4.6% ±5.3 |
| medio | 1.091 | 43.4 / 44.0 / **43.4** ±3.0 | 27.8 / 28.4 | 28.8 / **28.2** ±2.7 | −8.4% ±6.4 |
| ALTO | 78 | 41.2 / 41.0 / **42.3** ±11.2 | 26.2 / 35.9 | 32.6 / **21.8** ±9.3 | −6.0% ±25.1 |

- *In assoluto sì*: il favorito delle quote vince il 60% nelle partite basso e il 43% nelle medio e ALTO. Ma sono partite
  equilibrate, e le quote lo sanno già: il favorito ha il 43% invece del 58%.
- *Rispetto a quello che dicono le quote no*: nelle medio il favorito vince esattamente quanto dicono (43.4 e 43.4%), nelle ALTO
  un punto in più. Dato il mercato ricalibrato, il livello sposta il favorito di +0.22 ±0.12 (medio, `z = +1.76`) e +0.34 ±0.26
  (ALTO), nel verso opposto a una sorpresa.
- *Nelle ALTO lo sfavorito delle quote vince meno* (21.8% contro 32.6%) perché escono più pareggi (35.9%): 78 partite, dentro
  il rumore; dato il mercato `z = −2.40`, trovato guardando.
- *Lo sfavorito dello Scanner è spesso il favorito delle quote*: nel 17.4% delle medio e nel 43.6% delle ALTO.
- *Col livello calcolato con le quote* (`QUOTE_COMB` e `SORPRESA_QUOTE_TAB`, mai ALTO): basso 1.118, favorito 57.1 / 60.2 /
  **60.5**%; medio 984, favorito 41.1 / 41.3 / **39.4**% ±3.1, sfavorito 30.7 / **30.4**%.
- Leghe nuove e cinque campionati 2026/27 vanno nello stesso verso (medio: favorito 43.2 / 42.9% e 44.4 / 46.0%).

Il rischio sorpresa dice quanto è aperta una partita, e le quote lo dicono già. Non segnala partite in cui il favorito delle
quote rende meno di quanto promette.

**Con le quote (`b70`).** Fino al `b69` il riquadro restava quello del motore anche con le quote: lo scriveva
il motore in `avviaScanner`, e `aggiornaQuote` rifaceva pick, tabellone e prompt ma non lui. Sulle 11.902
partite con le quote di chiusura, nelle partite ALTO (14.8%) lo sfavorito del riquadro è il favorito con le
quote nel 43.7% dei casi, e il pick con le quote è proprio lui nel 42.7%: il riquadro dava come sfavorita la
squadra che «In breve», subito sopra, dava come pick (nelle medio 16.4%, nelle basso 1.8%). Se n'è accorto
l'utente.

La tabella con le quote (`SORPRESA_QUOTE_TAB`), per fascia dello sfavorito con le quote (`QUOTE_COMB`,
quote di chiusura):

| sfavorito con le quote | partite | vince lo sfavorito (previsto) | pareggio | vince il favorito | col disaccordo modello/Elo: partite, sfavorito, favorito | con l'accordo |
|---|---|---|---|---|---|---|
| sotto il 15% | 2.880 | 9.9% (9.6) | 17.5% | 72.5% | 14 | 2.866, 9.9%, 72.6% |
| 15–20% | 1.933 | 18.0% (17.6) | 26.2% | 55.8% | 74 | 1.859, 17.9%, 56.1% |
| 20–25% | 2.186 | 22.8% (22.5) | 26.9% | 50.3% | 264, 25.0%, 48.9% | 1.922, 22.5%, 50.5% |
| 25–30% | 2.480 | 26.2% (27.5) | 30.5% | 43.3% | 681, 26.3%, 42.1% | 1.799, 26.2%, 43.7% |
| 30% o più | 2.423 | 31.2% (32.5) | 28.8% | 40.0% | 853, 30.7%, 40.1% | 1.570, 31.5%, 40.0% |

La fascia sopra il 35% con le quote ha solo 216 partite, ed è unita a quella del 30%. Con la combinazione
stimata fuori lega la tabella è la stessa entro 0.3 punti, con le quote di prima della partita (11.222
partite) entro 1.9. Il disaccordo fra modello ed Elo, con le quote, non aggiunge quasi niente (senza quote
+2.4 punti allo sfavorito). Nel `b70` era fuori dalla tabella e dal riquadro; l'utente lo voleva («l'interazione
fra Elo e probabilità mi piaceva»), e dal `b71` c'è, con le celle contate sulle partite con le quote come
senza (una cella sotto le 150 partite cede alla fascia intera). Con le soglie di sempre (ALTO se lo sfavorito vince almeno una volta su tre, medio dal 25%) il
rischio con le quote è medio dal 25% (41% delle partite) e basso sotto: **ALTO non esce mai**. È quello
che le misure del `b67` dicevano: le sorprese segnalate dal disaccordo il mercato le conosce già.

Nello Scanner: `rischioSorpresa(p1, pX, p2, E, T)` prende la tabella come argomento (senza, quella del
motore); `aggiornaQuote` la chiama sulle probabilità con le quote con `SORPRESA_QUOTE_TAB` e (dal `b71`) lo
stesso `window.__ELO_DEBUG_OVER` del motore, e riscrive `#sorpresa-box` con `htmlSorpresa`, che con le
quote dice «Con le quote lo sfavorito è …», se il favorito cambia «Senza le quote il motore dava favorito
…», e poi come senza quote se modello ed Elo sono d'accordo e le frequenze del loro gruppo. Il rischio con le quote va anche nella
giornata (pastiglia, ordinamento per sorpresa, conteggio delle ALTO: `x.quote.sorpresa`) e nel mega-prompt
(`@@SORPRESA@@`, scritto da `testoSorpresa`). `window.__ESITO.sorpresa` resta quello del motore. Senza le
quote dell'1X2 (anche con le sole quote dell'Over) niente cambia. `python3 strumenti/sorpresa-quote.py
batch48 batch4` rifà la tabella (sezione 5) e la confronta con quella dello Scanner.

## Il Dixon-Coles contro i risultati reali

Chiesto dall'utente: «la correlazione fra i nostri CSV e i risultati del nostro Dixon-Coles», e prima
Markov e Dixon-Coles messi in relazione con l'Elo. Solo misura, dopo il `b67`: le 23.278 partite in copia
conforme di 24 leghe (batch `b48`–`b62`, 2023–2026), coi lambda di ruolo moltiplicati per il fattore del
`b63` come li usa il motore di oggi. Le correlazioni sono dentro la lega-stagione, le AUC dentro la lega.
`python3 strumenti/dc-residui.py` e `python3 strumenti/markov-dc.py` (senza argomenti leggono le cinque
cartelle dei batch) rifanno tutto in mezzo minuto. Prova di coincidenza: l'Over 2.5 dalla matrice entro
0.072 punti dal CSV, Dixon-Coles e Markov rifatti dai lambda completi entro 0.07 e 0.08.

**La pagella.**

- *Il livello* è giusto: lambda totale 2.789 contro 2.787 gol a partita (casa 1.539 contro 1.543,
  trasferta 1.250 contro 1.244).
- *I gol di una squadra*: correlazione col lambda 0.304 in casa e 0.272 in trasferta. Anche conoscendo il
  lambda esatto, con gol di Poisson non si andrebbe oltre `sqrt(var(λ) / (var(λ) + media))`, cioè 0.302 in
  casa: il motore ci sta già. Il resto è il caso.
- *Il totale*: 0.109 contro un tetto di 0.152, e i gol veri crescono solo di 0.71 per ogni gol in più di
  lambda totale: il totale è troppo largo. È il muro dell'ordinamento dei mercati gol (vedi *I mercati gol:
  due muri*). La differenza reti, coi lambda completi dopo l'Elo: 0.389.
- *I mercati della matrice di ruolo* (previsto, reale, AUC): Over 1.5 76.3 / 76.5%, 0.558; Over 2.5 52.4 /
  53.4%, 0.554; Over 3.5 30.6 / 30.6%, 0.557; Goal 53.1 / 54.4%, 0.531. Calibrati, ordinano poco. Il Goal
  sbaglia nella fascia bassa: dove dice meno del 40% (in media 36.8) esce il 46.9%.
- *Il risultato esatto*: il più probabile esce il 12.5% (previsto 12.2%), ed è 1-1 nel 65% delle partite
  (1-0 15%, 2-0 8%, 0-1 5%). Previsto → reale: 0-0 6.7 → 6.7, 1-0 9.3 → 9.6, 0-1 7.6 → 7.2, 1-1 11.3 →
  11.7, 2-1 8.3 → 8.8, 1-2 6.9 → 7.4, 2-0 7.5 → 6.8, 0-2 5.1 → 4.7, 2-2 5.0 → 5.7; pareggi 24.2 contro
  25.5% (vedi *Da fare*, i pareggi con gol).

**Dove sbaglia.** I residui dei gol contro le statistiche previste prima della partita, che il CSV già
esporta (righe `Previsto` delle sezioni CASA e TRASFERTA), correlazione dentro la lega-stagione, e fra
parentesi le due metà (2023/24–2024/25 e dal 2025/26):

- *Il totale dei gol* (gol veri meno lambda di ruolo): dove si prevedono più tiri in porta la partita segna
  meno di quanto dice il lambda, r −0.046 (`z = −7.0`; −0.036 / −0.062), e così con xGOT (−0.044), xG
  (−0.038), NPxG (−0.035). È il totale troppo largo visto da un'altra parte.
- *La differenza reti* (coi lambda dell'1X2): la squadra con più tocchi previsti nell'area avversaria vince
  più di quanto dicono i lambda, r +0.059 (`z = +9.0`; +0.065 / +0.049), e lo stesso, più debole, con
  corner (+0.043), possesso (+0.042), NPxG (+0.037), xG (+0.036) e tiri in porta (+0.033), tutti nello
  stesso verso nelle due metà. Una spiegazione possibile, trovata dopo e quindi non una prova: l'1X2 è
  fatto per tre quarti dall'Elo, che impara solo dai gol, e il dominio del campo che il motore prevede ci
  arriva diviso per quattro.

**Quanto varrebbero, fuori lega** (stimato su 23 leghe, misurato sulla 24ª; logloss):

| correzione | differenza | `z` | leghe meglio |
|---|---|---|---|
| il totale dei lambda di ruolo ristretto (`c` 0.7) verso la media della lega-stagione, Over 2.5 + Goal | −0.97‰ | −2.43 | 18 su 24 |
| i tocchi in area (casa meno trasferta) sopra l'1X2 del Dixon-Coles di oggi ricalibrato, 1 contro 2 | −3.70‰ | −5.62 | 21 su 24 |
| i corner, idem | −1.45‰ | −3.45 | 21 su 24 |
| il possesso, idem | −1.08‰ | −2.95 | 18 su 24 |
| A: Elo e modello con pesi liberi, contro il motore (`σ(lgTarget)`), 1 contro 2 | −2.91‰ | −4.86 | 19 su 24 |
| B: A più i tocchi in area, contro il motore | −4.90‰ | −6.37 | 22 su 24 |
| B contro A: quello che aggiungono i tocchi | −1.98‰ | −4.10 | 20 su 24 |

Con B il pick del 1X2 intero (pareggio del motore, il resto diviso da B) prende il 50.46% contro il 49.96%
del motore (+0.50, errore 0.15). Il restringimento del totale ha come centro la media della lega-stagione
presa col senno di poi, e vale un millesimo: per vederlo su partite nuove ne servirebbero circa 30.000. Non
si registra.

**Le cautele.** Le 24 leghe sono tutte già guardate, e i candidati erano una trentina (tredici statistiche
in due forme, l'Elo, il restringimento). La correzione residuale del `b3` (GCA, conduzioni in area,
passaggi progressivi) sembrava valere ed ha cambiato segno da un mese all'altro: qui il verso regge nelle
due metà, ma è lo stesso tipo di idea. E A, i pesi liberi, ha già fallito due test registrati in un'altra
forma (vedi *Peso e scala dell'Elo insieme*). Per questo serve il test sulle partite nuove.

### La regola dei tocchi in area

Scritta il 2 ottobre 2026, prima di qualunque partita del test.

**Il candidato B.** Il log-odds 1 contro 2 del ramo completo diventa

`lg' = 0.08218 + 0.43716·lgElo + 0.49462·lgModel + 0.21680·(Δtocchi − 5.0773) / 7.6366`

con `lgElo` e `lgModel` del motore (le righe `Elo: log-odds Elo` e `Elo: log-odds modello` `[completo →
1X2]` del CSV) e `Δtocchi` i tocchi nell'area avversaria previsti da `predictStat` (`tch_box`, che il motore
prende da `/advanced` o, se manca, da `/stats`) per la casa meno quelli per la trasferta: le righe `Tocchi
Area`, colonna Previsto. Dove mancano, il termine dei tocchi vale 0 (li ha il 99.9% delle partite). I coefficienti sono stimati su
tutte le 23.278 partite. Il pareggio resta quello del motore; `1` e `2` si dividono il resto secondo
`σ(lg')`. Per il controllo, A: `lg' = 0.01024 + 0.47035·lgElo + 0.65971·lgModel`. I valori sono in
`REGOLA`, in testa a `strumenti/dc-residui.py`.

**I dati del test.** Le partite in copia conforme giocate dal 3 ottobre 2026 in poi nelle 24 leghe dei
batch, col motore in uso (se nel frattempo l'1X2 del motore cambia, la regola si riscrive prima di
guardare). Si guarda **una volta sola**, al primo batch in cui le partite senza pari sono almeno 4.000
(circa 5.400 partite: verso marzo 2027); se la stagione europea finisce prima, alla fine, con quelle che ci
sono. `python3 strumenti/dc-residui.py --prova <cartelle>` (il `--dal` di default è il 3 ottobre 2026). Dal `b77` l'1X2
del motore è cambiato: vedi *Da fare*, la regola va riscritta prima di guardare.

**Il metro.** La logloss 1 contro 2 sulle partite senza pari, B contro il motore (`σ(lgTarget)`), appaiata
partita per partita. **Passa** se sull'insieme migliora con `z ≤ −2`, se B fa meglio di A (i tocchi
aggiungono qualcosa, non è solo il peso del modello), se migliora in più di metà delle leghe con almeno 50
partite senza pari, e se le prese del 1X2 intero non calano oltre il rumore (differenza appaiata non sotto
−2 errori standard). Su 4.000 partite senza pari, con l'effetto dell'esplorazione ci si aspetta `z` intorno
a −3, con metà dell'effetto intorno a −1.5.

**Se passa.** Una manopola nel ramo completo (spenta, torna a oggi) che mette `lg'` al posto di
`lgTarget` come bersaglio dell'inclinazione, coi tocchi presi da `predictStat`; il CSV esporta `Δtocchi` e
`lg'`; si rifanno `PICK_RESA`, le rese dell'1X2 nel tabellone e `SORPRESA_TAB` (il disaccordo fra modello
ed Elo cambia significato quando cambiano i pesi). Se non passa, resta tutto com'è e questa sezione dice
perché.

### Markov, Dixon-Coles ed Elo

Chiesto dall'utente: «Markov chain e Dixon-Coles, mettendoli in relazione con l'Elo rispetto ai risultati
reali». Sulle stesse 23.278 partite (`strumenti/markov-dc.py`); «senza Elo» sono i lambda completi divisi
come dice il log-odds del modello, prima dell'inclinazione, con lo stesso totale:

| | logloss 1X2 | prese | AUC 1 contro 2 | pendenza 1 contro 2 | pareggio previsto (reale 25.5%) | AUC del pareggio |
|---|---|---|---|---|---|---|
| Dixon-Coles senza Elo | 1.0142 | 49.75% | 0.715 | 1.163 | 25.7% | 0.547 |
| Markov senza Elo | 1.0143 | 49.75% | 0.715 | 1.130 | 27.3% | 0.551 |
| Dixon-Coles con Elo | 1.0098 | 49.96% | 0.720 | 0.991 | 25.2% | 0.550 |
| Markov con Elo | 1.0098 | 49.99% | 0.720 | 0.963 | 26.7% | 0.553 |
| finale (0.70 DC + 0.30 Markov) | 1.0096 | 49.96% | 0.720 | 0.983 | 25.6% | 0.551 |
| Elo da solo | | | 0.713 | 0.871 | | |

- **Sull'1 contro 2 sono lo stesso modello**: i due log(p1/p2) correlano 0.9998. Differiscono sul
  pareggio: il Markov lo dà 1.5 punti più alto del Dixon-Coles (le due `pX` correlano 0.944) e sopra il
  vero in ogni fascia (22–26%: 24.4 → 22.4; oltre il 30%: 31.1 → 29.3); il Dixon-Coles è calibrato tranne
  fra il 22 e il 26% (24.3 → 25.6).
- **Il modello e l'Elo sbagliano in versi opposti**: il modello è timido (pendenza 1.16), l'Elo troppo
  sicuro (0.87 sulle 24 leghe; nel `b41`, sulle cinque leghe e col motore di allora, stava fra 0.96 e
  1.12), il prodotto quasi calibrato (0.99). Correlano 0.831: per questo la combinazione vale più di
  ciascuno. Da soli, ricalibrati, fanno peggio del motore (fuori lega Elo +4.57‰, Dixon-Coles +3.97‰,
  Markov +3.84‰); con pesi liberi meglio (A, qui sopra), e il Markov non aggiunge niente al Dixon-Coles
  (Elo + DC −2.91‰, Elo + Markov −2.97‰, tutti e tre −2.94‰).
- **Il peso del Markov nell'ensemble è piatto**: logloss 1.00981 a 0, 1.00957 a 0.30, 1.00952 a 0.50,
  1.00977 a 1; fuori lega si sceglie 0.5 in 18 leghe su 24, ma contro lo 0.30 in uso fa +0.05‰ (`z =
  +0.73`). `ENS_W` resta.

## La card del primo gol

Chiesto dall'utente: «controlliamo la stats primo goal e probabilità over 0.5 primo tempo». Misura del
10 ottobre 2026; dal `b75` la card usa una quota fissa, dopo un test registrato (vedi *La card del primo
gol: la regola*).

**Cosa diceva la card, fino al `b74`.** «Primo gol», nella scheda Numeri, dà due numeri: il gol prima del 30' (`surv-30`)
e l'Over 0.5 del primo tempo (`surv-45`). Tutti e due sono `1 − exp(−λ·quota)`:
- λ è la somma dei lambda di ruolo, col livello dei gol del `b63`;
- la quota è la parte dei gol caduti nei primi 30 o 45 minuti. Si conta sui minuti dei gol delle ultime
  30 partite di lega delle due squadre, fatti e subiti, in sei fasce da 15'. Sotto i 31 gol è uniforme.

Il primo numero va anche nel mega-prompt.

**La misura.** `strumenti/primo-gol.py` rifà i due numeri dall'archivio in fondo ai CSV e dai gol di
`/matches/{id}/events`. Le partite sono 9.445, una chiamata ciascuna, tenute in `batch/eventi/`, fuori da
git. Lo strumento confronta i due numeri col minuto vero del primo gol.

La prova di coincidenza è sulla PitchAPI vera: Juventus – Lazio dell'8 febbraio 2026 dà 47.7% e 66.3%
sia nello Scanner sia nello strumento.

I bersagli sono le partite in copia conforme dal 2025/26 delle dodici leghe (`batch48`, `batch4`,
`batch/2627`): 4.496. Ne restano fuori 32, dove i gol degli eventi non tornano col punteggio. La storia
delle due squadre ha in mediana 159 gol; 18 partite stanno sotto i 31 e usano la quota uniforme.

| | gol prima del 30' | Over 0.5 nel primo tempo |
|---|---|---|
| previsto / reale | 52.7 / 53.5% | 71.3 / 72.0% |
| AUC dentro la lega | 0.515 (da 0.462 a 0.562) | 0.512 (da 0.463 a 0.570) |
| Brier, e quello di una costante | 0.2496 / 0.2488 | 0.2017 / 0.2016 |
| quota delle due squadre contro una quota fissa (0.268 e 0.446) | +3.16‰ (`z` +2.17), meglio in 3 leghe su 12 | +2.62‰ (`z` +2.56), 3 su 12 |
| contro la quota della lega nei 365 giorni prima | +3.31‰ (`z` +2.53), 3 su 12 | +2.45‰ (`z` +2.63), 4 su 12 |
| contro la quota uniforme | −8.63‰ (`z` −2.95), 8 su 12 | −0.77‰ (`z` −0.44), 8 su 12 |
| contro la frequenza della lega nei 365 giorni prima, uguale per tutte le partite | +1.29‰ (`z` +0.71) | +1.06‰ (`z` +0.64) |
| ricalibrata fuori lega, contro la stessa frequenza | −1.31‰ (`z` −1.04), pendenza sul logit 0.36–0.46 | +0.29‰ (`z` +0.22), 0.40–0.67 |

- *In media è giusta, ma non distingue le partite.* L'AUC è 0.51, e la card vale quanto dire a ogni
  partita la frequenza della sua lega.
- *È troppo aperta.* Per il 30', per fascia (previsto, poi uscito): 37.3 → 48.7 (113 partite), 46.4 →
  49.5, 54.7 → 55.2, 62.7 → 57.4. Ricalibrata, la pendenza sul logit è circa 0.4.
- *La quota delle due squadre è rumore.* Fa peggio di quella della lega e di una quota fissa, in 8–9 leghe
  su 12. 159 gol in sei fasce sono pochi, e il minuto in cui una squadra segna non è una sua proprietà.
- *La regola di Poisson regge.* Dato il totale dei gol, il primo tempo senza gol esce come dice la
  binomiale con quota 0.446: con 1 gol 55.8 contro 55.4%, 2 gol 32.9 contro 30.7, 3 gol 15.5 contro
  17.0, 4 gol 8.6 contro 9.4, 5 gol 2.4 contro 5.2.
- *Il primo gol, nel reale.* Arriva in mediana al 25'. Nelle partite con gol arriva prima del 30' nel
  57.0% e nel primo tempo nel 76.7%; il 6.1% delle partite finisce senza gol.
- *Il 7 ottobre* la stessa misura dell'Over 0.5 era già stata fatta, su Serie A 2025/26 e coi punteggi a
  fine primo tempo di football-data per le dodici leghe, e diceva lo stesso: calibrato, AUC 0.54–0.56, la
  forma delle squadre non aggiunge niente. Non era stata scritta qui.
- *Visto strada facendo.* Mentre lo scarico girava, la PitchAPI rispondeva 429, e lo Scanner sulla stessa
  partita diceva 50.9% e 69.4% invece di 47.7% e 66.3%. È la chiamata fallita che resta in memoria per
  tutta la sessione (vedi *Il Comparatore stampa come lo Scanner*, «Cosa resta fuori»).

Per un test queste 4.496 partite sono ormai guardate per questa domanda. Il candidato più semplice è la
quota fissa: due costanti al posto delle fasce delle due squadre, nessuna chiamata. Va registrato e
provato su leghe mai aperte per questa domanda, cioè i batch del `b61`, del `b62` e del `b73`, coi loro
gol da scaricare (`--scarica`).

### La card del primo gol: la regola

Scritta il 10 ottobre 2026, prima di scaricare i gol delle leghe del test. Chiesta dall'utente («registra
la quota fissa»).

**Perché.** Sulle 4.496 partite dell'esplorazione (le dodici leghe dal 2025/26), la quota fissa ha la
logloss più bassa di quella delle due squadre in 10 leghe su 12. La somma delle due logloss scende di
−5.78‰ (`z = −2.72`): −3.16‰ sul 30' (`z = −2.17`) e −2.62‰ sul primo tempo (`z = −2.56`). Sono i
numeri della tabella sopra, rifatti come li chiede il metro qui sotto.

**Il candidato, con tutto fissato.** Lo stesso λ di oggi (la somma dei lambda di ruolo, col livello dei
gol del `b63`), e al posto della quota delle due squadre due costanti:
- gol prima del 30': `1 − exp(−λ·0.268)`;
- Over 0.5 nel primo tempo: `1 − exp(−λ·0.446)`.

Sono le quote medie dei gol nei primi 30 e 45 minuti sull'esplorazione (`QUOTA_FISSA` in
`strumenti/primo-gol.py`). Nessuna chiamata, nessun parametro stimato sul test.

**I dati del test.** Le partite in copia conforme giocate dal 1° gennaio 2025 nei batch del `b61`
(`batch/nuove`), del `b62` (`batch/livello`) e del `b73` (`batch/lontane`, `batch/anno2026`,
`batch/europa2526`): 11.694 partite di 36 leghe. Restano fuori la Super League 1 greca 2025/26 e la
Saudi Pro League 2023/24, che non hanno una stagione alle spalle. Di queste leghe si sono guardati 1X2,
gol, sorpresa e tabellone, ma mai i minuti dei gol. Per la storia delle due squadre servono i gol di
circa 24.000 partite, una chiamata ciascuna (`--scarica`). Lo strumento non misura finché ne manca una.

**Il metro.** Per partita, la somma delle due logloss (gol prima del 30', Over 0.5 nel primo tempo):
quota fissa meno quella delle due squadre, appaiata. Le partite sono quelle che lo strumento tiene già:
- gol degli eventi uguali al punteggio;
- almeno 50 partite di lega nei 365 giorni prima.

**Passa** se:
- sull'insieme migliora con `z ≤ −2`;
- migliora in più di metà delle leghe con almeno 100 partite;
- nessuno dei due numeri peggiora sull'insieme.

Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −4; con metà dell'effetto, intorno a −2.

**Se passa.** Nello Scanner la card «Primo gol» usa la quota fissa, con una manopola che torna alla quota
delle due squadre. Cambiano solo i due numeri della card, quello del mega-prompt e il numero chiave di
Numeri; il CSV non li porta. Build nuova e banco. **Se non passa**, resta tutto com'è e questa sezione
dice perché.

**Descrittivi**, che non decidono: lo stesso confronto per lega; la quota della lega e la frequenza della
lega; calibrazione, AUC e Brier della card di oggi; la regola di Poisson; il minuto del primo gol.
`python3 strumenti/primo-gol.py --dal 2025-01-01 batch/nuove batch/livello batch/lontane batch/anno2026
batch/europa2526` rifà il test (prima con `--scarica`); senza cartelle del test, sulle tre
dell'esplorazione, rifà l'esplorazione.

**Esito: passa.** I gol delle 23.935 partite sono arrivati tutti; 287 chiamate respinte dalla PitchAPI
sono state rifatte. Delle 11.694 partite del test se ne misurano 11.633:
- 11 escono perché i gol degli eventi non tornano col punteggio;
- 50 perché hanno meno di 50 partite di lega nei 365 giorni prima.

| | quota fissa meno quella delle due squadre | `z` |
|---|---|---|
| **somma delle due logloss** (il test) | **−7.30‰** | **−4.93** |
| gol prima del 30' | −4.42‰ | −4.38 |
| Over 0.5 nel primo tempo | −2.88‰ | −4.07 |

Meglio in 29 leghe su 36, tutte con almeno 100 partite, e nessuno dei due numeri peggiora. L'effetto è
più grande che nell'esplorazione (−5.78‰).

Peggio in sette leghe:

| lega | differenza | quota della lega (30' / 45') |
|---|---|---|
| J. League | +12.2‰ | 0.263 / 0.420 |
| HNL croata | +11.8‰ | 0.300 / 0.482 |
| Superligaen | +9.3‰ | 0.297 / 0.477 |
| K League 1 | +7.5‰ | 0.215 / 0.396 |
| 1. Division danese | +6.8‰ | 0.294 / 0.458 |
| USL Championship | +2.8‰ | 0.281 / 0.439 |
| Série A brasiliana | +0.3‰ | 0.264 / 0.456 |

*Trovato dopo*: sono quasi tutte leghe la cui quota sta lontana da quella fissa (0.268 e 0.446). La quota
della lega però non fa meglio della fissa, vedi sotto.

**Descrittivi**, sulle partite del test.

*La card di oggi.*
- Previsto contro reale: 51.3 contro 51.4% al 30', 70.1 contro 69.7% nel primo tempo.
- AUC 0.511 e 0.521.
- È troppo aperta: ricalibrata, la pendenza sul logit è 0.48–0.55 e 0.56–0.64. Al 30', sotto il 40%
  (in media 37.2) esce il 45.9%, fra il 60 e il 70% (63.0) il 57.1%; nel primo tempo, sopra l'80%
  (81.6) esce il 73.6%.

*Con la quota fissa.*
- Previsto contro reale: 52.2 contro 51.4% al 30', 70.5 contro 69.7% nel primo tempo.
- È calibrata: pendenza sul logit 1.04–1.17 e 0.92–1.01. Al 30': 47.2 → 45.5, 54.0 → 53.8, 61.9 →
  61.0. Nel primo tempo: 66.7 → 65.4, 73.6 → 73.2.
- AUC 0.531 e 0.536: l'ordine lo dà solo λ.
- Contro la frequenza della lega, detta uguale per tutte, −1.86‰ (`z = −1.92`) e −2.32‰ (`z = −2.38`):
  ora la card aggiunge qualcosa, poco, alla frequenza della lega.

*Il resto.*
- La quota della lega nei 365 giorni prima vale quanto la fissa (−0.05‰ e −0.21‰ per la fissa, `z`
  −0.08 e −0.61). Non serve scaricare i minuti dei gol di tutta la lega.
- La regola di Poisson regge anche qui (1 / 2 / 3 / 4 / 5 gol, primo tempo senza gol contro la
  binomiale): 58.4 contro 55.6, 31.2 contro 31.0, 15.6 contro 17.2, 8.4 contro 9.6, 4.0 contro 5.3.
- Il primo gol arriva in mediana al 26'. Nelle partite con gol arriva prima del 30' nel 55.6% e nel
  primo tempo nel 75.4%. Il 7.5% delle partite finisce senza gol.

**Nel motore (`b75`).** `window.PRIMO_GOL_QUOTA = 'fissa'` (`'squadre'` torna a prima) e
`PRIMO_GOL_FISSA = [0.268, 0.446]`, con lo stesso λ di prima. Cambiano:
- i due numeri della card;
- il numero del mega-prompt;
- il numero chiave della card in Numeri.

La nota della card dice da dove vengono. I minuti dei gol delle due squadre restano nella card «Quando
segnano», che li mostra e basta. Il CSV non porta questi numeri. Il Comparatore segue da solo, e il
certificato conta la manopola nuova. Sulla PitchAPI vera, Juventus – Lazio dell'8 febbraio 2026 (241 chiamate): lo
Scanner dice 49.8% e 68.3% (col `b74` 47.7% e 66.3%), come lo strumento (`--partita m_4bVd52`). Nessun
errore, 0 px in ogni scheda.

## Le card di Numeri

Chiesto dall'utente: «controlliamo tutte le schede della tab Numeri per vedere quanto si avvicinano al reale,
tutte intendo tutte». Solo misura, 11 ottobre 2026: il motore non cambia, e cosa fare lo decide l'utente.

**Come si misura.** Le card di Numeri sono 14, e molti loro numeri non sono nel CSV. Per questo
`strumenti/batch-auto.js --scritture` fa il batch vero del Comparatore e registra due cose:
- ogni scrittura a schermo del motore nel primo giro di ogni partita, quello dello Scanner (`scritture.jsonl`);
- i valori che il motore estrae da ogni partita dello storico (`dettagli.jsonl`, chiave partita|squadra).

Il reale di una partita, per una squadra, è quello che il motore stesso estrae da quella partita quando entra
nello storico delle partite dopo: stesse fonti, stesse regole. Il campione è il 2025/26 dei cinque campionati
(`batch/numeri`):
- 1.743 partite in copia conforme;
- l'Elo rifatto dall'archivio identico in tutti e 5 i file;
- 14.591 chiamate;
- il reale avanzato per tutte e due le squadre in 1.695 partite (manca l'ultima partita di ogni squadra).

`python3 strumenti/numeri.py batch/numeri` rifà tutto in un minuto.

Per ogni numero si guarda:
- il livello, cioè previsto contro reale;
- quanto segue il reale partita per partita: correlazione e pendenza dentro la lega, AUC per le probabilità;
- se fa meglio di un numero uguale per tutte le partite della lega, cioè la media o la frequenza del campione,
  un riferimento un po' favorito.

Queste partite sono fra quelle su cui sono misurate le soglie del pick: per quelle è un controllo di coerenza,
non una prova.

**Il quadro**, card per card:

| card | regge | calibrato ma non distingue | non regge |
|---|---|---|---|
| Confidence e modelli | 1X2 di Dixon-Coles, Markov ed ensemble; le confidence | Goal e Over 2.5 (generale e ruolo) | KNN e Ordered Logit, il Goal e l'Over del KNN |
| Qualità del tiro | NPxG, xGOT e Big Chances medi | | xGOT meno NPxG, quota da palla inattiva, due frasi su tre |
| Non possesso | altezza difensiva | | lunghezza, recuperi e Choke Index fra le due squadre, la frase sulla riaggressione |
| Funnel offensivo | baricentro, ingressi nell'ultimo terzo, tocchi in area | | penetrazione; lo stile è quasi sempre «Equilibrato» |
| Punti attesi | i punti a partita, poco | | il giudizio over/underperformance; il capocannoniere segna meno di quanto dicono i suoi gol |
| Progressione storica | la media lunga | | le ultime 3 e 5 |
| Quando segnano | | | i minuti delle due squadre valgono quanto una distribuzione piatta |
| Primo gol | | sì, dal `b75` | |
| Risultati esatti, handicap, multigol | esatti, handicap, multigol per squadra | multigol totali | |
| Corner, tiri, cartellini | gialli, falli | tiri in porta | corner, rosso |
| Z-score ed efficienza | z-score, gol e xG medi | | efficienza (gol / xG) |
| KNN e moduli | | punti nelle partite simili | punti contro il modulo avversario |
| Markov | i cinque esiti | | |
| Elo e trend | la differenza Elo | | il trend |

**I numeri.**

*1. Confidence e modelli.*
- 1X2: logloss dell'ensemble 0.9958, −73‰ contro la frequenza della lega (`z = −7.8`), pick al 51.2%. Dixon-Coles e
  Markov, di ruolo e generali, fanno lo stesso (0.996–0.998). Il KNN fa 1.0341 (−35‰) e l'Ordered Logit 1.0248
  (−44‰): stanno nettamente sotto, e nel verdetto pesano zero.
- Generale contro ruolo: sull'1X2 uguali. Sul Goal il ruolo prevede 52.3% (reale 53.9%), il generale 48.5%;
  sull'Over 52.3 e 47.8% (reale 53.1%). Ma il Goal di ruolo ha AUC 0.522 e fa +5.8‰ contro la frequenza della
  lega, l'Over 0.534 e +0.6‰: in questo campione i mercati gol valgono quanto la frequenza della lega.
- Il KNN su doppie chance, Goal e Over: dice 1X al 75.7% (reale 69.4%), Goal al 44.6% (53.9%), Over al 44.3%
  (53.1%), con AUC 0.51–0.54. Fa 36–37‰ peggio della frequenza della lega (`z` +4.3 e +5.3).
- Le confidence: quelle dell'1X2 sono calibrate (1 42.0 contro 43.9%, X 25.3 contro 25.4%, 2 32.6 contro
  30.6%). Quelle dei mercati a due esiti stanno entro 2 punti, tranne il 12 (77.9 contro 74.6%). La confidence
  globale sta entro 4 punti in ogni fascia. Le soglie del pick tornano con la card (≥55%: 65.2 contro 66.0%).

*2. Qualità del tiro* (medie delle ultime 30 contro la partita; correlazione dentro la lega):
- NPxG 0.34, xGOT 0.28, Big Chances 0.28, Big Chances sprecate 0.20; casa meno trasferta NPxG 0.46. Il livello
  è giusto.
- xGOT meno NPxG (il «cecchino») 0.04, quota dei pericoli da palla inattiva 0.07: non si ripetono da una partita
  all'altra.
- Le frasi, quando segnalano una squadra, quante volte nella partita quella squadra sta davanti:
  - «Cecchini»: 53.5% ±3.4;
  - «Palle inattive»: 52.0% ±2.4;
  - «Spreco»: 60.3% ±3.0, ma è il volume: chi crea più Big Chances ne spreca di più.

*3. Non possesso.*
- Altezza difensiva 0.29 (casa meno trasferta 0.41), lunghezza 0.13, recuperi entro 5" 0.20, Choke Index 0.18.
- Fra le due squadre recuperi e Choke non tengono: casa meno trasferta 0.01 e 0.07.
- Le frasi: «Riaggressione» 48.6% ±7.5 (177 partite), «Compattezza» 62.9% ±12.3 (62 partite).

*4. Funnel offensivo.*
- Baricentro 0.38 (casa meno trasferta 0.53), ingressi nell'ultimo terzo 0.50 (0.61), tocchi in area 0.44
  (0.58), penetrazione 0.16.
- Lo stile è «Equilibrato» in 1.627 partite su 1.695, «Box-to-Box» in 68, «Dominio vs Muro» mai.

*5. Punti attesi.*
- Correlazione coi punti della partita: punti a partita veri 0.255, attesi dagli xG 0.270; per riferimento,
  quelli del verdetto 1X2 0.398.
- Il giudizio non dice niente. Punti veri meno attesi dal verdetto:
  - «In linea» −0.03 ±0.05;
  - «Lieve underperformance» +0.11 ±0.10;
  - «Lieve overperformance» −0.01 ±0.11;
  - «significativa» +0.01 e −0.04, ±0.17 e ±0.23.
- Il primo dei tre marcatori segna nel 18.8% delle partite, contro il 27.2% che danno i suoi gol a partita: è
  scelto perché ha segnato di più, e non sempre gioca.

*6. Progressione storica.* Per tutte e sei le metriche, più lunga è la media più si avvicina:
- correlazione da «ultime 3» a «tutte»: conduzioni progressive 0.375 → 0.438, ingressi 0.394 → 0.492, contrasti
  0.133 → 0.175;
- le ultime 3 fanno peggio della media della lega su cambi di gioco, contrasti e duelli aerei.

*7. Quando segnano.* La fascia di 15 minuti in cui cadono i gol della partita (4.682 gol):
- coi minuti delle due squadre (chi segna e chi subisce) vale quanto una distribuzione piatta (−1.1‰);
- fa 34‰ peggio della forma della lega (`z = −9.3`).

La forma vera è 12.1 / 12.8 / 18.5 / 16.3 / 15.7 / 24.7%: con circa 60 gol per squadra in sei fasce, il rumore
si mangia tutta la forma.

*8. Primo gol* (`b75`, quota fissa): calibrato (52.4 contro 50.7%, 70.8 contro 70.4%), AUC 0.51 e 0.54, vale
quanto la frequenza della lega.

*9. Risultati esatti, handicap, multigol.*
- I sei risultati mostrati danno insieme il 55.7%, ed esce uno di loro il 56.7%; uno per uno entro 1.7 punti.
- Handicap calibrato su tutte le linee, AUC 0.70.
- Multigol totali calibrati ma AUC 0.51–0.54, un filo peggio della frequenza. Multigol per squadra AUC
  0.53–0.64; lo 0-1 batte la frequenza (`z` −3.8 e −2.8).

*10. Corner, tiri e cartellini.*
- Corner: totale correlato 0.07, linee Over con AUC 0.51–0.53, previste 3–4 punti sopra il vero (Over 8.5
  63.4 contro 59.5%), 7.6‰ peggio della frequenza (`z = +2.1`).
- Tiri in porta: correlazione 0.13, AUC 0.55–0.56, quanto la frequenza.
- Gialli: correlazione 0.19, AUC 0.59–0.60, meglio della frequenza (Over 3.5 −16.8‰, `z = −3.2`).
- Falli: correlazione 0.34, il migliore della card.
- Almeno un rosso: AUC 0.50–0.51. Fa 33‰ peggio della frequenza nella colonna generale e 118‰ in quella di
  ruolo, che è quella evidenziata (`z` +4.4 e +5.5). La colonna di ruolo dice «0.0%» in 149 partite, e in 22 di
  queste un rosso c'è stato. La prima versione di `numeri.py` contava quegli zeri come dati mancanti e diceva 30–38‰.

*11. Z-score ed efficienza.*
- Lo z-score correla 0.18 con l'NPxG della partita e 0.16 coi gol. Le etichette separano: «Dom. Att» NPxG 1.55 e
  gol 1.80, «→ Eq.» 1.25 e 1.35, «Dom. Dif» 1.09 e 1.17.
- Gol e xG medi correlano 0.27 e 0.33.
- L'efficienza (gol / xG) contro gol meno xG della partita: 0.01. Non si ripete.

*12. KNN e moduli.*
- I punti contro il modulo avversario correlano 0.18 e fanno peggio della media della lega (−9.7%, di ruolo
  −20.6%), contro lo 0.255 dei punti a partita su tutte. Il modulo mostrato è quello giocato nel 56.6% delle
  partite.
- I punti nelle partite simili del KNN correlano 0.25, quanto i punti a partita.

*13. Markov.* I cinque esiti sono calibrati: −82‰ contro la frequenza (`z = −7.7`), vittoria di 2+ in casa AUC
0.71.

*14. Elo e trend.*
- La differenza Elo ha AUC 0.740. L'Elo da solo è troppo sicuro (pendenza 0.83), il modello timido (1.27): il
  quadro di *Markov, Dixon-Coles ed Elo*.
- Il trend contro i punti meno attesi: +0.006 e +0.001. Non dice niente: è la voce di *Da fare* sulla pendenza
  dell'Elo, misurata qui solo come numero a schermo.

### Le card di Numeri: la regola

Scritta l'11 ottobre 2026, prima di aprire i dati del test: il batch è partito, e dei suoi file non si è letta
nessuna riga. Chiesta dall'utente: «proviamo a correggerle tutte, proponi metodi matematici».

**I metodi.** Quasi tutte le card che non reggono hanno lo stesso difetto: mostrano una media di poche partite come
se fosse una proprietà della squadra. La correzione è il restringimento (empirical Bayes): una stima rumorosa si
avvicina a un riferimento comune in proporzione al suo rumore.
- *Il restringimento di James-Stein*: si mostra `m + w·(media − m)`, con `w = τ² / (τ² + s²/n)`. `τ²` è la varianza
  vera fra le squadre, `s²/n` il rumore di una media di `n` partite, tutte e due stimate coi momenti.
- *Gamma-Poisson* per un tasso di eventi rari: `(eventi + α·m) / (partite + α)`.
- *Dirichlet* per una distribuzione: `(conteggi + α·forma) / (n + α)`.
- *Ricalibrazione logistica* per una probabilità con un livello o una pendenza sbagliati.

Due card non hanno un candidato:
- *L'Ordered Logit* sulle cinque leghe 2023/24–2025/26 è già calibrato: ricalibrato fuori lega fa −0.1‰. È più
  debole del verdetto perché guarda solo gli NPxG, e nessuna ricalibrazione glielo toglie.
- *Il trend dell'Elo* non prevede niente. Sulle 12 leghe (11.927 partite), dato il verdetto, la pendenza
  `penH − penA` aggiunge −0.14‰ fuori lega (`z = −0.58`): un rating che cammina a caso non ha una velocità da
  stimare.

**I candidati**, tutti fissati in `REGOLA`, in testa a `strumenti/numeri-correzioni.py`. L'esplorazione è sulle
1.743 partite del 2025/26 dei cinque campionati (`batch/numeri`), e i parametri sono stimati sugli stessi dati,
tranne il KNN 1X2 (fuori lega). Ogni riga confronta il candidato con quello che lo schermo mostra oggi, appaiato.

| card | candidato | parametri | esplorazione | leghe |
|---|---|---|---|---|
| Quando segnano | la stessa forma per tutte (Dirichlet con `α` infinito: da 300 in su vale uguale) | 12.1 / 12.8 / 18.5 / 16.3 / 15.7 / 24.7% | fascia del gol −31.4‰ (`z = −8.5`) | 5 su 5 |
| Rosso | Gamma-Poisson sui rossi di ogni squadra | `m` 0.0931, `α` 60 | −110.9‰ (`z = −5.3`) | 5 su 5 |
| Corner | binomiale negativa, `λ = c0 + β·(media della coppia − c0)` | `c0` 9.59, `β` 0.643, `k` 57.2 | Over 8.5 + 9.5 + 10.5 −12.0‰ (`z = −1.3`) | 3 su 5 |
| Cecchino (xGOT − NPxG) | James-Stein | `m` 0.137, `w` 0.270 | errore quadratico `z = −5.2` | 5 su 5 |
| Quota da palla inattiva | rapporto delle somme sulle stesse partite, poi James-Stein | `m` 24.77%, `w` 0.541 | errore quadratico `z = −8.2` | 5 su 5 |
| Efficienza (gol / xG) | James-Stein: `1 + w·(eff − 1)`, in pratica 1 | `w` 0.035 | gol meno xG `z = −4.1` | 5 su 5 |
| Recuperi entro 5" | mio + concesso dall'avversario, ristretto verso la media della coppia | `s` 0.279 | differenza casa meno trasferta `z = −10.6` | 5 su 5 |
| Choke Index | dai recuperi e dal tempo di recupero corretti come sopra | `s` 0.279 e 0.808 | differenza `z = −11.2` | 5 su 5 |
| Punti contro il modulo | i punti a partita su tutte (restringimento pieno: più si restringe, meglio va) | | punti della partita `z = −10.6` | 5 su 5 |
| Progressione, ultime 5 e 3 | `media lunga + r·(ultime n − media lunga)` | `r` 0.166 e 0.141 | contro la media lunga −0.40% e −0.50% (`z` −4.6 e −5.1) | 5 su 5 |
| Stile del funnel | casa, equilibrio o trasferta, dal baricentro previsto casa meno trasferta | soglia ±1.5 m | gruppi 34 / 31 / 36%, baricentro reale +7.8 / +2.9 / −2.7 m (`z` +10.3 e +11.6) | |
| Capocannoniere | `1 − exp(−c·λ·(gol + 1) / (gol della squadra + 8))` | `c` 0.723 | contro una frequenza fissa del 18.8% −15.9‰ (`z = −4.8`), AUC 0.616 | 4 su 5 |
| KNN Goal e Over 2.5 | `σ(a + b·logit)` | `a` 0.200 / 0.210, `b` 0.187 / 0.338 | −31.5‰ e −33.7‰ (`z` −5.1 e −5.2) | 4 e 5 su 5 |
| KNN 1X2 | logistica multinomiale su `log(p1/pX)` e `log(p2/pX)` | `W` e `b` in `REGOLA` | fuori lega −23.6‰ (`z = −7.4`) | 5 su 5 |

Il giudizio dei punti attesi non ha un candidato da provare: la fortuna delle ultime 30 non si ripete (sulle 278
squadre oltre 2 deviazioni, +0.007 ±0.142 punti oltre il verdetto nel verso della fortuna). La card la direbbe
«fortuna» o «sfortuna» oltre 2 deviazioni, con «non si ripete»: il test lo riguarda come controllo.

**I dati del test.** Due batch con `--scritture`, motore `b75`:
- `batch/numeri-prova1`: le cinque leghe 2024/25;
- `batch/numeri-prova2`: il 2025/26 di Championship, Eredivisie, Liga Portugal, 2. Bundesliga, First Division A,
  Premiership scozzese e Super League svizzera.

Nessuna di queste partite è mai stata aperta per Numeri. I corner previsti delle cinque leghe 2024/25 sono stati
guardati nel livello (*Il riferimento di lega vero: misurato*), mai con questo candidato. Il KNN 1X2 si prova sui
CSV di tutti i batch, tolte le cinque leghe 2023/24–2025/26 di `batch48` e i due file senza una stagione alle
spalle. Il KNN, in quei CSV, non è mai stato guardato.

**Il metro.** Per ogni card, la perdita del candidato meno quella del numero di oggi, appaiata: logloss per le
probabilità, errore quadratico per i numeri. **Passa** se scende con `z ≤ −2` sull'insieme e in più di metà delle
leghe con almeno 50 osservazioni. Due eccezioni:
- lo stile passa se ogni gruppo ha almeno il 20% delle partite e il baricentro reale separa i gruppi vicini con
  `z ≥ 2`;
- la fortuna è un controllo: la frase «non si ripete» è confermata se i punti oltre il verdetto, nel verso della
  fortuna, stanno entro ±2se da zero.

`python3 strumenti/numeri-correzioni.py --prova batch/numeri-prova1 batch/numeri-prova2 --csv batch48 batch4
batch/nuove batch/livello batch/lontane batch/anno2026 batch/europa2526 batch/2627` rifà il test; senza `--prova`
rifà l'esplorazione.

**Se passano.** Ogni card che passa entra nello Scanner col suo candidato, in una build nuova col banco:
- *Quando segnano*: per ogni fascia, la probabilità di almeno un gol nella partita, `1 − exp(−λ·quota)`; i
  conteggi delle squadre restano sotto, come storico;
- *Rosso*: tutte e due le colonne col Gamma-Poisson, ognuna coi rossi del suo campione;
- *Corner*: il totale e le linee Over col `λ` ristretto;
- *Cecchino, palla inattiva, efficienza*: il numero ristretto. Le frasi si accendono sul numero ristretto, con le
  soglie di oggi;
- *Recuperi e Choke Index*: i valori della partita, con quello che l'avversario concede;
- *Modulo*: i punti a partita su tutte, con accanto quante partite contro quel modulo;
- *Progressione*: le ultime 5 e 3 ristrette;
- *Stile*: «la casa gioca più alta», «equilibrio», «la trasferta gioca più alta»;
- *Punti attesi*: «fortuna» o «sfortuna» con «non si ripete», se il controllo lo conferma;
- *Capocannoniere*: accanto a ognuno dei tre marcatori, la probabilità che segni;
- *KNN*: le probabilità ricalibrate, nella card e nel CSV.

Le card che non passano restano come sono, e questa sezione dice perché. Ordered Logit e trend li decide
l'utente.

**Esito: passano tutti.** I due batch sono finiti:
- 12 file, 3.976 partite, tutte in copia conforme;
- l'Elo rifatto identico in 12 file su 12;
- 33.124 chiamate, nessuna fallita.

Il reale avanzato c'è per tutte e due le squadre in 3.864 partite.

| card | test, contro lo schermo di oggi | `z` | leghe meglio |
|---|---|---|---|
| Quando segnano (fascia del gol) | −29.9‰ | −12.0 | 12 su 12 |
| Rosso | −106.0‰ | −7.8 | 12 su 12 |
| Corner Over 8.5 + 9.5 + 10.5 | −17.6‰ | −2.7 | 9 su 12 |
| Cecchino | errore quadratico −0.02 | −8.5 | 12 su 12 |
| Quota da palla inattiva | −37.3 punti² | −12.3 | 12 su 12 |
| Efficienza | −0.04 | −7.8 | 12 su 12 |
| Recuperi entro 5", differenza | −8.0 | −17.1 | 12 su 12 |
| Choke Index, differenza | −0.10 | −16.0 | 12 su 12 |
| Punti contro il modulo | −0.30 | −16.4 | 12 su 12 |
| Progressione, ultime 5, contro la media lunga | −0.34% | −6.2 | 10 su 12 |
| Progressione, ultime 3, contro la media lunga | −0.18% | −2.9 | 7 su 12 |
| Capocannoniere | −14.1‰ | −6.3 | 10 su 12 |
| KNN Goal | −29.6‰ | −7.5 | 12 su 12 |
| KNN Over 2.5 | −23.9‰ | −6.2 | 12 su 12 |
| KNN 1X2 (25.168 partite di 42 leghe) | −21.9‰ | −14.9 | 37 su 42 |

- *Lo stile*: gruppi 32 / 34 / 34%, baricentro reale casa meno trasferta +7.4 / +2.1 / −2.8 m (`z` +16.7 e +16.0).
- *Il controllo della fortuna*: sulle 484 squadre oltre 2 deviazioni, −0.074 ±0.108 punti oltre il verdetto nel verso
  della fortuna. Non si ripete.

**Cosa vuol dire.** Il confronto è con lo schermo di oggi, che spesso era molto sbagliato. Passare vuol dire che il
numero diventa onesto, non che distingue le partite.
- *Quanto segue il reale non cambia* per cecchino, efficienza e punti contro il modulo: dopo la correzione sono
  quasi costanti, perché la statistica dice che quelle differenze fra squadre sono rumore.
- *Rosso e corner totali*, solo descrittivo e sui dati del test, valgono quanto la frequenza della lega:
  - rosso previsto 16.9%, uscito 16.4%, AUC 0.51, +3.4‰ contro la frequenza;
  - corner AUC 0.54, −0.5‰ contro la frequenza.

  Prima erano peggio, e di molto.
- *I numeri che ora distinguono*:
  - Quando segnano, la quota da palla inattiva e le ultime 5 della progressione, ma poco;
  - i recuperi e il Choke Index fra le due squadre, grazie a quello che concede l'avversario;
  - lo stile;
  - il capocannoniere, previsto 19.2% e uscito 20.0%, AUC 0.60.
- *Il KNN ricalibrato* resta più debole del motore: porta poca informazione sua.

**Nel motore (`b76`).** `window.NUMERI_CORREZIONI = 'si'` (`'no'` torna al `b75`); i parametri della regola stanno in
`NUMERI_REG`, uguali a `REGOLA` di `strumenti/numeri-correzioni.py`. Card per card:
- *Quando segnano*: una colonna «Un gol», `1 − exp(−λ·quota)` con la quota fissa della fascia; i conteggi restano,
  con una nota che dice che non prevedono. Anche nel prompt.
- *Rosso*: Gamma-Poisson sui rossi delle ultime 30 di tutte, quindi uguale nelle due colonne, come il candidato provato.
- *Corner*: il totale, le linee Over e la riga del tabellone col `λ` ristretto, dallo storico generale delle due
  squadre (le due colonne quindi coincidono), e `k` 57.2 al posto di quella della coppia. Cambiano anche gli scarti
  dei corner nel tabellone: le rese della famiglia dei numeri vanno rimisurate (vedi *Da fare*).
- *Cecchino*: l'xGOT a schermo, nel prompt e nella frase è `NPxG + m + w·(xGOT − NPxG − m)`. La frase si accende
  ancora sopra 0.15 di scarto fra le squadre, che ora vuol dire più di 0.56 di scarto grezzo.
- *Palla inattiva*: il rapporto delle somme ristretto, quando ci sono almeno 5 partite; con meno, il numero di
  prima.
- *Efficienza*: `1 + 0.035·(eff − 1)`, nelle quattro righe e nel prompt.
- *Recuperi e Choke Index*: i valori della partita, con quello che concede l'avversario (`opp_cp_regains`,
  `opp_rec_time`); senza quei dati, quelli di prima.
- *Modulo*: i punti a partita di tutto il campione (generale o ruolo), con accanto quante partite contro quel
  modulo.
- *Progressione*: le colonne «Ult 3» e «Ult 5» ristrette verso la media generale; «Ult 10» e «Ult 15» non sono
  state provate e restano.
- *Stile*: «La casa gioca piu' alta», «Equilibrio», «La trasferta gioca piu' alta», con la soglia di 1.5 m.
- *Punti attesi*: «Fortuna» o «Sfortuna» con «non si ripete» oltre 2 deviazioni, altrimenti «In linea con gli
  xG». Anche nel prompt.
- *Capocannoniere*: accanto a ognuno dei tre, «segna N%».
- *KNN*: 1X2, doppie chance, Goal e Over ricalibrati, a schermo e nelle righe KNN del CSV. Resta fuori dall'ensemble.

**Verificato: lo schermo dice i numeri del candidato.** `strumenti/numeri-schermo.py` rifà dalla storia estratta dal
motore i numeri della regola e li confronta con quelli scritti a schermo. Sul batch finto del `b76` (`--finto
--scritture`, 89 partite) rosso, corner attesi, palla inattiva, recuperi, Choke Index, cecchino, efficienza, ultime 3
e 5, capocannoniere, «Un gol» e modulo stanno tutti entro l'arrotondamento dello schermo. Sullo stesso batch col motore
`b75` (controllo di potenza) 3.924 numeri escono. Le righe KNN del CSV `b75` ricalibrate coi coefficienti della regola
danno quelle del `b76` entro 0.11 punti, e il Goal e l'Over del KNN a schermo entro 0.06. Sulla PitchAPI vera,
Juventus – Lazio dell'8 febbraio 2026 (241 chiamate, `schermate.js --vera`): nessun errore, 0 px in ogni scheda. Sul batch
vero del `b94` (31.969 partite di 49 leghe, circa 1,4 milioni di numeri): tutti entro l'arrotondamento, dopo che il `b95` ha
corretto lo strumento (vedi *Il ristudio del batch del `b94`*).

**Trovato dopo, verificando.**
- *Il rosso.* La prima versione del `b76` prendeva i rossi del campione di ogni colonna, quindi nella colonna di ruolo
  solo le partite di ruolo; il candidato provato usa le ultime 30 di tutte. Ora tutte e due le colonne usano le ultime
  30, come il test.
- *La finestra di 500 giorni.* Il motore prende lo storico nei 500 giorni prima della partita, lo strumento del test
  no: sui dati del test il 3.4% delle storie (267 squadre-partita su 7.952) è diverso, quasi tutte squadre tornate da
  una lega minore. Rifatto il test con la finestra del motore, solo per controllo, l'esito non cambia: corner −17.3‰
  (`z` −2.64), rosso −106.1‰, palla inattiva −37.0, capocannoniere −14.6‰ (11 leghe su 12), gli altri uguali.
- *Il modulo.* Il test ha provato i punti a partita dei punti attesi (le partite con gli xG), lo Scanner mostra quelli
  di tutte le partite: sul 3.3% delle squadre-partita sono diversi. Con quelli di tutte: −0.30 (`z` −16.0), 12 leghe
  su 12, come nel test.

## I gol

`sum_sot` (somma dei tiri in porta previsti delle due squadre) entra come **seconda stima del
lambda**, non come moltiplicatore:

```js
lam_sot = sum_sot / SOT_PER_GOAL          // 3.25
lam_mix = (1 - w) * lam_DC + w * lam_sot  // w = GOALS_SOT_W = 0.50
scala   = lam_mix / lam_DC                // cap ±20%, applicata a entrambi i lambda
```

Un moltiplicatore lasciava il rango dominato da `lam_DC`; per smuoverlo sarebbero serviti
`alpha 5` e cap ±90%, con il Brier da 0.2537 a 0.3151. La media pesata sposta il rango
tenendo il livello, e migliora ogni linea Over (0.5 … 4.5) su AUC e Brier insieme. Il CSV
ricostruisce w = 0 / 0.25 / 0.5 / 0.75 / 1.0 senza rilanciare il motore.

## L'Elo nell'1X2

Fino al `b13` il motore usava dell'Elo **solo la pendenza** (`penH`, ±8%), non il livello. Ma
la differenza Elo batteva il modello in tutte e tre le leghe del primo panel (AUC sulla
vittoria casa 0.689 contro 0.662). Non è informazione nuova: è la stessa storia compressa
meglio, perché l'Elo propaga i risultati di tutta la lega in modo transitivo.

`buildGlobalElo`: cronologico, a somma zero, K 30 sotto le 15 partite e poi 20,
moltiplicatore per scarto di gol, e **di lega** (filtra `_chosenLeagueId`). Usa tutte e tre le
stagioni caricate. Dal `b48` una squadra che entra nella lega dopo la prima stagione in archivio
parte dal livello delle squadre uscite (vedi *Le neopromosse*).

Si collega **inclinando il rapporto fra i lambda a totale fisso**:

```
lgModel  = logit(p1 / (p1 + p2))                              dalla matrice
lgElo    = (ELO_SCALE·(Elo_casa − Elo_trasferta) + HFA) / 173.72
lgTarget = (1 − w)·lgModel + w·lgElo                          w = ELO_1X2_W = 0.75
```

`eloTiltLambdas` cerca per bisezione `t` tale che `lamH·e^t`, `lamA·e^−t` (riscalati a somma
costante) producano `lgTarget`. Il totale dei lambda è identico al bit (controllo N), quindi
Over/Under non si muove; si muovono 1X2, doppie chance, handicap, risultati esatti e GG.
`pX` resta quella del modello. Il CSV ricostruisce w e `ELO_SCALE` senza rilanciare il
motore: `lgModel` si calcola prima dell'inclinazione e non dipende da nessuno dei due.

L'HFA viene da `400·log10(wr_casa/wr_fuori)` sulle partite di lega ed è già un log-odds, per
questo `ELO_SCALE` non lo tocca. Quando il clamp morde, card, prompt e CSV lo dicono
(`HFA grezzo (prima del clamp 30-100)`, `HFA: il clamp ha morso?`): il pavimento 30
corrisponde a un rapporto vittorie di 1.1885, dentro l'intervallo plausibile della Serie A
moderna, e può ribaltare il segno (un grezzo di −98 usciva +30).

### Il peso dell'Elo si misurava sul ramo sbagliato

Fino al `b31` il CSV registrava il tilt di **ruolo** (`__ELO_DEBUG`), mentre dal `b21` l'1X2
esce dai lambda **completi** (`__ELO_DEBUG_OVER`). Le due ricostruzioni di `w` vanno in
direzioni opposte (a `w = 0`: 42.9% dal ruolo, 64.5% dal completo). Ogni ritaratura di `w`
fatta con un CSV fra il `b21` e il `b30` è da buttare. Ora il Comparatore registra tutti e
due i rami, etichettati `[ruolo → mercati gol]` e `[completo → 1X2]`, e ricostruisce `w` e
`ELO_SCALE` da quello giusto. Controllo O.

## La scala dell'Elo, e la curva dello stacco

**La scala.** La conversione `400/ln(10) = 173.72` è la definizione della scala Elo. Usata
come log-odds di `1` contro `2`, la differenza di rating ha una pendenza di calibrazione di
**1.235** (`z = 3.13`), che non cala con l'età del rating (1.250 a zero giorni, 1.243 a sei
mesi). Si tara la conversione, non il rating: `ELO_SCALE = 1.25`.

**Perché serve una scala** (corretto nel `b97`: fino al `b96` qui c'era scritto che il rating
«sotto-disperde»). L'aggiornamento dell'Elo confronta il rating col risultato contato 1, ½, 0.
Quello che il rating impara a prevedere è quindi il **punteggio atteso**, `E = p1 + pX/2`. Il
motore invece usa la differenza come log-odds di `1` contro `2`, cioè di `q = p1/(p1 + p2)`.
Sono due quantità diverse, legate da `q = (E − pX/2)/(1 − pX)`. Fra i loro log-odds c'è un
fattore che non dipende dal rating (matrice Dixon-Coles, `rho` −0.03; `node
strumenti/formule.js`, punto 2):

| gol della partita | gol alla casa | pareggio | `logit(q) / logit(E)` |
|---|---|---|---|
| 2.7 | 52% | 26.5% | 1.362 |
| 2.7 | 60% | 25.4% | 1.365 |
| 2.7 | 70% | 22.3% | 1.376 |
| 2.7 | 80% | 17.6% | 1.403 |
| 2.3 | 60% | 28.2% | 1.416 |
| 3.2 | 60% | 22.8% | 1.319 |

Vicino alla parità il fattore è `1/(1 − pX)`. Ne viene:
- *il rating non sotto-disperde.* La scala giusta per definizione è circa 1.36, più alta dove
  si pareggia di più. Nei cinque campionati la scala che calibra sta fra 1.20 e 1.40
  (`1.25 ×` le pendenze 0.96–1.12 del `b41`): attorno a quel valore. Sulle 24 leghe sta a 1.09
  (`1.25 × 0.87`): lì le differenze di rating sono troppo larghe, del 20%. Torna con «alzare K
  porta la pendenza a 1 ma peggiora la logloss»;
- *l'HFA non va scalato*, perché `400·log10(vittorie in casa / vittorie fuori)` è già in unità
  1 contro 2. Dentro l'aggiornamento, che lavora sul punteggio atteso, lo stesso numero è
  troppo grande del 36%: con 43 / 26 / 31 vale 56.8 contro 41.9. Il punteggio atteso della
  casa esce 0.02 sopra il vero, e ogni partita sposta circa mezzo punto di rating dalla casa
  alla trasferta. Si annulla fra andata e ritorno: non si tocca;
- *nel motore non cambia niente.* Dal `b77` il maestro ripesa `lgElo`, e una scala diversa la
  assorbirebbe. Una scala che segue i pareggi della lega (`c/(1 − pX di lega)`, ±4% fra le
  leghe) è un candidato piccolo, mai provato.

Il `b35` l'ha confermata sui dati veri e ha localizzato il resto della timidezza. Sulla
sezione A/B del peso, `w = 0` è il solo modello e `w = 1` il solo Elo:

| `w` | pendenza | σ da 1 |
|---|---|---|
| 0 (solo Dixon-Coles + Markov) | 1.443 | +4.81 |
| 0.75 (in uso) | 1.209 | +2.72 |
| 1 (solo Elo, scala 1.25) | 1.092 | +1.30 |

**L'Elo è calibrato, il modello è timido.** Alzare `ELO_SCALE` a 1.60 calibrerebbe la
miscela sovra-scalando il termine giusto: quando il modello sarà calibrato, `S` andrà
rimisurata e l'ottimo scenderà.

Il `b41` ha spazzato `w` e `S` **insieme**, su Serie A e Premier in copia conforme: l'ottimo
non sta sulla riga `S = 1.25` ma su una cresta con meno peso all'Elo e scala più alta, e il
guadagno regge in 6 stagioni su 6 e fuori lega. È un candidato in test: vedi *Peso e scala
dell'Elo insieme: il candidato registrato*.

### Lo stacco

La regressione verso 1500 dopo l'inattività è `ELO_GAP_ASY·(1 − e^{−(giorni − 45)/τ})`,
con τ = 360:

| stacco | regressione |
|---|---|
| in stagione (massimo 28.8 giorni osservati) | 0% |
| pausa estiva, 83 giorni | 9.0% |
| 8 mesi | 37.6% |
| 2 anni | 79.7% |

Con τ = 110 (fino al `b29`) la pausa estiva valeva 26.3%, e siccome il motore mangia tre
stagioni le due pause si componevano a −45.7%: lavava via quasi metà dello scarto da 1500
prima che la stagione cominciasse. Il regime «otto mesi» nei dati non esiste: si passa dalla
pausa estiva (75–105 giorni) ai ritorni dalla B (455+).

La regressione si applica **alla partita successiva**, dentro il ciclo cronologico, non fra
l'ultima partita e la data da prevedere: chiudere l'asimmetria peggiora (vedi *Cosa è già
stato provato*). La card mostra le pause già scontate (`gapLog`) separate dall'ultimo tratto:
una frase negativa su una card deve dire a cosa si riferisce il «no».

### Le neopromosse

**La pausa non è il difetto.** La curva distingue già le pause: 60 giorni 3.7%, la pausa
estiva (83) 9.0%, 180 giorni 28%, una stagione in B (circa 455) 61%. Nei CSV delle cinque leghe
nessuna pausa dentro la lega supera i 106 giorni e nessun ritorno ne conta meno di 454: il
regime «sei mesi» non esiste. Il difetto è **dove** porta la regressione: verso 1500, cioè
verso la squadra media della lega. Una squadra mai vista nell'archivio entra a 1500; una che
torna dopo una stagione in B viene tirata al 61% verso 1500 alla sua prima partita (il Sassuolo
del 2025/26 da 1360 a circa 1445). Alla prima giornata la previsione usa ancora il rating
vecchio, perché la regressione scatta dentro il ciclo alla partita stessa: il salto arriva
dalla seconda. E una neopromossa è quasi sempre più debole della media.

**La misura.** Sui CSV `b40`/`b41`, 2024/25 e 2025/26 (neopromossa = assente dal file della
stagione prima; 28 squadre-stagione), vittoria 1 contro 2 reale meno prevista, in punti:

| | prime 10 partite | 11–19 | dalla 20ª | tutte |
|---|---|---|---|---|
| prodotto finito | −8.3 | −5.4 | −4.8 | **−5.9** ±3.1 |
| solo modello (`lgModel`) | −10.2 | −6.7 | −6.2 | −7.4 ±3.2 |
| solo Elo (`lgElo`) | −7.9 | −5.1 | −4.5 | −5.6 ±3.1 |

Non è la timidezza generale: per fascia di attesa (punti a partita) le altre squadre stanno
fra −0.01 e +0.01, le neopromosse fra −0.02 e −0.05. In regressione (residuo su attesa e
neopromossa) −0.046 ±0.028 punti a partita; per lega (Serie A, Premier, LaLiga, Bundesliga,
Ligue 1) −0.058 / −0.081 / −0.040 / −0.060 / +0.004. Una partita su quattro ha una neopromossa
in campo.

**Quanto vale, a occhio.** Una correzione grezza sul prodotto (un log-odds fisso contro la
neopromossa, stimato fuori lega: da 0.28 a 0.44) fa −0.0023 di logloss 1 contro 2 sulle cinque
(`z = −1.53`), quattro leghe su cinque (Ligue 1 +0.0052), e le prese non si muovono (±0.4
punti): il pick contro una neopromossa è già il pick. È una correzione delle probabilità, e
quindi della selezione e del tabellone, non delle prese.

**Perché serve l'archivio.** L'Elo rifatto dai soli CSV non coincide col motore: ai file manca
da una a tre partite per stagione, e dal 16 al 36% dei rating esce diverso (mediana 1 punto,
90° percentile 5–6). Una correzione che sta dentro il ciclo dell'Elo non si misura così. Dal
`b47` il CSV porta in fondo l'archivio del database (sezione `ARCHIVIO DI LEGA`): sul banco
l'Elo rifatto da lì coincide su 89 partite su 89, col `buildGlobalElo` del motore e con
`strumenti/elo-archivio.py` (anche la pendenza, entro l'arrotondamento); sul primo file vero
(Serie A 2023/24, archivio di 1141 partite) coincide su 379 partite su 379. Lo strumento è la
replica in Python con le manopole libere: `python3 strumenti/elo-archivio.py <csv>` fa la prova
di coincidenza, da rifare su ogni file prima di ricostruire qualcosa (un CSV senza archivio
risponde «NON COINCIDE»).

**La pendenza porta dentro il salto.** `calcTrend` (media delle ultime 5 posizioni della serie
meno quella delle 10 prima) legge la serie dell'Elo, che contiene anche i salti della
regressione: il ritorno di una neopromossa diventa «forma» e alza il suo lambda fino all'8%
(`pen = trend/1200`) per cinque partite, e la pausa estiva dà una piccola pendenza negativa
alle forti e positiva alle deboli. Sull'1X2 pesa un quarto (circa mezzo punto), sui mercati
gol per intero. Dal `b47` il CSV esporta trend, `penH`/`penA` e la lunghezza della serie.

**La regola, scritta prima del batch `b47`.**

1. Si provano tre correzioni, e nient'altro:
   - **A.** Un livello d'ingresso `1500 − δ`: è il rating di partenza di una squadra mai vista
     (anche quando non ha ancora giocato e il motore usa il default) e il bersaglio della
     regressione per chi torna dopo più di 180 giorni. δ da 0 a 200 a passi di 25, scelto fuori
     lega (stimato su quattro leghe, misurato sulla quinta).
   - **B.** Lo stesso, col livello preso dalla lega: la media dei rating finali delle squadre
     che hanno giocato la stagione prima e non giocano questa. Zero parametri, e nelle leghe
     dove si entra anche dall'alto (Championship) si aggiusta da solo.
   - **C.** La pendenza calcolata sulla serie senza i salti della regressione.

   La curva dello stacco (soglia, τ, asintoto) si rispazza insieme, ma cambia solo se passa la
   stessa regola.
2. Metro: la logloss 1 contro 2 del prodotto finito ricostruito (`lgModel` del CSV, corretto
   per la pendenza dove serve C; peso e scala dell'Elo quelli in uso), e il residuo delle
   neopromosse.
3. Sulle cinque leghe note, fuori lega: logloss migliore in almeno quattro su cinque, `z ≤ −2`
   sull'insieme, prese del pick non in calo, residuo delle neopromosse dentro ±2se da zero.
   L'ipotesi viene da queste leghe: l'esito vale solo col punto 4.
4. Su Eredivisie, Liga Portugal e Championship, col δ fissato prima di aprirle: nessuna lega con
   `z > +1`, e sull'insieme una differenza non positiva.
5. Se A e B passano tutte e due, si spedisce B. Solo dopo si rifanno i pesi (vedi *Peso e scala
   dell'Elo insieme*, «Il secondo giro»).

**Esito sulle cinque leghe (batch `b47`, 5230 partite, Elo rifatto dall'archivio).** Prova di
coincidenza col motore in uso: differenza Elo e HFA identiche su 8725 partite su 8725,
`lgTarget` entro 0.00012, pendenza entro 0.00005. Il residuo delle neopromosse col motore in
uso è −7.3 ±2.6 punti (977 partite senza pari con una sola neopromossa in campo).

| correzione | Serie A | Premier | LaLiga | Bundesliga | Ligue 1 | insieme | prese (appaiate) | residuo neopromosse |
|---|---|---|---|---|---|---|---|---|
| A, δ fuori lega (150–200) | −0.00359 | −0.00732 | −0.00264 | −0.00557 | +0.00205 | −0.00354, `z = −2.48`, 4 su 5 | −0.10 (±0.48) | −0.4 ±2.6 |
| **B**, livello delle uscite | −0.00363 | −0.00677 | −0.00258 | −0.00545 | +0.00022 | −0.00372, `z = −2.61`, 4 su 5 | −0.08 (±0.45) | −0.4 ±2.6 |
| C, pendenza senza salti | −0.00002 | −0.00006 | −0.00013 | −0.00009 | −0.00000 | −0.00006, `z = −2.48`, 5 su 5 | −0.02 (±0.04) | −7.3 |
| B + C | −0.00368 | −0.00674 | −0.00260 | −0.00552 | +0.00018 | −0.00375, `z = −2.64`, 4 su 5 | −0.08 (±0.45) | −0.5 ±2.6 |

Il δ di A sulle cinque sarebbe 175. Logloss, leghe e residuo passano; **le prese no, alla
lettera**: la regola diceva «non in calo» senza margine, e con B il pick cambia esito in 140
partite su 5230 con saldo −4. È rumore (±0.45 punti), ma cambiare la regola dopo averlo visto
non si fa: **sulle cinque leghe non passa.**

**Il secondo passo, registrato prima di aprire l'Elo delle tre leghe nuove.** Candidato unico
**B + C**. Si prova su Eredivisie, Liga Portugal e Championship 2023/24–2025/26 contro l'Elo in
uso, peso e scala 0.75 / 1.25: passa se nessuna lega ha `z > +1`, la logloss 1 contro 2
d'insieme non peggiora, e le prese non calano **oltre il rumore**, cioè la differenza appaiata
delle prese è almeno −2 errori standard. Il residuo delle neopromosse lì è solo descrittivo: in
Championship si entra anche dalla Premier. Se passa, B + C entra nel motore.

**Esito sulle tre leghe nuove: passa.**

| lega | partite senza pari | differenza | `z` |
|---|---|---|---|
| Eredivisie | 690 | +0.00037 | +0.10 |
| Liga Portugal | 677 | −0.00271 | −0.85 |
| Championship | 1226 | −0.00031 | −0.62 |
| insieme | 2593 | −0.00076 | −0.58 |

Nessuna lega oltre `z = +1`, l'insieme non peggiora, le prese −0.03 punti contro un rumore di
−0.53. **Nel motore dal `b48`**:

- `buildGlobalElo` conosce la stagione di ogni partita (`_season`, messo al caricamento dallo
  Scanner come già dal Comparatore; un database in memoria salvato senza si riscarica). La
  prima stagione dell'archivio parte a 1500 come prima; una squadra che compare dopo parte da
  `livelloIngresso(stagione)`, la media dei rating finali delle squadre della stagione prima che
  non sono in questa (dal calendario, noto in anticipo); chi torna dopo più di `ELO_RITORNO` =
  180 giorni regredisce, con la curva di sempre, verso quel livello invece che verso 1500. Una
  squadra mai vista che non ha ancora giocato vale il livello della stagione più recente
  (`ELO._ingresso`), non 1500.
- La pendenza (`calcTrend`) legge `seriesTrend`, la serie dei rating tolte le regressioni;
  `series` resta quella di sempre per quello che la mostra.
- Manopole: `ELO_INGRESSO` (`'uscite'`; `'1500'` torna al `b47`), `ELO_RITORNO` (180),
  `ELO_PENDENZA` (`'netta'`; `'grezza'` torna al `b47`). La card dell'Elo ha la riga «Ingresso
  neopromosse»; il CSV le righe `Elo: ingresso delle neopromosse (livello della stagione)` e
  `Elo: regola d ingresso / pendenza`. `strumenti/elo-archivio.py` segue la regola nuova e
  riconosce da sola i CSV del `b47`.
- Verificato sul batch vero (`b48`, Championship, Premier e Serie A 2025/26, 1309 partite in
  copia conforme): l'Elo rifatto dall'archivio coincide col motore su ogni partita, e la
  differenza di rating prevista dai CSV `b47` con la replica è quella del motore al punto. Il
  `lgModel` previsto con la derivata della pendenza sbaglia al massimo di 0.030, il `lgTarget`
  di 0.0076: le misure sopra sono quelle del motore vero. Il `lgTarget` cambia sul 80–98% delle
  partite (tutti i rating si spostano quando una squadra entra più in basso).

## Ruolo o completo

Con 15 partite lo scope `role` ne lascia ~8, e in cambio compra la differenza casa/trasferta
della singola squadra, che vale meno del rumore che aggiunge: il vantaggio casa vero sta già
in `LG.avgH`/`LG.avgA`. Backtest `b20` su 1133 partite:

| `ENS_SCOPE_W` | logloss | pick |
|---|---|---|
| 0 (solo ruolo) | 1.0113 | 50.9% |
| 0.5 | 1.0090 | 51.1% |
| **1 (solo completo)** | **1.0071** | **51.4%** |

Monotono in tutte e tre le leghe, `z = −3.96`, scelta fuori campione 1.0 in 3 fold su 3.
**Ma solo per l'1X2**: sui mercati gol il completo ordina meglio in due leghe su tre e
peggiora la calibrazione ovunque, quindi `dcMat` resta `dcRole`.

## Il campione di ruolo è un sottoinsieme

```js
let overallMatches = past.slice(0, limit);
let roleMatches = overallMatches.filter(m => (m.home_team.id === teamId) === isHomeTeamUI);
```

`role` è quello che c'è **dentro** le ultime `limit` partite: con `limit = 15` restavano 8
partite, col default di oggi (30, dal `b40`) circa 15; in produzione `nHr ≈ limit/2` (alzare
`history-limit` alza il ruolo a metà velocità). Questo file ha sostenuto il contrario per parecchie build, anche nell'elenco delle
trappole «già corrette». Ogni costante tarata finora (`SHRINK_LAM_K`, le tre `MARKET_*`) è
tarata su ~8 partite di ruolo: **non «correggere» la riga senza un backtest.**

### L'A/B del campione di ruolo: la risposta è no

`ROLE_SCOPE_INDEPENDENT = 1` rende il ruolo le ultime `limit` partite giocate nel ruolo.
A/B appaiato su 1133 partite di tre leghe con `/advanced` pieno: campione di ruolo da 15 a 26,
logloss **+0.0002** (`z = +1.85`), pick 51.5% in entrambi, segni discordi sui mercati gol.
**Resta 0.** Era prevedibile: con `ENS_SCOPE_W = 1` il ruolo entra nell'1X2 solo di
straforo, dalla scala dei tiri in porta.

Nel Comparatore c'è una casella che la accende (ricordata in `localStorage`). Gli export si
accumulano, quindi un file può contenere tutti e due i regimi: la stessa partita due volte non
è un doppione ma le due metà dell'A/B (riga `Scope: ruolo indipendente`). Il nome del file lo
dice dal contenuto: `_ruoloIndip`, `_AB` se misto, niente se tutto di default.

## Le due costanti dello shrinkage

**`SHRINK_LAM_K` sull'1X2 vale zero.** Da 0.5 a 40 (80×) l'1X2 non si muove di un millesimo:
la costante tocca solo i lambda di ruolo, e l'1X2 esce da quelli completi. È invece la
manopola di livello dei **mercati gol** (su un campionato sintetico, Over 2.5 da 43.6% a
10.5% sulla stessa escursione).
Il `b37` l'ha spazzata sulla ricostruzione esatta del CSV (1127 partite di Serie A):

| `SHRINK_LAM_K` | bias Over | Brier Over | logloss Over+GG contro 3 |
|---|---|---|---|
| 1 | −3.2 | 0.24500 | +0.00211 |
| **3** | −2.6 | 0.24469 | in uso |
| 5 | −2.2 | 0.24459 | −0.00110 (`z = −1.82`) |
| 8 | −1.7 | 0.24459 | −0.00196 (`z = −1.56`) |

Ottimo interno fra 5 e 8, ma sotto soglia e col segno ribaltato nel 2022/23. **Resta 3.**

**`SHRINK_K` l'1X2 lo tocca, ma non basta e costa.** `lgModel` scala come `w = n/(n+k)`, e a
`k = 0` (shrinkage spento) la pendenza resterebbe 1.273, ancora a 3σ. Sotto 4 l'1X2 migliora,
ma i gol pagano di più:

| `k` | 1X2 | Over 2.5 | GG | somma |
|---|---|---|---|---|
| 2 | −0.00097 | +0.00118 | +0.00180 | **+0.00201** |
| 1 | −0.00163 | +0.00240 | +0.00321 | **+0.00399** |

E sulle 567 righe dove il pavimento dell'HFA non morde il guadagno sull'1X2 scende a
`z = −1.35`. **Resta 4.** Abbassare `k` abbassa il livello dei gol perché toglie la
compensazione del disallineamento di unità: le due manopole tirano sulla stessa carenza in
versi opposti, e la radice è la media NPxG di lega.

Nel `b41` tutte e due rifatte in copia conforme, stesso esito: vedi *Il campione di
riferimento in copia conforme*.

**L'ensemble non comprime, espande**: log-odds dell'ensemble = 1.0076 × `lgTarget`.

## Lo squilibrio e i cartellini

Le partite squilibrate hanno meno cartellini di quanti il modello ne preveda: correlazione
fra `|ΔElo|` e il residuo dei gialli −0.138 su 1743 partite, stesso segno in tutte e cinque
le leghe (coefficiente comune −0.00354, −5.8σ, omogeneità p = 0.914). Gialli reali dal
quintile più equilibrato al più squilibrato: 4.33 → 3.21.

```js
lYel = lYel_grezzo + CARDS_ELO_B * (|Elo_casa − Elo_trasferta| − scarto_medio_di_lega)
```

Lo scarto medio di lega è calcolato al volo su `ELO.table`. Il Brier migliora in tutte e
cinque le leghe con ottimo interno su −0.0035; AUC Over 3.5 / 4.5 / 5.5 da 0.562 / 0.567 /
0.580 a 0.593 / 0.590 / 0.599. Costo zero chiamate.

### Gli arbitri e i gialli: la regola

Scritta prima di guardare il 2025/26 e il 2026/27. Chiesta dall'utente: «scarica gli arbitri da Footiqo e
fai la prima misura».

**I dati.**
- *Footiqo*, parte gratuita, cinque campionati dal 2015/16: per ogni partita l'arbitro (tabella con
  `referee`) e i gialli (`HYCFT` + `AYCFT`), con lo stesso id delle quote. 20.008 partite, tutte con
  l'arbitro.
- *Il download*: `python3 strumenti/arbitri.py --scarica`, una pagina e quattro richieste per lega. I file
  stanno in `batch/footiqo/`, fuori da git; le condizioni d'uso sono in *Le quote del Goal: la regola*.
- *Due difetti nei gialli di Footiqo*. Dove il dato manca scrive 0 (Ligue 1 89 partite su 610 nel
  2023/24–2024/25 con 0 contro 3–6 del CSV, Serie A 16, Premier 13). Spesso conta 2 gialli in più del CSV,
  forse il secondo giallo. Gli zeri si scartano. Coi gialli del CSV coincide l'87% delle partite (Ligue 1
  77%).
- *L'aggancio* è quello di `strumenti/quote-goal.py`: partita del CSV, poi riga delle quote di Footiqo, poi
  stesso id per arbitro e gialli.

**Il profilo dell'arbitro.** Per ogni partita conta solo il passato. Si prendono le ultime 80 partite
dell'arbitro nella stessa lega, prima del giorno; per ognuna l'atteso è la media dei gialli della lega nei
365 giorni prima. Il rapporto è `R = (gialli veri + K·e) / (gialli attesi + K·e)`, con `K = 10` partite
ed `e` la media della lega oggi. Il candidato corregge i gialli attesi del motore (`Gialli tot (atteso)`,
la sua dispersione resta quella) con `λ' = λ·R^b`.

**L'esplorazione**, solo sul 2023/24 e sul 2024/25 dei cinque campionati: 3.487 partite, tutte con
l'arbitro, mediana di 80 partite precedenti, 146 arbitri. Il rapporto va da 0.88 a 1.12 fra il 10° e il
90° percentile.

| lega | `b` in lega (`z`) | gialli veri / attesi, quinto degli arbitri meno e più severi | `b` del 2023/24 sul 2024/25, Over 3.5 | `b` del 2024/25 sul 2023/24 |
|---|---|---|---|---|
| Serie A | +0.93 (+5.36) | 0.844 / 1.096 | 0.73: −13.01‰ | 1.17: −1.08‰ |
| LaLiga | +0.73 (+4.23) | 0.873 / 1.094 | 0.73: −8.16‰ | 0.71: −8.93‰ |
| Ligue 1 | +0.13 (+0.51) | | −0.05: +0.09‰ | 0.36: +0.78‰ |
| Bundesliga | +0.08 (+0.26) | 0.920 / 0.919 | −0.29: +2.79‰ | 0.54: +5.28‰ |
| Premier | −0.03 (−0.14) | 1.051 / 0.960 | 0.56: +5.98‰ | −0.73: +9.19‰ |

- *Un `b` comune* stimato fuori lega su tutte e cinque: −1.06‰ sull'Over 3.5 (`z = −0.91`), meglio in 2
  leghe su 5. Aiuta dove l'effetto c'è e guasta dove non c'è.
- *Serie A e LaLiga* col `b` dell'altra stagione: conteggio −11.69‰ (`z = −3.15`), Over 3.5 −7.74‰ (`z =
  −2.45`), Over 4.5 −10.86‰ (`z = −3.26`).
- *Il controllo coi corner* (lo stesso profilo dei gialli sui corner, dove l'arbitro non dovrebbe
  contare): `b` −0.08 (`z = −1.42`), fuori lega +0.05‰.
- *`K` fra 5 e 40* non cambia il quadro.

Serie A e LaLiga le ha scelte l'esplorazione: è il test che deve dire se reggono.

**Il candidato**, con tutto fissato adesso:
- solo Serie A e LaLiga, `λ' = λ·R^b` col profilo descritto sopra (`profili` di `strumenti/arbitri.py`,
  `K = 10`, ultime 80 partite, zeri scartati);
- `b` stimato a massima verosimiglianza binomiale negativa sul 2023/24 e 2024/25 di ognuna: **Serie A
  0.96, LaLiga 0.72**;
- nelle altre leghe niente.

**I dati del test**, mai guardati per questa domanda: Serie A e LaLiga 2025/26 (`batch48`) e le partite
giocate del 2026/27 (`batch/2627`), circa 870.

**Il metro.** La log-verosimiglianza del conteggio dei gialli (binomiale negativa con la dispersione del
CSV), col candidato contro il motore, appaiata partita per partita. **Passa** se:
- migliora con `z ≤ −2` sulle due leghe insieme;
- migliora in tutte e due;
- l'Over 3.5 dei gialli non peggiora sull'insieme.

Con l'effetto dell'esplorazione ci si aspetta `z` intorno a −2.4.

**Se passa.** Entra solo per Serie A e LaLiga:
- un campo per scrivere l'arbitro (le designazioni escono uno o due giorni prima);
- una tabella dei rapporti degli arbitri, costruita fuori dallo Scanner e rifatta a ogni stagione.

Per non ridistribuire dati di Footiqo, la tabella nel repository va costruita dalla PitchAPI (nome da
`/matches/{id}`, gialli dai batch) e confrontata con quella di Footiqo prima di entrare. Poi si rimisurano
le rese della famiglia dei numeri nel tabellone. Senza arbitro il motore resta quello di oggi.

**Se non passa**, niente campo, e questa sezione dice perché.

**Descrittivi**, che non decidono: lo stesso sulle altre tre leghe col `b` stimato in lega; quanti arbitri
del test non hanno storia; la coincidenza dei gialli.

**Esito: passa.** `python3 strumenti/arbitri.py --prova` lo rifà in mezzo minuto (senza `--prova` rifà
l'esplorazione). 850 partite di Serie A e LaLiga, 2025/26 e 2026/27 giocato. 33 hanno un arbitro senza
storia, con rapporto 1.

| | partite | conteggio | `z` | Over 3.5 | `z` | Over 4.5 | gialli veri / attesi |
|---|---|---|---|---|---|---|---|
| Serie A | 413 | −21.49‰ | −2.65 | −18.57‰ | −2.47 | −24.24‰ | 0.986 |
| LaLiga | 437 | −16.41‰ | −2.11 | −8.59‰ | −1.48 | −5.90‰ | 1.041 |
| **insieme** | 850 | **−18.88‰** | **−3.37** | −13.44‰ | −2.85 | −14.82‰ (`z = −3.16`) | |

Le tre condizioni ci sono tutte: `z ≤ −2`, meglio in tutte e due, Over 3.5 meglio. L'effetto sul test è
più grande che nell'esplorazione (atteso `z` −2.4): in campione `b` 0.95 in Serie A e 0.74 in LaLiga,
quasi quelli fissati. Dagli arbitri meno severi ai più severi i gialli veri sugli attesi vanno da 0.88 a
1.17 in Serie A e da 0.90 a 1.18 in LaLiga. Gialli di Footiqo uguali a quelli del CSV: 386 su 427 in
Serie A, 379 su 443 in LaLiga.

**Trovato dopo, da non usare senza un test.** Sul test anche le altre tre leghe hanno `b` positivo, in
campione e sotto la soglia: Bundesliga +0.71 (`z = +1.60`), Ligue 1 +0.41 (`z = +1.40`), Premier +0.65
(`z = +1.58`). Nell'esplorazione stavano intorno a zero. Forse l'effetto c'è anche lì, più piccolo e più
rumoroso; un `b` comune ha già fallito nell'esplorazione. Per estenderlo serve un test registrato su
partite nuove.

**Nello Scanner (`b85`).** La regola chiedeva tre cose: un campo per l'arbitro, una tabella dei rapporti costruita
dalla PitchAPI e confrontata con Footiqo, le rese dei numeri rimisurate.

- *La tabella* (`arbitri.json`, 82 KB), fatta da `python3 strumenti/arbitri-tabella.py`. Per Serie A e LaLiga, ogni
  stagione di `leghe.json` (dal 2021/22):
  - l'archivio di lega;
  - per ogni partita conclusa l'arbitro (`/matches/{id}`) e i gialli (`/matches/{id}/stats`, come li legge il motore:
    periodo All, `yellow_cards` di casa più trasferta).

  In tutto 3.940 partite, tutte con l'arbitro e coi gialli. Le risposte stanno in `batch/arbitri/`, fuori da git, e
  rilanciare chiede solo le partite nuove: circa 20 chiamate a settimana. La prima volta sono servite circa 2.500
  chiamate, con le risposte del controllo del 7 ottobre già in locale.
- *I nomi.* La PitchAPI a volte accorcia quello dello stesso arbitro: «Jose Munuera» e «José Luis Munuera Montero»,
  «Alberto Arena» e «Alberto Ruben Arena», «Jaime Latre» e «Santiago Jaime Latre». Dentro una lega, un nome le cui parole
  stanno tutte, in ordine, in un nome più lungo si unisce a quello (a quello con più partite, se sono più d'uno). Restano
  66 arbitri in Serie A (1 unione) e 37 in LaLiga (6). Il controllo del 7 ottobre univa solo i prefissi, e LaLiga
  perdeva metà dell'effetto (−9.0‰).
- *Il confronto con Footiqo*: il test registrato rifatto sulle stesse partite, cogli stessi `b`, col rapporto preso dalla
  tabella (`python3 strumenti/arbitri.py --prova --tabella arbitri.json`). Il rapporto è quello che lo Scanner calcola
  scrivendo il nome della PitchAPI.

  | rapporto | partite | conteggio | `z` | Over 3.5 | `z` | Serie A | LaLiga |
  |---|---|---|---|---|---|---|---|
  | Footiqo (il test registrato) | 850 | −18.9‰ | −3.37 | −13.4‰ | −2.85 | −21.5‰ | −16.4‰ |
  | PitchAPI, `arbitri.json` | 863 | −18.5‰ | −2.97 | −11.4‰ | −2.25 | −26.5‰ | −10.7‰ |

  Le tre condizioni della regola tengono: `z ≤ −2`, meglio in tutte e due le leghe, Over 3.5 meglio. Il log del rapporto
  correla 0.947 con quello di Footiqo. La tabella parte dal 2021/22, Footiqo dal 2015/16: la storia di un arbitro è più
  corta (Marco Guida, a febbraio 2026, 53 partite invece di 80).
- *Le rese dei gialli nel tabellone*, solo descrittivo, sulle stesse partite (870 coi gialli Over 3.5 nel tabellone):
  - FORTE / GIOCABILE / MARGINALE col motore +22.9 ±24.4 (11 proposte) / +10.6 ±7.2 (176) / +2.1 ±7.7 (164);
  - con l'arbitro +24.0 ±16.3 (26) / +12.2 ±7.0 (180) / +6.5 ±8.5 (132);
  - le etichette dei numeri (`b49`): +7.2 / +10.2 / +8.2.

  Con l'arbitro le rese stanno dentro l'errore delle etichette, che restano.
- *Nello Scanner*:
  - il campo «Arbitro» sta nel setup, sotto data e storico, e si vede solo in Serie A e LaLiga. Ha l'elenco dei nomi della
    tabella, e si svuota cambiando squadra o data. Basta un pezzo del nome («Guida», «Jose Munuera»), se è di un solo
    arbitro;
  - la tabella si carica solo quando serve (`caricaArbitri`, `fetch('arbitri.json')`);
  - `arbitroPartita` sceglie il nome (`scegliArbitro`: uguale, o l'unico che contiene tutte le parole scritte) e calcola il
    rapporto (`rapportoArbitro`) come `profili()` di `strumenti/arbitri.py`: le ultime 80 partite dell'arbitro nella lega
    prima del giorno, l'atteso di ognuna è la media della lega nei 365 giorni prima, `K = 10`;
  - `calcAdv` moltiplica i gialli attesi, dopo lo squilibrio, per `R^b`: linee Over, «Ruolo e generale», tabellone, mega-prompt;
  - la card «Corner, tiri e cartellini» dice l'arbitro, il rapporto, su quante partite, il fattore e la data della tabella.
    Se il nome non c'è, o va bene per più arbitri, lo dice e lascia i gialli come sono. Senza nome dice come si usa;
  - nella giornata ogni partita ha il suo arbitro: si scrive analizzando la partita a mano, e i bottoni lo rimettono;
  - la manopola è `ARBITRO` (`'no'` torna a prima), i numeri in `ARBITRO_REG`.
- *Il Comparatore* non ha il campo, come le quote: nessun arbitro, CSV e copia conforme come prima. Le sue scritture
  restano uguali allo Scanner senza arbitro.
- *Verificato*:
  - il rapporto in JavaScript è quello di Python (`rapporto_tabella`) su 622 casi, scarto 0;
  - il banco ha il caso dell'arbitro. Scrive il nome dell'arbitro con più partite, poi un cognome, poi uno ambiguo («Marco»),
    poi uno sconosciuto, poi niente. Controlla che il rapporto sia quello rifatto da `arbitri.json` a forza bruta, che i gialli
    siano moltiplicati per `R^b`, che nota e prompt siano senza NaN e che il campo vuoto torni a prima. Controllo di potenza:
    con `b` 1.0 in Serie A fallisce;
  - le schermate a 390px in scuro e in chiaro (`strumenti/schermate.js --arbitro "Nome"`) e sulla PitchAPI vera:
    Juventus – Lazio dell'8 febbraio 2026 con «Guida» trova Marco Guida, rapporto 1.01 su 53 partite. Nessun errore,
    0 px di scorrimento in ogni scheda.

## Il modello non fallisce in una lega più che in un'altra

L'errore del `b14`: guardare cinque numeri, prendere i due più bassi e chiedersi perché quelle
leghe sono rotte. La correlazione lambda-gol va da −0.004 (Premier) a +0.168 (Bundesliga), ma
con ~350 partite l'errore standard è 0.053 e il test di omogeneità dà p = 0.19: le leghe sono
indistinguibili. Stesso esito sulle pendenze dei mercati sui numeri (p = 0.54 / 0.12 / 0.16)
e sulle stagioni di `lgModel` (p = 0.071). Prima si misura se la differenza esiste, poi la si
spiega; per accorgersi che una lega è davvero diversa servono più stagioni, non più leghe.

Vale anche per le pendenze dei mercati sui numeri: vanno calcolate **dentro** la lega
(aggregate risultano gonfiate dalla variazione fra leghe: 0.88 contro 0.63 sui corner).

## Il tabellone ordinava per la colonna sbagliata

Il tabellone ordinava per **probabilità grezza** con soglie fisse, cioè premiava l'aritmetica
delle doppie chance. Su 1882 partite di Serie A:

| mercato | soglia vecchia | la supera | guadagno sopra il giocarlo sempre |
|---|---|---|---|
| `12` | 70% | **90% delle partite** | **+0.5** |
| `1X` | 65% | 59% | +13.9 |
| `X2` | 60% | 50% | +14.7 |
| `1` | 55% | 21% | +25.3 |
| `Over 2.5` | 55% | 8% | +14.1 |
| `2` | 60% | **5%** | **+37.8** |

Il mercato proposto di più valeva meno di tutti. Su 28.230 proposte il guadagno per fascia di
**scarto** cresce monotono (+2.3 / +6.3 / +14.1 / +16.0 / +24.6 / +36.8) e regge in tutte e
cinque le stagioni; per fascia di **probabilità** è piatto (+1.4 … +7.1). I mercati sui numeri
erano gli unici assenti; il `b38` gli attribuiva molto scarto (≥ +10: tiri 15%, gialli 14%,
corner 13%), ma in copia conforme sono gialli 20%, tiri 1%, corner 1%. `X` non ha mai uno
scarto ≥ +10.

Sulla proposta migliore di ogni partita: prima in cima finiva sempre una doppia chance
(guadagno +11.7), ora `1` 26%, `2` 16%, `X2` 15%, gialli 13%, Under 10%, tiri 8% (**+16.7**,
walk-forward **+18.8**). La resa grezza scende e il guadagno sale: è il punto.

Il motore non si è mosso (39 campi su 39 identici al `b36`): è cambiato solo quale numero va
in cima e come è etichettato. Riconfermato in copia conforme nel `b41` (vedi *Il campione di
riferimento in copia conforme*); resta da riconfermare su una seconda lega.

## Gli audit

Controlli fatti sul codice contro se stesso (`b19`, `b22`) e sul documento contro il codice
(`b23`). Oltre a quelli qui sotto hanno trovato puliti: `ADV_SPEC` contro lo schema, nessuno
scambio casa/trasferta su 43 metriche, nessuna fuga dal futuro nei cicli, le 1743 verità di
riferimento ricalcolate dal punteggio, gli invarianti dei mercati. I controlli sono in *Come
validare una modifica*.

### I fallback che non scattavano mai

`aggregaTeam` faceva `drib = zeroIf(drib, anyOk)` e **poi** `if (drib === null && d) drib =
…`: dopo `zeroIf` il test non è mai vero. Sette fallback su dieci su `/stats` erano codice
morto, e le medie venivano diluite con degli zeri (previsto/reale 0.63 su dribbling, controlli
sbagliati, palle perse). Ora `zeroIf` gira dopo i fallback. Controllo A.

### La doppia verita sullo shrinkage

`CMP_DC_SHRINK_TABLE` nel Comparatore aveva 10 valori su 10 diversi da `STAT_SHRINK_TABLE`
(erano pre-`b5`). Vive in `cmpDcPredict`, il percorso di riserva che si accende solo se l'hook
non espone `__PRED_STATS`. Ora usa la tabella del motore quando c'è, si annuncia nel log, e il
CSV esporta `Origine metriche avanzate` (`motore` / `riserva-k-motore` / `riserva-k-locali`).

### Le metriche che non erano di squadra

`defending.aerials` è il numero di duelli aerei **della partita**: identico fra casa e
trasferta nel 100% dei casi, e `predictStat` lo contava due volte. Corretto in
`defending.aerials_won` nel `b19`, nel Comparatore solo nel `b22`. Il suo `k` e la sua riga
nella Progressione Storica vanno ancora rifatti (vedi *Da fare*). Controllo D.

### L'etichetta di lega letta dal DOM

`cmpBuildResult` scriveva la lega leggendo il testo **attualmente selezionato** in
`#cmp-league`, che `cmpUpdateLeagues()` svuota a ogni cambio di paese: nei tre export del
06/09 il 59–88% delle righe aveva la lega sbagliata. Ora il nome si risolve dall'id della
partita (`cmpLeagueName(match.league_id)`), la dropdown è solo l'ultima rete, e l'export
dichiara la composizione del file nel log. I 25 CSV precedenti sono stati verificati puliti.
Controllo H.

### Il documento contro il codice

Il `b23` ha trovato quattro punti in cui questo file descriveva un motore diverso: il più
grosso era il campione di ruolo (vedi *Il campione di ruolo è un sottoinsieme*). Ha tolto
anche otto variabili riempite dal payload e mai usate e una funzione mai chiamata.
**`lamH_mix` e `lamA_mix` sembrano morte al linter e non lo sono**: le legge l'hook iniettato.
Prima di cancellare qualcosa segnalato come inutilizzato, cercarlo nell'hook e negli `onclick`
dei due `.html`. Controlli J e K.

### Le formule contro la loro definizione

Chiesto dall'utente l'11 novembre 2026: «controlla la rigorosità matematica delle formule e suggerisci eventuali correzioni»,
poi «sistema tutto il sistemabile». Ogni formula di `scanner.html` è stata riletta contro la sua definizione, e i punti dubbi
rifatti con conti a parte. `node strumenti/formule.js` li rifà tutti in un minuto, leggendo le funzioni da `scanner.html`:
prima gli invarianti (esce con 1 se uno non torna), poi i conti su casi tipo. Sono conti, non misure su partite vere: i
batch non erano nella sessione, e da lì PitchAPI e football-data non si raggiungevano.

**Cosa torna** (227 invarianti su 227; su una copia col tau dell'1-1 a `1 + rho` ne falliscono 15):
- la binomiale negativa e la matrice Dixon-Coles sommano a 1, la matrice non ha celle negative e `rho` non sposta i gol
  attesi (il taglio a 10 gol toglie 0.004 a lambda 3.2);
- l'Over 2.5 e le linee sopra non dipendono da `rho`;
- l'handicap asiatico somma a 1 su ogni linea, è monotono, −0.5 è l'`1` e +0.5 è l'`1X` della stessa matrice;
- l'inclinazione dell'Elo tiene il totale dei lambda al bit e arriva al bersaglio; la matrice allineata dà l'Over e il
  `log(p1/p2)` chiesti;
- la beta-binomiale dei corner somma a 1, e casa −0.5 è «più corner casa»;
- le combo di un tipo sommano al segno, i contrari a 1.

Letti e giusti anche: i tau del Dixon-Coles, l'Ordered Logit, il softmax del maestro, `QUOTE_COMB`, il rapporto
dell'arbitro (Gamma-Poisson), Shin, le doppie chance dalle fisse, le quote stimate.

**Cosa non torna**, per peso:

| cosa | dove | quanto | dove sta ora |
|---|---|---|---|
| una partita conclusa senza punteggio contata 0-0 | `buildGlobalElo`, `aggregaTeam` | sulla lega finta 0.8 punti di 1X2 | **corretta nel `b97`** (*Politica sui valori mancanti*) |
| il KNN conta il vantaggio campo due volte | `_knnCombine` | 1X all'80.0% dove la lega fa 70.0% | *Da fare*, 5: vuole la ricalibrazione rifatta |
| il pareggio fermo mentre il rating sposta `log(p1/p2)` | `_QPr` | 0.6–2.2 punti di pareggio | *Da fare*, 1: vuole una regola |
| la matrice dei gol che non segue il verdetto | `dcMat` col maestro | l'handicap −0.5 non è l'`1` | *Da fare*, 1: vuole una regola |
| `rho` stimato ai lambda medi | `estimateRho` | −0.10 esce −0.08; deviazione 0.035–0.058 | *Da fare*, 1 |
| la scala dell'Elo spiegata come sotto-dispersione | questo file, commento del JS | nessun numero cambia | **corretta nel `b97`** (*La scala dell'Elo*) |
| `rho` «scagionato» sull'Over | questo file | era un'identità | **corretta nel `b97`** (*Cosa è già stato provato*) |
| Markov non conserva i lambda | `markovFlow` | +1.5% di gol, +1.6 punti di pareggio | *Da fare*, 4 |
| shrinkage verso 1 con media vera 0.89 | `shrink` | attacco × difesa 0.88 a 5 partite, 0.82 a 30 | *Da fare*, 4 |
| `negBinK`, partite efficaci, possesso che non somma a 100 | | 0.3–0.8 punti; 30 partite ne valgono 19–23; ±1.8 punti | *Da fare*, 3 |
| retta dei binari non simmetrica, «Z-score» che non è uno z | | un punto su 100; solo il nome | *Da fare*, 5 |

**Perché quasi tutto resta in *Da fare*.** Le correzioni che spostano una probabilità toccano numeri misurati con una
regola registrata (il rating, il maestro, la ricalibrazione del KNN), e vogliono una misura su partite vere prima di
entrare. Nel `b97` è entrato solo quello che non stima niente: il punteggio mancante, e le due spiegazioni.

**Il metodo.** Uno `z` per partita non basta quando l'effetto cambia da lega a lega: vedi *Disciplina di calibrazione*,
punto 8.

## Il batch automatico

`strumenti/batch-auto.js` fa i batch senza telefono: apre `comparatore.html` in Chromium senza
schermo, da un server locale col `scanner.html` del repository accanto, restringe l'elenco delle
leghe a quelle chieste e lancia lo sweep del Comparatore. È il Comparatore vero, quindi ogni
riga porta il suo certificato di copia conforme come a mano. Le chiamate alla PitchAPI le
intercetta Node e le fa lui: la pagina non vede mai la chiave, e nemmeno lo script.

```bash
node strumenti/batch-auto.js --leghe "ITA:Serie A,Eredivisie,ENG:Championship" --stagioni 2023/2024,2024/2025,2025/2026
```

- `--leghe`: id o nomi di `leghe.json`, `PAESE:Nome` se il nome è ambiguo (`GER:Bundesliga`).
  `--stagioni` di default sono le tre con due stagioni alle spalle. `--out` di default è
  `batch/`, fuori da git.
- Ogni CSV si salva appena la sua stagione finisce, col nome che gli dà il Comparatore; una
  stagione che ha già il file si salta, quindi rilanciare riprende da dove era. Tutto il log del
  Comparatore va in `batch.log` nella stessa cartella; a schermo le righe che contano e, ogni
  minuto, a che partita è arrivato.
- **Serve la chiave, come credenziale API dell'ambiente**, non come variabile d'ambiente (quelle
  le legge chiunque usi l'ambiente). Nelle impostazioni dell'ambiente, *Credenziali API* →
  *Aggiungi credenziale*: tipo Bearer, sito `pitchapi-proxy.salvatorepampalone-sp.workers.dev`,
  header `X-API-KEY` **senza** prefisso, valore la chiave. Il proxy dell'ambiente la aggiunge a
  ogni richiesta verso quel sito, e il sito diventa raggiungibile anche con la rete su
  *Attendibili*. Fuori da un ambiente cloud la chiave si passa con `PITCHAPI_KEY`. Prima di
  aprire il browser lo script prova una chiamata e dice cosa manca. Node esce dal proxy
  dell'ambiente perché lo script si rilancia da solo con `NODE_USE_ENV_PROXY=1`.
- Il motore è quello della cartella di lavoro: su un branch che cambia `scanner.html` il batch
  misura il branch. La build è in testa al log e in ogni CSV.
- Una stagione vera dura ore (la Championship 2023/24, 557 partite, ne stimava quasi tre alla
  partenza): si lancia in background e si legge `batch.log`. Dopo ogni file,
  `python3 strumenti/elo-archivio.py <csv>` deve dire COINCIDE. I 404 si contano a parte
  («senza dati»): sono le `/advanced` delle stagioni che non le hanno, una chiamata su quattro,
  e quelle righe escono `riserva-k-motore` come a mano.
- **Le chiamate passano dal worker dello Scanner**, che nel piano gratuito di Cloudflare ne regge
  100.000 al giorno, azzerate a mezzanotte UTC, e sono le stesse che servono all'utente al telefono.
  L'11 ottobre 2026 i batch di Numeri (33.124 chiamate) e lo scarico dei tiri e della pressione (circa
  120.000) le hanno finite. Un giro grosso si divide su più giorni: `strumenti/tiri.py` si ferma da solo a
  `--tetto` chiamate (di default 25.000), e un batch automatico si stima prima, dal numero delle partite.
- **Se la prova iniziale dice 403 dal proxy** (`CONNECT tunnel failed, response 403`), la sessione gira in un
  ambiente che non ha la PitchAPI fra i domini permessi. L'11 novembre 2026 c'erano due ambienti con lo stesso
  nome, «Default»: uno con la credenziale della PitchAPI, football-data e Footiqo, uno senza. Da quello senza non
  partono batch né scarichi. Si fa quello che non vuole dati, e si dice all'utente di aprire la sessione
  nell'altro (o di dare ai due nomi diversi: con lo stesso nome non ci si può spostare dall'uno all'altro).
- Il batch vive nel computer della sessione: se la sessione resta inattiva il computer può
  essere spento, e con lui `batch/`. Ogni file finito va mandato all'utente appena salvato. Il 30
  ottobre 2026 è successo davvero: il controllo era scaduto, la sessione è rimasta ferma, e dieci minuti
  dopo il computer si è spento col batch a metà (i file già salvati sono rimasti). Come tenerlo vivo e
  come riprendere lo dice la skill `batch`.
- `--scritture` registra anche, per il primo giro di ogni partita, ogni scrittura a schermo del motore
  (`scritture.jsonl`), e i valori che il motore estrae da ogni partita dello storico (`dettagli.jsonl`). Lo
  `scanner.html` servito è strumentato come nel banco: il CSV resta in copia conforme. Serve a misurare quello che
  il CSV non porta (vedi *Le card di Numeri*).
- `--finto` sostituisce la PitchAPI con la lega finta del banco (`banco-parita.js` si può
  importare, ed esporta la sua `api`). Verificato così: il CSV di Serie A 2025/26 finto è
  identico riga per riga a quello del batch del banco, tranne l'ora di generazione, e l'Elo
  rifatto dal suo archivio coincide; la ripresa salta la stagione già fatta.

## Leggere un CSV del Comparatore

Prima di analizzare, sempre, in quest'ordine. I controlli su copia conforme, ID, stagione, `lgN`,
clamp e riserva li fa `python3 strumenti/controlla-csv.py <cartelle o file>`, che esce con 1 se
qualcosa non va (sui 77 file dei batch, 23.278 partite: niente da segnalare); l'Elo rifatto
dall'archivio lo controlla `strumenti/elo-archivio.py`.

- **Copia conforme.** In testa al file, `Copia conforme dello Scanner: N partite su M`; per
  partita, la riga `COPIA CONFORME DELLO SCANNER`. Una riga a NO non e' un errore (e' un A/B,
  o un giro con un'altra manopola), ma non va mescolata alle altre: il motivo e' scritto li'.
  I file precedenti al `b39` non hanno la riga; quelli del `b39` sono a storico 15, quelli
  dal `b40` a 30 come lo Scanner. I batch precedenti al `b39` sono a 30 ma con tre stagioni
  per file. Nei file del `b40` il tabellone dice «BASE DI LEGA ASSENTE» su gialli, tiri e
  corner quando la loro `Dispersione` è `--`: è il difetto corretto nel `b41`, e la base si
  ricostruisce da `Rif. lega …` con Poisson.
- **I-bis. `ID PARTITA` unici**, dentro il file e fra i file. `cmpSavedMatches` si accumula:
  export consecutivi si contengono (conteggi multipli di una giornata, 378, 756, 1134… sono il
  segnale) e la stessa partita può comparire due volte. Se le due righe hanno regimi diversi
  (`Scope: ruolo indipendente`) è un A/B da separare, altrimenti un doppione. Deduplica
  sempre.
- **H. La colonna `LEGA`**: ricostruisci la lega dai nomi delle squadre e confrontala.
- **I. `Origine metriche avanzate`**: se dice `riserva-*`, le sezioni *NUOVE METRICHE* e
  *METRICHE 0905-b4* sono da saltare, il resto del file resta valido. Sulle stagioni di Serie
  A 2021/22–2023/24 PitchAPI non serve `/advanced`: `riserva-*` sul 100% delle righe, e il
  motore gira con l'xG al posto degli NPxG.
- **Q. `lgN > 0`** su tutte le righe.
- **P. Il clamp dell'HFA**: su quante righe ha morso (`HFA: il clamp ha morso?`).
- **Il verdetto di parità** nel log dell'iniezione: manopole ai default o A/B dichiarato.

La sezione `TABELLONE (come lo stampa lo Scanner)` riporta le proposte nell'ordine dello
Scanner: per ogni `Tabellone #i`, Previsto = mercato e probabilita', Confidence = base rate
di lega, Reale = SI/NO, Esito = scarto e verdetto. La vecchia riga `GIOCABILE (>=55%)` si
chiama ora `PICK >=55% (regola del backtest, non il tabellone)`: era la soglia del file, e
aveva lo stesso nome di un verdetto del tabellone che vuol dire un'altra cosa.

Le confidence dell'1X2 (`Confidence Globale` e la colonna Confidence delle righe `1`, `X`, `2`)
dal `b53` sono la probabilità arrotondata; nei file fino al `b52` sono `CONF_1X2_TABLE` applicata
alla probabilità. Chi confronta file di build diverse le ricalcola dalla probabilità.

Dal `b77` le righe `1`, `X`, `2`, `Ambito: lambda casa/trasf. (ruolo)` e tutti i mercati gol (Over/Under, GG, multigol,
handicap, tabellone) sono del maestro. Non le righe Goal, NoGoal, Over 2.5 e Under 2.5 della sezione MERCATI 1X2, che fino al
`b94` sono rimaste della matrice di ruolo del motore (dal `b95` del maestro): nei file dal `b77` al `b94` il Goal e l'Over del
maestro si leggono da `GG (da matrice)` e dalla seconda `Over 2.5`, quella della sezione multi-linea. Dal `b95` il reale delle
statistiche di squadra (corner, tiri, gialli, falli…) è N/D quando `/stats` è arrivata vuota (vedi *Politica sui valori
mancanti*); nei file fino al `b94` lì c'è 0, e corner e tiri in porta entrambi a 0 lo riconoscono. `controlla-csv.py` dice su
quante partite il reale dei corner è N/D. L'1X2 e i lambda di ruolo del motore prima del maestro stanno nelle righe
`Maestro: 1/X/2 del motore` e `Maestro: lambda casa/trasf. del motore (ruolo)`, con `Maestro: attivo`. Chi misura il
motore di prima, o riallena il maestro, legge quelle: `strumenti/maestro.py` lo fa da solo. Gli strumenti del motore di
prima del maestro leggono invece `1`, `X`, `2` e i lambda di ruolo come se fossero del motore: `livello-gol.py`,
`motore-mercato.py`, `sorpresa-quote.py`, `dc-residui.py`, `markov-dc.py`, `rating-xg.py` e i `quote-*.py` del `b54`–`b62`
(`bookmaker`, `gol`, `matrice`, `tabellone`, `valore`, `debolezze`, `handicap`, `kappa`, `goal`). Dal 10 novembre 2026 si
fermano su un CSV col maestro acceso (`solo_motore` in `quote-bookmaker.py`). Prima no, e la loro prova di coincidenza non
bastava: sui CSV dal `b77` al `b94` diceva 21 punti e il test usciva lo stesso («PASSA»), su quelli dal `b95`, dove anche le
righe MERCATI sono del maestro, coincideva. `sorpresa-quote.py` legge `SORPRESA_TAB` dallo Scanner, che dal `b77` è del
maestro: sui CSV fino al `b76` il rischio sorpresa del motore va rifatto con la tabella del `b76` (`git show
8ec97dd:scanner.html`). Il capocannoniere di
Numeri usa i lambda di ruolo del motore, non quelli del maestro: `strumenti/numeri-schermo.py` li legge da quelle righe
(fino al 17 ottobre 2026 leggeva i lambda del maestro, e su un CSV dal `b77` dava 167 numeri diversi su 178).

Dal `b96` le righe `1`, `X`, `2` (e le doppie chance e le confidence dell'1X2) sono il maestro corretto dal rating dalle
quote passate, dove entra (vedi *Il rating dalle quote passate: la regola*, «Nello Scanner (`b96`)»); la matrice dei gol resta
del maestro. Le righe `Quote passate:` dicono se è entrato (`attivo`), perché no (`stato`), il rating (`log p1/p2`), le partite con
le quote delle due squadre, i nomi su football-data e l'1X2 del maestro prima del rating (`1/X/2 del maestro`). `qb.leggi_csv`
le legge in `pMa`, `yq` e `qp`; `strumenti/maestro.py --schermo` confronta il maestro con `1/X/2 del maestro`, e
`strumenti/quote-passate.py` usa `pMa` come maestro. `python3 strumenti/quote-passate.py --schermo <cartelle>` rifà rating e
1X2 dai file di football-data.

I file del `b82` hanno in più le righe `Pressione:` (lega attiva, rating, partite con la curva, maestro con la pressione) e,
nell'archivio in fondo, la colonna `PRESSIONE MEDIA`; dove `Pressione: maestro con la pressione` dice `si`, 1X2 e lambda
vengono dal maestro con la pressione. `python3 strumenti/pressione.py --schermo` li rifà. Dal `b83` non ci sono più.

Dal `b84` la sezione dei mercati statistici ha le righe di chi fa più corner (`Corner: piu' la casa`, `stesso numero`,
`piu' la trasferta`, `casa -1.5`, `casa +1.5`, e la quota della casa `s`): nella colonna Reale la differenza dei corner,
casa meno trasferta. `python3 strumenti/corner-differenza.py --schermo` le rifà dalle righe `Corner` (Previsto) ed `ELO
Diff (H-A)`.

Dal `b76` le righe `KNN 1`, `KNN X` e `KNN 2` sono le probabilità del KNN ricalibrate, e le righe dei corner
(attesi, linee Over, dispersione) vengono dal `λ` ristretto con la `k` fissa a 57.2 (vedi *Le card di Numeri: la
regola*). Chi confronta file di build diverse sui corner o sul KNN tiene separati quelli fino al `b75`.

Nei file fino al `b67` il Previsto di `Altezza Difensiva` (e delle altre metriche additive) è
`0,00` quando la squadra non ha dati, cioè sulle righe `riserva-*`: va letto come N/D. Dal `b68`
è N/D (vedi *Le statistiche previste*).

La sezione `FORMAZIONI` (dal `b43`) dice per ogni squadra se la formazione della partita
c'era e se era confermata, quante formazioni dello storico l'hanno misurata, e gli indici di
*Formazioni e assenze*. `Formazioni: partita bersaglio trovata` a `no` vuol dire che la
partita non è stata trovata nell'archivio né per data; `disponibile` a `no` che l'API non aveva
i titolari; `N/D` dappertutto che il motore caricato è precedente al `b43`.

La sezione `ARCHIVIO DI LEGA` (dal `b47`) sta **in fondo** al file e ha un'altra forma: una
riga per partita del database (tre stagioni, anche le non concluse, col punteggio vuoto), con
id, stagione, orario UTC, stato, squadre e gol. Dal `b97` una partita conclusa col punteggio
vuoto non entra nell'Elo; fino al `b96` contava 0-0. Il CSV non dice la build:
`strumenti/elo-archivio.py` dice quante ce ne sono e, se ce ne sono, prova prima la regola
del `b97` e poi quella di prima. Serve a rifare l'Elo fuori dal motore con
`strumenti/elo-archivio.py` (`buildGlobalElo` tiene le partite concluse prima del giorno
bersaglio, nell'ordine dell'archivio a parità di orario). Un lettore che scorre le colonne
delle partite si ferma alla riga che comincia con `=== ARCHIVIO`. Le righe `Elo: pendenza …`
nella sezione `ELO` sono il trend che sposta i lambda (vedi *Le neopromosse*).

La sezione `STANCHEZZA` (dal `b44`) dice quale stagione delle coppe europee è stata caricata,
quante competizioni su tre hanno risposto e quante partite c'erano, e per squadra i giorni di
riposo (tutte le gare e solo la lega), le partite nei 14 giorni prima, i giorni dall'ultima e
alla prossima partita europea. `competizioni europee caricate` sotto 3 vuol dire che un
archivio non è arrivato: quelle righe contano meno partite del vero.

Poi: ogni partita occupa **4 colonne** (Previsto, Confidence, Reale, Esito); le sezioni CASA e
TRASFERTA ripetono le stesse etichette (la seconda occorrenza è la trasferta); le
probabilità hanno una cifra decimale. Per ricostruire qualcosa fuori dal motore, fare **per
prima** la prova di coincidenza: ricalcolare un valore che il CSV già contiene e verificare
che coincida entro la quantizzazione (0.0005). Non verifica il motore, verifica la tua
trascrizione.

## Leggere il log del Comparatore

Quattro messaggi che sembrano bug e non lo sono (dal `b78` senza emoji; un errore comincia con `ERRORE:`):

- **`data fuori dallo storico caricato (…)`** e **`Nessuna partita per <data>`**: la data
  non è coperta dall'archivio scaricato (le stagioni le sceglie la dropdown, e l'API non ha
  ancora la stagione in corso). «Si gioca il *g±n*» vuol dire turno di sosta.
- **`Il V9.7 non ha esposto _V97_probs`**: `avviaScanner` è uscito prima della riga
  dell'hook. Quasi sempre è il guardrail «Storico insufficiente» su una **neopromossa** nelle
  prime giornate.
- **`RISERVA: le metriche avanzate NON vengono dal motore ma da cmpDcPredict`**, seguito
  da **`Estratti da 0/0 match storici`**: `R.predStats` era vuoto e nemmeno la riserva ha
  trovato partite. Nei backtest riusciti la riga è `→ Metriche avanzate: previste dal motore`.
- **«Hook iniettato dopo l'ensemble (fallback)»**: la riga della confidence ha cambiato forma
  e la confidence esce `null`. Questo invece è da guardare.

## Come validare una modifica

Non c'è una suite. Il minimo prima di committare:

```bash
# 1. sintassi: estrai il JS inline e passalo a node
python3 - <<'PY'
import io,re,os
for f in ('scanner.html','comparatore.html'):
    s=io.open(f,encoding='utf-8').read()
    js='\n;\n'.join(re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S))
    io.open('/tmp/'+f.replace('.html','.js'),'w',encoding='utf-8').write(js)
PY
node --check /tmp/scanner.js && node --check /tmp/comparatore.js

# 2. i cinque agganci testuali del Comparatore fanno ancora presa sul motore?
node -e '
const js=require("fs").readFileSync("/tmp/scanner.js","utf8");
const t=[["cache lega",  /(^|\n)\s*(?:let|var|const)\s+globalLeagueMatchesCache\s*=\s*\[\]\s*;?/],
         ["RAW_CACHE decl", /(^|\n)\s*(?:let|var|const)\s+RAW_CACHE\s*=\s*\{\}\s*;?/],
         ["RAW_CACHE save", /RAW_CACHE\[id\]\s*=\s*res;/],
         ["punto hook 1",   /(const\s+confidence\s*=\s*Math\.round\([^;]*;)/],
         ["punto hook 2",   /(const\s+m1\s*=[^;]*;\s*const\s+mX\s*=[^;]*;\s*const\s+m2\s*=[^;]*;)/]];
for(const [n,re] of t) console.log((re.test(js)?"OK  ":"KO  ")+n);
' # e le build: window.__SCANNER_BUILD deve coincidere con _bComp del Comparatore

# 3. il Comparatore stampa ancora come lo Scanner, in tutte le modalita' (~3 minuti)
node strumenti/banco-parita.js     # deve uscire con 0; MOBILE=1 per i 390px

# 4. le pagine si aprono senza errori in console
python3 -m http.server 8204 &
# poi Playwright (Chromium è preinstallato in /opt/pw-browsers/chromium):
# apri le tre pagine e raccogli pageerror + console error: zero errori e zero richieste
# fallite (leghe.json sta nel repository). A 390px, zero scroll laterale. Ogni id scritto
# da safeTxt/safeHtml deve esistere nel DOM.

# 5. le schermate dello Scanner a 390px, ogni scheda, scorrimento ed errori (~40 secondi)
node strumenti/schermate.js --out <cartella>            # lega finta; esce con 1 se qualcosa scorre; salva anche <nome>-prompt.txt
node strumenti/schermate.js --vera "Juventus|Atalanta|2026-09-20"   # PitchAPI vera, ~250 chiamate

# 7. se si tocca il motore prima del maestro: lo Scanner calcola il maestro come lo strumento? (~1 minuto, lega finta)
node strumenti/batch-auto.js --finto --leghe "ITA:Serie A" --stagioni 2025/2026 --out <cartella>
python3 strumenti/maestro.py --schermo <cartella>                     # esce con 1 se 1X2 o lambda escono dall'arrotondamento
python3 strumenti/corner-differenza.py --schermo <cartella>          # chi fa piu' corner (b84); esce con 1 se esce, o se non esce il controllo di potenza

# 6. se si toccano le card di Numeri: lo schermo dice i numeri della regola? (~2 minuti, lega finta)
node strumenti/batch-auto.js --finto --scritture --leghe "ITA:Serie A" --stagioni 2025/2026 --out <cartella>
python3 strumenti/numeri-schermo.py <cartella>                       # esce con 1 se un numero esce
```

**I controlli con nome**, da rifare quando si tocca la parte che riguardano. Ognuno ha
trovato un bug vero.

| | controllo | quando |
|---|---|---|
| A | nessuna variabile passata da `zeroIf`/`keepNull` è poi testata con `=== null` | si tocca l'estrazione |
| B | `media(previsto)/media(reale)` vicino a 1 per ogni metrica del CSV | dopo un backtest |
| C | il previsto di casa correla col reale di casa più che con quello di trasferta | dopo un backtest |
| D | il reale di casa e quello di trasferta non sono mai identici (metrica di squadra) | metrica nuova |
| E | `ADV_SPEC` contro `CMP_NEW_SPEC`/`CMP_ADV_KEYS`, campo per campo (confronta il percorso principale: fermarsi al primo `??` dà falsi positivi) | si tocca un getter |
| F | ogni `m.R.<chiave>` letta dal Comparatore è esposta da `_V97_probs` | si tocca l'hook o il CSV |
| G | le etichette in prima colonna del CSV (`mdl`, `uRows`, `scRows`, `statList`, `rowMkt`) sono uniche | sezione CSV nuova |
| J | le costanti scritte in questo file esistono nel motore con quel valore | si tocca una costante |
| K | `eslint` con `no-unused-vars` e `no-undef` sul JS estratto (attenzione a `onclick` e all'hook) | pulizie |
| L | leakage col controllo di potenza (ricetta sotto) | si tocca un filtro temporale o una fonte di dati |
| M | la curva dello stacco dà 0% / 9.0% / 37.6% / 79.7% a 30 / 83 / 240 / 826 giorni, e la tabella Elo ha media 1500 quando non ci sono pause né squadre entrate | si tocca l'Elo |
| N | da `__ELO_DEBUG_OVER`, `lamH0 + lamA0` identico al bit a `lamH + lamA` | si tocca l'inclinazione |
| O | gli strumenti del Comparatore leggono il ramo che il motore usa (`__ELO_DEBUG.lgModel` contro `__ELO_DEBUG_OVER.lgModel`) | si tocca una costante che sceglie un ramo |
| P | ogni clamp espone il grezzo e quante volte ha morso (HFA, `ELO_TILT_MAX`, `GOALS_SOT_CAP`) | clamp nuovo o toccato |
| Q | `__UNIT_DEBUG.lgN > 0` a ogni partita | nuovo percorso che chiama `avviaScanner()` |
| R | il debug si legge dall'oggetto risultato, non da `window` (che è dell'ultimo `k` di `CMP_K_LIST`) | confronti Comparatore/Scanner |
| S | `strumenti/banco-parita.js`: ogni scrittura a schermo del motore e ogni riga del CSV identiche allo Scanner, in tutte le modalita', e il certificato che dice NO nei controlli di potenza | si tocca il motore o il Comparatore |
| T | `node strumenti/formule.js --breve`: gli invarianti delle funzioni pure (somme a 1, handicap, Over 2.5 che non dipende da `rho`, bisezioni che arrivano al bersaglio, combo che sommano al segno) | si tocca la matrice, la binomiale negativa, l'inclinazione, la matrice allineata, i corner o le giocate |
| U | `node strumenti/punteggi-nulli.js <scanner di prima>`: una partita conclusa senza punteggio vale come tolta | si tocca un filtro sulle partite dell'archivio |

**Il giro completo senza rete.** Il motore gira per intero su dati finti, in Chromium, senza
PitchAPI:

1. Aprire **`comparatore.html`** (ha gli id DOM ombra che il motore si aspetta), leggere
   `scanner.html` via `fetch`, applicare **le stesse regex del Comparatore** e iniettare con
   `new Function`.
2. Popolare `window.globalLeagueMatchesCache` con un campionato sintetico. Funziona solo dopo
   la patch della cache: la variabile è dichiarata `let` e da fuori non arriva al motore.
3. Non sostituire `fetchMatchRaw` da fuori (dentro `new Function` le funzioni sono
   riassegnabili solo da dentro): precaricare
   `window.__RAW_CACHE[id] = [stats, lineups, advanced, events]` per ogni partita.
4. `setV` su `sel-league`/`sel-home`/`sel-away`, `avviaScanner()`, poi guardare `_V97_probs`,
   i `__*_DEBUG` e ogni nodo con `id` in cerca di `NaN`/`undefined`.

**Il controllo L, leakage.** Sul giro senza rete: una partita bersaglio, un'altra lo stesso
giorno, una il giorno prima. Drogare la bersaglio **una strada per volta** (prima il payload
in `RAW_CACHE`, poi il punteggio sull'oggetto partita) e verificare che l'oggetto risultato
resti identico bit per bit. Poi drogare quella del giorno prima e verificare che **cambi**
(controllo di potenza). Poi rifare tutto con `time_utc` senza `Z` in un browser a
Europe/Rome (`newContext({ timezoneId: 'Europe/Rome' })`).

**Due build a confronto.** Per una modifica che non deve spostare numeri, far girare vecchia e
nuova build sul giro senza rete, stesso seme e stessa partita, e diffare gli oggetti che
escono (`m1/mX/m2`, i quattro lambda, `probsOL`, `advRole`, i `__*_DEBUG`). È così che si può
dire «39 campi su 39 identici» invece di «compila». Per un refactoring puro (rinomine,
riformattazioni) basta il confronto di AST:

```bash
node -e '
const fs=require("fs"), acorn=require("/opt/node22/lib/node_modules/eslint/node_modules/acorn");
const get=p=>/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/.exec(fs.readFileSync(p,"utf8"))[1];
const norm=j=>JSON.stringify(acorn.parse(j,{ecmaVersion:2022}),
  (k,v)=>(k==="start"||k==="end"||k==="loc")?undefined:v);
console.log(norm(get("prima.html"))===norm(get("dopo.html")));
'
```

Quando si tocca il testo del JS si usa un parser, non un regex: `//` compare negli URL, `/*`
nelle stringhe, e i regex letterali del Comparatore verrebbero massacrati.

**Oltre al minimo**, quando si tocca il motore:

- simulare `aggregaTeam` con un payload `/advanced` finto e verificare che ogni coppia di
  `STAT_PAIRS` abbia la sua feature e che `predictStat` non torni `null` (ha trovato il bug
  delle metriche a segno negativo);
- controllare gli invarianti dei mercati: la matrice somma a 1; l'handicap asiatico somma a 1
  su ogni linea ed è monotono (AH −0.5 = `p1`, AH +0.5 = `p1 + pX`; **AH −0.75 sta fra −1 e
  −0.5**); le fasce multigol disgiunte sommano a 1; le probabilità Over decrescono con la
  linea; `negBinK` restituisce `Infinity` sui campioni non sovradispersi. Quando un invariante
  fallisce, sospetta prima del test. Dal `b97` li fa `node strumenti/formule.js --breve`
  (controllo T). `p1` e `p1 + pX` sono quelli **della matrice**: dal `b77` il verdetto a schermo
  viene da un'altra strada, e l'handicap −0.5 non è il suo `1` (vedi *Da fare*);
- riprodurre la matrice fuori dal motore (`calcDCMatrix` + `probsFromMatrix` in una ventina di
  righe di Python, alimentate coi lambda del CSV) per provare varianti offline, dopo la prova
  di coincidenza;
- dopo aver aggiunto una metrica ad `aggregaTeam`, controllare le liste che la devono
  contenere: dichiarazione, `myAdv`/`oppAdv`, `matchDetails`, `out.vals`, `OPT`,
  `out.features`, la mappa `pair` di `_base`, `STAT_PAIRS`. Una chiave in `OPT` senza array in
  `vals` fa esplodere `push` alla prima partita.

Le funzioni pure si testano in node estraendo la fetta da `const STAT_SHRINK_DEFAULT` a
`async function avviaScanner()`, con `globalThis.window = globalThis` in testa.

Il giro completo su una partita vera richiede rete verso PitchAPI: se non c'è, **dillo**
invece di dichiarare verificato quello che non lo è.

## Cronologia delle build

| build | cosa |
|---|---|
| `b2`–`b3` | shrinkage per metrica al posto dello 0.35 fisso; correzione residuale accesa, poi spenta perché non reggeva fuori campione |
| — | via i commenti dal JS (26% del codice), verifica per confronto di AST |
| `b4` | 34 metriche nuove da `/advanced` a zero chiamate in più, tipi `volume`/`additivo`, il Comparatore usa le previsioni del motore |
| `b5` | `STAT_SHRINK_TABLE` rifatta su 1133 partite, tre leghe |
| `b6`–`b8` | revisione UI: testo nero su nero, card morte, via il confronto col book e i resti del KNN, narrative che confrontano le due squadre |
| `b9` | `sum_sot` sui lambda gol; salto data dell'Elo reso continuo |
| `b10`–`b12` | mercati sui numeri; il backtest boccia metà del `b9`–`b10` per la baseline di coppia, poi la cura giusta |
| `b13`–`b14` | l'Elo entra nell'1X2 inclinando i lambda; cinque leghe, peso 0.75 |
| `b15` | le differenze fra leghe erano rumore; pendenze dentro la lega |
| `b16` | lo squilibrio prevede i cartellini: AUC 0.562 → 0.593 |
| `b17` | trovato il disallineamento di unità nel lambda; correzione pronta ma spenta |
| `b18` | la lega non arrivava mai al motore nei backtest |
| `b19` | audit: sette fallback morti, due tabelle divergenti, una metrica non di squadra |
| `b20` | l'Ordered Logit contava la casa due volte: soglie ristimate, peso 0; ensemble a due blocchi |
| `b21` | il completo batte il ruolo sull'1X2 (`ENS_SCOPE_W = 1`); l'etichetta di lega del CSV veniva dalla dropdown |
| `b22` | `rho` e sovradispersione scagionati; il muro dei gol è nel livello; `aerials` corretto anche nel Comparatore |
| `b23` | audit del documento contro il sorgente; il ruolo è un sottoinsieme; via il codice morto |
| `b24` | il taglio temporale non si fida più dell'orario (`_isPast`) |
| `b25`–`b26` | l'A/B del campione di ruolo diventa una casella, e risponde no |
| `b27`–`b28` | la UI dice quale ambito usa; il mega-prompt porta i verdetti misurati; telefono in verticale |
| `b29` | cambiare partita non costa più un ricaricamento |
| `b30` | la scala dell'Elo (1.25) e la curva dello stacco (τ 360) |
| `b31` | il peso dell'Elo si misurava sul ramo sbagliato |
| `b32` | il clamp sull'HFA mordeva in silenzio: ora si vede |
| `b33`–`b34` | parità Comparatore↔Scanner rimisurata sul percorso vero; via l'ultima copia cablata |
| `b35` | backtest su cinque stagioni: la timidezza è nel modello, non nell'Elo |
| `b36`–`b37` | le due costanti dello shrinkage misurate: nessuna si muove |
| `b38` | tabellone per scarto dal base rate, confidence 1X2 dalla tabella misurata |
| `b39` | il Comparatore stampa come lo Scanner in tutte le modalita': storico e stagione come lo Scanner, confidence e tabellone letti dal motore, certificato per partita, banco di prova `strumenti/banco-parita.js`. Motore invariato |
| `b40` | storico per squadra da 15 a 30 nello Scanner, il batch base dell'utente: le tarature `b24`–`b38` sono state misurate a 30. Il Comparatore lo segue da solo |
| `b41` | il campione in copia conforme (Serie A 2023/24–2025/26, 1134 su 1134): tarature `b30`–`b38` riconfermate, il clamp dell'HFA non morde mai (il 27.6% erano archivi corti). Due difetti corretti: i mercati sui numeri senza base quando la coppia non è sovradispersa (gialli sul 73% delle partite; proposta migliore +17.6 → +18.9), e `CONF_1X2_TABLE` piatta a 36 sugli esiti non scelti (ora parte da `[0,0]`) |
| — | le altre quattro leghe in copia conforme (5230 partite in tutto): tarature riconfermate in cinque leghe su cinque; due candidati registrati prima di vedere tre leghe; il riferimento dei mercati sui numeri sbaglia da lega a lega; il muro dei gol segue i gol per NPxG |
| `b42` | lo squilibrio sui tiri in porta (`SOT_ELO_B = 0.0030`), l'unico dei due candidati che ha passato il test. Il peso dell'Elo resta 0.75 / 1.25 |
| `b43` | le formazioni: chi manca rispetto all'undici abituale, capitano, allenatore nuovo, dalla formazione della partita e dai `/lineups` dello storico. Card e CSV, probabilità invariate; regola del test scritta prima del batch |
| `b44` | la stanchezza: giorni di riposo contando Champions, Europa e Conference League, partite in 14 giorni, coppa europea prima e dopo. Card e CSV, probabilità invariate; regola scritta prima del batch, da misurare sopra le formazioni |
| `b45` | la card dei giocatori: falli subiti e commessi, tiri, tiri in porta, gialli, gol, assist e contrasti per giocatore sulle ultime 30 partite, ultime 5 e tutte, da `/players` a richiesta. Fuori dal giro del motore; frequenze descrittive, non ancora misurate |
| `b46` | la formazione probabile: la card dice quando è solo l'ultimo undici, la salva nel browser e, con la confermata, mostra chi è uscito e chi è entrato rispetto alla probabile. Solo a schermo |
| `b47` | le neopromosse sono sopravvalutate (−5.9 punti di vittoria 1 contro 2, quattro leghe su cinque): il CSV porta l'archivio di lega e la pendenza dell'Elo, per rifare l'Elo fuori dal motore identico al bit. Probabilità invariate; regole per l'ingresso delle neopromosse e per i pesi dell'Elo scritte prima del batch |
| `b48` | l'ingresso delle neopromosse nell'Elo: entrano al livello delle squadre uscite, chi torna dalla serie inferiore regredisce verso quel livello, la pendenza non legge più le regressioni. Registrato prima del batch, passato sulle cinque leghe e sulle tre nuove. Formazioni e stanchezza non passano; il peso dell'Elo resta 0.75 / 1.25. Batch automatico da `strumenti/batch-auto.js` |
| `b49` | le tabelle col `b48`, dal batch automatico delle cinque leghe (5230 partite in copia conforme): il motore vero fa −0.00367 di logloss 1 contro 2 come previsto, e la pendenza di calibrazione scende da 1.143 a 1.053. `CONF_1X2_TABLE` e `EDGE_BANDS` restano; la card delle soglie del pick mostra le cinque leghe col `b48`. Due voci nuove: il guadagno delle fasce per famiglia di mercato, e la coda alta della selezione contro le neopromosse. Probabilità invariate |
| `b50` | il tabellone per famiglia di mercato: regola registrata, e ordinare per guadagno atteso non sceglie meglio (+0.12 ±0.29 sulla prima proposta, tre leghe su cinque), quindi l'ordine resta per scarto; l'etichetta di ogni riga dice quanto rende il suo tipo di mercato (1X2 FORTE +27.5, gol +1.0, numeri +7.2). A 390px il tabellone non esce più di lato, e il banco lo controlla. Probabilità e CSV invariati |
| `b51` | il mega-prompt riscritto per le due cose che servono all'utente, decidere cosa giocare e capire la partita: sintesi in cima, poi la partita, il perché delle proposte e i rischi. Aggiunti il pick con la sua fascia, i rischi calcolati e la stanchezza come contesto; tolti Ordered Logit, KNN e correzione residuale (peso 0), numeri vecchi e una frase rotta. Le soglie del pick in una costante sola (`PICK_RESA`) per card e prompt. Il banco controlla che il prompt non sia vuoto né rotto. Probabilità e CSV invariati |
| `b52` | le tre leghe nuove col `b48` (3495 partite in copia conforme): la coda alta contro le neopromosse non si ripete (−0.3 ±2.0, voce chiusa); le soglie del pick e `CONF_1X2_TABLE` non reggono fuori dai cinque campionati, quindi card e mega-prompt lo dicono e per Championship, Eredivisie e Liga Portugal danno le rese misurate a parte (`PICK_RESA.leghe` / `fuori`); il `b48` sul motore vero fa quello che la ricostruzione prevedeva; i due muri dei gol e il riferimento dei mercati sui numeri si ripetono. Registrato il test della confidence nuda su quattro leghe mai aperte. Probabilità e CSV invariati |
| `b53` | la confidence dell'1X2 è la probabilità del motore (`CONF_1X2_MODE = 'nuda'`): registrato prima, sulle quattro leghe mai aperte (2. Bundesliga, First Division A, Premiership scozzese, Super League svizzera, 3202 partite in copia conforme) batte la tabella del `b38` in quattro su quattro, −0.00220 di Brier (`z = −4.09`). Le quattro leghe entrano in `PICK_RESA.fuori`. Probabilità invariate; nel CSV cambiano solo le confidence dell'1X2 |
| `b54` | le quote del bookmaker: regola registrata prima di scaricarle, e passata. Su 11.902 partite di dodici leghe (quote di chiusura di football-data.co.uk), stimata su undici leghe e misurata sulla dodicesima, la combinazione motore + mercato prende il 52.99% contro il 51.04% del motore (+1.95, `z = +7.00`), logloss meglio in 12 leghe su 12; il merito è del mercato, e dato il mercato il motore pesa meno di zero. Card «Con le quote del mercato» (facoltativa), soglie con le quote uguali in tutte le leghe, blocco nel mega-prompt, sei casi nel banco, `strumenti/quote-bookmaker.py`. Senza quote probabilità, tabellone e CSV invariati |
| `b55` | le quote automatiche: lo Scanner le prende da football-data.co.uk attraverso il worker Cloudflare (strada `/quote/`, `strumenti/worker-quote.js`), chiusura per le partite giocate e quote della settimana per le prossime, in 30 leghe. Trova la partita per data e somiglianza dei nomi: nessuna sbagliata su 11.902 partite delle dodici leghe e 6.339 di diciotto leghe mai guardate. Riempie i campi solo se sono vuoti. `strumenti/quote-nomi.js`, e il banco con un file di quote finto e il controllo di potenza. Senza quote, e nel Comparatore, niente cambia |
| `b56` | due testi vecchi corretti: la nota di lega in cima all'analisi legge `PICK_RESA` (le cinque leghe e le sette di fuori, col motore `b48`) al posto di `LEAGUE_STATS`, una tabella del primo caricamento che dava la Serie A al 49.8% sul segno; le leghe mai misurate lo dicono. La nota sotto le confidence dice che sull'1X2 la confidence è la probabilità (dal `b53`). Probabilità, tabellone e CSV invariati |
| `b57` | le quote dell'Over/Under 2.5: regola registrata prima, due test passati su tre. Su 11.222 partite di undici leghe, fuori lega, l'Over con le quote fa −0.0131 di logloss (`z = −8.49`) e il Goal dalla matrice allineata a Over e 1X2 con le quote −0.0068 (`z = −6.00`), tutti e due in 11 leghe su 11; il Goal col solo 1X2 non passa. Due campi nella card (riempiti da soli dove football-data li ha, 18 leghe), la tabella dei gol con le quote (Over/Under 1.5, 2.5, 3.5, Goal/NoGoal), le doppie chance con le quote, il blocco nel mega-prompt; `strumenti/quote-gol.py`, dieci casi delle quote nel banco. Senza quote, e nel Comparatore, niente cambia |
| `b58` | il tabellone con le quote: regola registrata prima, e passata sulle sette leghe di cui il tabellone non era mai stato guardato. La proposta in cima rende +14.6 punti sopra il giocarla alla cieca contro +12.9 del motore (+1.73, `z = +3.55`, 7 leghe su 7; cinque campionati +19.2 contro +16.8). Con le quote dell'1X2 il tabellone si ridisegna con le probabilità con le quote (anche Over/Under e Goal se c'è l'Over; i numeri restano del motore) e con le rese misurate su quelle (`EDGE_BANDS_QUOTE`), e lo stesso fa il tabellone del mega-prompt. `strumenti/quote-tabellone.py`. Senza quote, e nel Comparatore, niente cambia |
| `b59` | la grafica nuova, chiesta dall'utente: barra in alto e barra delle sezioni fissa, il verdetto 1X2 in tre riquadri con una barra, le card di approfondimento che si aprono a richiesta (sul telefono la pagina di un'analisi passa da 20.483 a 8.279 px), il tabellone più stretto a 390px. Motore, numeri e i 233 id di prima invariati; banco con 0 scritture diverse su 190 e 0 righe su 122 in ogni modalita'. Trovato strada facendo: nel Comparatore `getElementById` non torna mai `null` (contratto, punto 12) |
| `b60` | la card dei giocatori ridisegnata, che dopo il caricamento restava una tabella a cinque colonne («22/27» andava a capo a 390px): il mercato a pastiglie, una lista per squadra col suo colore, `XI` per i titolari di oggi, le ultime 5 a pallini, la frequenza con una barra; una barra di avanzamento durante lo scarico e il bottone che dice quante partite riprovare. Numeri e ordine invariati; banco con 0 scritture diverse su 190 e 0 righe su 122 |
| `b61` | la card delle formazioni ridisegnata: un riquadro per squadra col suo nome, lo stato della formazione in cima, chi manca con i nomi (dallo storico già scaricato, nessuna chiamata in più), il confronto con la probabile, cambi, capitano e allenatore, la stanchezza in tre riquadri. Prima era una tabella a tre colonne che a 390px spezzava le parole. Numeri e CSV invariati; banco con 0 scritture diverse su 190 e 0 righe su 122 |
| `b62` | con le quote dell'1X2 e dell'Over, risultati esatti, multigol e handicap asiatico vengono dalla matrice dei gol allineata al mercato: regola registrata prima, passata su 4.849 partite mai viste (League One, League Two, Süper Lig 2023/24–2025/26 e il 2026/27 di dieci leghe), −0.0396 / −0.0602 / −0.0176 di logloss, `z` −8.60 / −8.93 / −4.80, 4 blocchi su 4. La ricalibrazione del Goal con le quote non passa (`z = −0.57`). Il riferimento di lega vero dei mercati sui numeri, misurato dai CSV, vale poco e non entra. `strumenti/quote-matrice.py`. Senza quote, e nel Comparatore, niente cambia |
| `b63` | il livello dei gol: i lambda di ruolo moltiplicati per `GOALS_LEVEL = 1.051` (il lambda stava in media il 5% sotto i gol veri). Regola registrata prima, passata su 6.472 partite di nove leghe mai aperte (Austria, Danimarca, Messico, Norvegia, Svezia, MLS, Giappone, Argentina, Brasile): Over 2.5 + Goal −3.80‰, `z = −2.99`, 6 leghe su 9; Over previsto 49.0 → 52.3% contro 52.8% reale. L'1X2 non cambia. Rimisurate le rese dei gol nel tabellone; la retta dei binari regge. Il CSV esporta il fattore. `strumenti/livello-gol.py` |
| `b64` | l'avviso di sorpresa, chiesto dall'utente: sotto il verdetto 1X2 il rischio che vinca lo sfavorito, ALTO / medio / basso, con le frequenze misurate su 23.278 partite di 24 leghe; ALTO (una partita su sei) quando modello ed Elo indicano favoriti diversi e lo sfavorito ha il 25% o più, e lì lo sfavorito vince il 33–39%. Anche nel mega-prompt. Prima, un rating delle squadre sugli xG di tutta la lega: regola registrata, −5.53‰ nell'esplorazione e −2.00‰ (`z = −1.19`, 5 leghe su 10) sulle leghe del test, non passa. Probabilità e CSV invariati. `strumenti/rating-xg.py`, `strumenti/sorpresa.py` |
| `b65` | la giornata, chiesta dall'utente: un bottone analizza tutte le partite del turno di una lega dalla data scelta, ognuna col giro completo dello Scanner, e poi si passa dall'una all'altra con le frecce, a cache calda (nessuna chiamata); in cima l'elenco con 1X2, pick, rischio sorpresa e proposta in cima, ordinabile. Il mega-prompt chiede un'analisi completa (700–1200 parole, una sezione in più sugli scenari) invece di quattro sezioni con un tetto di righe. Nessun numero cambia: il banco ritrova ogni partita della giornata identica all'analisi singola, 191 scritture su 191 |
| `b66` | la grafica riordinata nello stile di prima, scelta dall'utente fra sei proposte: il riquadro «In breve» (pick e quante volte esce, rischio sorpresa, tre proposte migliori, formazioni), l'analisi in sette schede invece che una pagina sola, il tabellone a elenco con le proposte senza verdetto chiuse sotto; sottotitolo, forma, memoria della cache, note e giornata riordinati. Nessun numero cambia: il banco vede 4 scritture diverse col `b65`, tutte di forma, 0 righe del CSV, e misura ora scheda per scheda |
| `b67` | la giornata sul computer: l'elenco a due colonne si riempie dall'alto in basso invece che per righe (leggendo una colonna l'ordine per orario sembrava sbagliato), con un'intestazione per ogni giorno; l'ordine si calcola sull'orario come numero. Sul telefono era già giusto (rifatto sulla PitchAPI vera su cinque leghe). Nessun numero cambia: col `b66` 0 scritture diverse su 191, 0 righe del CSV |
| `b68` | due correzioni rimaste sul ramo dell'audit del 23 settembre, mai unito (il resto era già stato rifatto nel `b39`, `b41`, `b50`, `b51` e `b56`): `predictStat` riconosce «nessun dato» da `nValid` e non dal valore, quindi le quattro metriche additive senza dati sono N/D invece di «previsto 0» e un avversario senza dati non entra più come concesso 0; il Comparatore azzera i nomi che il motore caricato non ha. Nessuna probabilità cambia: col `b67` 0 scritture diverse su 191, una sola riga del CSV (il certificato) |
| `b69` | la grafica «Nocturne» del progetto Claude Design dell'utente, fatta uguale e completata con le schermate che il disegno non aveva: token nuovi, Inter e icone Phosphor in locale, il setup col database chiuso in una riga, l'anello dell'analisi in corso (legge il registro del motore), il dock con Partita, Tabellone, Squadre, Numeri e Altro, «In breve» col pick grande, il tabellone a righe con la barra dalla base di lega, Numeri a fisarmonica col numero chiave, la giornata a scheda scorrevole; le animazioni del pacchetto, spente col movimento ridotto. Anche la home e il Comparatore (righe con l'esito a icona, via gli sfondi chiari illeggibili). Nessun numero cambia: col `b68` 10 scritture diverse su 191, tutte di forma, una riga del CSV (il certificato); il banco gira col movimento ridotto e misura dock, foglio Altro e sotto-schede |
| `b70` | il rischio sorpresa con le quote, notato dall'utente: fino al `b69` il riquadro restava quello del motore anche con le quote, e nelle partite ALTO il 43.7% delle volte dava come sfavorita la squadra che il pick con le quote, subito sopra, dava vincente. Con le quote dell'1X2 il riquadro, la giornata (pastiglia, ordinamento, conteggio) e il mega-prompt dicono il rischio delle quote, da una tabella misurata sulle probabilità con le quote (`SORPRESA_QUOTE_TAB`, 11.902 partite di 12 leghe): lo sfavorito con le quote al 30% o più vince il 31.2%, quindi con le quote il rischio non arriva mai ad ALTO, e il disaccordo fra modello ed Elo non c'entra più. Senza quote niente cambia. Banco: col `b69` 0 scritture diverse su 191, una riga del CSV (il certificato); «In breve» controlla anche il rischio, e il controllo di potenza fallisce dove deve |
| `b71` | l'accordo fra modello ed Elo torna nel rischio sorpresa con le quote, chiesto dall'utente («l'interazione fra Elo e probabilità mi piaceva»): nel `b70` con le quote il riquadro aveva solo la fascia dello sfavorito. `SORPRESA_QUOTE_TAB` ha le celle per accordo e disaccordo, contate sulle 11.902 partite con le quote come la tabella del motore; con le quote il disaccordo pesa poco (sfavorito al 30% o più: 30.7% contro 31.5%), quindi ALTO continua a non uscire. Banco: col `b70` 0 scritture diverse su 191, una riga del CSV (il certificato) |
| `b72` | il mega-prompt riletto contro il motore e le misure, chiesto dall'utente: le regole di affidabilità delle statistiche previste rimisurate sulle 23.278 partite dei batch (`strumenti/stat-previste.py`; i duelli aerei, contrasti, intercetti e duelli vinti passano a «non usarle», la PPDA a «reggono bene»); l'Elo che sposta anche il Goal, non solo l'1X2; la quota degli xG da palla inattiva detta col suo nome e N/D senza dati; «Gol per xG» generale nella sezione generale; il tabellone che distingue le rese dei gol senza e con le quote. Nessun numero a schermo cambia: col `b71` 0 scritture diverse su 191, una riga del CSV (il certificato). Due voci nuove in *Da fare*: `STAT_SHRINK_TABLE` troppo stretta (pendenze della differenza 1.3–1.5) e i duelli aerei |
| `b74` | le rese del pick lega per lega fuori dai cinque campionati, chieste dall'utente dopo tre batch di leghe mai viste (33 file, 7.645 partite in copia conforme, solo descrittivi: pick 48.7%, sopra il 55% 62.1% contro il 66.0% della card, sorpresa e livello dei gol che reggono, le etichette dei numeri che promettono troppo). `PICK_RESA.fuori` da 7 a 38 leghe: le 19 dei batch nuovi e le 12 dei batch del `b61` e del `b62` con almeno 50 partite col pick sopra il 55%. Lì la nota di lega, «In breve» e il prompt dicono quanto esce il pick invece di «lega mai misurata» (nota e prompt anche col ±2se e le stagioni); la card delle soglie dice l'intervallo. Probabilità invariate: col `b73` 0 scritture diverse su 191, una riga del CSV (il certificato) |
| `b73` | il catalogo delle leghe rifatto da `/leagues` della PitchAPI, dopo la domanda dell'utente sulla Bundesliga: `leghe.json` era la copia di settembre e non aveva il 2026/27 di Bundesliga, Champions ed Europa League (e di India e Thailandia), quindi lo Scanner non poteva analizzarlo. Ora 77 leghe invece di 42, nessuna tolta; le stesse nelle due copie di riserva dentro Scanner e Comparatore. Le 35 leghe nuove non sono misurate; Cina, Finlandia, Irlanda e Romania hanno le quote automatiche (1.736 partite su 1.736 agganciate, nessuna sbagliata). `strumenti/catalogo.js` per rifarlo. Nessun numero cambia: col `b72` 0 scritture diverse su 191, una riga del CSV (il certificato); sulla PitchAPI vera Augsburg – Bayern del 10/10/2026 (Bundesliga 2026/27) e FCSB – Oţelul (Liga I) analizzate con le quote automatiche, 0 px |
| `b75` | la card «Primo gol» con una quota fissa dei gol nei primi 30 e 45 minuti (0.268 e 0.446) al posto di quella presa dai minuti dei gol delle due squadre, chiesta dall'utente dopo la misura del 10 ottobre (la card non distingueva le partite, AUC 0.51, e la quota delle squadre era rumore). Regola registrata e unita su main prima di scaricare i gol del test; su 11.633 partite di 36 leghe dei batch del `b61`, del `b62` e del `b73` la somma delle due logloss scende di 7.30‰ (`z = −4.93`), 29 leghe su 36, e la card diventa calibrata. Manopola `PRIMO_GOL_QUOTA` (`'squadre'` torna a prima). Col `b74` 2 scritture diverse su 191 (i due numeri della card), una riga del CSV (il certificato); `strumenti/primo-gol.py` |
| `b76` | le card di Numeri corrette, chieste dall'utente dopo la misura dell'11 ottobre («non può essere così scarsa la matematica»): restringimenti James-Stein, Gamma-Poisson e Dirichlet e ricalibrazioni logistiche per rosso, corner, minuti dei gol, cecchino, palla inattiva, efficienza, recuperi e Choke Index, modulo, ultime 3 e 5, stile, giudizio della fortuna, capocannoniere e KNN. Regola registrata e unita su main prima di aprire i dati del test; su 3.976 partite mai aperte per Numeri passano tutte e 17, da `z` −2.7 (corner) a −17.1 (recuperi). I numeri diventano onesti, non più informativi: rosso e corner valgono quanto la frequenza della lega. Manopola `NUMERI_CORREZIONI` (`'no'` torna a prima). Col `b75` 41-42 scritture diverse su 191, 10-19 righe del CSV (KNN, corner, tabellone, certificato); `strumenti/numeri-correzioni.py`, `strumenti/numeri-schermo.py` |
| `b77` | il maestro mercato: senza quote, l'1X2 e la matrice dei gol escono da una ridge che dalle 65 variabili del motore stima quello che il mercato direbbe, imparata sulle quote di chiusura di 14 leghe (16.071 partite). Chiesto dall'utente («sei tu che devi cercare in lungo e largo una soluzione»), dopo una ricerca che ha scartato COM-Poisson, pi-rating, Dixon-Coles di lega sui gol e il ritmo dei gol per punteggio e minuto. Regola registrata e unita su main prima del test; sui risultati di 33 leghe mai usate (13.592 partite) 1X2 −4.37‰ (`z = −5.30`, 25 su 33) e risultato esatto −13.41‰ (`z = −8.88`, 31 su 33). Rimisurate `PICK_RESA` (pick 52.7 → 53.3%, ≥65% 73.3 → 76.0%), `SORPRESA_TAB`, `EDGE_BANDS` (gol GIOCABILE +7.4 → +13.2), `QUOTE_RESA` e `QUOTE_OU_RESA`; con le quote non cambia niente. Manopola `MAESTRO` (`'no'` torna a prima); `strumenti/maestro.py` (`--allena`, `--prova`, `--rimisura`, `--schermo`). Col `b76` 48 scritture diverse su 201 (10 sono gli id nuovi), 38-42 righe del CSV; sulla PitchAPI vera Juventus – Lazio dell'8 febbraio 2026 senza errori, 0 px |
| `b78` | la grafica con le regole di taste-skill (`redesign-existing-projects` e `design-taste-frontend`), chiesta dall'utente perché «non sembri slop»: Geist e Geist Mono al posto di Inter, zinc neutro scuro e chiaro (automatico o scelto, per le tre pagine) con un solo accento smeraldo al posto del blu-viola, forme fisse (12, 8, 6, 2 px), etichette in tondo, niente passi numerati, emoji, lineette lunghe, aloni, rimbalzi, onda al tocco né numeri che contano; animazioni solo di transform e opacity, spente col movimento ridotto. Nella home lo scarico di tutte le statistiche di una partita (12 endpoint della PitchAPI in un CSV per Excel e un JSON). Numeri invariati: col `b77` 8 scritture diverse su 201, tutte di testo, e il certificato; schermate in scuro e in chiaro, lega finta e Juventus – Lazio vera, 0 px |
| `b79` | le regole di impeccable sopra quelle di taste, chieste dall'utente («correggi il sito, vedi se sistema anche le animazioni»): audit col rilevatore anche sulla pagina dopo un'analisi (`schermate.js --istantanee`), poi i contrasti da 4.5:1 nel tema chiaro (varianti per il testo dei colori di dato), testo mai sotto i 12 px, la lega accanto alla data invece che sopra il titolo, i menu del setup senza `--` e non tagliati, l'icona della home accanto al titolo. Le animazioni: via le cascate a ogni cambio di scheda (dissolvenze da 220 ms), un solo momento d'autore (il verdetto che si compone a fine analisi), il manubrio del tabellone che si stende dalla base, e il movimento ridotto che tiene le dissolvenze invece di spegnere tutto. Numeri invariati: col `b78` 0 scritture diverse su 201, una riga del CSV (il certificato); il rilevatore sulla pagina analizzata da 48 segnalazioni a 0 |
| `b80` | le pagine da app sul telefono e le animazioni rifatte con le skill di Emil Kowalski (`mobile-native`, `animate`, `review-animations`), chieste dall'utente. Telefono: niente lampo al tocco, hover solo col mouse, campi da 16 px (iOS non ingrandisce più), `touch-action: manipulation`, testo dei controlli non selezionabile, niente pull-to-refresh (una ricarica buttava via l'analisi), barra di stato del colore del tema, tastiere giuste, aree sicure laterali. Animazioni: le curve di Kowalski, cambio di scheda istantaneo, pressione in 160 ms, il foglio «Altro» come un drawer interrompibile che si chiude anche trascinandolo, a fine analisi una scaletta da 50 ms, progresso lineare, movimento ridotto con opacità invece di spostamenti. Numeri invariati: col `b79` 0 scritture diverse su 201, una riga del CSV (il certificato) |
| `b81` | le animazioni potenziate dove la frequenza lo permette, chieste dall'utente («anche rallentandole oltre ad aggiungerne altre, sempre secondo le regole di Kowalski»): sette proposte di `find-animation-opportunities`, tutte. Il foglio «Altro» sale in 500 ms e, lasciato prima della soglia, torna con una molla che parte dalla velocità del dito (curva `linear()` calcolata nella pagina); l'anello esce in 250 ms e l'entrata della partita parte 150 ms dopo, con una scaletta da 70 ms e le proposte una per una (870 ms in tutto, nel `b80` 550; nella giornata la versione corta); la partita della giornata si scorre col dito, con resistenza agli estremi e molla; le fisarmoniche si aprono in altezza (200 ms, dove il browser lo sa fare); a fine giornata i numeri a scaletta e una spunta che si disegna; la home entra a scaletta. Cambio di scheda e pressione restano come nel `b80`. Numeri invariati: col `b80` 0 scritture diverse su 201, una riga del CSV (il certificato); 16 controlli delle animazioni in Chromium superati, il rilevatore a 0 |
| `b82` | il rating di pressione nel maestro, scelto dall'utente dopo una prova di poche chiamate per lega: la curva `/momentum` della PitchAPI c'è in 42 leghe su 77 (`strumenti/momentum-copertura.py`), e solo lì lo Scanner la scarica (una chiamata per partita dell'archivio di lega la prima volta, poi nel browser), calcola il rating corretto per l'avversario e usa il maestro a 66 variabili della regola registrata (test: 1X2 −0.54‰, `z = −2.56`; risultato esatto −0.65‰, `z = −2.66`). Altrove resta il maestro del `b77`. Manopola `PRESSIONE` (`'no'` torna a prima). Rimisurate `PICK_RESA` (≥55% 66.6% su 36% del calendario), `SORPRESA_TAB` (ALTO con lo sfavorito al 35% o più) e `EDGE_BANDS` di 1X2 e gol. Il CSV esporta il rating e, nell'archivio, la pressione di ogni partita; il banco la rifà da lì con la regola scritta da capo, e `strumenti/pressione.py --schermo` rifà rating e maestro dai CSV |
| `b83` | tolta la pressione, chiesto dall'utente dopo averla vista in uso («un minuto e mezzo e chiamate in più per nulla che me ne faccio?»): alla prima analisi di ogni lega con la curva costava circa 1.100 chiamate e un minuto e mezzo, per −0.54‰ di logloss 1X2 e le prese del pick ferme. Il codice torna quello del `b81`: nessuna chiamata a `/momentum`, il maestro del `b77` in tutte le leghe, `PICK_RESA`, `SORPRESA_TAB` ed `EDGE_BANDS` del `b77`, il CSV e il banco senza la pressione. Restano la nota «Con le quote» dei risultati esatti come `details` (trovata dal rilevatore nel `b82`) e gli strumenti della misura; lo Scanner cancella all'apertura le curve salvate nel browser dal `b82`. Col `b82` 3 scritture diverse su 202 (`mdl-pres`, rischio sorpresa e tabellone), una riga del CSV (il certificato) |
| `b84` | chi fa più corner, il test registrato del 16 ottobre 2026 passato sui batch del `b74` (corner 1X2 −48.7‰ contro la frequenza della lega, `z = −14.79`, 23 leghe su 24) e messo nello Scanner come diceva la regola: il totale dei corner diviso fra le due squadre con una beta-binomiale, dai corner previsti e dall'Elo, nessuna chiamata in più. Nella card dei corner il corner 1X2 e l'handicap della casa; nel tabellone più corner la casa, più corner la trasferta, casa −1.5 e trasferta −1.5, con le rese misurate prima su 24 leghe e sul `b74` (FORTE +26.6, GIOCABILE +13.7, MARGINALE +6.6); una riga nel mega-prompt; le righe nel CSV e le chiavi in `cmpTabHit`. Manopola `CORNER_DIFF` (`'no'` torna a prima); `strumenti/corner-differenza.py --rese` e `--schermo` |
| `b85` | l'arbitro sui gialli in Serie A e LaLiga, il test registrato del 5 ottobre 2026 messo nello Scanner come diceva la regola: un campo nel setup per il nome dell'arbitro designato (la PitchAPI non lo dà prima del fischio), e i gialli attesi per `R^b`, con `R` il suo rapporto sulle ultime 80 partite nella lega prima del giorno e `b` 0.96 / 0.72. Il rapporto viene da `arbitri.json`, costruita dalla PitchAPI (3.940 partite dal 2021/22, `strumenti/arbitri-tabella.py`), non da Footiqo: il test rifatto con lei passa ancora (−18.5‰ sul conteggio dei gialli, `z = −2.97`, meglio in tutte e due). Le rese dei gialli nel tabellone restano dentro le etichette. Manopola `ARBITRO` (`'no'` torna a prima). Col `b84` 1 scrittura diversa su 204 (la nota dell'arbitro), una riga del CSV (il certificato); il banco ha il caso dell'arbitro col suo controllo di potenza |
| `b86` | il mega-prompt riletto contro il motore e le misure, chiesto dall'utente («dà un sacco di info mezze e mezze o sbagliate»): col maestro non «decide l'Elo» (su Juventus – Atalanta il maestro stava col modello, 80.6% contro Elo 60.5% e modello 82.5% su 1 contro 2), le righe RUOLO / GENERALE dell'1X2 tolte (il rendimento in casa della singola squadra non aggiunge niente), «maestro» al posto di «motore» per i numeri senza quote, la base di `predictStat` detta per quello che è (la coppia), «Occasioni create» tolte (erano i key passes), il trend dell'Elo tolto (non prevede), gol attesi, Over, Goal e falli aggiunti con quanto valgono, i mercati sui numeri che rendono meno dello scarto, le proposte sotto la base di lega separate dal rumore, cosa il verdetto non sa, regole contro le statistiche usate per correggere il verdetto; «dell'Atalanta». Nessun numero a schermo cambia: col `b85` 0 scritture diverse su 204, una riga del CSV (il certificato). `strumenti/schermate.js` salva anche il testo del prompt |
| `b87` | gli indisponibili, chiesti dall'utente: in Squadre una sotto-scheda con la rosa delle ultime 5 formazioni e una casella per giocatore, che un tocco barra; i segni restano nel browser per la partita e vanno nel mega-prompt fra i rischi (nomi, partite da titolare, gol, peso sull'undici abituale), mai nelle probabilità (l'indice delle assenze non è passato: −0.4‰, `z = −0.72`). Nessuna chiamata in più. Il banco segna due giocatori e controlla prompt, persistenza e probabilità ferme, e misura i controlli a segmenti dentro il loro spazio; controllo di potenza superato. Col `b86` 0 scritture diverse su 204, una riga del CSV (il certificato) |
| `b88` | il prompt della giornata, chiesto dall'utente: «Copia il prompt della giornata» (nel riquadro della giornata e nella scheda Prompt) copia un testo solo per tutte le partite analizzate, con le note e le istruzioni una volta sola e poi i numeri di ogni partita (quote e indisponibili compresi); in fondo le istruzioni della giornata, con un elenco unico delle proposte FORTE e GIOCABILE e poi partita per partita. Sul banco 5 partite fanno 43.823 caratteri contro circa 80.000 dei cinque prompt. Le note comuni stanno in `_notePrompt` e `_noteQuote`, e il prompt della singola partita esce identico al `b87` (tranne «lo 0%» al posto di «il 0%» negli indisponibili). Il banco controlla il prompt della giornata; controllo di potenza superato. Col `b87` 0 scritture diverse su 204, una riga del CSV (il certificato) |
| `b89` | la ricerca negli indisponibili, chiesta dall'utente («i nomi sono difficili da trovare»): sopra la lista di ogni squadra un campo dove bastano poche lettere, senza badare a maiuscole, accenti e apostrofi; restano solo i giocatori che le hanno nel nome, e la x pulisce. Sul telefono il campo resta in alto mentre si scorre la lista della sua squadra. Il banco prova la ricerca, e fallisce su una copia dove non nasconde niente. Col `b88` 0 scritture diverse su 204, una riga del CSV (il certificato) |
| `b90` | la card «contro squadre simili» corretta, chiesta dall'utente come suo studio, senza toccare altro: le ultime 30 partite invece della stessa sede, coi punti riportati alla sede di oggi; i tre numeri che `KNN_DIMS` leggeva dalla squadra stessa presi dall'avversario; l'Elo dell'avversario prima di ogni partita come dimensione in più (peso 1.5). Sulle 4.112 partite della misura legge la forza meglio del `b89` (0.294 → 0.339, 11 leghe su 11, errore ±0.39 → ±0.28). Sotto, le sei partite che pesano di più, con somiglianza e peso. Le probabilità del KNN restano su `getSimilarMatches`. Col `b89` 7 scritture diverse su 204, tutte della card, e una riga del CSV (il certificato) |
| `b91` | l'elenco della giornata con le quote, notato dall'utente («non aggiorna le quote a sx»): con le quote dell'1X2 la barra e «1 · X · 2» di ogni riga, e la barra della partita in vista, sono quelli con le quote, col grassetto sul più alto e il punto arancione; prima restavano del maestro, mentre il pick a destra era già quello con le quote. Il banco controlla l'elenco, e fallisce rimettendo la barra del maestro. Col `b90` 0 scritture diverse su 204, una riga del CSV (il certificato) |
| `b92` | la voce da stadio, chiesta dall'utente guardando Toto-Amici («voglio idee belle»): Barlow Condensed maiuscolo per titoli e numeri, le squadre nei loro colori, titoli a due toni, il fondo verde notte a strisce del prato col cerchio di centrocampo, il risultato in alto come in TV, il tabellone come classifica di barre (tacca alla base di lega, tratto verde lo scarto), riquadri con la riga colorata; le animazioni di Toto-Amici rifatte senza librerie (numeri che contano, righe a scaletta con la barra che si stende, la scheda che scivola, indicatori a molla). Home e Comparatore negli stessi colori. Col `b91` 1 scrittura diversa su 204 (il tabellone), una riga del CSV (il certificato) |
| `b93` | la bolletta del Toto-Amici, chiesta dall'utente per il gioco coi colleghi: nella scheda Tabellone una card con le 24 giocate (fisse, doppie chance, variabili, combo), ognuna con la probabilità dalla matrice dei gol (allineata con le quote, del maestro senza), la quota vera o stimata col margine misurato su 1.120 giocate delle bollette (fisse e doppie 6.5%, Goal 9.5%, combo 12.5%) e i punti attesi, doppi con la quota da 3,50; nella giornata la bolletta ottima (1 combo, 2 doppie, 3 variabili, 4 fisse) da copiare. Con le quote di chiusura, su 47.662 partite di 18 leghe, ogni giocata esce quanto dice entro 1,4 punti; su 234 giornate di Serie A la bolletta ottima vale 18.4 punti attesi a giornata contro 17.3 di una a occhio (fatti 19.0 e 18.3, +0.7 ±0.9). `strumenti/bolletta.py`. Col `b92` 0 scritture diverse su 204, una riga del CSV (il certificato); il banco controlla le giocate e la bolletta a forza bruta, e il controllo di potenza fallisce dove deve |
| `b94` | tutte le giocate, chieste dall'utente senza il gioco («dobbiamo solo calcolare quelle quote»): la card della bolletta diventa «Tutte le giocate», 22 giocate (1X2, doppie chance, Over/Under 2.5, Goal/NoGoal, 12 combo segno + gol) con probabilità, quota del bookmaker o stimata col margine medio (misurato su 1.118 quote reali: 1X2 e doppie 6.5%, Over/Under 6%, Goal/NoGoal 9.5%, combo 12.5%) e quota equa, dalla più probabile. Tolti punti, punti doppi, pari e dispari e la bolletta della giornata. `strumenti/giocate.py` al posto di `bolletta.py`. La grafica passata dalle skill: rilevatore di impeccable a 0 difetti nei due temi, contrasti dei testi piccoli 6.1:1 o più. Col `b93` 0 scritture diverse su 204, una riga del CSV (il certificato); il controllo di potenza fallisce dove deve |
| `b95` | il ristudio del batch del `b94`, chiesto dall'utente («controlla tutto quello che vuoi»): le misure registrate reggono su leghe e partite mai viste, e tre difetti sono corretti. Il Comparatore scriveva Goal, NoGoal, Over 2.5 e Under 2.5 della sezione MERCATI del CSV, e della sua tabella a schermo, dal motore invece che dal maestro (dal `b77`, 3-4 punti in media). Una risposta di `/stats` con ogni voce a zero tranne i gialli, come quelle della K League 2 dal 9 ottobre 2026, ora è come una risposta mancante (`statsVuote`), nel motore e nel reale del CSV: prima entrava come zeri veri (rifatta la K League 2 col `b95`: dal 16 ottobre, 20 partite, tiri in porta attesi da 7.99 a 8.52 e Over del maestro da 44.1 a 45.1%). `PICK_RESA.fuori` da 34 a 37 leghe. `numeri-schermo.py` prende lo storico della lega della partita (sul batch vero da 46.641 numeri diversi a 0), `controlla-csv.py` dice le partite senza statistiche. Il banco ha le statistiche vuote e confronta le righe dei gol col maestro; col `b94` 11-72 scritture diverse su 204, tutte dalle partite vuote, e senza quelle 0 |
| `b96` | il rating dalle quote passate nello Scanner, scelto dall'utente («Si») dopo il test registrato del 10 novembre 2026 (sulle 6.296 partite di `batch/b94/livello` −4.26‰ di logloss 1X2 contro il maestro, `z = −4.54`, 7 leghe su 9). Senza le quote della partita, nelle 34 leghe di football-data, l'1X2 del verdetto è `−0.0147 + 0.3599·log(p1/p2) del maestro + 0.6533·rating`, col rating dalle quote di chiusura delle partite già giocate (i file di stagione dal worker, nessuna chiamata alla PitchAPI; nomi agganciati per data e punteggio), se le due squadre hanno almeno 6 partite con le quote; la matrice dei gol resta del maestro. Manopola `QUOTE_PASSATE` (`'no'` torna al `b95`). Rimisurate `PICK_RESA` (pick 53.3 → 53.7%, 27 rese per lega rifatte), `SORPRESA_TAB`, le rese dell'1X2 di `EDGE_BANDS` (prima proposta +16.1 → +17.6) e `QUOTE_RESA`. Il Comparatore chiama `/quote/` e il CSV ha le righe `Quote passate:`; `strumenti/quote-passate.py --rimisura` e `--schermo`. Le funzioni dello Scanner rifanno il rating di `rating_finestre` al quindicesimo decimale. Il banco ha i file di football-data finti e rifà il rating da capo; col `b95` 20 scritture diverse su 209 (5 sono id nuovi) e 19-24 righe del CSV su 134 |
| `b97` | il controllo delle formule, chiesto dall'utente («controlla la rigorosità matematica», poi «sistema tutto il sistemabile»): ogni formula del motore riletta contro la sua definizione, coi conti in `strumenti/formule.js` (227 invarianti su 227). Nel motore una correzione sola: una partita conclusa senza punteggio non entra più nell'Elo né nello storico di squadra (contava 0-0; sulla lega finta 0.8 punti di 1X2, `strumenti/punteggi-nulli.js`). Corrette due spiegazioni: la scala dell'Elo è una conversione fra punteggio atteso e 1 contro 2 (1.36–1.40 per definizione), non sotto-dispersione; `rho` non può muovere l'Over 2.5. In *Da fare*, perché vogliono partite vere: il pareggio fermo col rating e la matrice che non segue il verdetto (`strumenti/coerenza.py` per l'esplorazione), `rho` distorto e rumoroso, il KNN che conta il vantaggio campo due volte. Nel metodo, lo `z` con l'errore fra leghe (`qb.zeta_leghe`). Col `b96` 0 scritture diverse su 209, una riga del CSV (il certificato) |
| `b98` | la giornata di più leghe, chiesta dall'utente per le schedine con partite di campionati diversi: nel setup «Più leghe insieme» sceglie le leghe (ricordate nel browser), trova il primo turno di ognuna dalla data, si toccano le partite e si analizzano insieme; ogni partita col database della sua lega (`_contestoLega`), identica all'analisi singola, e un prompt della giornata solo, con la lega in ogni blocco e le note di tutte le leghe. Nel banco una seconda lega finta (`runMulti`), col controllo di potenza. Registrato anche l'esito del test della matrice con le quote (passa: −2.85‰ sul risultato esatto, `z = −4.96`), il cui codice è andato perso col container: da rifare. Col `b97` 0 scritture diverse su 209, una riga del CSV (il certificato) |
