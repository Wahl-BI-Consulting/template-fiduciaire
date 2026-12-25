// Merivaux Fiduciaire : grand livre des échéances, échéancier TVA, coût d'un salaire, rendez-vous.
// Un jour est un entier (jours depuis 1970) : aucun décalage d'heure d'été possible.
const NB = "\u00a0";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const COURT = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const jour = (a, m, j) => Date.UTC(a, m, j) / 864e5;
const lire = (n) => { const d = new Date(n * 864e5); return { a: d.getUTCFullYear(), m: d.getUTCMonth(), j: d.getUTCDate(), s: d.getUTCDay() }; };
const premier = (j) => j === 1 ? "1er" : String(j);
const long = (n) => { const d = lire(n); return `${SEMAINE[d.s]} ${premier(d.j)} ${MOIS[d.m]}`; };
const longAn = (n) => `${long(n)} ${lire(n).a}`;
const de = (mois) => /^[ao]/.test(mois) ? "d’" + mois : "de " + mois;
const aujourdhui = () => { const d = new Date(); return jour(d.getFullYear(), d.getMonth(), d.getDate()); };
let AUJ = aujourdhui();
const calme = matchMedia("(prefers-reduced-motion: reduce)"), etroit = matchMedia("(max-width: 980px)");
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Jours fermés dans le canton de Vaud
function paques(a) {
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, m = 3 + Math.floor((l + 40) / 44);
  return jour(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
}
function ferme(n) {
  const { a, s } = lire(n); if (s === 0 || s === 6) return true;
  const p = paques(a), sept = jour(a, 8, 1), jeune = sept + (7 - lire(sept).s) % 7 + 15; // lundi après le 3e dimanche de septembre
  return [jour(a, 0, 1), jour(a, 0, 2), p - 2, p + 1, p + 39, p + 50, jour(a, 7, 1), jeune, jour(a, 11, 25)].includes(n);
}
const ouvreAvant = (n) => { while (ferme(n)) n--; return n; };
const ouvreApres = (n) => { while (ferme(n)) n++; return n; };

/* ---------- Grand livre ---------- */
const NOMS_T = ["1er", "2e", "3e", "4e"];
// Situation de l'entreprise, partagée par le registre, l'échéancier TVA et la liste du bouclement
const etat = { avs: 1, tva: 3, forme: "societe", cloture: 11 };
const finFevrier = (a) => jour(a, 2, 1) - 1;
function echeances(debut, fin) {
  const l = [], met = (n, libelle, qui, loi, detail) => { if (n >= debut && n <= fin) l.push({ n, libelle, qui, loi, detail }); };
  const d = lire(debut), nbMois = Math.ceil((fin - debut) / 28) + 2;
  for (let k = -2; k < nbMois; k++) { // deux mois en arrière : la TVA du 4e trimestre, née en janvier, tombe le 1er mars
    const { a, m } = lire(jour(d.a, d.m + k, 1)), prec = MOIS[(m + 11) % 12], tr = (m / 3 + 3) % 4;
    met(ouvreApres(jour(a, m, 5)), `Pièces ${de(prec)} à déposer`, "Vous", false, "Factures et relevés bancaires, en ligne ou à la fiduciaire.");
    if (etat.avs === 1) met(jour(a, m, 10), `Cotisations AVS ${de(prec)}`, "Bureau", true, "Paiement dû dans les dix jours après la fin du mois (art. 34 RAVS).");
    if (etat.avs === 3 && m % 3 === 0) met(jour(a, m, 10), `Cotisations AVS, ${NOMS_T[tr]} trim.`, "Bureau", true, "Paiement dû dans les dix jours après la fin du trimestre (art. 34 RAVS).");
    met(ouvreApres(jour(a, m, 20)), `Rapport mensuel ${de(prec)}`, "Bureau", false, "Résultat, trésorerie et factures ouvertes sur deux pages.");
    if (etat.avs) met(ouvreAvant(jour(a, m, 25)), `Salaires ${de(MOIS[m])}`, "Bureau", false, "Fiches envoyées et ordre de paiement prêt à signer.");
    if (m % 3 === 0) {
      met(ouvreApres(jour(a, m, 15)), "Point trimestriel", "À deux", false, "Une heure pour lire les chiffres du trimestre et décider de la suite.");
      if (etat.tva === 3) met(jour(a, m, 1) - 1 + 60, `TVA du ${NOMS_T[tr]} trimestre`, "Bureau", true, "Décompte et paiement dans les 60 jours après la fin du trimestre (art. 71 et 86 LTVA).");
    }
    if (etat.tva === 6 && m % 6 === 0) met(jour(a, m, 1) - 1 + 60, `TVA du ${m ? "1er" : "2e"} semestre`, "Bureau", true, "Décompte et paiement dans les 60 jours après la fin du semestre (art. 71 et 86 LTVA).");
    if (etat.tva === 12) {
      if (m === 1) met(finFevrier(a), `Décompte TVA ${a - 1}`, "Bureau", true, "Décompte annuel remis et payé avant la fin de février.");
      if (m === 4 || m === 7 || m === 10) met(jour(a, m, 30), "Acompte TVA", "Bureau", true, "Montant fixé par l’Administration fédérale des contributions. Un seul acompte, le 30 août, avec les taux de la dette fiscale nette.");
    }
    if (m === 0 && etat.avs) {
      met(jour(a, 0, 30), "Décompte annuel AVS", "Bureau", true, "Salaires de l’année annoncés à la caisse dans les 30 jours (art. 36 RAVS).");
      met(ouvreAvant(jour(a, 0, 31)), `Certificats de salaire ${a - 1}`, "Bureau", false, "Un certificat par personne employée dans l’année.");
    }
    if (m === 2) met(jour(a, 2, 15), "Déclaration d’impôt vaudoise", "Bureau", true, "Délai ordinaire des personnes physiques. La fiduciaire demande la prolongation si nécessaire.");
    if (etat.forme === "societe" && m === (etat.cloture + 6) % 12) met(jour(a, m + 1, 1) - 1, "Comptes annuels à approuver", "Vous", true, `Assemblée générale dans les six mois après la clôture à fin ${MOIS[etat.cloture]} (art. 699 et 805 CO).`);
  }
  return l.sort((x, y) => x.n - y.n || y.loi - x.loi);
}
// Un délai qui tombe un jour fermé : la date utile est le dernier jour ouvré avant
const veille = (n) => {
  if (!ferme(n)) return ""; const v = ouvreAvant(n), x = lire(v);
  return `Dernier jour ouvré : ${x.m === lire(n).m ? `${SEMAINE[x.s]} ${premier(x.j)}` : long(v)}.`;
};

const livre = $("#livre"), gauche = $("#page-gauche"), droite = $("#page-droite"), curseur = $("#curseur"), lecture = $("#lecture"), regle = $("#regle"), stylo = $("#stylo"), affichage = $("#affichage");
const LIGNES = 8, TOMES = 6; // six doubles pages : un an d'avance
let tome = 0, liste = [], tourne = false;

const pluriel = (n, m) => `${n}${NB}${m}${n > 1 ? "s" : ""}`;
const reste = (n) => n === AUJ ? "auj." : `${n - AUJ}${NB}j`;
function remplir(page, rangs, debut, folio, pied) {
  const d = lire(debut), f = lire(debut + 29);
  $(".folio", page).innerHTML = `<span>${premier(d.j)} ${MOIS[d.m]} au ${premier(f.j)} ${MOIS[f.m]} ${f.a}</span><span>Folio${NB}${folio}</span>`;
  const vides = Array(Math.max(0, LIGNES - rangs.length)).fill('<tr class="vide"><td></td><td></td><td></td><td></td><td></td></tr>').join("");
  $("tbody", page).innerHTML = rangs.map((e) => { const x = lire(e.n); return `<tr data-n="${e.n}"${e.loi ? ' class="loi"' : ""}><td>${SEMAINE[x.s].slice(0, 3)}. ${premier(x.j)} ${COURT[x.m]}</td><td>${e.libelle}</td><td>${e.qui}</td><td>${e.loi ? "Loi" : "Mandat"}</td><td>${reste(e.n)}</td></tr>`; }).join("") + vides;
  $("tfoot", page).innerHTML = `<tr><td></td><td colspan="4">${pied}</td></tr>`;
}
function rendre() {
  const debut = AUJ + tome * 60; liste = echeances(debut, debut + 59);
  const a = liste.filter((e) => e.n < debut + 30), b = liste.filter((e) => e.n >= debut + 30), lois = liste.filter((e) => e.loi).length;
  remplir(gauche, a, debut, tome * 2 + 1, `À reporter : ${pluriel(a.length, "échéance")}`);
  remplir(droite, b, debut + 30, tome * 2 + 2, `Total avec report : <b>${pluriel(liste.length, "échéance")}</b>, dont ${pluriel(lois, "légale")}`);
  $("#page-avant").hidden = tome === 0; $("#page-apres").hidden = tome === TOMES - 1;
  graduer(debut); poser(); viser(Math.max(0, (liste.find((e) => e.loi) || liste[0]).n - debut));
}
// Le stylo repose sur les premières lignes libres, là où s'écrira la prochaine échéance
function poser() {
  const libres = [gauche, droite].map((p) => $$("tr.vide", p).length), c = libres[0] > 2 ? 0 : libres[1] > 2 ? 1 : -1;
  stylo.classList.toggle("leve", c < 0); if (c < 0) return;
  stylo.style.setProperty("--sx", c); stylo.style.setProperty("--rang", 2 + LIGNES - libres[c] + (libres[c] - 3) / 2);
}
// Les 60 graduations, les débuts de mois et un cran par échéance
function graduer(debut) {
  let s = "";
  for (let i = 0; i < 60; i++) {
    const x = (i / 59 * 100).toFixed(3) + "%", d = lire(debut + i), dix = i % 10 === 0;
    s += `<line x1="${x}" x2="${x}" y1="0" y2="${dix ? 17 : i % 5 ? 8 : 12}"/>`;
    if (dix) s += `<text x="${x}" y="31">${tome * 60 + i}</text>`;
    if (d.j === 1) s += `<line x1="${x}" x2="${x}" y1="38" y2="62" style="stroke:#0A5C3B"/><text class="m" x="${x}" dx="${i > 54 ? -6 : 6}" ${i > 54 ? 'style="text-anchor:end"' : ""} y="50">${MOIS[d.m]}</text>`;
  }
  for (const n of new Set(liste.map((e) => e.n))) { const x = ((n - debut) / 59 * 100).toFixed(3) + "%"; s += `<svg x="${x}" y="52" overflow="visible"><path class="cran" d="M0 0l5 10h-10z"/></svg>`; }
  $("#graduations").innerHTML = s; curseur.setAttribute("aria-label", `Parcourir les jours ${tome * 60} à ${tome * 60 + 59}`);
}
function viser(i) {
  const n = AUJ + tome * 60 + i, dans = n - AUJ; curseur.value = i; affichage.textContent = dans; regle.style.setProperty("--p", i / 59);
  const suite = liste.find((e) => e.n >= n), jourd = suite ? liste.filter((e) => e.n === suite.n) : [];
  const quand = dans === 0 ? "Aujourd’hui" : dans === 1 ? "Demain" : `Dans ${dans}${NB}jours`;
  let t = `<b>${quand}, ${long(n)}</b> `;
  if (!suite) t += "<span>Plus rien sur cette double page.</span>";
  else if (suite.n === n) t += `<span>${jourd.map((e) => e.libelle).join(" et ")}. ${jourd[0].detail} ${veille(n)}</span>`;
  else t += `<span>Rien ce jour. Prochaine ligne ${suite.n - n === 1 ? "le lendemain" : `${suite.n - n}${NB}jours plus tard`} : ${suite.libelle}.</span>`;
  lecture.innerHTML = t; curseur.setAttribute("aria-valuetext", lecture.textContent.trim());
  $$("tr[data-n]", livre).forEach((r) => r.classList.toggle("vise", !!suite && +r.dataset.n === suite.n));
}
curseur.addEventListener("input", () => viser(+curseur.value));
livre.addEventListener("click", (e) => { const r = e.target.closest("tr[data-n]"); if (r) viser(+r.dataset.n - AUJ - tome * 60); });

// La feuille se soulève, passe la reliure et se pose de l'autre côté
async function tourner(sens) {
  if (tourne || tome + sens < 0 || tome + sens >= TOMES) return;
  const copie = (p, c) => { const x = p.cloneNode(true); x.removeAttribute("id"); x.setAttribute("aria-hidden", "true"); x.insertAdjacentHTML("beforeend", '<i class="voile"></i>'); if (c) x.classList.add(c); return x; };
  const anime = !calme.matches && !etroit.matches, avG = anime && copie(gauche), avD = anime && copie(droite);
  tome += sens; rendre();
  const b = $(sens > 0 ? "#page-apres" : "#page-avant"); if (b.hidden) $(sens > 0 ? "#page-avant" : "#page-apres").focus({ preventScroll: true });
  if (!anime) return;
  tourne = true; stylo.classList.add("leve");
  const avance = sens > 0, fixe = avance ? avG : avD, recto = avance ? avD : avG, verso = copie(avance ? gauche : droite, "verso");
  fixe.classList.add("fantome"); fixe.style[avance ? "left" : "right"] = "26px";
  const f = document.createElement("div"); f.className = "feuillet"; f.setAttribute("aria-hidden", "true");
  f.style.cssText = avance ? "left:50%;transform-origin:left" : "right:50%;transform-origin:right"; f.append(recto, verso); livre.append(fixe, f);
  const o = { duration: 950, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" }, v = avance ? -180 : 180;
  $(".voile", recto).animate([{ opacity: 0 }, { opacity: .3, offset: .5 }, { opacity: .3 }], o);
  $(".voile", verso).animate([{ opacity: .34 }, { opacity: .3, offset: .5 }, { opacity: 0 }], o);
  $(".voile", fixe).animate([{ opacity: 0 }, { opacity: .16, offset: .7 }, { opacity: 0 }], o);
  await f.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${v}deg)` }], o).finished.catch(() => {});
  f.remove(); fixe.remove(); tourne = false; poser();
}
$("#page-apres").addEventListener("click", () => tourner(1)); $("#page-avant").addEventListener("click", () => tourner(-1));

/* ---------- Échéancier TVA ---------- */
const methode = $("#methode"), cloture = $("#cloture");
cloture.innerHTML = MOIS.map((m, i) => `<option value="${i}"${i === 11 ? " selected" : ""}>fin ${m}</option>`).join("");
let dates = [];
function delais() {
  const pas = +methode.value, { a } = lire(AUJ), l = []; etat.cloture = +cloture.value;
  for (let m = -12; l.length < 12 / pas + (pas > 3 ? 1 : 0); m += pas) {
    const debut = jour(a, m, 1), fin = jour(a, m + pas, 1) - 1, du = pas === 12 ? finFevrier(lire(fin).a + 1) : fin + 60; if (du < AUJ) continue;
    const d = lire(debut), nom = pas === 3 ? `${NOMS_T[d.m / 3]} trimestre ${d.a}` : pas === 6 ? `${d.m ? "2e" : "1er"} semestre ${d.a}` : `Année ${d.a}`;
    l.push({ nom, debut, fin, du, titre: `Décompte TVA, ${nom[0].toLowerCase() + nom.slice(1)}`, detail: pas === 12 ? "Décompte annuel à remettre et à payer avant la fin de février." : "Décompte et paiement dus 60 jours après la fin de la période." });
  }
  if (pas === 12) for (let k = 0, n = 0; n < 3; k++) {
    const m = [4, 7, 10][k % 3], an = a + Math.floor(k / 3), du = jour(an, m, 30); if (du < AUJ) continue; n++;
    l.push({ nom: `Acompte, ${COURT[m]}`, debut: du, fin: du, du, titre: "Acompte TVA", detail: "Montant fixé par l’Administration fédérale des contributions." });
  }
  $("#regle-tva").textContent = pas === 12 ? "Le décompte annuel, accordé sur demande, est dû à fin février après trois acomptes (un seul, le 30 août, avec les taux de la dette fiscale nette)." : "Le décompte et le paiement sont dus 60 jours après la fin de la période.";
  // Comptes annuels : approbation dans les six mois après la clôture
  const c = etat.cloture; let an = a - 1; while (jour(an, c + 7, 1) - 1 < AUJ) an++;
  const debut = jour(an - 1, c + 1, 1), fin = jour(an, c + 1, 1) - 1, du = jour(an, c + 7, 1) - 1;
  if (etat.forme === "societe") l.push({ nom: "Comptes annuels", debut, fin, du, titre: "Comptes annuels à approuver", detail: `Exercice clos le ${longAn(fin)}, assemblée générale dans les six mois.` });
  dates = l.sort((x, y) => x.du - y.du);
  const t0 = Math.max(AUJ - 100, Math.min(...l.map((e) => e.debut))), t1 = Math.max(...l.map((e) => e.du)), pc = (n) => ((Math.max(t0, n) - t0) / (t1 - t0) * 100).toFixed(2) + "%";
  const larg = (x, y) => ((y - Math.max(t0, x)) / (t1 - t0) * 100).toFixed(2) + "%";
  $("#delais tbody").innerHTML = l.map((e) => { const x = lire(e.du); return `<tr><th scope="row">${e.nom}</th><td><div class="ligne" style="--a:${pc(AUJ)}">${e.debut === e.du ? `<span class="jalon" style="--g:${pc(e.du)}"></span>` : ""}${e.fin > t0 && e.debut < e.fin ? `<span style="--g:${pc(e.debut)};--l:${larg(e.debut, e.fin)}"></span>` : ""}${e.fin < e.du ? `<span class="d" style="--g:${pc(e.fin)};--l:${larg(e.fin, e.du)}"></span>` : ""}</div></td><td>${SEMAINE[x.s].slice(0, 3)}. ${premier(x.j)} ${COURT[x.m]} ${x.a}</td><td>${reste(e.du)}</td></tr>`; }).join("");
  $("#ics-etat").textContent = "";
}

/* ---------- Fichier d'agenda, fabriqué dans la page ---------- */
// evs : { n, titre, detail } ; rappel en jours, à 8 h du matin
function agenda(evs, rappel, fichier) {
  const f = (n) => { const d = lire(n); return `${d.a}${String(d.m + 1).padStart(2, "0")}${String(d.j).padStart(2, "0")}`; };
  const txt = (t) => t.replace(/\u00a0/g, " ").replace(/([\\,;])/g, "\\$1"), cle = (t) => t.normalize("NFD").replace(/[^a-z0-9]+/gi, "").toLowerCase();
  // La norme coupe les lignes à 75 octets
  const plie = (s) => { const o = new TextEncoder(); let r = "", l = 0; for (const c of s) { const k = o.encode(c).length; if (l + k > 73) { r += "\r\n "; l = 1; } r += c; l += k; } return r; };
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), avant = rappel ? `-P${rappel - 1}DT16H` : "PT8H";
  const v = evs.flatMap((e) => ["BEGIN:VEVENT", `UID:${f(e.n)}-${cle(e.titre)}@merivaux-fiduciaire.example`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${f(e.n)}`, `DTEND;VALUE=DATE:${f(e.n + 1)}`, `SUMMARY:${txt(e.titre)}`, `DESCRIPTION:${txt([e.detail, veille(e.n), "Fichier de démonstration."].filter(Boolean).join(" "))}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${txt(e.titre)}`, `TRIGGER:${avant}`, "END:VALARM", "END:VEVENT"]);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Merivaux Fiduciaire//Demonstration//FR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Échéances Merivaux", ...v, "END:VCALENDAR", ""].map(plie).join("\r\n");
  const u = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })), lien = document.createElement("a");
  lien.href = u; lien.download = fichier; lien.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}
$("#ics").addEventListener("click", () => {
  agenda(dates.map((e) => ({ n: e.du, titre: e.titre, detail: e.detail })), 14, "echeances-tva-merivaux.ics");
  $("#ics-etat").textContent = `${dates.length} dates enregistrées, avec un rappel deux semaines avant chacune.`;
});

/* ---------- Bouclement : les pièces à réunir ---------- */
const situation = $("#form-dossier"), dClot = $("#dossier-cloture"), inters = $$(".inter", situation), avancement = $("#avancement");
dClot.innerHTML = cloture.innerHTML;
let exercice = {};
function classer() {
  // L'exercice en cours de bouclement : le premier dont le délai de deux mois n'est pas passé
  let an = lire(AUJ).a - 1; const c = etat.cloture; const remise = () => ouvreAvant(jour(an, c + 3, 1) - 1); while (remise() < AUJ) an++;
  exercice = { fin: jour(an, c + 1, 1) - 1, remise: remise() };
  const x = lire(exercice.fin), au = `au ${premier(x.j)}${NB}${MOIS[x.m]} ${x.a}`; $$(".au", situation).forEach((e) => { e.textContent = au; });
  const e = situation.elements; let rang = 0;
  for (const i of inters) {
    const si = i.dataset.si; i.hidden = !!si && !(si === "societe" || si === "seul" ? e.forme.value === si : e[si].checked);
    if (!i.hidden) i.style.setProperty("--i", rang++ % 5);
  }
  pointer();
}
const visibles = () => inters.filter((i) => !i.hidden);
function pointer() {
  let oui = 0, tout = 0;
  for (const i of visibles()) { const c = $$("li input", i), n = c.filter((x) => x.checked).length; oui += n; tout += c.length; $(".compte", i).textContent = `${n}/${c.length}`; i.classList.toggle("complet", n === c.length); }
  exercice.oui = oui; exercice.tout = tout;
  avancement.innerHTML = `<b>${oui === tout ? "Dossier complet" : `${pluriel(oui, "pièce")} sur ${tout}`}</b> Exercice clos le ${premier(lire(exercice.fin).j)}${NB}${MOIS[lire(exercice.fin).m]} ${lire(exercice.fin).a}, à remettre d’ici au ${longAn(exercice.remise)}`;
}
situation.addEventListener("change", (e) => {
  const c = e.target; if (c.closest(".inter")) return pointer();
  if (c.name === "forme") rForme.value = c.value;
  if (c.name === "personnel") rAvs.value = c.checked ? 1 : 0;
  if (c.name === "tva") rTva.value = c.checked ? methode.value : 0;
  if (c === dClot) cloture.value = c.value;
  regler();
});
situation.addEventListener("submit", (e) => {
  e.preventDefault(); const x = lire(exercice.fin), reste = exercice.tout - exercice.oui;
  const carre = (o) => `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x=".5" y=".5" width="11" height="11" fill="none" stroke="#000"/>${o ? '<path d="M2.5 6.2l2.6 2.8 4.6-6" fill="none" stroke="#0A5C3B" stroke-width="1.8"/>' : ""}</svg>`;
  imprimer("Pièces à réunir pour le bouclement", `<p class="chapeau">Exercice clos le ${premier(x.j)}${NB}${MOIS[x.m]} ${x.a}. À remettre d’ici au ${longAn(exercice.remise)}. ${reste ? `Reste à réunir : ${pluriel(reste, "pièce")} sur ${exercice.tout}.` : "Le dossier est complet."}</p>
    <p class="trous"><span>Entreprise :</span><span>Préparé par :</span></p>
    <div class="liste">${visibles().map((i) => `<section><h2>${$("legend", i).firstChild.textContent.trim()}</h2><ul>${$$("li", i).map((l) => `<li>${carre($("input", l).checked)}<span>${esc($("span", l).textContent)}</span></li>`).join("")}</ul></section>`).join("")}</div>
    <h2>Notes</h2><div class="notes"></div>`);
});

/* ---------- Réglage du registre ---------- */
const reglage = $("#reglage"), rAvs = $("#r-avs"), rTva = $("#r-tva"), rForme = $("#r-forme");
function regler() {
  etat.avs = +rAvs.value; etat.tva = +rTva.value; etat.forme = rForme.value;
  if (etat.tva) methode.value = etat.tva;
  situation.elements.forme.value = etat.forme; situation.elements.personnel.checked = etat.avs > 0; situation.elements.tva.checked = etat.tva > 0;
  delais(); dClot.value = etat.cloture; classer(); rendre(); $("#ics-registre-etat").textContent = "";
}
[rAvs, rTva, rForme].forEach((s) => s.addEventListener("change", regler));
methode.addEventListener("change", () => { rTva.value = methode.value; regler(); }); cloture.addEventListener("change", regler);
reglage.addEventListener("submit", (e) => {
  e.preventDefault(); const loi = $("#r-lignes").value === "loi", r = $("#r-rappel");
  const l = echeances(AUJ, AUJ + 364).filter((x) => x.loi || !loi);
  agenda(l.map((x) => ({ n: x.n, titre: x.libelle, detail: x.detail })), +r.value, "registre-merivaux.ics");
  $("#ics-registre-etat").textContent = `${l.length} dates dans le fichier créé, avec un rappel ${r.selectedOptions[0].text}.`;
});

/* ---------- Montants : tout se calcule en centimes entiers ---------- */
const francs = (c) => { const s = Math.abs(c); return (c < 0 ? "−" : "") + String(Math.floor(s / 100)).replace(/\B(?=(\d{3})+$)/g, "’") + "." + String(s % 100).padStart(2, "0"); };
const lireMontant = (t) => { const s = t.replace(/[\s\u00a0\u202f'’]|chf|\.[-–—]$/gi, "").replace(",", "."); return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN; };
const cinq = (c) => Math.round(+(c / 5).toFixed(6)) * 5; // sans l'erreur des nombres à virgule : 6’850.– à 0,35 % font 24.–
function erreur(champ, message) {
  const p = $("#" + champ.getAttribute("aria-describedby")); p.textContent = message || ""; p.hidden = !message;
  message ? champ.setAttribute("aria-invalid", "true") : champ.removeAttribute("aria-invalid"); return !message;
}

/* ---------- TVA dans les deux sens ---------- */
const formTaux = $("#form-taux"), bande = $("#bande"), montant = $("#montant");
function calculTva() {
  const m = lireMontant(montant.value);
  if (!erreur(montant, m > 0 ? "" : "Indiquez un montant supérieur à zéro, par exemple 1’290.50.")) { bande.innerHTML = "<span>En attente d’un montant</span>"; return; }
  const taux = +formTaux.elements.taux.value, ht0 = formTaux.elements.sens.value === "ht";
  const ht = ht0 ? m : Math.round(m * 1000 / (1000 + taux)), ttc = ht0 ? m + Math.round(m * taux / 1000) : m, r = cinq(ttc);
  const T = `${String(taux / 10).replace(".", ",")}${NB}%`;
  bande.innerHTML = `<span><i>Hors taxe</i>${francs(ht)}</span><span class="du"><i>TVA ${T}</i>${francs(ttc - ht)}</span><span class="total"><i>TTC</i>${francs(ttc)}</span><small>${r === ttc ? "Le total tombe juste à 5 centimes." : `En espèces, arrondi à 5 centimes : CHF${NB}${francs(r)}.`}</small>`;
  bande.classList.remove("sort"); void bande.offsetWidth; bande.classList.add("sort");
}
formTaux.addEventListener("input", calculTva); formTaux.addEventListener("submit", (e) => e.preventDefault());

/* ---------- Feuille A4 : seule imprimée quand la classe « imprime » est posée ---------- */
const feuille = $("#feuille"), racine = document.documentElement;
function imprimer(titre, corps) {
  feuille.innerHTML = `<header><p><b>Merivaux Fiduciaire</b><br>Avenue de la Gare 00, 1260 Nyon</p><p>+41 22 000 00 00<br>Feuille du ${lire(AUJ).j === 1 ? "1er" : lire(AUJ).j} ${MOIS[lire(AUJ).m]} ${lire(AUJ).a}</p></header><h1>${titre}</h1>${corps}<footer>Document de démonstration, entreprise fictive. Site réalisé par Wahl BI Consulting.</footer>`;
  feuille.hidden = false; racine.classList.add("imprime"); print();
}
addEventListener("afterprint", () => { racine.classList.remove("imprime"); feuille.hidden = true; });

/* ---------- Coût d'un salaire ---------- */
// Taux au 1er janvier 2026, pour mille ; plafond annuel en centimes (chômage et LAA). À revoir chaque année, avec la légende du tableau.
const AVS = 53, AC = 11, PLAFOND = 14820000;
// Ce que l'entreprise lit sur ses propres contrats : aucune valeur proposée d'office
const CONTRATS = [
  { cle: "lpp", nom: "LPP", long: "prévoyance professionnelle (LPP)", deux: true },
  { cle: "laa", nom: "Accidents (LAA)", long: "assurance-accidents (LAA)", deux: true },
  { cle: "ijm", nom: "Perte de gain maladie", long: "perte de gain maladie", deux: true },
  { cle: "af", nom: "Allocations familiales", long: "allocations familiales" },
  { cle: "adm", nom: "Frais de la caisse AVS", long: "frais de la caisse AVS" }];
const formSal = $("#form-salaire"), brut = $("#brut"), glisse = $("#brut-glisse"), lignesPaie = $("#paie tbody"), exclus = $("#exclus");
const champs = $$(".contrats input", formSal), virgule = (x) => String(x).replace(".", ",");
let paie = null; // dernier calcul valable, repris par la feuille A4

function lireContrats() {
  const v = {}; let faux = null;
  for (const c of champs) {
    const s = c.value.replace(/[\s\u00a0\u202f'’%]/g, "").replace(",", "."), max = c.name.startsWith("lpp") ? 10000 : 20, x = parseFloat(s);
    const ok = !s || /^\d{1,5}(\.\d{1,4})?$/.test(s) && x <= max;
    ok ? c.removeAttribute("aria-invalid") : c.setAttribute("aria-invalid", "true"); if (!ok) faux ||= c;
    v[c.name] = s && ok ? x : null;
  }
  const p = $("#contrats-erreur"); p.hidden = !faux;
  p.textContent = !faux ? "" : faux.name.startsWith("lpp") ? "LPP : indiquez un montant par mois entre 0 et 10’000 francs." : "Indiquez un taux entre 0 et 20 %, par exemple 1,25.";
  return v;
}
// Rend toutes les lignes en centimes : [nom, taux, mois, année]
function coutSalaire(m, n, v) {
  const base = Math.min(m, PLAFOND / 12), base13 = n === 13 ? Math.min(m, PLAFOND - 12 * base) : 0, treize = n === 13 ? m : 0;
  const plafonne = (p) => [cinq(base * p / 100), 12 * cinq(base * p / 100) + cinq(base13 * p / 100)];
  const plein = (p) => [cinq(m * p / 100), 12 * cinq(m * p / 100) + cinq(treize * p / 100)];
  const avs = plein(AVS / 10), ac = plafonne(AC / 10), pc = (x) => `${virgule(x)}${NB}%`;
  const cote = (c) => {
    const l = [["AVS, AI et APG", pc(AVS / 10), ...avs], ["Assurance-chômage", pc(AC / 10), ...ac]];
    for (const { cle, nom } of CONTRATS) {
      const x = v[`${cle}-${c}`]; if (x == null) continue;
      if (cle === "lpp") l.push([nom, "contrat", Math.round(x * 100), Math.round(x * 100) * 12]);
      else if (cle === "adm") { const f = cinq(2 * avs[0] * x / 100), f13 = n === 13 ? f : 0; l.push([nom, pc(x), f, 12 * f + f13]); }
      else l.push([nom, pc(x), ...(cle === "laa" ? plafonne(x) : plein(x))]);
    }
    return l;
  };
  const employe = cote("e"), patron = cote("p"), som = (l, i) => l.reduce((s, x) => s + x[i], 0);
  return { m, n, employe, patron, brutAn: m * n, net: m - som(employe, 2), netAn: m * n - som(employe, 3), cout: m + som(patron, 2), coutAn: m * n + som(patron, 3), retenu: som(employe, 3), ajoute: som(patron, 3),
    manque: CONTRATS.flatMap(({ cle, long, deux }) => { const e = !deux || v[cle + "-e"] != null, p = v[cle + "-p"] != null; return e && p ? [] : !p && (!deux || !e) ? [long] : [`${long} côté ${p ? "employé" : "entreprise"}`]; }) };
}
function lignesSalaire(r) {
  const l = (nom, taux, x, y, c = "") => `<tr class="${c}"><th scope="row">${nom}</th><td>${taux}</td><td>${francs(x)}</td><td>${francs(y)}</td></tr>`;
  return l("Salaire brut", "", r.m, r.brutAn) + r.employe.map(([a, t, x, y]) => l(a + ", employé", t, -x, -y, "du")).join("") + l("Net avant impôt", "", r.net, r.netAn, "somme")
    + r.patron.map(([a, t, x, y]) => l(a + (/^Frais/.test(a) ? "" : ", entreprise"), t, x, y, "du")).join("") + l("Coût pour l’entreprise", "", r.cout, r.coutAn, "somme grand");
}
const partsSalaire = (r) => { const a = +(r.retenu / r.coutAn * 100).toFixed(1), b = +(r.ajoute / r.coutAn * 100).toFixed(1); return [["b-net", "net", r.netAn, 100 - a - b], ["b-emp", "retenu à l’employé", r.retenu, a], ["b-pat", "ajouté par l’entreprise", r.ajoute, b]]; };
const pourCent = (x) => virgule(x.toFixed(1)) + NB + "%";
const pourCentFrancs = (r) => `Pour CHF${NB}100.– nets, l’entreprise dépense CHF${NB}${francs(Math.round(r.coutAn / r.netAn * 10000))}.`;
const enListe = (l) => l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l.at(-1) : l[0];

function calculSalaire() {
  const m = lireMontant(brut.value), ok = m >= 50000 && m <= 10000000, v = lireContrats();
  const juste = erreur(brut, ok ? "" : "Indiquez un salaire mensuel entre 500 et 100’000 francs."), r = juste && coutSalaire(m, +formSal.elements.mois.value, v);
  paie = r && r.net > 0 ? r : null; $("#barre").hidden = !paie; $("#form-feuille button").disabled = !paie;
  if (!paie) {
    lignesPaie.innerHTML = `<tr><th scope="row" colspan="4">${r ? "Les retenues dépassent le salaire brut : vérifiez les parts de l’employé." : "Indiquez un salaire brut."}</th></tr>`; $("#parts").textContent = $("#paie-note").textContent = ""; return;
  }
  lignesPaie.innerHTML = lignesSalaire(r);
  const parts = partsSalaire(r); $$("#barre span").forEach((e, i) => { e.style.flexGrow = parts[i][2]; });
  $("#parts").innerHTML = parts.map(([c, t, , p]) => `<span class="${c}"><b>${pourCent(p)}</b> ${t}</span>`).join("");
  $("#paie-note").textContent = notesSalaire(r, v).join(" ");
  exclus.textContent = r.manque.length ? `Pas encore compté : ${enListe(r.manque)}. ${r.manque.every((t) => t.endsWith("côté employé")) ? "Le net versé est donc plus bas." : "Le coût réel est donc plus élevé."}` : "Les postes habituels d’une fiche de salaire sont tous comptés.";
}
function notesSalaire(r, v) {
  return [pourCentFrancs(r), r.brutAn > PLAFOND && `Les cotisations chômage${v["laa-e"] != null || v["laa-p"] != null ? " et LAA" : ""} se calculent sur CHF${NB}148’200 de salaire par an au plus${NB}: le plafond est atteint ici.`, r.n === 13 && "L’année comprend le 13e salaire.",
    v["lpp-e"] != null && v["lpp-p"] != null && v["lpp-p"] < v["lpp-e"] && "Sur l’ensemble du personnel, l’entreprise paie au moins autant de cotisations LPP que les employés (art. 66 LPP).", "Chaque cotisation est arrondie à 5 centimes."].filter(Boolean);
}
brut.addEventListener("input", () => { const m = lireMontant(brut.value); if (m) glisse.value = m / 100; calculSalaire(); });
glisse.addEventListener("input", () => { brut.value = francs(glisse.value * 100).slice(0, -3); glisse.setAttribute("aria-valuetext", `${brut.value} francs`); calculSalaire(); });
brut.addEventListener("blur", () => { const m = lireMontant(brut.value); if (m) brut.value = francs(m).replace(/\.00$/, ""); });
champs.forEach((c) => c.addEventListener("input", calculSalaire));
$$("[name=mois]", formSal).forEach((r) => r.addEventListener("change", calculSalaire)); formSal.addEventListener("submit", (e) => e.preventDefault());
if (etroit.matches) $("#contrats").open = false;

$("#form-feuille").addEventListener("submit", (e) => {
  e.preventDefault(); if (!paie) return;
  const r = paie, v = lireContrats(), f = esc($("#fonction").value.trim()), parts = partsSalaire(r); let x = 0;
  const gris = ["#0A5C3B", "#CFE2D7", "#14211B"], barre = parts.map(([, , y], i) => { const w = y / r.coutAn * 1000, s = `<rect x="${x}" width="${w}" height="46" fill="${gris[i]}"/>`; x += w; return s; }).join("");
  imprimer(f ? `Coût d’un engagement : ${f}` : "Coût d’un engagement",
    `<p class="chapeau">Salaire brut de CHF${NB}${francs(r.m)} par mois, versé en ${r.n}${NB}mois.</p>
    <dl class="chiffres"><div><dt>Coût par année</dt><dd>${francs(r.coutAn)}</dd></div><div><dt>Coût d’un mois ordinaire</dt><dd>${francs(r.cout)}</dd></div><div><dt>Net versé, mois ordinaire</dt><dd>${francs(r.net)}</dd></div></dl>
    <svg viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true">${barre}</svg>
    <p class="parts">${parts.map(([, t, , p], i) => `<span><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${gris[i]}"/></svg>${pourCent(p)} ${t}</span>`).join("")}</p>
    <table><thead><tr><th scope="col">Poste, en francs</th><th scope="col">Taux</th><th scope="col">Mois ordinaire</th><th scope="col">Année</th></tr></thead><tbody>${lignesSalaire(r)}</tbody></table>
    <p class="petit">${notesSalaire(r, v).join(" ")} AVS, AI, APG et chômage : taux au 1er janvier 2026.${CONTRATS.some(({ cle }) => v[cle + "-p"] != null || v[cle + "-e"] != null) ? " Les autres taux et montants ont été saisis d’après les contrats de l’entreprise." : ""}</p>
    ${r.manque.length ? `<h2>Reste à chiffrer</h2><ul class="lignes">${r.manque.map((t) => `<li><span>${t[0].toUpperCase() + t.slice(1)}</span><span>CHF par an</span></li>`).join("")}</ul>` : ""}
    <h2>Notes</h2><div class="notes"></div>`);
});

/* ---------- Rendez-vous ---------- */
const formRdv = $("#form-rdv"), jours = $("#jour");
function proposerJours() {
  const garde = jours.value; jours.replaceChildren();
  for (let n = AUJ + 1, k = 0; k < 10; n++) if (!ferme(n)) { jours.add(new Option(longAn(n), n, false, String(n) === garde)); k++; }
}
formRdv.addEventListener("submit", (e) => {
  e.preventDefault(); const nom = $("#nom"), mail = $("#courriel"), v = mail.value.trim();
  const a = erreur(nom, nom.value.trim().length > 1 ? "" : "Indiquez un nom pour préparer l’entretien."), b = erreur(mail, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Indiquez une adresse complète, par exemple nom@entreprise.ch.");
  if (!a || !b) { $("#recap").textContent = ""; (a ? mail : nom).focus(); return; }
  const q = $("[name=qui]:checked", formRdv);
  $("#recap").innerHTML = `<p><b>Rendez-vous avec ${q.value}</b><br>${q.dataset.sujet}</p><p>${longAn(+jours.value)}, ${$("#heure").value}, 45${NB}minutes<br>À préparer : ${q.dataset.apporter}</p><p>${esc(nom.value.trim())}, ${esc(v)}</p><p><b>Démonstration : rien n’est envoyé.</b></p>`; $("#recap").focus();
});
const conseil = () => { $("#apporter").textContent = `À préparer : ${$("[name=qui]:checked", formRdv).dataset.apporter}.`; };
$$("[name=qui]", formRdv).forEach((r) => r.addEventListener("change", conseil)); conseil();
$$("#nom, #courriel").forEach((c) => c.addEventListener("input", () => c.hasAttribute("aria-invalid") && erreur(c, "")));

/* ---------- Menu et mise en route ---------- */
const menu = $(".menu"), nav = $("#navigation"), ouvrir = (o) => { menu.setAttribute("aria-expanded", o); nav.classList.toggle("ouvert", o); };
menu.addEventListener("click", () => ouvrir(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (e) => e.target.closest("a") && ouvrir(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { ouvrir(false); menu.focus(); } });
function dater() { $$(".mois li").forEach((x, m) => x.classList.toggle("ici", m === lire(AUJ).m)); proposerJours(); regler(); }
dater(); calculTva(); calculSalaire();
// Page restée ouverte la nuit : à minuit, tout repart du nouveau jour
setInterval(() => { const n = aujourdhui(); if (n !== AUJ) { AUJ = n; dater(); } }, 20000);
