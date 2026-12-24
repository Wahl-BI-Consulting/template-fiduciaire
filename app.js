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
const maint = new Date(), AUJ = jour(maint.getFullYear(), maint.getMonth(), maint.getDate());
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
function echeances(debut, fin) {
  const l = [], met = (n, libelle, qui, loi, detail) => { if (n >= debut && n <= fin) l.push({ n, libelle, qui, loi, detail }); };
  const d = lire(debut);
  for (let k = -1; k < 4; k++) {
    const t = lire(jour(d.a, d.m + k, 1)), { a, m } = t, prec = MOIS[(m + 11) % 12];
    met(ouvreApres(jour(a, m, 5)), `Pièces ${de(prec)} à déposer`, "Vous", false, "Factures et relevés bancaires, en ligne ou à la fiduciaire.");
    met(jour(a, m, 10), `Cotisations AVS ${de(prec)}`, "Bureau", true, "Paiement dû dans les dix jours qui suivent la fin du mois (art. 34 RAVS).");
    met(ouvreApres(jour(a, m, 20)), `Rapport mensuel ${de(prec)}`, "Bureau", false, "Résultat, trésorerie et factures ouvertes sur deux pages.");
    met(ouvreAvant(jour(a, m, 25)), `Salaires ${de(MOIS[m])}`, "Bureau", false, "Fiches envoyées et ordre de paiement prêt à signer.");
    if (m % 3 === 0) {
      const tr = (m / 3 + 3) % 4;
      met(ouvreApres(jour(a, m, 15)), "Point trimestriel", "À deux", false, "Une heure pour lire les chiffres du trimestre et décider de la suite.");
      met(jour(a, m, 1) - 1 + 60, `TVA du ${NOMS_T[tr]} trimestre`, "Bureau", true, "Décompte et paiement dans les 60 jours après la fin du trimestre (art. 71 et 86 LTVA).");
    }
    if (m === 0) {
      met(jour(a, 0, 30), "Décompte annuel AVS", "Bureau", true, "Salaires de l’année annoncés à la caisse dans les 30 jours (art. 36 RAVS).");
      met(ouvreAvant(jour(a, 0, 31)), `Certificats de salaire ${a - 1}`, "Bureau", false, "Un certificat par personne employée dans l’année.");
    }
    if (m === 2) met(jour(a, 2, 15), "Déclaration d’impôt vaudoise", "Bureau", true, "Délai ordinaire des personnes physiques. La fiduciaire demande la prolongation si nécessaire.");
    if (m === 5) met(jour(a, 5, 30), `Comptes ${a - 1} à approuver`, "Vous", true, "Assemblée générale dans les six mois après la clôture au 31 décembre (art. 699 CO).");
  }
  return l.sort((x, y) => x.n - y.n || y.loi - x.loi);
}

const livre = $("#livre"), gauche = $("#page-gauche"), droite = $("#page-droite"), curseur = $("#curseur"), lecture = $("#lecture"), regle = $("#regle");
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
  graduer(debut); viser(Math.max(0, (liste.find((e) => e.loi) || liste[0]).n - debut));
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
  const n = AUJ + tome * 60 + i, dans = n - AUJ; curseur.value = i; regle.style.setProperty("--p", i / 59);
  const suite = liste.find((e) => e.n >= n), jourd = suite ? liste.filter((e) => e.n === suite.n) : [];
  const quand = dans === 0 ? "Aujourd’hui" : dans === 1 ? "Demain" : `Dans ${dans}${NB}jours`;
  let t = `<b>${quand}, ${long(n)}</b> `;
  if (!suite) t += "<span>Plus rien sur cette double page.</span>";
  else if (suite.n === n) t += `<span>${jourd.map((e) => e.libelle).join(" et ")}. ${jourd[0].detail}</span>`;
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
  tourne = true;
  const avance = sens > 0, fixe = avance ? avG : avD, recto = avance ? avD : avG, verso = copie(avance ? gauche : droite, "verso");
  fixe.classList.add("fantome"); fixe.style[avance ? "left" : "right"] = "26px";
  const f = document.createElement("div"); f.className = "feuillet"; f.setAttribute("aria-hidden", "true");
  f.style.cssText = avance ? "left:50%;transform-origin:left" : "right:50%;transform-origin:right"; f.append(recto, verso); livre.append(fixe, f);
  const o = { duration: 950, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" }, v = avance ? -180 : 180;
  $(".voile", recto).animate([{ opacity: 0 }, { opacity: .3, offset: .5 }, { opacity: .3 }], o);
  $(".voile", verso).animate([{ opacity: .34 }, { opacity: .3, offset: .5 }, { opacity: 0 }], o);
  $(".voile", fixe).animate([{ opacity: 0 }, { opacity: .16, offset: .7 }, { opacity: 0 }], o);
  await f.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${v}deg)` }], o).finished.catch(() => {});
  f.remove(); fixe.remove(); tourne = false;
}
$("#page-apres").addEventListener("click", () => tourner(1)); $("#page-avant").addEventListener("click", () => tourner(-1));

/* ---------- Échéancier TVA ---------- */
const methode = $("#methode"), cloture = $("#cloture");
cloture.innerHTML = MOIS.map((m, i) => `<option value="${i}"${i === 11 ? " selected" : ""}>fin ${m}</option>`).join("");
let dates = [];
function delais() {
  const pas = +methode.value, { a } = lire(AUJ), l = [];
  for (let m = -12; l.length < 12 / pas + (pas > 3 ? 1 : 0); m += pas) {
    const debut = jour(a, m, 1), fin = jour(a, m + pas, 1) - 1, du = fin + 60; if (du < AUJ) continue;
    const d = lire(debut), nom = pas === 3 ? `${NOMS_T[d.m / 3]} trimestre ${d.a}` : pas === 6 ? `${d.m ? "2e" : "1er"} semestre ${d.a}` : `Année ${d.a}`;
    l.push({ nom, debut, fin, du, titre: `Décompte TVA, ${nom[0].toLowerCase() + nom.slice(1)}`, detail: "Décompte et paiement dus 60 jours après la fin de la période." });
  }
  // Comptes annuels : approbation dans les six mois après la clôture
  const c = +cloture.value; let an = a - 1; while (jour(an, c + 7, 1) - 1 < AUJ) an++;
  const debut = jour(an - 1, c + 1, 1), fin = jour(an, c + 1, 1) - 1, du = jour(an, c + 7, 1) - 1;
  l.push({ nom: "Comptes annuels", debut, fin, du, titre: "Comptes annuels à approuver", detail: `Exercice clos le ${longAn(fin)}, assemblée générale dans les six mois.` });
  dates = l.sort((x, y) => x.du - y.du);
  const t0 = Math.max(AUJ - 100, Math.min(...l.map((e) => e.debut))), t1 = Math.max(...l.map((e) => e.du)), pc = (n) => ((Math.max(t0, n) - t0) / (t1 - t0) * 100).toFixed(2) + "%";
  const larg = (x, y) => ((y - Math.max(t0, x)) / (t1 - t0) * 100).toFixed(2) + "%";
  $("#delais tbody").innerHTML = l.map((e) => { const x = lire(e.du); return `<tr><th scope="row">${e.nom}</th><td><div class="ligne" style="--a:${pc(AUJ)}">${e.fin > t0 ? `<span style="--g:${pc(e.debut)};--l:${larg(e.debut, e.fin)}"></span>` : ""}<span class="d" style="--g:${pc(e.fin)};--l:${larg(e.fin, e.du)}"></span></div></td><td>${premier(x.j)} ${MOIS[x.m]} ${x.a}</td><td>${reste(e.du)}</td></tr>`; }).join("");
  $("#ics-etat").textContent = "";
}
methode.addEventListener("change", delais); cloture.addEventListener("change", delais);

$("#ics").addEventListener("click", () => {
  const f = (n) => { const d = lire(n); return `${d.a}${String(d.m + 1).padStart(2, "0")}${String(d.j).padStart(2, "0")}`; };
  const txt = (t) => t.replace(/\u00a0/g, " ").replace(/([\\,;])/g, "\\$1");
  // La norme coupe les lignes à 75 octets
  const plie = (s) => { const o = new TextEncoder(); let r = "", l = 0; for (const c of s) { const k = o.encode(c).length; if (l + k > 73) { r += "\r\n "; l = 1; } r += c; l += k; } return r; };
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const v = dates.flatMap((e) => ["BEGIN:VEVENT", `UID:${f(e.du)}-${e.debut}@merivaux-fiduciaire.example`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${f(e.du)}`, `DTEND;VALUE=DATE:${f(e.du + 1)}`, `SUMMARY:${txt(e.titre)}`, `DESCRIPTION:${txt(e.detail + " Fichier de démonstration.")}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${txt(e.titre)}`, "TRIGGER:-P14D", "END:VALARM", "END:VEVENT"]);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Merivaux Fiduciaire//Demonstration//FR", "CALSCALE:GREGORIAN", ...v, "END:VCALENDAR", ""].map(plie).join("\r\n");
  const u = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })), lien = document.createElement("a");
  lien.href = u; lien.download = "echeances-merivaux.ics"; lien.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  $("#ics-etat").textContent = `${dates.length} dates enregistrées, avec un rappel deux semaines avant chacune.`;
});

/* ---------- Montants : tout se calcule en centimes entiers ---------- */
const francs = (c) => { const s = Math.abs(c); return (c < 0 ? "−" : "") + String(Math.floor(s / 100)).replace(/\B(?=(\d{3})+$)/g, "’") + "." + String(s % 100).padStart(2, "0"); };
const lireMontant = (t) => { const s = t.replace(/[\s\u00a0\u202f'’]|chf|\.[-–—]$/gi, "").replace(",", "."); return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN; };
const cinq = (c) => Math.round(c / 5) * 5;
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

/* ---------- Coût d'un salaire, taux 2026 ---------- */
const AVS = 53, AC = 11, PLAFOND = 14820000; // pour mille, et centimes par an
const formSal = $("#form-salaire"), brut = $("#brut"), glisse = $("#brut-glisse");
function calculSalaire() {
  const m = lireMontant(brut.value), ok = m >= 50000 && m <= 10000000;
  if (!erreur(brut, ok ? "" : "Indiquez un salaire mensuel entre 500 et 100’000 francs.")) {
    $("#paie tbody").innerHTML = '<tr><th scope="row" colspan="4">En attente d’un salaire</th></tr>'; $("#parts").textContent = $("#paie-note").textContent = ""; $("#barre").hidden = true; return;
  }
  $("#barre").hidden = false;
  const n = +formSal.elements.mois.value, base = Math.min(m, PLAFOND / 12), base13 = n === 13 ? Math.min(m, PLAFOND - 12 * base) : 0;
  const avs = cinq(m * AVS / 1000), ac = cinq(base * AC / 1000), an = { brut: m * n, avs: avs * n, ac: ac * 12 + cinq(base13 * AC / 1000) };
  const net = m - avs - ac, netAn = an.brut - an.avs - an.ac, cout = m + avs + ac, coutAn = an.brut + an.avs + an.ac;
  const l = (nom, taux, x, y, c = "") => `<tr class="${c}"><th scope="row">${nom}</th><td>${taux}</td><td>${francs(x)}</td><td>${francs(y)}</td></tr>`;
  const A = `5,3${NB}%`, C = `1,1${NB}%`;
  $("#paie tbody").innerHTML = l("Salaire brut", "", m, an.brut) + l("AVS, AI et APG, employé", A, -avs, -an.avs, "du") + l("Assurance-chômage, employé", C, -ac, -an.ac, "du") + l("Net avant impôt", "", net, netAn, "somme")
    + l("AVS, AI et APG, employeur", A, avs, an.avs, "du") + l("Assurance-chômage, employeur", C, ac, an.ac, "du") + l("Coût pour l’entreprise", "", cout, coutAn, "somme grand");
  const parts = [netAn, an.avs + an.ac, an.avs + an.ac], q = (parts[1] / coutAn * 100).toFixed(1), pour = [(100 - 2 * q).toFixed(1), q, q];
  $$("#barre span").forEach((e, i) => { e.style.flexGrow = parts[i]; });
  $("#parts").innerHTML = "Du coût total : " + [["b-net", "net"], ["b-emp", "retenu à l’employé"], ["b-pat", "payé par l’employeur"]].map(([c, t], i) => `<span class="${c}">${pour[i].replace(".", ",")}${NB}% ${t}</span>`).join("");
  $("#paie-note").textContent = (an.brut > PLAFOND ? "L’assurance-chômage s’arrête à CHF\u00a0148’200 de salaire par an : le plafond est atteint ici. " : "") + (n === 13 ? "L’année comprend le 13e salaire. " : "") + "Chaque cotisation est arrondie à 5 centimes.";
}
brut.addEventListener("input", () => { const m = lireMontant(brut.value); if (m) glisse.value = m / 100; calculSalaire(); });
glisse.addEventListener("input", () => { brut.value = francs(glisse.value * 100).slice(0, -3); calculSalaire(); });
glisse.addEventListener("input", () => glisse.setAttribute("aria-valuetext", `${brut.value} francs`));
brut.addEventListener("blur", () => { const m = lireMontant(brut.value); if (m) brut.value = francs(m).replace(/\.00$/, ""); });
$$("[name=mois]", formSal).forEach((r) => r.addEventListener("change", calculSalaire)); formSal.addEventListener("submit", (e) => e.preventDefault());

/* ---------- Rendez-vous ---------- */
const formRdv = $("#form-rdv"), jours = $("#jour");
for (let n = AUJ + 1, k = 0; k < 10; n++) if (!ferme(n)) { jours.add(new Option(longAn(n), n)); k++; }
formRdv.addEventListener("submit", (e) => {
  e.preventDefault(); const nom = $("#nom"), mail = $("#courriel"), v = mail.value.trim();
  const a = erreur(nom, nom.value.trim().length > 1 ? "" : "Indiquez un nom pour préparer l’entretien."), b = erreur(mail, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Indiquez une adresse complète, par exemple nom@entreprise.ch.");
  if (!a || !b) { $("#recap").textContent = ""; (a ? mail : nom).focus(); return; }
  const q = $("[name=qui]:checked", formRdv);
  $("#recap").innerHTML = `<p><b>Rendez-vous avec ${q.value}</b><br>${q.dataset.sujet}</p><p>${longAn(+jours.value)}, ${$("#heure").value}, 45${NB}minutes</p><p>${esc(nom.value.trim())}, ${esc(v)}</p><p><b>Démonstration : rien n’est envoyé.</b></p>`; $("#recap").focus();
});
$$("#nom, #courriel").forEach((c) => c.addEventListener("input", () => c.hasAttribute("aria-invalid") && erreur(c, "")));

/* ---------- Menu et mise en route ---------- */
const menu = $(".menu"), nav = $("#navigation"), ouvrir = (o) => { menu.setAttribute("aria-expanded", o); nav.classList.toggle("ouvert", o); };
menu.addEventListener("click", () => ouvrir(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (e) => e.target.closest("a") && ouvrir(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { ouvrir(false); menu.focus(); } });
$$(".mois li")[lire(AUJ).m].classList.add("ici");
rendre(); delais(); calculTva(); calculSalaire();
