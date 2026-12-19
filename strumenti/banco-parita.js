// BANCO DI PROVA DELLA COPIA CONFORME: il Comparatore stampa quello che stampa lo Scanner?
//
// Una lega finta (10 squadre, tre stagioni, generata in modo deterministico dall'id della
// partita) servita al posto di PitchAPI. Lo Scanner si guida come lo usa l'utente, il
// Comparatore gira in tutte le sue modalita', e si confrontano OGNI scrittura a schermo del
// motore (safeTxt/safeHtml) e ogni riga del CSV che riporta un numero dello Scanner.
// Tre modalita' sono controlli di potenza: il certificato DEVE dire NO.
//
//   node strumenti/banco-parita.js                      tutte le modalita', ~3 minuti
//   MODES=singola,batch node strumenti/banco-parita.js  solo alcune
//   SALVA_CSV=<cartella> ...                            salva l'ultimo CSV di ogni modalita'
//   MOBILE=1 ...                                        pagine a 390px, e si misura lo scorrimento laterale
//   VECCHIO=/percorso/scanner-vecchio.html MODES=vecchio ...   il Comparatore con un motore diverso dal pubblicato
//   PENDENTI=1 ...                                      due partite prima della data risultano non concluse
//
// Esce con 0 se tutto e' come deve essere. Il dettaglio va in $OUT/parita-report.json
// (di default la cartella temporanea). AGENTS.md, Il Comparatore stampa come lo Scanner.
'use strict';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = process.env.ROOT || path.resolve(__dirname, '..');
const OUT = process.env.OUT || os.tmpdir();
const PITCH = 'https://pitchapi-proxy.salvatorepampalone-sp.workers.dev';
const LEAGUE = 'l_0ALvwF';           // Serie A in leghe.json: serve all'interfaccia dello Scanner
const COUNTRY = 'ITA';
// la giornata di piu' leghe (b98): una seconda lega finta, la stessa coi nomi e gli id cambiati, sotto la Super Liga serba
const LEGA2 = 'l_2xBPKk', PAESE2 = 'SRB';
const specchio = m => ({ ...m, id: 'Z' + m.id, home_team: { id: 'Z' + m.home_team.id, name: m.home_team.name + ' Beograd' },
                         away_team: { id: 'Z' + m.away_team.id, name: m.away_team.name + ' Beograd' } });
const SEASONS = ['2023/2024', '2024/2025', '2025/2026'];
const MODES = (process.env.MODES || ('singola,giorno,intervallo,batch,sweep,ab,sconfina' + (process.env.VECCHIO ? ',vecchio' : ''))).split(',');
const CONTROLLI = { ab: ['ELO_SCALE', 'storico'], vecchio: ['motore caricato diverso'] };
const ROUND_TARGET = +(process.env.ROUND || 11);

// ---------- lega sintetica, deterministica sull'id ----------
function hash(str) { let h = 2166136261 >>> 0; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h || 1; }
function rng(seed) { let s = hash(seed); return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function pois(lam, r) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 30); return k - 1; }
const NAMES = ['Aquile', 'Bisonti', 'Cervi', 'Delfini', 'Falchi', 'Grifoni', 'Lupi', 'Orsi', 'Pantere', 'Tori', 'Volpi'];
const teamsOf = si => si < 2 ? [0,1,2,3,4,5,6,7,8,9] : [0,1,2,3,4,5,6,7,8,10];   // la 10 e' neopromossa
const team = i => ({ id: 't_' + i, name: NAMES[i] });
const str = i => { const r = rng('forza' + i); return { att: 0.7 + 0.6 * r(), def: 0.7 + 0.6 * r(), cards: 0.8 + 0.5 * r(), cor: 0.8 + 0.4 * r() }; };

const MATCHES = {}; const BY_SEASON = {};
SEASONS.forEach((s, si) => {
  const ts = teamsOf(si), n = ts.length, rounds = [];
  const arr = ts.slice();
  for (let r = 0; r < n - 1; r++) {
    const pr = [];
    for (let k = 0; k < n / 2; k++) { const a = arr[k], b = arr[n - 1 - k]; pr.push(r % 2 ? [b, a] : [a, b]); }
    rounds.push(pr);
    arr.splice(1, 0, arr.pop());
  }
  const all = rounds.concat(rounds.map(pr => pr.map(([a, b]) => [b, a])));
  const y = 2023 + si; const t0 = Date.UTC(y, 7, 19);
  const slots = [[0, '14:00:00'], [0, '17:00:00'], [0, '19:45:00'], [1, '11:30:00'], [1, '18:45:00']];
  BY_SEASON[s] = [];
  all.forEach((pr, ri) => pr.forEach(([h, a], k) => {
    const id = `m${si}r${ri}k${k}`;
    const day = new Date(t0 + (ri * 14 + slots[k][0]) * 86400000).toISOString().slice(0, 10);
    const r = rng(id + 'score'), H = str(h), A = str(a);
    const lamH = 1.45 * H.att / A.def, lamA = 1.15 * A.att / H.def;
    const m = { id, home_team: team(h), away_team: team(a), status: 'finished',
                time_utc: `${day}T${slots[k][1]}Z`, score_home: pois(lamH, r), score_away: pois(lamA, r),
                _lam: [lamH, lamA], _si: si, _ri: ri };
    MATCHES[id] = m; BY_SEASON[s].push(m);
  }));
});
// le statistiche vuote della PitchAPI (b95): come la K League 2 dal 9 ottobre 2026, la giornata prima di quella
// analizzata risponde con tutti i conteggi a zero, tranne i gialli
const VUOTE = new Set(Object.values(MATCHES).filter(m => m._si === 2 && m._ri === ROUND_TARGET - 1).map(m => m.id));

// coppe europee finte: le squadre 0 e 1 giocano 3 giorni prima e 4 dopo ogni giornata, la 2 solo dopo
const UEFA = { l_0bfbkO: {}, l_38d9HA: {}, l_2WZ2tt: {} };
SEASONS.forEach((s, si) => {
  const t0 = Date.UTC(2023 + si, 7, 19); UEFA.l_0bfbkO[s] = [];
  for (let ri = 0; ri < 18; ri++) for (const [t, off] of [[0, -3], [1, -3], [0, 4], [1, 4], [2, 4]]) {
    const day = new Date(t0 + (ri * 14 + off) * 86400000).toISOString().slice(0, 10), r = rng(`u${si}r${ri}t${t}${off}`);
    UEFA.l_0bfbkO[s].push({ id: `u${si}r${ri}t${t}${off < 0 ? 'a' : 'b'}`, home_team: team(t), away_team: { id: 't_9' + t, name: 'Estero ' + t },
      status: 'finished', time_utc: `${day}T20:00:00Z`, score_home: pois(1.3, r), score_away: pois(1.1, r) });
  }
});

const PEND = new Set(process.env.PENDENTI ? ['m2r10k0', 'm2r10k1'] : []);
const pub = m => PEND.has(m.id) ? ({ id: m.id, home_team: { ...m.home_team }, away_team: { ...m.away_team }, status: 'scheduled',
                    time_utc: m.time_utc, score_home: null, score_away: null })
  : ({ id: m.id, home_team: { ...m.home_team }, away_team: { ...m.away_team }, status: m.status,
                    time_utc: m.time_utc, score_home: m.score_home, score_away: m.score_away });
const r2 = v => Math.round(v * 100) / 100;

function statsOf(m) {
  if (VUOTE.has(m.id)) {
    const z = k => ({ key: k, title: k, home: '0', away: '0' });
    return { data: { periods: [{ period: 'All', groups: [{ group_name: 'General', items: ['totalshots', 'ShotsOnTarget', 'bigchances', 'BallPossesion', 'corners', 'fouls',
      'touches_opp_box', 'passes', 'clearances', 'interceptions', 'Offsides'].map(z).concat([{ key: 'yellow_cards', title: 'Yellow cards', home: '2', away: '1' }]) }] }] } };
  }
  const r = rng(m.id + 'stats'); const [lH, lA] = m._lam; const H = str(+m.home_team.id.slice(2)), A = str(+m.away_team.id.slice(2));
  const side = (lam, st, gf) => {
    const xg = r2(Math.max(0.05, lam * (0.75 + 0.5 * r()))); const pen = r() < 0.2 ? 0.76 : 0;
    const shots = Math.round(xg * 9 + 3 + 4 * r()); const sot = Math.max(gf, Math.round(shots * (0.28 + 0.15 * r())));
    return { xg, npxg: r2(Math.max(0.03, xg - pen)), xgot: r2(xg * (0.8 + 0.5 * r())), shots, sot,
             cor: pois(4.7 * st.cor, r), yel: pois(1.9 * st.cards, r), fouls: pois(11.5, r),
             bc: pois(xg * 2.2, r), bcm: 0, box: Math.round(18 + 14 * xg + 6 * r()), xgsp: r2(xg * (0.15 + 0.2 * r())) };
  };
  const h = side(lH, H, m.score_home), a = side(lA, A, m.score_away);
  h.bcm = Math.max(0, h.bc - m.score_home); a.bcm = Math.max(0, a.bc - m.score_away);
  const possH = Math.round(50 + 20 * (H.att - A.att) + 6 * (r() - 0.5));
  const it = (key, title, hv, av) => ({ key, title, home: String(hv), away: String(av) });
  return { data: { periods: [{ period: 'All', groups: [
    { name: 'Expected', items: [it('expected_goals', 'Expected goals', h.xg, a.xg), it('npxg', 'Non-penalty xG', h.npxg, a.npxg),
                                it('expected_goals_on_target', 'xG on target', h.xgot, a.xgot), it('expected_goals_set_play', 'xG set play', h.xgsp, a.xgsp)] },
    { name: 'Shots', items: [it('totalshots', 'Total shots', h.shots, a.shots), it('ShotsOnTarget', 'Shots on target', h.sot, a.sot),
                             it('bigchances', 'Big chances', h.bc, a.bc), it('bigchancesmissed', 'Big chances missed', h.bcm, a.bcm)] },
    { name: 'General', items: [it('BallPossesion', 'Ball possession', possH + '%', (100 - possH) + '%'), it('corners', 'Corner kicks', h.cor, a.cor),
                               it('yellow_cards', 'Yellow cards', h.yel, a.yel), it('fouls', 'Fouls', h.fouls, a.fouls),
                               it('touches_in_opp_box', 'Touches in opposition box', h.box, a.box)] }
  ] }] } };
}

function advOf(m) {
  if (m._si === 0) return null;   // come l'API vera: niente /advanced sulle stagioni vecchie
  const r = rng(m.id + 'adv'); const [lH, lA] = m._lam;
  const one = (tid, lam, opLam, st) => {
    const q = lam / 1.3, v = (base, sp) => r2(base * q * (0.8 + sp * r()));
    return { team: { id: tid },
      defending: { ppda: r2(8 + 8 * r() / q), avg_defensive_action_x: r2(35 + 10 * r()), counterpress_regains_5s: Math.round(3 + 6 * r()),
                   ball_recovery_time: r2(10 + 8 * r()), tackles: Math.round(14 + 8 * r()), interceptions: Math.round(8 + 6 * r()),
                   blocks: Math.round(3 + 4 * r()), clearances: Math.round(12 + 14 * r() / q), duels_won: Math.round(40 + 20 * r()),
                   aerials: 30 + Math.round(10 * r()), aerials_won: Math.round(10 + 8 * r()), challenges: Math.round(10 + 6 * r()),
                   opponent_passes: Math.round(250 + 150 * r()), defensive_actions: Math.round(25 + 15 * r()) },
      territory: { field_tilt: r2(35 + 30 * q * r()), avg_action_x: r2(45 + 10 * r()), final_third_entries: Math.round(30 + 25 * q * r()),
                   touches_in_opp_box: Math.round(15 + 20 * q * r()) },
      tempo: { direct_speed: r2(1 + 1.5 * r()), sequence_time: r2(8 + 6 * r()) },
      creation: { gca: v(2, 1), sca: v(20, 0.6), xag: v(1.1, 0.8), chances_created: v(9, 0.7), second_assists: v(0.6, 1), xg_per_shot: r2(0.08 + 0.06 * r()),
                  sca_breakdown: { pass_live: v(14, 0.6), pass_dead: v(3, 0.8), take_on: v(1.5, 1), shot: v(1, 1), foul_drawn: v(1, 1), defensive: v(0.5, 1) } },
      passing: { passes: Math.round(350 + 250 * r()), key_passes: v(9, 0.6), switches: Math.round(3 + 6 * r()), progressive_pass_distance: Math.round(1500 + 1200 * r()),
                 assists: v(0.9, 1), progressive_passes: v(35, 0.5), passes_into_box: v(10, 0.6), crosses: Math.round(10 + 12 * r()), through_balls: Math.round(1 + 4 * r()) },
      carrying: { carries: Math.round(300 + 200 * r()), carry_distance: Math.round(4000 + 2500 * r()), carries_into_final_third: v(15, 0.6), take_ons: v(16, 0.6),
                  progressive_carry_distance: Math.round(1500 + 1000 * r()), take_ons_won: v(8, 0.6), miscontrols: Math.round(8 + 8 * r()),
                  dispossessed: Math.round(5 + 6 * r()), carries_into_box: v(6, 0.7), progressive_carries: v(22, 0.6) },
      possession_value: { xt_total: v(1.4, 0.7), vaep_total: r2(0.2 + (q - 1) + 0.6 * (r() - 0.5)), vaep_offensive: v(1.5, 0.6),
                          vaep_defensive: r2(-0.4 - 0.5 * r()), pv_total: r2(0.1 + (q - 1) + 0.5 * (r() - 0.5)), pv_offensive: v(1.2, 0.6), pv_defensive: r2(-0.3 - 0.4 * r()) } };
  };
  const H = str(+m.home_team.id.slice(2)), A = str(+m.away_team.id.slice(2));
  return { data: { teams: [one(m.home_team.id, lH, lA, H), one(m.away_team.id, lA, lH, A)] } };
}

function eventsOf(m) {
  const r = rng(m.id + 'ev'); const ev = [];
  const add = (tid, n) => { const rs = rng(m.id + 'marcatori' + tid), xi = xiOf(m, tid).xi;
    for (let i = 0; i < n; i++) { const pid = xi[6 + Math.floor(rs() * 5)];
      ev.push({ event_type: 'goal', team_id: tid, minute: 1 + Math.floor(r() * 94),
                is_own_goal: false, player: { id: pid, name: 'Giocatore ' + tid.slice(2) + '-' + Math.floor(r() * 6) } }); } };
  add(m.home_team.id, m.score_home); add(m.away_team.id, m.score_away);
  if (r() < 0.12) ev.push({ event_type: 'redcard', team_id: r() < 0.5 ? m.home_team.id : m.away_team.id, minute: 60 });
  for (const tid of [m.home_team.id, m.away_team.id]) { const ry = rng(m.id + 'gialli' + tid), xi = xiOf(m, tid).xi;
    for (let i = pois(1.9, ry); i > 0; i--) ev.push({ event_type: 'YellowCard', team_id: tid, minute: 30, player: { id: xi[Math.floor(ry() * 11)], name: 'G' } }); }
  return { data: { events: ev } };
}
const FORM = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '3-4-3'];
// rosa di 18 per squadra: 11 titolari abituali, ognuno riposa col 15%; la squadra 3 cambia
// allenatore a meta' del girone d'andata dell'ultima stagione (AGENTS.md, Formazioni e assenze)
function xiOf(m, tid) {
  const r = rng(m.id + 'xi' + tid); const sq = [...Array(18).keys()].map(k => 'p_' + tid.slice(2) + '_' + k);
  const xi = []; let b = 11;
  for (let k = 0; k < 11; k++) xi.push(r() < 0.15 && b < 18 ? sq[b++] : sq[k]);
  return { xi, subs: sq.filter(p => !xi.includes(p)).slice(0, 7), cap: xi.includes(sq[0]) ? sq[0] : xi[1] };
}
const coachOf = (m, tid) => 'Allenatore ' + tid.slice(2) + (tid === 't_3' && m._si === 2 && m._ri >= 6 ? ' bis' : '');
function sideOf(m, tid, fi) {
  const { xi, subs, cap } = xiOf(m, tid);
  return { formation: FORM[fi], confirmed: true, coach: { name: coachOf(m, tid) },
    starters: xi.map((p, i) => ({ player_id: p, name: 'G ' + p, shirt_number: String(i + 1), position_id: i, is_captain: p === cap, pitch_x: 0.5, pitch_y: 0.5 })),
    subs: subs.map(p => ({ player_id: p, name: 'G ' + p, shirt_number: '', position_id: 2, is_captain: false, pitch_x: 0, pitch_y: 0 })) };
}
// statistiche per giocatore come /players: gol e assist omessi quando valgono 0, il portiere
// (k = 0) senza il gruppo duels, come fa l'API; le chiavi sono quelle attese dal motore
function playersOf(m) {
  const out = [], it = (key, value, total) => ({ key, stat: total == null ? { type: 'integer', value } : { type: 'fractionWithPercentage', value, total } });
  for (const tid of [m.home_team.id, m.away_team.id]) {
    const { xi, subs } = xiOf(m, tid), r = rng(m.id + 'pl' + tid);
    xi.concat(subs.slice(0, 3)).forEach((pid, i) => {
      const mins = i < 11 ? (r() < 0.8 ? 90 : 60 + Math.floor(r() * 30)) : 10 + Math.floor(r() * 25), k = +pid.split('_').pop(), q = mins / 90;
      const shots = pois((k >= 6 && k <= 10 ? 2.2 : 0.4) * q, r), sot = Math.min(shots, pois(shots * 0.4, r)), gol = Math.min(sot, pois(sot * 0.3, r));
      const top = { 'Minutes played': it('minutes_played', mins), 'Total shots': it('total_shots', shots), 'Shot accuracy': it('shot_accuracy', sot, shots) };
      if (gol) top.Goals = it('goals', gol); const ast = pois(0.1 * q, r); if (ast) top.Assists = it('assists', ast);
      const stats = [{ key: 'top_stats', stats: top }];
      if (k !== 0) stats.push({ key: 'duels', stats: { 'Fouls committed': it('fouls', pois(1.1 * q, r)), 'Was fouled': it('was_fouled', pois((k >= 6 ? 1.8 : 0.9) * q, r)) } },
                             { key: 'defense', stats: { 'Tackles won': it('tackles_won', pois(1.3 * q, r)) } });
      out.push({ player: { id: pid, name: 'Giocatore ' + pid.slice(2), position_id: k }, team_id: tid, stats });
    });
  }
  return { data: out };
}
const lineupsOf = m => ({ data: { home: sideOf(m, m.home_team.id, hash(m.home_team.id) % 5), away: sideOf(m, m.away_team.id, hash(m.away_team.id + 'a') % 5) } });

// le quote di football-data (b55) come le passa il worker: le prime due partite della giornata con
// i nomi un po' diversi, la terza a squadre invertite (non va presa) e un'esca di un'altra lega
// coi nomi esatti della terza (nemmeno)
const QUOTE_GIORNATA = () => { const c = BY_SEASON['2025/2026'].filter(m => m._ri === ROUND_TARGET);
  return c.filter(m => m.time_utc.slice(0, 10) === c[0].time_utc.slice(0, 10)); };
const QUOTE_FINTE = k => [2.10 + 0.25 * k, 3.40, 3.60 - 0.25 * k];
const QUOTE_FINTE_OU = k => [1.80 + 0.15 * k, 2.05 - 0.10 * k];
const dataFd = t => t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4);
// Dal b96 i file di stagione hanno tutte le partite, coi nomi di football-data un po' diversi da quelli della lega (sempre
// gli stessi per squadra) e le quote di chiusura dai lambda veri con un po' di rumore: servono al rating dalle quote passate.
const NOMI_FD = ['AC Aquile', 'Bisonti 1908', 'FC Cervi', 'Delfin', 'Falchi', 'US Grifoni', 'Lupi', 'SS Orsi', 'Pantere', 'Tori', 'Volpi'];
const fdNome = t => NOMI_FD[+t.id.slice(2)];
function chiusuraFinta(m) {
  const r = rng(m.id + 'chiusura'), lh = m._lam[0] * Math.exp(0.3 * (r() - 0.5)), la = m._lam[1] * Math.exp(0.3 * (r() - 0.5));
  const pm = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; };
  let p1 = 0, pX = 0, p2 = 0, pU = 0;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const p = pm(lh, i) * pm(la, j); if (i > j) p1 += p; else if (i === j) pX += p; else p2 += p; if (i + j < 3) pU += p; }
  const z = p1 + pX + p2; return [p1 / z, pX / z, p2 / z].map(x => 1 / (1.05 * x)).concat([1 / (1.05 * (1 - pU / z)), 1 / (1.05 * pU / z)]);
}
// le righe di una stagione: [data, casa, trasferta, gol casa, gol trasf, quote]. Nel 2025/26 le tre partite della giornata
// delle quote automatiche come prima: le prime due coi loro valori, la terza a squadre invertite.
function righeFd(si) {
  const G = si === 2 ? QUOTE_GIORNATA() : [];
  return BY_SEASON[SEASONS[si]].map(m => { const k = G.findIndex(g => g.id === m.id);
    if (k === 2) return [dataFd(m.time_utc), fdNome(m.away_team), fdNome(m.home_team), m.score_away, m.score_home, [...QUOTE_FINTE(2), ...QUOTE_FINTE_OU(2)]];
    return [dataFd(m.time_utc), fdNome(m.home_team), fdNome(m.away_team), m.score_home, m.score_away, k >= 0 ? [...QUOTE_FINTE(k), ...QUOTE_FINTE_OU(k)] : chiusuraFinta(m)]; });
}
function quoteFinte(p) {
  const G = QUOTE_GIORNATA(), riga = (div, m, h, a, q) => [div, dataFd(m.time_utc), '15:00', h, a, ...q.map(x => x.toFixed(2))].join(',');
  const st = { '/quote/mmz4281/2324/I1.csv': 0, '/quote/mmz4281/2425/I1.csv': 1, '/quote/mmz4281/2526/I1.csv': 2 }[p];
  if (st != null) return ['Div,Date,Time,HomeTeam,AwayTeam,FTHG,FTAG,AvgCH,AvgCD,AvgCA,AvgC>2.5,AvgC<2.5',
    ...righeFd(st).map(([d, h, a, gh, ga, q]) => ['I1', d, '15:00', h, a, gh, ga, ...q.map(x => x.toFixed(2))].join(','))].join('\r\n') + '\r\n';
  if (p === '/quote/fixtures.csv') return ['Div,Date,Time,HomeTeam,AwayTeam,AvgH,AvgD,AvgA,Avg>2.5,Avg<2.5',
    riga('E0', G[2], G[2].home_team.name, G[2].away_team.name, [...QUOTE_FINTE(3), ...QUOTE_FINTE_OU(3)])].join('\n');
  return null;
}

// il rating dalle quote passate rifatto qui da capo, dalle righe finte, come rating_quote di strumenti/rating-quote.py:
// la finestra sono le tre stagioni, il taglio il giorno della partita
function ratingAtteso(m) {
  const K = 0.35, KH = 0.01, REG = 0.85, d0 = m.time_utc.slice(0, 10), iso = d => d.slice(6, 10) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2);
  const righe = [0, 1, 2].flatMap(si => righeFd(si).map(r => ({ d: iso(r[0]), H: r[1], A: r[2], q: r[5].slice(0, 3).map(x => +x.toFixed(2)), s: si })));
  righe.sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
  const st = [0, 1, 2].map(si => new Set(righe.filter(r => r.s === si).flatMap(r => [r.H, r.A])));
  const R = {}, gi = {}, mean = a => a.reduce((p, x) => p + x, 0) / a.length; let H = 0.35, cur = null;
  const cambio = s => { if (cur !== null) { const usc = [...st[cur]].filter(t => !st[s].has(t) && t in R).map(t => R[t]);
      const lev = usc.length ? mean(usc) : Math.min(...Object.values(R)); st[s].forEach(t => { if (!(t in R)) R[t] = lev; });
      const mu = mean([...st[s]].map(t => R[t])); st[s].forEach(t => { R[t] = mu + REG * (R[t] - mu); }); } cur = s; };
  const giorni = []; righe.filter(r => r.d < d0).forEach(r => { const u = giorni[giorni.length - 1]; if (u && u[0].d === r.d) u.push(r); else giorni.push([r]); });
  for (const day of giorni) {
    if (day[0].s !== cur) cambio(day[0].s);
    day.forEach(r => { for (const t of [r.H, r.A]) if (!(t in R)) R[t] = 0; r.y = R[r.H] - R[r.A] + H; });
    day.forEach(r => { const inv = r.q.map(x => 1 / x), z = inv[0] + inv[1] + inv[2], e = Math.log((inv[0] / z) / (inv[2] / z)) - r.y;
      R[r.H] += K * e; R[r.A] -= K * e; H += KH * e; gi[r.H] = (gi[r.H] || 0) + 1; gi[r.A] = (gi[r.A] || 0) + 1; });
  }
  if (cur !== m._si) cambio(m._si);
  const h = fdNome(m.home_team), a = fdNome(m.away_team);
  return { yq: (R[h] || 0) - (R[a] || 0) + H, nq: [gi[h] || 0, gi[a] || 0], nomi: [h, a] };
}

let API_CALLS = 0;
function api(url) {
  API_CALLS++;
  const u = new URL(url); const p = u.pathname;
  if (p.startsWith('/quote/')) return quoteFinte(p);
  let mm = p.match(/^\/leagues\/([^/]+)\/matches$/);
  if (mm) {
    const s = u.searchParams.get('season');
    if (mm[1] === LEAGUE && BY_SEASON[s]) return { data: { matches: BY_SEASON[s].map(pub) } };
    if (mm[1] === LEGA2 && BY_SEASON[s]) return { data: { matches: BY_SEASON[s].map(pub).map(specchio) } };
    if (UEFA[mm[1]]) return { data: { matches: (UEFA[mm[1]][s] || []).map(m => ({ ...m })) } };
    return { data: { matches: [] } };
  }
  mm = p.match(/^\/date\/(\d{4}-\d{2}-\d{2})$/);
  if (mm) { const g = Object.values(MATCHES).filter(m => m.time_utc.slice(0, 10) === mm[1]).map(pub);
    return { data: { date: mm[1], matches: g.concat(g.map(specchio)) } }; }
  mm = p.match(/^\/matches\/([^/]+)\/(stats|lineups|advanced|events|players)$/);
  if (mm && mm[1][0] === 'Z' && MATCHES[mm[1].slice(1)]) mm[1] = mm[1].slice(1);
  if (mm && MATCHES[mm[1]]) {
    const m = MATCHES[mm[1]];
    if (mm[2] === 'stats') return statsOf(m);
    if (mm[2] === 'lineups') return lineupsOf(m);
    if (mm[2] === 'players') return playersOf(m);
    if (mm[2] === 'events') return eventsOf(m);
    if (mm[2] === 'advanced') return advOf(m);
  }
  return null;
}

// ---------- server statico e strumentazione ----------
function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, s) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
      fs.readFile(f, (e, b) => { if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'content-type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8', 'cache-control': 'no-store' }); s.end(b); });
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// registra OGNI scrittura a schermo del motore, nei due file allo stesso modo
const REC_TXT = "const safeTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };";
const REC_HTML = "const safeHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };";
function instrument(src) {
  if (!src.includes(REC_TXT) || !src.includes(REC_HTML)) throw new Error('safeTxt/safeHtml hanno cambiato forma: aggiorna il banco');
  return src.replace(REC_TXT, "const safeTxt = (id, val) => { try { (window.__REC_CUR = window.__REC_CUR || []).push(['t', id, String(val)]); } catch (e) {} const el = document.getElementById(id); if (el) el.textContent = val; };")
            .replace(REC_HTML, "const safeHtml = (id, val) => { try { (window.__REC_CUR = window.__REC_CUR || []).push(['h', id, String(val)]); } catch (e) {} const el = document.getElementById(id); if (el) el.innerHTML = val; };");
}

async function newPage(browser, base) {
  const ctx = await browser.newContext({ acceptDownloads: false, timezoneId: 'Europe/Rome', reducedMotion: 'reduce',
                                         viewport: process.env.MOBILE ? { width: 390, height: 844 } : { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(0);
  page.__log = [];
  page.on('dialog', d => { page.__log.push('DIALOG ' + d.type() + ': ' + d.message().slice(0, 160)); d.type() === 'prompt' ? d.accept('') : d.accept(); });
  page.on('pageerror', e => page.__log.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') page.__log.push('CONSOLE ' + m.text().slice(0, 200)); });
  await page.route(PITCH + '/**', async route => {
    const body = api(route.request().url());
    if (!body) return route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not found"}' });
    if (typeof body === 'string') return route.fulfill({ status: 200, contentType: 'text/csv', headers: { 'access-control-allow-origin': '*' }, body });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.route(base + '/scanner.html*', async route => {
    const src = fs.readFileSync(path.join(ROOT, 'scanner.html'), 'utf8');
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: instrument(src) });
  });
  await page.addInitScript(() => {
    window.__CSVS = [];
    const _c = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b) => { try { if (b && b.text) b.text().then(t => window.__CSVS.push(t)); } catch (e) {} return _c(b); };
    HTMLAnchorElement.prototype.click = function () { (window.__DL = window.__DL || []).push(this.download || this.href); };
  });
  return page;
}

// Lo stato del motore dopo un giro: le scritture a schermo e quello che il motore espone
const SNAP = `(() => ({ rec: window.__REC_CUR || [], verd: JSON.parse(JSON.stringify(window.__VERDETTI || null)),
  verdTxt: window.__VERDETTI_TXT || null, master: JSON.parse(JSON.stringify(window.__MASTER || null)),
  confMk: JSON.parse(JSON.stringify(window.__CONF_MK || null)), lineup: JSON.parse(JSON.stringify(window.__LINEUP_DEBUG || null)),
  fatigue: JSON.parse(JSON.stringify(window.__FATIGUE_DEBUG || null)),
  trend: JSON.parse(JSON.stringify(window.__ELO_TREND || null)), qp: JSON.parse(JSON.stringify(window.__QP_DEBUG || null)),
  esito: window.__ESITO ? window.__ESITO.p.slice() : null }))()`;

// «In breve» (b66): il pick e' quello delle probabilita' mostrate (con le quote se ci sono), le proposte
// le prime tre con un verdetto del tabellone a schermo, il rischio sorpresa quello del motore. Dal b69 il
// riquadro, la sorpresa e le proposte sono tre blocchi dentro #in-breve. Dal b70 con le quote dell'1X2 il
// rischio sorpresa e' quello delle probabilita' con le quote (SORPRESA_QUOTE_TAB): il riquadro deve essere
// identico a quello rifatto qui con le funzioni dello Scanner, e il prompt deve dire lo stesso rischio. Dal b71
// anche con le quote il riquadro tiene l'accordo fra modello ed Elo del motore
const INBREVE = `(() => { const b = document.querySelector('#in-breve'); if (!(b instanceof Element)) return null;
  const E = window.__ESITO, Q = window.__QUOTE_P, P = Q || (E && E.p); if (!P) return { ok: !b.querySelector('.ib-big'), rotto: false, vuoto: true };
  const k = P.indexOf(Math.max(...P)), big = b.querySelector('.ib-big'), pp = b.querySelector('.ib-pp'), lab = b.querySelector('.ib-lab');
  const V = (window.__VERDETTI_QUOTE || window.__VERDETTI || []).filter(v => v.guad != null).slice(0, 3).map(v => v.nome);
  const Vb = [...b.querySelectorAll('.ib-p b')].map(x => x.firstChild.textContent.trim());
  const ok = !!big && big.firstChild.textContent === ['1', 'X', '2'][k] && !!pp && pp.firstChild.textContent === (100 * P[k]).toFixed(1) + '%'
    && JSON.stringify(V) === JSON.stringify(Vb) && !!lab && /con le quote/.test(lab.textContent) === !!Q;
  const C = window.__QUOTE_CTX, sb = document.querySelector('#sorpresa-box'), S = Q ? rischioSorpresa(Q[0], Q[1], Q[2], window.__ELO_DEBUG_OVER, SORPRESA_QUOTE_TAB) : E.sorpresa;
  const t = document.createElement('div'); t.innerHTML = C ? htmlSorpresa(S, C.hName, C.aName, E.sorpresa) : '';
  const pr = (document.getElementById('ai-prompt') || {}).value || '';
  const sorOk = !!C && sb instanceof Element && sb.innerHTML === t.innerHTML && !!sb.querySelector('.sorpresa.s-' + S.liv)
    && !!sb.querySelector('.sorpresa[data-q]') === !!Q && pr.includes(testoSorpresa(S, C.hName, C.aName, E.sorpresa))
    && (Q ? window.__SORPRESA_QUOTE && window.__SORPRESA_QUOTE.liv === S.liv : !window.__SORPRESA_QUOTE) && S.dis === E.sorpresa.dis && S.dis !== null;
  return { ok: ok && sorOk, sorOk, rotto: /NaN|undefined|Infinity/.test(b.innerHTML), pick: ['1', 'X', '2'][k], proposte: Vb.length, quote: !!Q,
           sorpresa: S.liv + (Q ? ' con le quote' : '') + (S.dis ? ', disaccordo' : ', accordo') }; })()`;
// tutte le giocate (b94): 22 giocate in cinque gruppi; 1X2 e doppie dall'1X2 a schermo, le due combo di un tipo che
// sommano al segno, Over e Goal dalla matrice (allineata con le quote dell'1X2 e dell'Over), le quote vere dove ci sono e
// stimate col margine altrove; nella card la piu' probabile di ogni gruppo, poi tutte, in ordine di probabilita', con la
// probabilita', la quota e la quota equa scritte giuste
const GQ_CK = `(() => { if (typeof giocateProb !== 'function') return { ok: true, assente: true };
  const T = window.__GIOCATE, C = window.__QUOTE_CTX; if (!T || !C) return { ok: false, err: ['niente __GIOCATE'] };
  const Q = window.__QUOTE_P, S = Q || C.p, q = _quoteLette(), qo = _quoteLette(['quota-ov', 'quota-un']), GQ = window.__QUOTE_GOL;
  const v = k => T.voci.find(x => x.k === k), err = [], vic = (a, b, t) => Math.abs(a - b) < (t || 1e-9), segni = ['1', 'X', '2'];
  const MG = { '1x2': .065, doppia: .065, ou: .06, gg: .095, combo: .125 }, ORD = ['1x2', 'doppia', 'ou', 'gg', 'combo'];
  const conta = {}; T.voci.forEach(x => { conta[x.g] = (conta[x.g] || 0) + 1; });
  if (T.voci.length !== 22 || conta['1x2'] !== 3 || conta.doppia !== 3 || conta.ou !== 2 || conta.gg !== 2 || conta.combo !== 12) err.push('giocate ' + JSON.stringify(conta));
  segni.forEach((n, i) => { if (!vic(v(n).p, S[i])) err.push('1X2 ' + n);
    [['Over', 'Under'], ['Goal', 'NoGoal']].forEach(([a, b]) => { if (!vic(v(n + '+' + a).p + v(n + '+' + b).p, S[i])) err.push('combo ' + n + '+' + a + ' e ' + b + ' non sommano al segno'); }); });
  [['1X', 0, 1], ['X2', 1, 2], ['12', 0, 2]].forEach(([k, a, b]) => { if (!vic(v(k).p, S[a] + S[b])) err.push('doppia ' + k); });
  [['Over', 'Under'], ['Goal', 'NoGoal']].forEach(([a, b]) => { if (!vic(v(a).p + v(b).p, 1)) err.push(a + ' e ' + b); });
  if (GQ) { if (!vic(v('Over').p, GQ.over, 1e-6) || !vic(v('Goal').p, GQ.gg, 1e-6)) err.push('Over o Goal non dalla matrice allineata'); }
  else if (!qo) { const M = probsFromMatrix(calcDCMatrix(C.lam[0], C.lam[1], C.rho)); if (!vic(v('Over').p, M.pOv, 1e-6) || !vic(v('Goal').p, M.pGG, 1e-6)) err.push('Over o Goal non della matrice del maestro'); }
  T.voci.forEach(x => { const vera = !!((q && (x.g === '1x2' || x.g === 'doppia')) || (qo && x.g === 'ou'));
    const qa = !vera ? 1 / (x.p * (1 + MG[x.g])) : x.g === '1x2' ? q[segni.indexOf(x.k)]
      : x.g === 'doppia' ? 1 / x.k.split('').reduce((s, c) => s + 1 / q[segni.indexOf(c)], 0) : qo[x.k === 'Over' ? 0 : 1];
    if (x.vera !== vera || !vic(x.q, qa)) err.push('quota di ' + x.k); });
  const fq = x => x >= 100 ? x.toFixed(0) : x.toFixed(2), pc = x => (100 * x).toFixed(1) + '%';
  const per = ORD.map(g => T.voci.filter(x => x.g === g).sort((a, b) => b.p - a.p));
  if (JSON.stringify(T.gruppi.map(G => G.k)) !== JSON.stringify(ORD) || T.gruppi.some((G, i) => G.voci.map(x => x.k).join() !== per[i].map(x => x.k).join())) err.push('gruppi o ordine');
  const box = document.querySelector('#giocate-box'), top = box ? [...box.querySelectorAll('.tv.gq')] : [];
  const attese = per.map(L => L[0]);
  if (top.length !== 5 || top.some((t, i) => t.querySelector('.tv-n > span').textContent !== attese[i].nome || t.querySelector('.tv-p b').textContent !== pc(attese[i].p)
      || t.querySelector('.tv-p small').textContent !== 'equa ' + fq(1 / attese[i].p) || t.querySelector('.tv-n small').textContent !== 'quota ' + (attese[i].vera ? '' : 'stimata ') + fq(attese[i].q)))
    err.push('card: ' + top.map(t => t.textContent).join(' | '));
  const righe = box ? [...box.querySelectorAll('.gq-r')].map(r => [...r.children].map(c => c.textContent).join('|')) : [];
  const giuste = per.flat().map(x => [x.nome, pc(x.p), (x.vera ? '' : '~') + fq(x.q), fq(1 / x.p)].join('|'));
  if (JSON.stringify(righe) !== JSON.stringify(giuste)) err.push('card: le 22 righe');
  if (!box || box.querySelectorAll('.gq-r.top').length !== 5) err.push('card: la prima di ogni gruppo');
  const rotto = !box || /NaN|undefined|Infinity/.test(box.innerHTML);
  return { ok: !err.length && !rotto, err, rotto, migliori: attese.map(x => x.nome).join(', '), vere: T.voci.filter(x => x.vera).length }; })()`;
// dal b66 l'analisi e' divisa in schede, e una sezione nascosta non ha larghezza: si misura scheda per
// scheda, con tutte le details aperte. Oltre alle tabelle compatte, i riquadri nuovi non devono uscire di lato.
// Dal b69 le schede sono le voci del dock (Altro apre un foglio con Prompt e Dati), e Squadre ha tre sotto-schede
const MISURA = `(() => { const d = [...document.querySelectorAll('details')]; d.forEach(x => { x.open = true; });
  const voci = typeof schedaVai === 'function' ? [...document.querySelectorAll('#nav-sezioni [data-k], #foglio-altro [data-k]')].map(a => a.dataset.k).filter(k => k !== 'altro') : [];
  const schede = [...new Set(voci)], dash = document.querySelector('#dashboard-area'), sotto = [...document.querySelectorAll('#squadre-seg [data-sq]')].map(x => x.dataset.sq);
  const giri = []; schede.forEach(k => { if (k === 'squadre' && sotto.length) sotto.forEach(q => giri.push([k, q])); else giri.push([k, null]); });
  let scroll = 0; const compatte = [], viste = new Set();
  for (const [k, q] of (giri.length ? giri : [[null, null]])) {
    if (k) schedaVai(k, false);
    if (q && dash) dash.dataset.sq = q;
    scroll = Math.max(scroll, document.documentElement.scrollWidth - window.innerWidth);
    document.querySelectorAll('table.table-compact, .tv, .tv-mini, .ib-pick, .ib-p, .ib-f, .fs-riga, .g-row, .g-br, .gi-row, .cfr-r, .so-top, .seg-x, .ind-riga, .ind-cerca').forEach(t => {
      if (!t.getClientRects().length) return;
      const tab = t.tagName === 'TABLE', w = tab ? (t.closest('.tbl-scroll') || t.parentElement) : t, c = t.closest('[id]');
      const ecc = t.scrollWidth - w.clientWidth, key = (c ? c.id : '?') + (tab ? '' : ' .' + t.className.split(' ')[0]);
      if (ecc > 1 && !viste.has(key)) { viste.add(key); compatte.push({ id: key, scheda: k + (q ? '/' + q : ''), eccesso: ecc }); } });
  }
  if (dash && sotto.length) dash.dataset.sq = sotto[0];
  if (schede.length) schedaVai('partita', false);
  return { chiuse: d.length, schede: schede.length, scroll, compatte }; })()`;

async function runScanner(browser, base, matches, limit) {
  const page = await newPage(browser, base);
  await page.goto(base + '/scanner.html');
  await page.waitForFunction(() => document.getElementById('sel-country').options.length > 2);
  await page.evaluate(({ COUNTRY, LEAGUE }) => {
    const s = (id, v) => { const el = document.getElementById(id); el.value = v; if (el.value !== v) throw new Error('select ' + id + ' ' + v); };
    s('sel-country', COUNTRY); updateLeagues(); s('sel-league', LEAGUE); updateSeasons(); s('sel-season', '2025/2026');
    document.getElementById('api-key').value = 'finta';
  }, { COUNTRY, LEAGUE });
  await page.evaluate(() => caricaSquadreLega());
  const out = {};
  for (const m of matches) {
    const snap = await page.evaluate(async ({ h, a, d, limit, SNAP, INBREVE, GQ_CK }) => {
      if (typeof nuovaPartita === 'function') nuovaPartita();
      document.getElementById('sel-home').value = h; document.getElementById('sel-away').value = a;
      document.getElementById('target-date').value = d;
      if (limit != null) document.getElementById('history-limit').value = String(limit);
      window.__REC_CUR = [];
      await avviaScanner();
      const snap = eval(SNAP), pr = (document.getElementById('ai-prompt') || {}).value || '';
      snap.prompt = { n: pr.length, rotto: pr ? ((pr.match(/.{0,40}(NaN|undefined|\[object|Infinity)/) || [null])[0]) : 'vuoto' };
      const esito = await window.__QUOTE_AUTO, pq = document.getElementById('ai-prompt').value, st = (document.getElementById('quote-auto') || {}).textContent || '';
      snap.quoteAuto = { esito, campi: ['quota-1', 'quota-x', 'quota-2'].map(id => (document.getElementById(id) || {}).value), stato: st.slice(0, 240),
                         campiOU: ['quota-ov', 'quota-un'].map(id => (document.getElementById(id) || {}).value),
                         nelPrompt: /CON LE QUOTE DEL MERCATO \(prese da football-data/.test(pq), golNelPrompt: /GOL CON LE QUOTE \(prese da football-data/.test(pq),
                         rotto: /NaN|undefined|Infinity|@@/.test(pq + st) };
      snap.inBreve = eval(INBREVE); snap.giocate = eval(GQ_CK);
      return snap;
    }, { h: m.home_team.id, a: m.away_team.id, d: m.time_utc.slice(0, 10), limit, SNAP, INBREVE, GQ_CK });
    out[m.id] = snap;
  }
  // le statistiche vuote (b95): nello storico del motore quelle partite non hanno corner ne' tiri in porta (null), le altre si'
  const m0 = matches[0];
  const vuote = await page.evaluate(async ({ h, d, ids }) => {
    if (typeof statsVuote !== 'function') return { errore: 'statsVuote assente' };
    const t = await aggregaTeam(d + 'T00:00:00Z', h, 'x', 30, true), I = t.overall.matchInfo.map(x => x.id), v = t.overall.vals;
    const r = I.map((id, i) => ({ id, vuota: ids.includes(id), cor: v.cor[i], sot: v.sot[i] }));
    return { vuote: r.filter(x => x.vuota).length, vuoteNulle: r.filter(x => x.vuota && x.cor === null && x.sot === null).length,
             piene: r.filter(x => !x.vuota).length, pieneNumeri: r.filter(x => !x.vuota && typeof x.cor === 'number' && typeof x.sot === 'number').length };
  }, { h: m0.home_team.id, d: m0.time_utc.slice(0, 10), ids: [...VUOTE] });
  // le statistiche dei giocatori (bottone, fuori dal giro del motore): tabelle piene, niente NaN
  const giocatori = await page.evaluate(async () => {
    if (typeof caricaGiocatori !== 'function') return null;
    await caricaGiocatori(); const sel = document.getElementById('sel-mercato-giocatori'); const per = [];
    for (let i = 0; i < sel.options.length; i++) { sel.value = String(i); renderGiocatori();
      const h = document.getElementById('giocatori-box').innerHTML;
      per.push({ m: sel.options[i].text, righe: (h.match(/data-g="/g) || []).length, rotto: /NaN|undefined|Infinity/.test(h) }); }
    const D = window.__PLAYER_DATA; sel.value = '1'; renderGiocatori();
    return { dati: [D.H.nDati, D.A.nDati], partite: [D.H.nPartite, D.A.nPartite], per };
  });
  // le quote (b54, fuori dal giro del motore): card e prompt senza NaN ne' segnaposto, l'avviso
  // quando il mercato contraddice il motore (controllo di potenza), e la card piena per i 390px
  const quote = await page.evaluate(({ INBREVE, GQ_CK }) => {
    if (typeof aggiornaQuote !== 'function') return null;
    const set = (a, b, c, o = '', u = '') => { [['quota-1', a], ['quota-x', b], ['quota-2', c], ['quota-ov', o], ['quota-un', u]]
      .forEach(([id, v]) => document.getElementById(id).value = v); aggiornaQuote(); };
    const tb = document.getElementById('verdetti-body'), motoreHtml = tb.innerHTML;
    // risultati esatti, handicap e multigol (b62): con 1X2 e Over dalla matrice allineata, senza dal motore
    const MID = [['exact-scores', 'div'], ['table-ah', 'table'], ['mg-tot', 'div'], ['mg-h', 'div'], ['mg-a', 'div']];
    const matOra = () => MID.map(([id]) => document.getElementById(id).innerHTML).join('|'), matMotore = matOra();
    const matAttesa = Q => { const C = window.__QUOTE_CTX, H = _htmlMatrice(_mercatiMatrice(matriceAllineata(Q.over, Q.lg12, C.rho)), C.hName);
      return [H.esatti, H.ah, H.mgTot, H.mgH, H.mgA].map((h, i) => { const e = document.createElement(MID[i][1]); e.innerHTML = h; return e.innerHTML; }).join('|'); };
    const casi = [], leggi = (nome, x, g) => { const h = document.getElementById('quote-box').innerHTML, p = document.getElementById('ai-prompt').value, Q = window.__QUOTE_GOL;
      casi.push({ nome, x, g, righe: (h.match(/<tr>/g) || []).length, conQuote: /CON LE QUOTE DEL MERCATO/.test(p), sintesi: /pick da citare/.test(p),
                  golPrompt: /GOL CON LE QUOTE/.test(p), golSintesi: /Over\/Under e Goal cita/.test(p), goalPrompt: /\| NoGoal \d+\.\d%/.test(p),
                  allineata: Q ? Math.max(Math.abs(Q.o25 - Q.over), Math.abs(Q.lgMat - Q.lg12)) : null,
                  tabQuote: (tb.innerHTML.match(/ data-q="1"/g) || []).length, ib: eval(INBREVE), giocate: eval(GQ_CK), tabNota: /Con le quote\./.test(document.getElementById('verdetti-quote').innerHTML),
                  tabMotore: tb.innerHTML === motoreHtml, tabPrompt: x ? !!window.__VERDETTI_QUOTE && p.includes(_tabTesto(window.__VERDETTI_QUOTE)) && /ricalcolato con le quote/.test(p) : p.includes(window.__TAB_TXT_MOTORE),
                  verdettiMotore: (window.__VERDETTI || []).every(v => !v.quote) && window.__VERDETTI.length > 0,
                  matNota: /Con le quote\./.test(document.getElementById('matrice-quote').innerHTML), matMotore: matOra() === matMotore,
                  matAllineata: Q ? matOra() === matAttesa(Q) : null,
                  avviso: /Segui il pick con le quote/.test(h), segnaposto: /@@/.test(p), rotto: /NaN|undefined|Infinity/.test(h + p + tb.innerHTML + matOra()) }); };
    const P = window.__QUOTE_CTX.p, contro = P[0] >= P[2] ? ['9', '5', '1.30'] : ['1.30', '5', '9'];
    set('', '', ''); leggi('vuote', false, 0);
    set('2,10', '3.40', '3.60'); leggi('normali, con la virgola', true, 0);
    set(...contro); leggi('il mercato contraddice il motore', true, 0);
    set('2.1', '', '3.6'); leggi('incomplete', false, 0);
    set('1.20', '6.50', '13'); leggi('favorita netta', true, 0);
    set('', '', '', '1,85', '2.05'); leggi('solo Over/Under', false, 1);
    set('2.10', '3.40', '3.60', '1.85', ''); leggi('Over/Under incompleto', true, 0);
    set('1.20', '6.50', '13', '1.10', '7.50'); leggi('Over quasi certo, favorita netta', true, 2);
    set('2,10', '3.40', '3.60', '1,85', '2.05'); leggi('1X2 e Over/Under', true, 2);
    return casi;
  }, { INBREVE, GQ_CK });
  // l'arbitro sui gialli (b85): un nome scritto nel campo, poi un cognome, uno ambiguo e uno sconosciuto; il rapporto
  // atteso si rifa' fuori dalla pagina, da arbitri.json, a forza bruta
  const arbitro = await page.evaluate(async () => {
    if (typeof arbitroPartita !== 'function') return null;
    const el = document.getElementById('arbitro'), T = await caricaArbitri(), lId = document.getElementById('sel-league').value;
    const giorno = document.getElementById('target-date').value, g0 = Object.assign({}, window.__GIALLI), nota0 = document.getElementById('arbitro-nota').textContent;
    const L = T && T.leghe[lId]; if (!L) return { errore: 'tabella assente' };
    const D = Date.parse(giorno + 'T00:00:00Z'), conta = L.arbitri.map((n, i) => L.partite.filter(p => p[1] === i && Date.parse(p[0] + 'T00:00:00Z') < D).length);
    const primo = L.arbitri[conta.indexOf(Math.max(...conta))], cognome = L.arbitri.find((n, i) => conta[i] > 5 && L.arbitri.filter(m => m.split(' ').pop() === n.split(' ').pop()).length === 1 && n !== primo);
    const casi = [];
    for (const scritto of [primo, cognome.split(' ').pop(), 'Marco', 'Pippo Baudo', '']) {
      el.value = scritto; await avviaScanner();
      const pr = document.getElementById('ai-prompt').value, nota = document.getElementById('arbitro-nota').textContent;
      casi.push({ scritto, A: window.__ARBITRO_DEBUG, g: Object.assign({}, window.__GIALLI), nota, campo: !document.getElementById('campo-arbitro').hidden,
                  nelPrompt: scritto ? pr.includes(nota) : !/Arbitro/.test(pr.split('8. TEMPI')[1] || ''), rotto: /NaN|undefined|Infinity/.test(nota + pr) });
    }
    return { giorno, lId, g0, nota0, primo, casi };
  });
  // gli indisponibili (b87): due caselle segnate col click vanno nel prompt e restano dopo una nuova analisi della
  // stessa partita; tolte, il prompt torna quello di prima. Le probabilita' non si muovono
  const indisp = await page.evaluate(async () => {
    if (typeof renderIndisponibili !== 'function') return null;
    const pr = () => document.getElementById('ai-prompt').value, p0 = pr(), m0 = JSON.stringify(window.__MASTER);
    squadreVai('indisponibili');
    const caselle = () => [...document.querySelectorAll('#indisp-box input[type=checkbox]')];
    const nome = c => c.closest('.ind-riga').querySelector('.ind-n span').textContent, cb = caselle();
    if (cb.length < 4) return { errore: 'meno di 4 caselle' };
    // la ricerca per squadra (b89): poche lettere in maiuscolo, dal mezzo del nome, lasciano le righe che le contengono
    // (il nome cercato fra queste), l'altra squadra intera; lettere che non ci sono lasciano solo l'avviso; la x pulisce;
    // il testo resta se la sotto-scheda si ridisegna
    const righe = l => [...document.querySelectorAll('#indisp-box [data-squadra="' + l + '"] .ind-riga')];
    const viste = l => righe(l).filter(r => r.getClientRects().length), campo = l => document.querySelector('#indisp-box [data-cerca="' + l + '"]');
    const scrivi = (l, t) => { const q = campo(l); q.value = t; q.dispatchEvent(new Event('input', { bubbles: true })); };
    const RH = righe('H'), bers = RH[Math.floor(RH.length / 2)], bn = bers.querySelector('.ind-n span').textContent;
    const pezzo = _nomeCerca(bn).replace(/ /g, '').slice(1, 4), nH = RH.length, nA = righe('A').length;
    scrivi('H', pezzo.toUpperCase());
    const c1 = viste('H'), cerca = { nome: bn, scritto: pezzo.toUpperCase(), viste: c1.length, di: nH,
      ok: c1.includes(bers) && c1.every(r => r.dataset.n.includes(pezzo)) && righe('H').filter(r => !c1.includes(r)).every(r => !r.dataset.n.includes(pezzo))
        && viste('A').length === nA && !!document.querySelector('#indisp-box [data-squadra="H"] [data-pulisci]').getClientRects().length };
    scrivi('H', 'qzxqzx');
    cerca.nessuno = viste('H').length === 0 && !!document.querySelector('#indisp-box [data-squadra="H"] .ind-nessuno').getClientRects().length
      && [...document.querySelectorAll('#indisp-box [data-squadra="H"] .ind-gr')].every(g => !g.getClientRects().length);
    scrivi('H', pezzo); renderIndisponibili();
    cerca.resta = campo('H').value === pezzo && viste('H').length === c1.length;
    document.querySelector('#indisp-box [data-squadra="H"] [data-pulisci]').click();
    cerca.pulito = campo('H').value === '' && viste('H').length === nH && !document.querySelector('#indisp-box [data-squadra="H"] [data-pulisci]').getClientRects().length;
    const cv = caselle(), scelti = [cv[0], cv[cv.length - 1]], nomi = scelti.map(nome);
    scelti.forEach(c => c.click());
    const p1 = pr(), barrati = scelti.every(c => c.closest('.ind-riga').classList.contains('on'));
    await avviaScanner(); try { await window.__QUOTE_AUTO; } catch (e) {}
    const restano = caselle().filter(c => c.checked).map(nome), p2 = pr(), m2 = JSON.stringify(window.__MASTER);
    caselle().filter(c => c.checked).forEach(c => c.click());
    const p3 = pr();
    return { n: cb.length, nomi, barrati, restano, stesse: m0 === m2, tolti: p3 === p0, cerca,
             nelPrompt: /Indisponibili segnati/.test(p1) && nomi.every(n => p1.includes(n)), dopoPrompt: nomi.every(n => p2.includes(n)),
             senzaBlocco: !/Indisponibili segnati/.test(p0 + p3), rotto: /NaN|undefined|Infinity|@@/.test(p1 + p2 + p3) };
  });
  const log = page.__log.slice();
  // dal b59 le card di approfondimento sono <details> chiuse, dal b66 le sezioni stanno in schede: si
  // aprono tutte e si misura scheda per scheda. Una tabella di confronto non deve scorrere nemmeno dentro
  // il suo riquadro: la pagina puo' stare a 0 px mentre la tabella esce di lato (il tabellone, fino al b49)
  const { chiuse, schede, scroll, compatte } = await page.evaluate(MISURA);
  if (quote) quote.push(await page.evaluate(() => { nuovaPartita();
    const vuoti = ['quota-1', 'quota-x', 'quota-2', 'quota-ov', 'quota-un'].every(id => document.getElementById(id).value === '');
    return { nome: 'cambia partita', svuotate: vuoti && window.__QUOTE_CTX === null && document.getElementById('quote-box').innerHTML === '--' }; }));
  await page.context().close();
  return { runs: out, log, scroll, compatte, giocatori, quote, arbitro, indisp, chiuse, schede, vuote };
}

// la giornata (b65): trova le partite del turno, le analizza tutte, e ognuna deve stampare
// esattamente quello che stampa la stessa partita analizzata da sola; poi i bottoni per cambiare
async function runGiornata(browser, base, turno, singole) {
  const page = await newPage(browser, base);
  await page.goto(base + '/scanner.html');
  await page.waitForFunction(() => document.getElementById('sel-country').options.length > 2);
  await page.evaluate(({ COUNTRY, LEAGUE }) => {
    const s = (id, v) => { const el = document.getElementById(id); el.value = v; if (el.value !== v) throw new Error('select ' + id + ' ' + v); };
    s('sel-country', COUNTRY); updateLeagues(); s('sel-league', LEAGUE); updateSeasons(); s('sel-season', '2025/2026');
    document.getElementById('api-key').value = 'finta';
  }, { COUNTRY, LEAGUE });
  await page.evaluate(() => caricaSquadreLega());
  const d0 = new Date(Date.parse(turno[0].time_utc) - 2 * 86400000).toISOString().slice(0, 10);
  await page.evaluate(d => { document.getElementById('target-date').value = d; }, d0);
  if (await page.evaluate(() => typeof analizzaGiornata !== 'function')) { await page.context().close(); return null; }
  await page.evaluate(() => analizzaGiornata());
  const lista = await page.evaluate(() => GIORNATA.lista.map(x => ({ id: x.id, stato: x.stato, motivo: x.motivo || null })));
  const diversi = [], giri = {};
  for (const m of turno.filter(m => singole[m.id])) {
    const i = lista.findIndex(x => x.id === m.id); if (i < 0) continue;
    const r = await page.evaluate(async ({ i, SNAP }) => { window.__REC_CUR = []; await giornataVai(i); const s = eval(SNAP);
      return { rec: s.rec, titolo: document.getElementById('ui-title').textContent, vista: GIORNATA.vista }; }, { i, SNAP });
    const d = diffRecs(singole[m.id].rec, r.rec); giri[m.id] = d.n;
    if (d.diff.length || r.vista !== i) diversi.push({ id: m.id, vista: r.vista, esempi: d.diff.slice(0, 3) });
  }
  const passi = await page.evaluate(async () => { const t = []; const v0 = GIORNATA.vista;
    giornataPasso(1); while (GIORNATA.corre) await new Promise(r => setTimeout(r, 50)); t.push(GIORNATA.vista);
    giornataPasso(-1); while (GIORNATA.corre) await new Promise(r => setTimeout(r, 50)); t.push(GIORNATA.vista);
    return { v0, t, titolo: document.getElementById('ui-title').textContent, atteso: GIORNATA.lista[GIORNATA.vista].hName + ' - ' + GIORNATA.lista[GIORNATA.vista].aName }; });
  const html = await page.evaluate(() => document.getElementById('giornata-bar').innerHTML + document.getElementById('giornata-fondo').innerHTML);
  const pr = await page.evaluate(() => document.getElementById('ai-prompt').value);
  // la scheda scelta resta cambiando partita, e «In breve» segue la partita a schermo
  const schedaTenuta = await page.evaluate(async () => { if (typeof schedaVai !== 'function') return true; schedaVai('tabellone', false);
    giornataPasso(1); while (GIORNATA.corre) await new Promise(r => setTimeout(r, 50)); const k = window.__SCHEDA;
    giornataPasso(-1); while (GIORNATA.corre) await new Promise(r => setTimeout(r, 50)); return k === 'tabellone' && window.__SCHEDA === 'tabellone'; });
  const inBreve = await page.evaluate(INBREVE);
  // il prompt della giornata (b88): note e istruzioni una volta sola, poi un blocco per ogni partita analizzata coi suoi
  // numeri (il suo 1X2, e le quote se le ha); il bottone nella scheda Prompt c'e'
  const pg = await page.evaluate(() => {
    if (typeof promptGiornata !== 'function') return null;
    const t = promptGiornata(), L = GIORNATA.lista.filter(x => x.stato === 'fatta'), pc = v => (100 * v).toFixed(1) + '%', conta = s => t.split(s).length - 1;
    const blocchi = L.map((x, k) => { const h = `=== PARTITA ${k + 1} DI ${L.length}: ${x.hName} vs ${x.aName} (`, i = t.indexOf(h), j = t.indexOf('=== PARTITA', i + h.length);
      const b = i < 0 ? '' : t.slice(i, j < 0 ? t.indexOf('\nISTRUZIONI\n') : j);
      return { nome: x.hName + ' - ' + x.aName, ok: i >= 0 && b.includes(`1 ${pc(x.p[0])} | X ${pc(x.p[1])} | 2 ${pc(x.p[2])}`)
                 && (b.match(/\n1\. IL VERDETTO 1X2\n/g) || []).length === 1 && (b.match(/\n9\. STANCHEZZA/g) || []).length === 1, quote: /CON LE QUOTE DEL MERCATO/.test(b) === !!x.quote }; });
    const una = ['SEI UN ANALISTA', 'COSA NON SA', '\nISTRUZIONI\n', '\nREGOLE (', 'Verdetti e rese sono misurati sul backtest', 'Quanto valgono (misurato su 23.278'].every(s => conta(s) === 1);
    return { n: t.length, partite: L.length, conQuote: L.filter(x => x.quote).length, blocchi, una, rotto: /NaN|undefined|Infinity|@@/.test(t),
             bottone: !document.querySelector('#btn-prompt-giornata').hidden };
  });
  const { scroll, compatte } = await page.evaluate(MISURA);
  const righe = await page.evaluate(() => document.querySelectorAll('#giornata-bar .g-row').length);
  // l'elenco (b91): la barra e l'1X2 di ogni riga sono quelli con le quote quando ci sono, la piu' alta in grassetto,
  // e il punto arancione solo con le quote; lo stesso la barra della partita in vista
  const elenco = await page.evaluate(() => {
    const fl = r => [...r.querySelectorAll('i')].map(i => i.style.flexGrow).join(), fx = P => P.map(v => String(+v.toFixed(3))).join();
    const per = GIORNATA.lista.map((x, i) => { if (x.stato !== 'fatta') return null;
      const r = document.querySelector(`#giornata-bar .g-row[data-g="${i}"]`); if (!r) return { i, ok: false };
      const P = x.quote ? x.quote.p : x.p, k = P.indexOf(Math.max(...P)), B = [...r.querySelectorAll('.g-1x2 b')];
      return { i, quote: !!x.quote, ok: B.map(b => b.textContent).join() === P.map(v => (100 * v).toFixed(0)).join() && B[k] && B[k].classList.contains('g-max')
               && r.querySelectorAll('.g-1x2 b.g-max').length === 1 && fl(r.querySelector('.g-bar')) === fx(P) && !!r.querySelector('.g-1x2 .qd') === !!x.quote }; }).filter(Boolean);
    const x = GIORNATA.lista[GIORNATA.vista], mb = document.querySelector('#giornata-bar .g-mb');
    return { per, conQuote: per.filter(r => r.quote).length, vista: !!mb && fl(mb) === fx(x.quote ? x.quote.p : x.p) };
  });
  const log = page.__log.filter(l => !/CONSOLE/.test(l));
  await page.context().close();
  return { lista, diversi, giri, passi, righe, elenco, scroll, compatte, schedaTenuta, inBreve, log, pg, rotto: /NaN|undefined|Infinity/.test(html), prompt: pr.length, promptRotto: /NaN|undefined|Infinity|@@/.test(pr) };
}

// la giornata di piu' leghe (b98): Serie A finta e la sua copia serba, due partite per lega scelte nell'elenco. Ogni
// partita riaperta coi bottoni deve stampare quello che stampa analizzata da sola, caricando la sua lega col setup di sempre
async function runMulti(browser, base, turno) {
  const page = await newPage(browser, base);
  await page.goto(base + '/scanner.html');
  if (await page.evaluate(() => typeof multiTrova !== 'function')) { await page.context().close(); return null; }
  await page.waitForFunction(() => document.querySelectorAll('#multi-leghe input').length > 10);
  const d0 = new Date(Date.parse(turno[0].time_utc) - 2 * 86400000).toISOString().slice(0, 10);
  await page.evaluate(({ d0, L1, L2 }) => { document.getElementById('api-key').value = 'finta'; document.getElementById('multi-passo').open = true;
    document.getElementById('multi-data').value = d0;
    for (const l of [L1, L2]) { const cb = document.querySelector(`#multi-leghe input[data-lega="${l}"]`); cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); } },
    { d0, L1: LEAGUE, L2: LEGA2 });
  await page.evaluate(() => multiTrova());
  const trovate = await page.evaluate(() => MULTI.trovate.map(g => ({ lId: g.lId, n: g.partite ? g.partite.length : 0, errore: g.errore || null })));
  // un tocco per casella, come al telefono: ogni tocco ridisegna l'elenco
  await page.evaluate(() => { for (const [gi, g] of MULTI.trovate.entries()) for (const k of [0, 1]) { if (!g.partite || !g.partite[k]) continue;
    const cb = document.querySelector(`#multi-partite input[data-pk="${gi}:${k}"]`); cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); } });
  const setup = await page.evaluate(() => ({ via: (document.getElementById('btn-multi-via') || {}).textContent || '', scroll: document.documentElement.scrollWidth - window.innerWidth }));
  await page.evaluate(() => multiAnalizza());
  const lista = await page.evaluate(() => ({ multi: GIORNATA.multi, x: GIORNATA.lista.map(x => ({ id: x.id, lId: x.lId, season: x.season, hId: x.hId, aId: x.aId, giorno: x.giorno, stato: x.stato, motivo: x.motivo || null })) }));
  const multi = {}, singole = {}, diversi = [];
  for (const [i, x] of lista.x.entries()) {
    if (x.stato !== 'fatta') continue;
    multi[x.id] = await page.evaluate(async ({ i, SNAP }) => { window.__REC_CUR = []; await giornataVai(i); const s = eval(SNAP); return { rec: s.rec, p: GIORNATA.lista[i].p }; }, { i, SNAP });
  }
  const pg = await page.evaluate(() => { const t = promptGiornata(), conta = s => t.split(s).length - 1;
    return { n: t.length, serie: t.includes('Serie A ITA'), serba: t.includes('Super Liga SRB'), blocchi: conta('=== PARTITA '), fuori: /\n- Super Liga SRB /.test(t),
             una: ['SEI UN ANALISTA', '\nISTRUZIONI\n'].every(s => conta(s) === 1), rotto: /NaN|undefined|Infinity|@@/.test(t) }; });
  const html = await page.evaluate(() => document.getElementById('giornata-bar').innerHTML);
  const { scroll } = await page.evaluate(MISURA);
  for (const x of lista.x.filter(x => x.stato === 'fatta')) {
    const paese = x.lId === LEGA2 ? PAESE2 : COUNTRY;
    singole[x.id] = await page.evaluate(async ({ x, paese, SNAP }) => {
      const s = (id, v) => { const el = document.getElementById(id); el.value = v; if (el.value !== v) throw new Error('select ' + id + ' ' + v); };
      s('sel-country', paese); updateLeagues(); s('sel-league', x.lId); updateSeasons(); s('sel-season', x.season);
      await caricaSquadreLega(); s('sel-home', x.hId); s('sel-away', x.aId); s('target-date', x.giorno);
      window.__REC_CUR = []; await avviaScanner(); const r = eval(SNAP); return { rec: r.rec, p: window.__ESITO && window.__ESITO.p }; }, { x, paese, SNAP });
    const d = diffRecs(singole[x.id].rec, multi[x.id].rec);
    if (d.diff.length || !multi[x.id].rec.length) diversi.push({ id: x.id, esempi: d.diff.slice(0, 3) });
  }
  const log = page.__log.filter(l => !/CONSOLE/.test(l));
  await page.context().close();
  return { trovate, setup, lista, diversi, n: Object.keys(multi).length, pg, scroll, rotto: /NaN|undefined|Infinity/.test(html), chip: (html.match(/Super Liga/g) || []).length, log };
}

async function comparatorePage(browser, base, engineText) {
  const page = await newPage(browser, base);
  await page.goto(base + '/comparatore.html');
  await page.evaluate(() => { document.getElementById('cmp-api-key').value = 'finta'; });
  if (engineText) await page.evaluate(t => loadEngineFromText(t, 'copia salvata in localStorage'), engineText);
  else await page.evaluate(() => loadEngineFromServer());
  // se l'iniezione si ferma engineReady non arriva mai: meglio fallire subito, col log del Comparatore
  await page.waitForFunction(() => typeof engineReady !== 'undefined' && engineReady === true, null, { timeout: 60000 })
    .catch(async () => {
      const righe = await page.evaluate(() => document.body.innerText.split('\n').filter(x => /Warning|mancanti|❌|ERRORE/.test(x)).slice(0, 6));
      throw new Error('il Comparatore non ha caricato il motore: ' + [...righe, ...page.__log.slice(0, 4)].join(' | '));
    });
  // ogni giro del motore dentro il Comparatore: chiave = data|casa|trasferta, e il k del giro
  await page.evaluate((SNAP) => {
    window.__RUNS = [];
    const orig = window.avviaScanner;
    window.avviaScanner = async function () {
      window.__REC_CUR = [];
      const key = [document.getElementById('target-date').value, document.getElementById('sel-home').value,
                   document.getElementById('sel-away').value].join('|');
      const k = window.SHRINK_K, lim = document.getElementById('history-limit').value;
      const r = await orig.apply(this, arguments);
      const s = eval(SNAP); s.key = key; s.k = k; s.limit = lim; window.__RUNS.push(s);
      return r;
    };
  }, SNAP);
  await page.evaluate(({ COUNTRY, LEAGUE }) => {
    const s = (id, v) => { const el = document.getElementById(id); el.value = v; if (el.value !== v) throw new Error('select ' + id + ' ' + v); };
    s('cmp-country', COUNTRY); cmpUpdateLeagues(); s('cmp-league', LEAGUE); cmpUpdateSeasons(); s('cmp-season', '2025/2026');
  }, { COUNTRY, LEAGUE });
  return page;
}

async function runComparatore(browser, base, mode, date) {
  // 'vecchio': il motore caricato e' una copia vecchia (il Comparatore la ripristina da localStorage)
  const old = (mode === 'vecchio') ? instrument(fs.readFileSync(process.env.VECCHIO, 'utf8')) : null;
  const page = await comparatorePage(browser, base, old);
  if (old) await page.waitForTimeout(800);   // la verifica contro il server e' asincrona
  const t0 = Date.now();
  if (mode === 'singola' || mode === 'giorno' || mode === 'intervallo' || mode === 'vecchio') {
    await page.evaluate(d => { document.getElementById('cmp-target-date').value = d; }, date);
    await page.evaluate(() => cmpCaricaDatabase());
    if (mode === 'singola' || mode === 'vecchio') {
      await page.evaluate(async () => {
        const ids = cmpMatchesOfTheDay.map(m => m.id);
        for (const id of ids) { document.getElementById('cmp-partita').value = id; await cmpEsegui(); cmpSalva(); }
        cmpExportCSV();
      });
    } else if (mode === 'giorno') {
      await page.evaluate(async () => { await cmpEseguiTutte(); cmpExportCSV(); });
    } else {
      await page.evaluate(async d => { document.getElementById('cmp-range-start').value = d; document.getElementById('cmp-range-end').value = d;
                                      await cmpEseguiIntervallo(); cmpExportCSV(); }, date);
    }
  } else if (mode === 'ab') {
    // controllo di potenza: un A/B dichiarato NON deve risultare copia conforme
    await page.evaluate(d => { document.getElementById('cmp-target-date').value = d; }, date);
    // uno storico diverso da quello dello Scanner, qualunque esso sia
    await page.evaluate(() => { document.getElementById('cmp-elo-scale').value = '1.00'; cmpApplyEloScale(true);
                                document.getElementById('cmp-history-limit').value = (window.__ENGINE_LIMIT === 15) ? '30' : '15'; });
    await page.evaluate(() => cmpCaricaDatabase());
    await page.evaluate(async () => { await cmpEseguiTutte(); cmpExportCSV(); });
  } else if (mode === 'sconfina') {
    // un intervallo che parte nella stagione precedente: quelle partite vanno saltate
    await page.evaluate(d => { document.getElementById('cmp-target-date').value = d; }, date);
    await page.evaluate(() => cmpCaricaDatabase());
    await page.evaluate(async d => { document.getElementById('cmp-range-start').value = '2025-03-01';
                                    document.getElementById('cmp-range-end').value = d; await cmpEseguiIntervallo(); cmpExportCSV(); }, date);
  } else if (mode === 'batch') {
    await page.evaluate(async () => {
      cmpRenderBatchSeasons();
      document.querySelectorAll('#cmp-batch-seasons input[type=checkbox]').forEach(c => { c.checked = (c.value === '2025/2026'); });
      await cmpAvviaBatchStagioni();
    });
  } else if (mode === 'sweep') {
    await page.evaluate(async (LEAGUE) => {
      cmpLeagues = cmpLeagues.filter(l => l.id === LEAGUE).map(l => ({ ...l, seasons: ['2025/2026'] }));
      try { localStorage.removeItem(CMP_SWEEP_KEY); } catch (e) {}
      await cmpSweepStart(false);
    }, LEAGUE);
  }
  await page.waitForTimeout(300);
  // l'archivio in fondo al CSV (b47) deve bastare a rifare l'Elo del motore identico:
  // lo si rilegge dal TESTO esportato e si fa girare buildGlobalElo del motore su quello
  const archivio = (mode === 'batch' || mode === 'sweep') ? await page.evaluate((VUOTE) => {
    const txt = (window.__CSVS || []).slice(-1)[0] || '';
    const L = txt.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.split(';'));
    const head = L.find(c => /^ARCHIVIO \S+ \S+$/.test(c[0]));
    if (!head) return { righe: 0, database: cmpAllMatches.length, partite: 0, diversi: -1, esempi: ['sezione ARCHIVIO assente'] };
    const lega = head[0].split(' ')[1];
    const arch = L.filter(c => /^ARCHIVIO #\d+$/.test(c[0])).map(c => ({ id: c[1], _season: c[2], time_utc: c[3], status: c[4],
      home_team: { id: c[5], name: c[6] }, away_team: { id: c[7], name: c[8] },
      score_home: c[9] === '' ? null : Number(c[9]), score_away: c[10] === '' ? null : Number(c[10]), league_id: lega }));
    const riga = n => L.find(c => c[0] === n) || [];
    const ids = riga('ID PARTITA'), t = riga('DATA ISO (UTC)'), hid = riga('ID SQUADRA CASA'), aid = riga('ID SQUADRA TRASFERTA');
    const eh = riga('ELO Casa'), ea = riga('ELO Trasferta'), hf = riga('HFA Lega');
    const salva = window.__ENGINE_CACHE;
    const giro = A => { window.__ENGINE_CACHE = A; let n = 0; const d = [];
      for (let i = 1; i < ids.length; i += 4) {
        if (!ids[i]) continue;
        const E = buildGlobalElo(new Date(t[i]).getTime());
        const v = [E.table[hid[i]] ?? 1500, E.table[aid[i]] ?? 1500, E._hfa].map(x => String(Math.round(x)));
        n++;
        if (v[0] !== eh[i] || v[1] !== ea[i] || v[2] !== hf[i]) d.push(`${ids[i]}: ${v.join('/')} contro ${eh[i]}/${ea[i]}/${hf[i]}`);
      }
      return { n, d }; };
    let G, P;
    try {
      G = giro(arch);
      // controllo di potenza: senza la prima partita conclusa dell'archivio l'Elo non deve piu' coincidere
      const i0 = arch.findIndex(m => m.status === 'finished');
      P = giro(arch.filter((m, i) => i !== i0));
    } finally { window.__ENGINE_CACHE = salva; }
    const cr = riga('Corner tot (atteso)'), vu = { n: 0, nd: 0, piene: 0, pieneNd: 0 };
    for (let i = 1; i < ids.length; i += 4) { if (!ids[i]) continue; const nd = cr[i + 2] === 'N/D';
      if (VUOTE.includes(ids[i])) { vu.n++; if (nd) vu.nd++; } else { vu.piene++; if (nd) vu.pieneNd++; } }
    const qa = riga('Quote passate: attivo'), qy = riga('Quote passate: rating (log p1/p2)'), qh = riga('Quote passate: partite con le quote casa'),
      qt = riga('Quote passate: partite con le quote trasferta'), qp = [];
    for (let i = 1; i < ids.length; i += 4) if (ids[i]) qp.push([ids[i], qa[i], qy[i], qh[i], qt[i]]);
    return { righe: arch.length, database: cmpAllMatches.length, partite: G.n, diversi: G.d.length, esempi: G.d.slice(0, 3), potenza: P.d.length, vuote: vu, qp };
  }, [...VUOTE]) : null;
  const res = await page.evaluate(() => ({ runs: window.__RUNS, csvs: window.__CSVS, dl: window.__DL || [],
    saved: (cmpSavedMatches || []).map(m => ({ id: m.ids && m.ids.matchId, conf: m.conf, R: { m1: m.R.m1, confidence: m.R.confidence } })),
    consoleTxt: (document.getElementById('console') || {}).innerText || '',
    scroll: document.documentElement.scrollWidth - window.innerWidth }));
  res.log = page.__log.slice(); res.sec = Math.round((Date.now() - t0) / 1000); res.archivio = archivio;
  // il rating dalle quote passate del CSV (b96) contro quello rifatto qui da capo: dove entra (6 partite con le quote a testa)
  // deve coincidere al quarto decimale, e dove non entra deve mancare davvero
  if (archivio && archivio.qp) {
    const q = archivio.qp, d = []; let si = 0;
    for (const [id, att, y, nh, na] of q) {
      const A = ratingAtteso(MATCHES[id]), entra = Math.min(...A.nq) >= 6;
      if (att === 'si') si++;
      if ((att === 'si') !== entra || (entra && (Math.abs(+y - A.yq) > 0.00006 || +nh !== A.nq[0] || +na !== A.nq[1]))) d.push(`${id}: ${att} ${y} ${nh}/${na} contro ${entra ? 'si' : 'no'} ${A.yq.toFixed(4)} ${A.nq.join('/')}`);
    }
    Object.assign(archivio, { qpSi: si, qpTot: q.length, qpDiversi: d.length, qpEsempi: d.slice(0, 3), qpOk: si > 0 && d.length === 0 });
  }
  await page.context().close();
  return res;
}

// ---------- confronto ----------
function parseCSV(txt) {
  const lines = txt.replace(/^﻿/, '').split(/\r?\n/);
  let header = null; const sec = {}; let cur = '_';
  for (const ln of lines) {
    const c = ln.split(';');
    if (c[0] === 'MATCH') header = c;
    if (/^--- .* ---$/.test(c[0])) { cur = c[0]; sec[cur] = sec[cur] || {}; continue; }
    (sec[cur] = sec[cur] || {});
    if (c[0] && !(c[0] in sec[cur])) sec[cur][c[0]] = c;
    if (c[0] && !(c[0] in (sec._all = sec._all || {}))) sec._all[c[0]] = c;
  }
  return { header, sec };
}
const numOf = s => { if (s == null) return null; const m = String(s).replace(/<[^>]*>/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
const recMap = rec => { const o = {}; for (const [, id, v] of rec) o[id] = v; return o; };

function diffRecs(a, b) {
  // stessa sequenza di scritture: id per id, ultima scrittura
  const A = recMap(a), B = recMap(b); const ids = new Set([...Object.keys(A), ...Object.keys(B)]); const d = [];
  for (const id of ids) if (A[id] !== B[id]) d.push({ id, scanner: (A[id] || '(assente)').slice(0, 140), comparatore: (B[id] || '(assente)').slice(0, 140) });
  return { n: ids.size, diff: d };
}

// righe del CSV che dichiarano di riportare un numero dello Scanner
function csvChecks(S, csv, col) {
  const R = recMap(S.rec); const out = []; const all = csv.sec._all;
  const cell = (lbl, k, secName) => { const row = secName ? (csv.sec[secName] || {})[lbl] : all[lbl]; return row ? row[1 + 4 * col + k] : undefined; };
  const cmp = (what, sv, cv, tol) => { const a = numOf(sv), b = numOf(cv);
    const ok = a != null && b != null && Math.abs(a - b) <= (tol || 0) + 1e-9;
    out.push({ what, scanner: sv == null ? '(assente)' : String(sv).replace(/<[^>]*>/g, ''), csv: cv == null ? '(assente)' : cv, ok }); };
  const M1 = '--- MERCATI 1X2 (Ensemble V9.7) ---', MOD = '--- 1X2 PER MODELLO (DC / KNN / OL / Markov, ruolo e completo) ---';
  cmp('1 (ensemble)', R['master-1'], cell('1', 0, M1)); cmp('X (ensemble)', R['master-x'], cell('X', 0, M1)); cmp('2 (ensemble)', R['master-2'], cell('2', 0, M1));
  cmp('confidence 1', R['conf-p1'], cell('1', 1, M1)); cmp('confidence X', R['conf-px'], cell('X', 1, M1)); cmp('confidence 2', R['conf-p2'], cell('2', 1, M1));
  cmp('confidence globale', R['master-conf'], cell('Confidence Globale', 0, MOD));
  // il rating dalle quote passate (b96): quello dello Scanner nelle righe del CSV
  const QPs = S.qp || {};
  out.push({ what: 'quote passate: attivo', scanner: QPs.on ? 'si' : 'no', csv: cell('Quote passate: attivo', 0), ok: (QPs.on ? 'si' : 'no') === cell('Quote passate: attivo', 0) });
  if (QPs.yq != null) cmp('quote passate: rating', QPs.yq.toFixed(4), cell('Quote passate: rating (log p1/p2)', 0), 0.00006);
  if (QPs.ma) cmp('quote passate: 1 del maestro', (100 * QPs.ma[0]).toFixed(1), cell('Quote passate: 1 del maestro', 0), 0.05);
  for (const [sid, lbl] of [['dc', 'DC'], ['knn', 'KNN'], ['ol', 'OL'], ['mk', 'Markov'], ['dco', 'DCover'], ['mko', 'MKover']])
    for (const [s, l] of [['1', '1'], ['x', 'X'], ['2', '2']]) cmp(`${lbl} ${l}`, R[`mdl-${sid}-${s}`], cell(`${lbl} ${l}`, 0, MOD));
  cmp('Goal', R['mdl-ver-gg'], cell('Goal', 0, M1)); cmp('NoGoal', R['mdl-ver-ng'], cell('NoGoal', 0, M1));
  cmp('Over 2.5', R['mdl-ver-ov'], cell('Over 2.5', 0, M1)); cmp('Under 2.5', R['mdl-ver-un'], cell('Under 2.5', 0, M1));
  for (const [id, lbl] of [['conf-1x', '1X'], ['conf-x2', 'X2'], ['conf-12', '12'], ['conf-gg', 'Goal'], ['conf-ng', 'NoGoal'], ['conf-ov', 'Over 2.5'], ['conf-un', 'Under 2.5']])
    cmp('confidence ' + lbl, R[id], cell(lbl, 1, M1));
  cmp('corner attesi', R['cor-tot-role'], cell('Corner tot (atteso)', 0), 0.051);
  cmp('tiri in porta attesi', R['sot-tot-role'], cell('Tiri porta tot (atteso)', 0), 0.051);
  cmp('gialli attesi', R['yel-tot-role'], cell('Gialli tot (atteso)', 0), 0.051);
  // linee dei mercati sui numeri: tabella mkt-lines
  const ml = (R['mkt-lines'] || '').split('</tr>').map(r => (r.match(/<td[^>]*>([^<]*)<\/td>/g) || []).map(x => x.replace(/<[^>]*>/g, '')));
  let iCor = 0, iSot = 0, iYel = 0, curN = null;
  for (const cells of ml) {
    if (!cells.length) continue;
    let c = cells.slice();
    if (c.length === 5) { curN = c[0]; c = c.slice(2); }
    if (c.length !== 3) continue;
    const nome = curN === 'Corner' ? 'Corner' : curN === 'Tiri in porta' ? 'Tiri porta' : 'Gialli';
    const i = nome === 'Corner' ? ++iCor : nome === 'Tiri porta' ? ++iSot : ++iYel;
    const cv = cell(`${nome} Over #${i}`, 0); cmp(`${nome} Over ${c[0]}`, c[1], cv ? cv.split(' ').pop() : cv);
  }
  // handicap asiatico e multigol
  const ah = (R['table-ah'] || '').split('</tr>').slice(1).map(r => (r.match(/<td[^>]*>([^<]*)<\/td>/g) || []).map(x => x.replace(/<[^>]*>/g, '')));
  for (const c of ah) if (c.length === 4) cmp('AH ' + c[0], c[1], cell('AH ' + (Number(c[0]) > 0 ? '+' : '') + Number(c[0]), 0));
  const mg = [...(R['mg-tot'] || '').matchAll(/>([0-9]-[0-9]) Gol<\/span><span[^>]*>([^<]*)</g)];
  for (const [, k, v] of mg) cmp('MG ' + k, v, cell('MG ' + k, 0));
  // chi fa piu' corner (b84): le due tabelline della card contro le righe del CSV
  const td = id => (R[id] || '').split('</tr>').map(r => (r.match(/<td[^>]*>([^<]*)<\/td>/g) || []).map(x => x.replace(/<[^>]*>/g, ''))).filter(c => c.length);
  const cdr = td('cor-diff').find(c => c.length === 4);
  if (!cdr) out.push({ what: 'chi fa piu\' corner', scanner: '(cor-diff vuota)', csv: '-', ok: false });
  else { cmp('corner: piu\' la casa', cdr[1], cell('Corner: piu\' la casa', 0)); cmp('corner: stesso numero', cdr[2], cell('Corner: stesso numero', 0));
         cmp('corner: piu\' la trasferta', cdr[3], cell('Corner: piu\' la trasferta', 0)); }
  for (const c of td('cor-hc')) if (c[0] === '-1.5' || c[0] === '+1.5') cmp('corner: casa ' + c[0], c[1], cell('Corner: casa ' + c[0], 0));
  cmp('Elo casa', R['elo-h-ov'], cell('ELO Casa', 0)); cmp('Elo trasferta', R['elo-a-ov'], cell('ELO Trasferta', 0));
  // la pendenza dell'Elo (b47): il trend che sposta i lambda del modello
  if (!S.trend) out.push({ what: 'pendenza Elo', scanner: '(__ELO_TREND assente)', csv: '-', ok: false });
  else for (const [k, lbl, tol] of [['trendH', 'Elo: pendenza casa (media ultime 5 meno 6-15, punti)', 0.0051],
                                    ['trendA', 'Elo: pendenza trasferta (media ultime 5 meno 6-15, punti)', 0.0051],
                                    ['penH', 'Elo: pendenza casa sul lambda (penH, cap 8%)', 0.00005],
                                    ['penA', 'Elo: pendenza trasferta sul lambda (penA, cap 8%)', 0.00005],
                                    ['nH', 'Elo: partite nella serie casa', 0], ['nA', 'Elo: partite nella serie trasferta', 0],
                                    ['ingresso', 'Elo: ingresso delle neopromosse (livello della stagione)', 0.0051]])
    cmp('Elo ' + k, S.trend[k], cell(lbl, 0), tol);
  // la matrice dei gol del verdetto (dal b77 quella del maestro): la riga «Verdetto» della card dei modelli
  cmp('Over 2.5 (multi-linea)', R['mdl-ver-ov'], cell('Over 2.5', 0, '--- OVER/UNDER MULTI-LINEA (prob DC vs reale) ---'));
  cmp('GG (da matrice)', R['mdl-ver-gg'], cell('GG (da matrice)', 0));
  { const cc = cell('COPIA CONFORME DELLO SCANNER', 0); out.push({ what: 'certificato di copia conforme', scanner: 'SI', csv: cc == null ? '(assente)' : cc, ok: cc === 'SI' }); }
  // le formazioni: il CSV deve riportare gli indici che lo Scanner ha calcolato
  const LU = "--- FORMAZIONI (misura: non entrano nelle probabilita') ---", L = S.lineup;
  const sn = v => v == null ? 'N/D' : (v ? 'SI' : 'no');
  const eqs = (what, sv, cv) => out.push({ what, scanner: sv, csv: cv == null ? '(assente)' : cv, ok: sv === cv });
  if (!L) out.push({ what: 'formazioni', scanner: '(__LINEUP_DEBUG assente)', csv: '-', ok: false });
  else for (const [k, nome] of [['H', 'casa'], ['A', 'trasf.']]) {
    const F = L[k] || {}, c = lbl => cell('Formazioni ' + nome + ': ' + lbl, 0, LU);
    eqs('formazione ' + nome + ': disponibile', sn(F.disponibile), c('disponibile'));
    eqs('formazione ' + nome + ': confermata', sn(F.confermata), c('confermata'));
    cmp('formazione ' + nome + ': formazioni nello storico', F.nStorico, c('formazioni nello storico'));
    cmp('formazione ' + nome + ': titolari abituali assenti', F.abitualiAssenti, c('titolari abituali assenti'));
    cmp('formazione ' + nome + ': peso degli assenti', F.pesoAssenti, c('peso degli assenti'), 0.00005);
    cmp('formazione ' + nome + ': gol degli assenti', F.golAssenti, c('gol degli assenti'), 0.00005);
    cmp('formazione ' + nome + ': cambi dall ultima', F.cambi, c('cambi dall ultima'));
    eqs('formazione ' + nome + ': capitano assente', sn(F.capitanoAssente), c('capitano assente'));
    eqs('formazione ' + nome + ': allenatore nuovo', sn(F.allenatoreNuovo), c('allenatore nuovo'));
    cmp('formazione ' + nome + ': partite con l allenatore', F.partiteAllenatore, c('partite con l allenatore'));
  }
  const ST = "--- STANCHEZZA (misura: non entra nelle probabilita') ---", T = S.fatigue;
  if (!T) out.push({ what: 'stanchezza', scanner: '(__FATIGUE_DEBUG assente)', csv: '-', ok: false });
  else {
    eqs('stanchezza: stagione delle coppe', T.stagione, cell('Stanchezza: stagione delle coppe', 0, ST));
    cmp('stanchezza: partite europee in archivio', T.partiteCoppe, cell('Stanchezza: partite europee in archivio', 0, ST));
    for (const [k, nome] of [['H', 'casa'], ['A', 'trasf.']]) {
      const F = T[k] || {}, c = lbl => cell('Stanchezza ' + nome + ': ' + lbl, 0, ST), nd = v => v == null ? 'N/D' : String(v);
      eqs('stanchezza ' + nome + ': giorni di riposo', nd(F.riposo), c('giorni di riposo'));
      eqs('stanchezza ' + nome + ': giorni di riposo dalla lega', nd(F.riposoLega), c('giorni di riposo dalla lega'));
      eqs('stanchezza ' + nome + ': partite in 14 giorni', nd(F.partite14), c('partite in 14 giorni'));
      eqs('stanchezza ' + nome + ': giorni dalla coppa europea', nd(F.coppaPrima), c('giorni dalla coppa europea'));
      eqs('stanchezza ' + nome + ': giorni alla coppa europea', nd(F.coppaDopo), c('giorni alla coppa europea'));
      eqs('stanchezza ' + nome + ': in Europa', sn(F.inEuropa), c('in Europa'));
    }
  }
  // il tabellone: la sezione deve esistere e riportare le stesse proposte nello stesso ordine
  const tab = csv.sec['--- TABELLONE (come lo stampa lo Scanner) ---'];
  if (!tab) out.push({ what: 'tabellone', scanner: (S.verd || []).length + ' proposte', csv: '(sezione assente)', ok: false });
  else (S.verd || []).forEach((v, i) => {
    const row = tab['Tabellone #' + (i + 1)]; const cv = row ? row[1 + 4 * col] : undefined;
    const sv = `${v.nome} ${(v.p * 100).toFixed(1).replace('.', ',')}%`;
    out.push({ what: 'tabellone #' + (i + 1), scanner: sv + ' ' + v.verdetto, csv: cv == null ? '(assente)' : cv + ' ' + (row ? row[4 + 4 * col] : ''),
               ok: cv === sv && row && String(row[4 + 4 * col]).includes(v.verdetto) });
  });
  return out;
}

module.exports = { api, PITCH, LEAGUE, COUNTRY, SEASONS };

if (require.main === module) (async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const cur = BY_SEASON['2025/2026'].filter(m => m._ri === ROUND_TARGET);
  const date = cur[0].time_utc.slice(0, 10);
  const day = cur.filter(m => m.time_utc.startsWith(date));
  console.log(`Lega finta: ${Object.keys(MATCHES).length} partite. Giornata ${ROUND_TARGET} del 2025/26, data ${date}, ${day.length} partite.`);

  const t0 = Date.now();
  const scanner = await runScanner(browser, base, day, null);
  const sLog = scanner.log.filter(l => !/CONSOLE/.test(l));
  console.log(`Scanner: ${day.length} partite in ${Math.round((Date.now() - t0) / 1000)}s · log ${sLog.slice(0, 5).join(' | ') || 'pulito'}`
            + (process.env.MOBILE ? ` · scorrimento laterale ${scanner.scroll}px (con ${scanner.chiuse} card aperte, ${scanner.schede} schede) · tabelle compatte e riquadri che escono di lato: `
                                    + (scanner.compatte.length ? JSON.stringify(scanner.compatte) : 'nessuna') : ''));
  console.log('   sottotitolo:', recMap(scanner.runs[day[0].id].rec)['ui-subtitle']);
  // il mega-prompt non passa da safeTxt/safeHtml: si controlla a parte che non sia vuoto o rotto
  const P = day.map(m => scanner.runs[m.id].prompt), pRotti = P.filter(x => x.rotto);
  console.log(`   mega-prompt: ${Math.min(...P.map(x => x.n))}-${Math.max(...P.map(x => x.n))} caratteri`
    + (pRotti.length ? ' · ROTTO: ' + JSON.stringify(pRotti.map(x => x.rotto)) : ' · niente NaN, undefined o vuoti'));
  const IB = day.map(m => Object.assign({ id: m.id }, scanner.runs[m.id].inBreve)), ibRotti = IB.filter(x => !x.ok || x.rotto);
  console.log(`   in breve: ${IB.map(x => `${x.pick}${x.quote ? ' con le quote' : ''}, ${x.proposte} proposte, sorpresa ${x.sorpresa}`).join(' · ')}`
    + (ibRotti.length ? ' · ROTTO: ' + JSON.stringify(ibRotti) : ' · pick, proposte e sorpresa quelli a schermo, niente NaN'));
  const TT = day.map(m => Object.assign({ id: m.id }, scanner.runs[m.id].giocate)), ttRotti = TT.filter(x => !x.ok);
  console.log(`   giocate: ${TT.map(x => x.assente ? 'assente' : `${x.migliori} (${x.vere} quote vere)`).join(' · ')}`
    + (ttRotti.length ? ' · ROTTE: ' + JSON.stringify(ttRotti) : ' · 22 giocate, combo che sommano al segno, Over e Goal dalla matrice giusta, quote vere o stimate, nella card in ordine di probabilita\' con quota e quota equa'));
  const G = scanner.giocatori;
  const gRotti = G ? G.per.filter(x => x.rotto || x.righe < 2) : null;
  console.log('   giocatori: ' + (G ? `statistiche per ${G.dati[0]}/${G.partite[0]} e ${G.dati[1]}/${G.partite[1]} partite, ${G.per.length} mercati, righe per mercato ${Math.min(...G.per.map(x => x.righe))}-${Math.max(...G.per.map(x => x.righe))}`
    + (gRotti.length ? ' · ROTTI: ' + gRotti.map(x => x.m).join(', ') : ' · nessun NaN') : 'bottone assente'));
  // le quote automatiche: prese le prime due (coi valori del file), non la terza (invertita, e l'esca e' di un'altra lega)
  const QA = day.map((m, k) => { const A = scanner.runs[m.id].quoteAuto || {}, atteso = k < 2 ? QUOTE_FINTE(k).map(x => x.toFixed(2)) : ['', '', ''];
    const attesoOU = k < 2 ? QUOTE_FINTE_OU(k).map(x => x.toFixed(2)) : ['', ''];
    return { k, esito: A.esito, ok: A.esito === (k < 2 ? 'prese' : 'assente') && JSON.stringify(A.campi) === JSON.stringify(atteso)
      && JSON.stringify(A.campiOU) === JSON.stringify(attesoOU) && A.golNelPrompt === (k < 2)
      && A.nelPrompt === (k < 2) && !A.rotto && (k >= 2 || /alla chiusura/.test(A.stato) && /Over\/Under 2\.5 /.test(A.stato)), stato: A.stato }; });
  const qaRotte = QA.filter(x => !x.ok);
  console.log('   quote automatiche: ' + QA.map(x => x.esito).join(' / ') + (qaRotte.length ? ' · ROTTE: ' + JSON.stringify(qaRotte)
    : ' · prese le due partite del file coi loro valori (1X2 e Over/Under), non la terza (invertita) ne\' l\'esca di un\'altra lega'));
  const Q = scanner.quote;
  const qRotte = Q ? Q.filter(x => x.nome === 'cambia partita' ? !x.svuotate
    : x.rotto || x.segnaposto || x.righe !== (x.x ? 7 : 0) + [0, 3, 7][x.g] || x.conQuote !== x.x || x.sintesi !== x.x
      || x.golPrompt !== (x.g > 0) || x.golSintesi !== (x.g > 0) || x.goalPrompt !== (x.g === 2)
      || (x.g === 2 ? !(x.allineata < 1e-6) : x.allineata !== null)
      || x.tabQuote !== (x.x ? (x.g === 2 ? 10 : 6) : 0) || !x.giocate || !x.giocate.ok || !x.ib || !x.ib.ok || x.ib.rotto || x.ib.quote !== x.x || x.tabNota !== x.x || x.tabMotore === x.x || !x.tabPrompt || !x.verdettiMotore
      || x.matNota !== (x.g === 2) || x.matMotore === (x.g === 2) || (x.g === 2 && !x.matAllineata)
      || (x.nome === 'il mercato contraddice il motore' && !x.avviso)) : null;
  console.log('   quote: ' + (Q ? `${Q.length} casi` + ` (sorpresa: ${Q.map(x => x.ib && x.ib.sorpresa ? x.ib.sorpresa : '-').join(', ')}; giocate: ${Q.map(x => x.giocate ? x.giocate.vere + ' quote vere' : '-').join(', ')})` + (qRotte.length ? ' · ROTTI: ' + JSON.stringify(qRotte)
    : ' · card e prompt senza NaN ne\' segnaposto, avviso quando il mercato contraddice il motore, matrice allineata all\'Over e all\'1X2, tabellone con le quote (6 o 10 righe) e del motore senza, risultati esatti/handicap/multigol dalla matrice allineata con 1X2 e Over e del motore senza, campi svuotati al cambio partita') : 'campo assente'));
  // le formazioni devono avere valori veri, non tutti nulli: altrimenti il confronto non prova niente
  for (const m of day) { const L = scanner.runs[m.id].lineup, f = F => F ? `assenti ${F.abitualiAssenti} (peso ${F.pesoAssenti == null ? '-' : F.pesoAssenti.toFixed(2)}, gol ${F.golAssenti == null ? '-' : F.golAssenti.toFixed(2)}), cambi ${F.cambi}, allenatore ${F.allenatoreNuovo ? 'nuovo' : F.partiteAllenatore + '+'}` : '-';
    console.log(`   formazioni ${m.id}: casa ${f(L && L.H)} | trasf. ${f(L && L.A)}`);
    const T = scanner.runs[m.id].fatigue, g = F => F ? `riposo ${F.riposo} (lega ${F.riposoLega}), ${F.partite14} in 14 gg, coppa ${F.coppaPrima == null ? '-' : F.coppaPrima + ' fa'} / ${F.coppaDopo == null ? '-' : 'fra ' + F.coppaDopo}` : '-';
    console.log(`   stanchezza ${m.id}: casa ${g(T && T.H)} | trasf. ${g(T && T.A)}`); }
  const AR = scanner.arbitro, arRotti = [];
  if (!AR || AR.errore) arRotti.push(AR ? AR.errore : 'campo assente');
  else {
    const TAB = JSON.parse(fs.readFileSync(path.join(ROOT, 'arbitri.json'), 'utf8')).leghe[AR.lId], B = { l_0ALvwF: 0.96, l_0ErfuF: 0.72 }[AR.lId];
    const giornoN = g => Date.parse(g + 'T00:00:00Z') / 864e5;
    const media = t => { const v = TAB.partite.filter(p => giornoN(p[0]) >= t - 365 && giornoN(p[0]) < t).map(p => p[2]); return v.length >= 50 ? v.reduce((a, x) => a + x, 0) / v.length : null; };
    const atteso = nome => { const i = TAB.arbitri.indexOf(nome), D = giornoN(AR.giorno), e = media(D);
      const h = TAB.partite.filter(p => p[1] === i && giornoN(p[0]) < D).map(p => [p[2], media(giornoN(p[0]))]).filter(x => x[1] != null).slice(-80);
      return (h.reduce((a, x) => a + x[0], 0) + 10 * e) / (h.reduce((a, x) => a + x[1], 0) + 10 * e); };
    if (AR.nota0 === '' || /Arbitro:/.test(AR.nota0)) arRotti.push('nota senza arbitro: ' + AR.nota0);
    AR.casi.forEach((c, k) => {
      const A = c.A, f = A && A.fattore ? A.fattore : 1, rel = (x, y) => Math.abs(x / y - 1);
      if (c.rotto || !c.campo || !c.nelPrompt) arRotti.push(c.scritto + ': NaN, campo nascosto o prompt senza la nota');
      if (rel(c.g.role, AR.g0.role * f) > 1e-9 || rel(c.g.over, AR.g0.over * f) > 1e-9) arRotti.push(c.scritto + ': gialli non moltiplicati per il fattore');
      if (k < 2) { const R = atteso(A && A.nome);
        if (!A || !A.nome || Math.abs(A.r - R) > 1e-9 || Math.abs(A.fattore - Math.pow(R, B)) > 1e-9 || !(A.n > 0) || !c.nota.includes(A.nome)) arRotti.push(c.scritto + ': rapporto ' + (A && A.r) + ' contro ' + R); }
      else if (k < 4) { if (!A || A.errore !== (k === 2 ? 'ambiguo' : 'nome') || A.fattore) arRotti.push(c.scritto + ': errore atteso ' + (k === 2 ? 'ambiguo' : 'nome')); }
      else if (A !== null || c.nota !== AR.nota0) arRotti.push('campo vuoto: non torna a prima');
    });
  }
  console.log('   arbitro: ' + (AR && !AR.errore ? AR.casi.map(c => `"${c.scritto}" ${c.A ? (c.A.fattore ? `${c.A.nome} R ${c.A.r.toFixed(3)} su ${c.A.n} partite, gialli x${c.A.fattore.toFixed(3)}` : c.A.errore) : 'nessuno'}`).join(' · ') : '')
    + (arRotti.length ? ' · ROTTO: ' + arRotti.join('; ') : ' · rapporto uguale a quello rifatto da arbitri.json, gialli moltiplicati per R^b, nota e prompt senza NaN, campo vuoto torna a prima'));
  const ID = scanner.indisp, idRotti = [];
  if (!ID || ID.errore) idRotti.push(ID ? ID.errore : 'sotto-scheda assente');
  else {
    if (!ID.barrati) idRotti.push('le righe segnate non si barrano');
    if (!ID.nelPrompt) idRotti.push('il prompt non dice gli indisponibili');
    if (ID.restano.length !== 2 || !ID.nomi.every(n => ID.restano.includes(n)) || !ID.dopoPrompt) idRotti.push('dopo una nuova analisi i segni non restano: ' + ID.restano.join(', '));
    if (!ID.stesse) idRotti.push('le probabilita\' sono cambiate');
    if (!ID.tolti || !ID.senzaBlocco) idRotti.push('tolti i segni, il prompt non torna quello di prima');
    if (ID.rotto) idRotti.push('NaN o segnaposto nel prompt');
    const CE = ID.cerca;
    if (!CE || !CE.ok) idRotti.push('la ricerca non lascia solo chi ha quelle lettere');
    else if (!CE.nessuno) idRotti.push('senza nessuno trovato non lo dice');
    else if (!CE.resta) idRotti.push('ridisegnata la sotto-scheda, la ricerca si perde');
    else if (!CE.pulito) idRotti.push('la x non pulisce la ricerca');
  }
  console.log('   indisponibili: ' + (ID && !ID.errore ? `${ID.n} caselle, segnati ${ID.nomi.join(' e ')}` + (ID.cerca ? `, cercato "${ID.cerca.scritto}": ${ID.cerca.viste} righe su ${ID.cerca.di}, ${ID.cerca.nome} fra queste` : '') : '')
    + (idRotti.length ? ' · ROTTO: ' + idRotti.join('; ') : ' · barrati, nel prompt, restano dopo una nuova analisi, probabilita\' ferme, tolti il prompt torna quello di prima; la ricerca lascia solo chi ha quelle lettere, dice quando non c\'e\' nessuno, resta ridisegnando, la x pulisce'));
  const VU = scanner.vuote, vuOk = !!VU && !VU.errore && VU.vuote > 0 && VU.vuoteNulle === VU.vuote && VU.piene > 0 && VU.pieneNumeri === VU.piene;
  console.log('   statistiche vuote: ' + (VU && !VU.errore ? `${VU.vuote} partite vuote nello storico, ${VU.vuoteNulle} senza corner ne' tiri; ${VU.pieneNumeri} piene su ${VU.piene} coi numeri` : (VU ? VU.errore : 'assente'))
    + (vuOk ? '' : ' · ROTTO'));
  // il rating dalle quote passate (b96): nello Scanner identico a quello rifatto qui da capo dai file finti (nomi agganciati,
  // finestra di tre stagioni, taglio al giorno), e il verdetto e' il maestro corretto dal rating coi numeri della regola
  const QP = day.map(m => { const S = scanner.runs[m.id], q = S.qp, A = ratingAtteso(m);
    if (!q) return { id: m.id, ok: false, perche: '__QP_DEBUG assente' };
    const ok1 = q.stato === 'ok' && q.on && Math.abs(q.yq - A.yq) < 1e-9 && q.nq[0] === A.nq[0] && q.nq[1] === A.nq[1] && q.nomi[0] === A.nomi[0] && q.nomi[1] === A.nomi[1];
    const lg = -0.0147 + 0.3599 * Math.log(q.ma[0] / q.ma[2]) + 0.6533 * q.yq, p1 = (1 - q.ma[1]) / (1 + Math.exp(-lg));
    const ok2 = !!S.esito && Math.abs(S.esito[0] - p1) < 1e-12 && Math.abs(S.esito[1] - q.ma[1]) < 1e-12;
    return { id: m.id, ok: ok1 && ok2, stato: q.stato, yq: q.yq, atteso: A.yq, nq: q.nq, nqAtteso: A.nq, nomi: q.nomi, verdetto: ok2 }; });
  const qpRotti = QP.filter(x => !x.ok);
  console.log('   quote passate: ' + QP.map(x => `${x.nomi ? x.nomi.join('-') : x.id} rating ${x.yq != null ? x.yq.toFixed(3) : '-'} (${x.nq ? x.nq.join('/') : '-'} partite)`).join(' · ')
    + (qpRotti.length ? ' · ROTTO: ' + JSON.stringify(qpRotti) : ' · uguale a quello rifatto da capo dai file finti, nomi agganciati, verdetto = maestro corretto dal rating'));
  let fail = (sLog.length || (process.env.MOBILE && (scanner.scroll > 0 || scanner.compatte.length)) || !G || gRotti.length || pRotti.length || ibRotti.length || !Q || qRotte.length || qaRotte.length || arRotti.length || idRotti.length || ttRotti.length || !vuOk || qpRotti.length) ? 1 : 0;
  const GI = await runGiornata(browser, base, cur, scanner.runs);
  const giOk = GI && GI.lista.length === cur.length && GI.lista.every((x, k) => x.id === cur[k].id && x.stato === 'fatta')
    && !GI.diversi.length && Object.keys(GI.giri).length === day.length && GI.righe === cur.length && !GI.rotto && !GI.promptRotto && !GI.log.length
    && GI.passi.t[1] === GI.passi.v0 && GI.passi.t[0] !== GI.passi.v0 && GI.passi.titolo === GI.passi.atteso
    && GI.schedaTenuta && GI.inBreve && GI.inBreve.ok && !GI.inBreve.rotto && (!process.env.MOBILE || (GI.scroll <= 0 && !GI.compatte.length))
    && GI.pg && GI.pg.una && !GI.pg.rotto && GI.pg.bottone && GI.pg.partite === cur.length && GI.pg.conQuote > 0 && GI.pg.blocchi.every(b => b.ok && b.quote)
    && GI.elenco.per.every(r => r.ok) && GI.elenco.conQuote > 0 && GI.elenco.vista;
  console.log('   giornata: ' + (!GI ? 'funzione assente' : `${GI.lista.length} partite trovate su ${cur.length} del turno (${GI.lista.map(x => x.stato).join(' ')}), `
    + `${Object.keys(GI.giri).length - GI.diversi.length} su ${Object.keys(GI.giri).length} rifatte coi bottoni identiche all'analisi singola (${Object.values(GI.giri)[0]} scritture ciascuna), avanti e indietro ${GI.passi.v0} -> ${GI.passi.t.join(' -> ')}`
    + `, nell'elenco barra e 1X2 con le quote su ${GI.elenco.conQuote} righe su ${GI.elenco.per.length}`
    + ', la scheda resta cambiando partita, in breve segue la partita' + (process.env.MOBILE ? `, scorrimento laterale ${GI.scroll}px` : '')
    + (GI.pg ? `; prompt della giornata ${GI.pg.n} caratteri, ${GI.pg.partite} blocchi (${GI.pg.conQuote} con le quote) col loro 1X2, note e istruzioni una volta sola` : '; prompt della giornata assente')
    + (giOk ? '' : ' · FALLITA: ' + JSON.stringify({ lista: GI.lista, diversi: GI.diversi, passi: GI.passi, righe: GI.righe, elenco: GI.elenco, rotto: GI.rotto, schedaTenuta: GI.schedaTenuta, inBreve: GI.inBreve, compatte: GI.compatte, pg: GI.pg, log: GI.log }).slice(0, 1200))));
  if (!giOk) fail++;
  // controllo di potenza a mano: con _contestoLega che non cambia il database, le partite serbe non si analizzano
  const MU = await runMulti(browser, base, cur);
  const muOk = MU && MU.trovate.length === 2 && MU.trovate.every(g => g.n === cur.length) && MU.lista.multi && MU.lista.x.length === 4
    && MU.lista.x.every(x => x.stato === 'fatta') && MU.n === 4 && !MU.diversi.length && MU.lista.x.filter(x => x.lId === LEGA2).length === 2
    && MU.pg && MU.pg.serie && MU.pg.serba && MU.pg.fuori && MU.pg.blocchi === 4 && MU.pg.una && !MU.pg.rotto && !MU.rotto && MU.chip >= 2 && !MU.log.length
    && /Analizza le 4 partite scelte/.test(MU.setup.via) && (!process.env.MOBILE || (MU.scroll <= 0 && MU.setup.scroll <= 0));
  console.log('   piu\' leghe: ' + (!MU ? 'funzione assente' : `${MU.trovate.map(g => g.n + ' partite').join(' e ')} trovate nelle due leghe, ${MU.n} scelte e analizzate, `
    + `${MU.n - MU.diversi.length} su ${MU.n} identiche all'analisi singola della loro lega; prompt ${MU.pg.n} caratteri, ${MU.pg.blocchi} blocchi, le due leghe nominate`
    + (process.env.MOBILE ? `, scorrimento ${MU.setup.scroll}px nel setup e ${MU.scroll}px nell'analisi` : '')
    + (muOk ? '' : ' · FALLITA: ' + JSON.stringify(MU).slice(0, 1500))));
  if (!muOk) fail++;

  const results = {};
  await Promise.all(MODES.map(async mode => { results[mode] = await runComparatore(browser, base, mode, date); }));

  const report = { date, matches: day.map(m => `${m.id} ${m.home_team.name}-${m.away_team.name}`), modes: {} };
  for (const mode of MODES) {
    const R = results[mode]; const mr = { sec: R.sec, csvs: R.csvs.length, dl: R.dl, log: R.log.slice(0, 12), perMatch: {} };
    const csvTxt = R.csvs[R.csvs.length - 1] || '';
    if (process.env.SALVA_CSV && csvTxt) fs.writeFileSync(path.join(process.env.SALVA_CSV, 'banco-' + mode + '.csv'), csvTxt);
    const csv = csvTxt ? parseCSV(csvTxt) : null;
    const colonne = row => (row || []).filter((x, i) => i > 0 && (i - 1) % 4 === 0);
    if (csv) {
      const cnt = {}; colonne(csv.sec._all['STAGIONE']).forEach(x => cnt[x] = (cnt[x] || 0) + 1); mr.stagioniNelCSV = cnt;
      const cc = colonne(csv.sec._all['COPIA CONFORME DELLO SCANNER']);
      mr.copiaConforme = { si: cc.filter(x => x === 'SI').length, tot: cc.length, no: [...new Set(cc.filter(x => x !== 'SI'))].slice(0, 3) };
    }
    for (const m of day) {
      const key = [date, m.home_team.id, m.away_team.id].join('|');
      const first = R.runs.find(r => r.key === key);
      const S = scanner.runs[m.id];
      const pm = {};
      if (!first) pm.engine = 'nessun giro del motore per questa partita';
      else {
        pm.kPrimoGiro = first.k; pm.limit = first.limit;
        const d = diffRecs(S.rec, first.rec);
        pm.scrittureMotore = d.n; pm.scrittureDiverse = d.diff.length; pm.esempi = d.diff.slice(0, 6); pm.idDiversi = [...new Set(d.diff.map(x => x.id))];
      }
      if (csv && csv.header) {
        const col = ((csv.sec._all['ID PARTITA'] || []).indexOf(m.id) - 1) / 4;
        if (col >= 0 && Number.isInteger(col)) {
          const ch = csvChecks(S, csv, col); const bad = ch.filter(x => !x.ok);
          pm.csvControlli = ch.length; pm.csvDiversi = bad.length; pm.csvEsempi = bad.slice(0, 12);
        } else pm.csv = 'partita assente dal CSV';
      } else pm.csv = 'nessun CSV';
      mr.perMatch[m.id] = pm;
    }
    // il verdetto: nelle modalita' vere tutto identico e certificato; nei controlli di
    // potenza il certificato deve dire NO, col motivo giusto
    const pms = Object.values(mr.perMatch), cc = mr.copiaConforme || { si: 0, tot: 0, no: [] };
    const logTxt = R.consoleTxt || '';
    if (CONTROLLI[mode]) {
      mr.ok = cc.tot > 0 && cc.si === 0 && CONTROLLI[mode].every(w => cc.no.some(x => x.includes(w)));
    } else {
      mr.ok = pms.every(p => !p.engine && !p.csv && p.scrittureDiverse === 0 && p.csvDiversi === 0)
        && cc.tot > 0 && cc.si === cc.tot
        && Object.keys(mr.stagioniNelCSV || {}).every(k => k === '2025/2026')
        && (!process.env.MOBILE || R.scroll <= 0)
        && (mode !== 'sconfina' || /le salto/.test(logTxt))
        && (!R.archivio || (R.archivio.righe > 0 && R.archivio.righe === R.archivio.database
                            && R.archivio.partite === cc.tot && R.archivio.diversi === 0 && R.archivio.potenza > 0
                            && R.archivio.vuote.n > 0 && R.archivio.vuote.nd === R.archivio.vuote.n && R.archivio.vuote.pieneNd === 0
                            && R.archivio.qpOk));
    }
    if (!mr.ok) fail++;
    report.modes[mode] = mr;

    const eng = pms.map(p => p.scrittureDiverse), cs = pms.map(p => p.csvDiversi);
    console.log(`\n[${mode}] ${mr.ok ? 'OK' : 'FALLITO'}${CONTROLLI[mode] ? ' (controllo di potenza: il certificato deve dire NO)' : ''} · ${mr.sec}s`
      + ` · storico ${[...new Set(pms.map(p => p.limit))].join(',')} · k del primo giro ${[...new Set(pms.map(p => p.kPrimoGiro))].join(',')}`
      + (process.env.MOBILE ? ` · scorrimento laterale ${R.scroll}px` : ''));
    console.log(`   CSV: stagioni ${JSON.stringify(mr.stagioniNelCSV)} · copia conforme ${cc.si}/${cc.tot}${cc.no.length ? ' ' + JSON.stringify(cc.no) : ''}`);
    console.log(`   scritture a schermo del motore diverse dallo Scanner: ${eng.join(' / ')} su ${pms[0] && pms[0].scrittureMotore}`);
    console.log(`   righe del CSV diverse dallo Scanner: ${cs.join(' / ')} su ${pms[0] && pms[0].csvControlli}`);
    if (R.archivio) { const A = R.archivio; mr.archivio = A;
      console.log(`   statistiche vuote nel CSV: reale dei corner N/D su ${A.vuote.nd} partite vuote su ${A.vuote.n}, e su ${A.vuote.pieneNd} piene su ${A.vuote.piene}`);
      console.log(`   archivio in fondo al CSV: ${A.righe} partite su ${A.database} del database · Elo rifatto dall'archivio su ${A.partite} partite: ${A.diversi} diverse${A.esempi.length ? ' ' + JSON.stringify(A.esempi) : ''} · senza una partita: ${A.potenza} diverse (potenza)`);
      console.log(`   quote passate nel CSV: il rating entra in ${A.qpSi} partite su ${A.qpTot}; rifatto qui da capo dai file finti, diverse ${A.qpDiversi}${A.qpEsempi.length ? ' ' + JSON.stringify(A.qpEsempi) : ''}`); }
    const ex = pms.find(p => p.esempi && p.esempi.length); if (ex) console.log('   es. motore:', JSON.stringify(ex.esempi.slice(0, 3)));
    const ec = pms.find(p => p.csvEsempi && p.csvEsempi.length); if (ec) console.log('   es. CSV:', JSON.stringify(ec.csvEsempi.slice(0, 6)));
    const note = pms.find(p => p.engine || p.csv); if (note) console.log('   nota:', note.engine || note.csv);
    const avv = logTxt.split('\n').filter(l => /le salto|NON stampera|NON e' lo scanner/i.test(l)).slice(0, 2);
    if (avv.length) console.log('   log del Comparatore:', avv.map(x => x.trim().slice(0, 200)).join(' || '));
  }
  report.apiCalls = API_CALLS;
  fs.writeFileSync(path.join(OUT, 'parita-report.json'), JSON.stringify(report, null, 1));
  console.log(`\nChiamate API servite: ${API_CALLS}. Esito: ${fail ? fail + ' verifiche fallite' : 'COPIA CONFORME in tutte le modalita\', controlli di potenza compresi'}`);
  console.log(`Dettaglio: ${path.join(OUT, 'parita-report.json')}`);
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
