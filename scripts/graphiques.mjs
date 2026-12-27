// Dessine les graphiques du README en SVG, sans dépendance.
// Usage : GITHUB_TOKEN=… node scripts/graphiques.mjs <compte> <dossier de sortie>
// Pour un essai sans jeton : CONTRIBUTIONS=fichier.json, au format { days: [{ date, count }] }.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const [login = 'rajaeelouardani', out = 'dist'] = process.argv.slice(2)

// Comptés à la main en décembre 2026 : les dépôts privés ne sont pas visibles par le jeton du workflow.
// Projets : sites et plateformes du portfolio (35). Dépôts : langage principal de chaque dépôt (49, dont 47 privés).
const RELEVE = 'Relevé de décembre 2026'
const PROJETS = [['Next.js', 19], ['Tailwind CSS', 15], ['React', 14], ['TypeScript', 14], ['IA et LLM', 8], ['JavaScript', 8], ['Node.js', 7], ['PostgreSQL', 4]]
const DEPOTS = [['TypeScript', 37], ['JavaScript', 8], ['Java', 1], ['HTML', 1]]

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']
const nombre = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f')
const jourMois = (date) => `${+date.slice(8)} ${MOIS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}`
const jourSemaine = (date) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
const r = (n) => Math.round(n * 10) / 10

async function lireContributions() {
  if (process.env.CONTRIBUTIONS) return JSON.parse(readFileSync(process.env.CONTRIBUTIONS, 'utf8')).days
  const query = `query ($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
    weeks { contributionDays { date contributionCount } } } } } }`
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login } }),
  })
  const json = await res.json()
  if (!res.ok || json.errors) throw new Error(`GitHub GraphQL ${res.status} : ${JSON.stringify(json.errors ?? json)}`)
  return json.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .map((day) => ({ date: day.date, count: day.contributionCount }))
}

/** Du plus calme au plus actif : une seule teinte, trois faces par bloc (dessus, gauche, droite). */
const TEINTES = [
  ['#172033', '#0f1726', '#0b111d'],
  ['#1e4fae', '#173c86', '#112c63'],
  ['#2f6ff0', '#2456bd', '#1a3f8c'],
  ['#6ba4ff', '#3f7ae0', '#2c5aad'],
  ['#d3e4ff', '#8fb8fb', '#5f8fdc'],
]

const cadre = (width, height, titre, description, contenu) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${titre}</title><desc id="d">${description}</desc>
<defs><radialGradient id="fond" cx=".7" cy="0" r="1"><stop stop-color="#0f2350"/><stop offset=".6" stop-color="#060a14"/><stop offset="1" stop-color="#030508"/></radialGradient></defs>
<style>text{font-family:-apple-system,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;fill:#fff}.d{fill:#b4bccb}</style>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="24" fill="url(#fond)" stroke="#1d2b47"/>
${contenu}
</svg>
`
const texte = (x, y, taille, contenu, { gras, doux, ancre } = {}) =>
  `<text x="${r(x)}" y="${r(y)}" font-size="${taille}"${gras ? ' font-weight="700"' : ''}${doux ? ' class="d"' : ''}${ancre ? ` text-anchor="${ancre}"` : ''}>${contenu}</text>`

/** Étapes du RIDUGE 2026, remporté avec la voiture n° 9. */
const ETAPES = ['Casablanca', 'Fès', 'Taza', 'Tizi Ouasli', 'Al Hoceïma', 'Tanger', 'Larache', 'Ksar El Kébir', 'Rabat']

/** L'année de contributions en relief, longée par une route : les blocs s'allument au passage de la voiture. */
function rallye(days, total) {
  const W = 1200, H = 800, CX = 15.4, CY = 8
  const debut = jourSemaine(days[0].date)
  const semaines = Math.floor((days.length - 1 + debut) / 7) + 1
  const max = Math.max(...days.map((day) => day.count), 1)
  const point = (semaine, jour) => [r(336 + (semaine - jour) * CX), r(196 + (semaine + jour) * CY)]
  const trace = (...points) => `M${points.map((p) => point(...p).join(' ')).join('L')}`
  // La racine carrée garde les jours calmes visibles à côté des plus actifs
  const hauteur = (count) => (count ? 6 + 150 * Math.sqrt(count / max) : 3)
  const niveau = (count) => (count ? Math.min(4, 1 + Math.floor(4 * Math.sqrt(count / max))) : 0)

  // Un tour : la voiture roule, puis toute l'année reste allumée avant le départ suivant
  const TOUR = 26, ROULE = 0.5, depart = -1.5, arrivee = semaines + 0.6
  const passage = (semaine) => r((TOUR * ROULE * (semaine - depart)) / (arrivee - depart))

  const parSemaine = Array.from({ length: semaines }, () => [])
  days.forEach((day, i) => {
    const semaine = Math.floor((i + debut) / 7), jour = (i + debut) % 7
    const [x, y] = point(semaine, jour)
    const h = hauteur(day.count), a = CX - 1.4, b = r(CY - 0.7)
    const [dessus, gauche, droite] = TEINTES[niveau(day.count)]
    parSemaine[semaine].push(`<path fill="${gauche}" d="M${r(x - a)} ${r(y - h)}l${a} ${b}v${r(h)}l${-a} ${-b}z"/><path fill="${droite}" d="M${r(x + a)} ${r(y - h)}l${-a} ${b}v${r(h)}l${a} ${-b}z"/><path fill="${dessus}" d="M${r(x)} ${r(y - h - b)}l${a} ${b}l${-a} ${b}l${-a} ${-b}z"/>`)
  })
  const blocs = parSemaine.map((contenu, semaine) => `<g class="s" style="animation-delay:${passage(semaine)}s">${contenu.join('')}</g>`)

  const R0 = 7.4, R1 = 10.2, milieu = (R0 + R1) / 2
  const route = `<path fill="#1a2233" d="${trace([-1.5, R0], [semaines + 0.8, R0], [semaines + 0.8, R1], [-1.5, R1])}z"/>
<path fill="none" stroke="#e8edf7" stroke-width="1.6" d="${trace([-1.5, R0 + 0.2], [semaines + 0.8, R0 + 0.2])}${trace([-1.5, R1 - 0.2], [semaines + 0.8, R1 - 0.2])}" opacity=".5"/>
<path fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="12 12" d="${trace([-1.5, milieu], [semaines + 0.8, milieu])}" opacity=".6"/>`
  const damier = Array.from({ length: 14 }, (_, i) => {
    const s = semaines - 0.4 + (i % 2) * 0.4, j = R0 + (Math.floor(i / 2) * (R1 - R0)) / 7, l = (R1 - R0) / 7
    return `<path fill="${(i + Math.floor(i / 2)) % 2 ? '#fff' : '#05070d'}" d="${trace([s, j], [s + 0.4, j], [s + 0.4, j + l], [s, j + l])}z"/>`
  }).join('')

  // Les mois sont peints en perspective, au pied des blocs, derrière la route
  const mois = []
  let dernier = -9
  days.forEach((day, i) => {
    const semaine = Math.floor((i + debut) / 7)
    if (!day.date.endsWith('-01') || semaine - dernier < 3 || semaine > semaines - 3) return
    dernier = semaine
    const [x, y] = point(semaine, R1 + 1.5)
    mois.push(`<text transform="matrix(.887 .461 -.887 .461 ${x} ${y})" font-size="21" font-weight="700" fill-opacity=".75">${MOIS[+day.date.slice(5, 7) - 1]}</text>`)
  })

  const etapes = ETAPES.map((ville, i) => {
    const semaine = (i * (semaines - 1)) / (ETAPES.length - 1)
    const [x, y] = point(semaine, R1 + 4.3)
    return `<g class="v" style="animation-delay:${passage(semaine)}s"><path d="M${x} ${y}v-30" stroke="#cfd8ea" stroke-width="2.5"/><path fill="#3b82f6" d="M${x} ${r(y - 31)}l-21 6.5l21 6.5z"/><ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="#cfd8ea"/>${i ? texte(x - 28, y - 4, 18, `${i + 1}. ${ville}`, { gras: true, ancre: 'end' }) : texte(x, y + 24, 18, `1. ${ville}`, { gras: true, ancre: 'middle' })}</g>`
  })

  // Voiture en boîtes isométriques, l'avant vers l'arrivée ; (s, j, z) en semaines, jours et pixels
  const boite = (s0, s1, j0, j1, z0, z1, [dessus, gauche, avant], recul = 0) => {
    const v = (s, j, z) => `${r((s - j) * CX)} ${r((s + j) * CY - z)}`
    return `<path fill="${gauche}" d="M${v(s0, j1, z0)}L${v(s1, j1, z0)}L${v(s1, j1, z1)}L${v(s0 + recul, j1, z1)}z"/><path fill="${avant}" d="M${v(s1, j0, z0)}L${v(s1, j1, z0)}L${v(s1, j1, z1)}L${v(s1, j0, z1)}z"/><path fill="${dessus}" d="M${v(s0 + recul, j0, z1)}L${v(s1, j0, z1)}L${v(s1, j1, z1)}L${v(s0 + recul, j1, z1)}z"/>`
  }
  const roue = (s, j) => `<g transform="translate(${r((s - j) * CX)} ${r((s + j) * CY - 6)}) skewY(27.5)"><circle r="7" fill="#05070d"/><circle r="3.2" fill="#cfd8ea"/></g>`
  const vitre = ['#0e1a33', '#132444', '#1c3157']
  const voiture = `<ellipse cx="0" cy="3" rx="42" ry="21" fill="#000" opacity=".45"/>
<path fill="#fff6c8" opacity=".28" d="M${r(1.6 * CX)} ${r(1.6 * CY - 9)}L${r(5.6 * CX)} ${r(3.4 * CY - 3)}L${r(3.6 * CX)} ${r(5.8 * CY - 3)}z"/>
${boite(-1.7, 1.7, -0.8, 0.8, 5, 17, ['#ffffff', '#dfe7f5', '#b9c6de'])}${boite(-1.7, 1.7, -0.28, 0.28, 17, 17.2, ['#e11d2e', '#e11d2e', '#e11d2e'])}
${boite(-1.1, 0.6, -0.68, 0.68, 17, 28, vitre)}${boite(-1.05, 0.5, -0.64, 0.64, 28, 29.5, ['#ffffff', '#dfe7f5', '#b9c6de'])}
${roue(-1.05, 0.82)}${roue(1.05, 0.82)}
<g transform="translate(${r(-0.8 * CX)} ${r(0.8 * CY - 11)}) skewY(27.5)"><circle r="6.6" fill="#e11d2e"/><text y="4" text-anchor="middle" font-size="11" font-weight="700">9</text></g>
<circle cx="${r((1.7 - 0.5) * CX)}" cy="${r(2.2 * CY - 11)}" r="2.6" fill="#fff6c8"/><circle cx="${r((1.7 + 0.5) * CX)}" cy="${r(1.2 * CY - 11)}" r="2.6" fill="#fff6c8"/>`
  const [x0, y0] = point(depart, milieu), [x1, y1] = point(arrivee - 1.5, milieu)

  const meilleur = days.reduce((a, b) => (b.count > a.count ? b : a))
  const actifs = days.filter((day) => day.count).length
  const chiffres = [
    [nombre(total), 'contributions en un an'],
    [nombre(actifs), `jours actifs sur ${days.length}`],
    [nombre(meilleur.count), `le ${jourMois(meilleur.date)}, jour record`],
  ].map(([valeur, legende], i) => texte(1150, 84 + i * 92, 46, valeur, { gras: true, ancre: 'end' }) + texte(1150, 112 + i * 92, 19, legende, { doux: true, ancre: 'end' }))
  const legende = `${texte(56, 752, 17, 'Moins', { doux: true })}${TEINTES.map(([couleur], i) => `<rect x="${114 + i * 28}" y="737" width="20" height="20" rx="4" fill="${couleur}" stroke="#2a3a5a"/>`).join('')}${texte(262, 752, 17, 'Plus', { doux: true })}`
  const mouvement = `<style>
.s{animation:s ${TOUR}s infinite backwards}@keyframes s{0%{opacity:.2;transform:translateY(5px)}2%{transform:translateY(-7px)}4%,62%{opacity:1;transform:none}66%,100%{opacity:.2;transform:translateY(5px)}}
.v{animation:v ${TOUR}s infinite backwards}@keyframes v{0%{opacity:.45}2%,62%{opacity:1}66%,100%{opacity:.45}}
.c{transform:translate(${x1}px,${y1}px);animation:c ${TOUR}s linear infinite}@keyframes c{0%{transform:translate(${x0}px,${y0}px);opacity:0}1%{opacity:1}${ROULE * 100}%,96%{transform:translate(${x1}px,${y1}px);opacity:1}99%,100%{transform:translate(${x1}px,${y1}px);opacity:0}}
.r{animation:r .35s ease-in-out infinite alternate}@keyframes r{to{transform:translateY(-1.5px)}}
@media (prefers-reduced-motion:reduce){.s,.v,.c,.r{animation:none}}</style>`
  return cadre(W, H, 'Le rallye de mes contributions', `La voiture n° 9 longe un an de contributions, de ${ETAPES[0]} à ${ETAPES.at(-1)}. ${total} contributions, ${actifs} jours actifs, record de ${meilleur.count} le ${jourMois(meilleur.date)}.`,
    [mouvement, texte(56, 78, 34, 'Le rallye de mes contributions', { gras: true }), texte(56, 110, 19, 'Un bloc par jour de code, sur les 9 étapes du RIDUGE 2026', { doux: true }),
      blocs.join('\n'), route, damier, ...mois, ...etapes, `<g class="c"><g class="r">${voiture}</g></g>`, ...chiffres, legende].join('\n'))
}

/** Colonnes en relief posées sur une même ligne, avec leur valeur au-dessus. */
function colonnes(donnees, { x, bas, pas, largeur, haut }) {
  const max = Math.max(...donnees.map(([, valeur]) => valeur), 1), p = 9
  return `<path d="M${x - 8} ${bas}H${r(x + pas * donnees.length)}" stroke="#2a3a5a"/>` + donnees.map(([nom, valeur], i) => {
    const h = Math.max(2, (valeur / max) * haut), g = x + i * pas, y = bas - h
    const [dessus, , droite] = TEINTES[valeur === max ? 3 : 2], face = valeur === max ? '#4d8dff' : '#2560d8'
    return `<path fill="${dessus}" d="M${r(g)} ${r(y)}l${p} ${-p}h${largeur}l${-p} ${p}z"/><path fill="${droite}" d="M${r(g + largeur)} ${r(y)}l${p} ${-p}v${r(h)}l${-p} ${p}z"/><path fill="${face}" d="M${r(g)} ${r(y)}h${largeur}v${r(h)}h${-largeur}z"/>`
      + texte(g + largeur / 2 + p / 2, y - p - 9, 17, nombre(valeur), { gras: valeur === max, ancre: 'middle' })
      + texte(g + largeur / 2, bas + 27, 17, nom, { doux: true, ancre: 'middle' })
  }).join('\n')
}

function activite(days) {
  const parMois = new Map(), parJour = JOURS.map((nom) => [nom, 0])
  for (const { date, count } of days) {
    parMois.set(date.slice(0, 7), (parMois.get(date.slice(0, 7)) ?? 0) + count)
    parJour[jourSemaine(date)][1] += count
  }
  // La fenêtre d'un an commence en cours de mois : on garde les douze derniers mois
  const mois = [...parMois].slice(-12).map(([cle, valeur]) => [MOIS[+cle.slice(5) - 1], valeur])
  return cadre(1200, 430, 'Mon rythme de travail', `Contributions par mois : ${mois.map((m) => m.join(' ')).join(', ')}. Par jour de la semaine : ${parJour.map((j) => j.join(' ')).join(', ')}.`,
    [texte(56, 70, 28, 'Contributions par mois', { gras: true }), colonnes(mois, { x: 56, bas: 362, pas: 56, largeur: 32, haut: 210 }),
      texte(796, 70, 28, 'Par jour de la semaine', { gras: true }), colonnes(parJour, { x: 796, bas: 362, pas: 52, largeur: 30, haut: 210 })].join('\n'))
}

/** Barres horizontales en relief. */
function barres(donnees, { x, y, pas, debut, longueur }) {
  const max = Math.max(...donnees.map(([, valeur]) => valeur)), p = 7, e = 20
  return donnees.map(([nom, valeur], i) => {
    const w = r((valeur / max) * longueur), g = x + debut, h = y + i * pas
    return texte(g - 14, h + 16, 19, nom, { ancre: 'end' })
      + `<path fill="#6ba4ff" d="M${g} ${h}l${p} ${-p}h${w}l${-p} ${p}z"/><path fill="#1a3f8c" d="M${r(g + w)} ${h}l${p} ${-p}v${e}l${-p} ${p}z"/><path fill="#2f6ff0" d="M${g} ${h}h${w}v${e}h${-w}z"/>`
      + texte(g + w + p + 10, h + 16, 19, valeur, { gras: true })
  }).join('\n')
}

const technologies = () => cadre(1200, 480, 'Mes technologies', `Projets par technologie : ${PROJETS.map((p) => p.join(' ')).join(', ')}. Dépôts par langage principal : ${DEPOTS.map((p) => p.join(' ')).join(', ')}.`,
  [texte(56, 70, 28, 'Projets par technologie', { gras: true }), texte(56, 99, 18, '35 sites et plateformes de mon portfolio', { doux: true }), barres(PROJETS, { x: 56, y: 136, pas: 39, debut: 136, longueur: 380 }),
    texte(700, 70, 28, 'Dépôts par langage principal', { gras: true }), texte(700, 99, 18, '49 dépôts, dont 47 privés', { doux: true }), barres(DEPOTS, { x: 700, y: 136, pas: 39, debut: 116, longueur: 270 }),
    texte(1150, 446, 16, RELEVE, { doux: true, ancre: 'end' })].join('\n'))

const days = (await lireContributions()).slice(-365)
if (days.length < 300) throw new Error(`Calendrier incomplet : ${days.length} jours`)
const total = days.reduce((somme, day) => somme + day.count, 0)
mkdirSync(out, { recursive: true })
writeFileSync(`${out}/rallye.svg`, rallye(days, total))
writeFileSync(`${out}/activite.svg`, activite(days))
writeFileSync(`${out}/technologies.svg`, technologies())
console.log(`${total} contributions sur ${days.length} jours`)
