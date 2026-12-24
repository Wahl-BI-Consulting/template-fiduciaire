# template-fiduciaire

Site de démonstration : Merivaux Fiduciaire, entreprise fictive de Nyon. Réalisé par [Wahl BI Consulting](https://wahl-bi-consulting.ch).

- Site statique sans construction ni dépendance : `index.html`, `style.css`, `app.js`, `mentions-legales.html`, `404.html`.
- Publié par GitHub Pages sur `fiduciaire.wahl-bi-consulting.ch`.
- Aucune requête externe, aucun cookie, rien n'est envoyé.

## Ce que contient `app.js`

- **Grand livre** : échéances des 60 prochains jours calculées depuis la date du jour, six doubles pages, règle à curseur. Réglable (AVS au mois ou au trimestre, rythme TVA, forme de l'entreprise) ; 12 mois à emporter en `.ics` avec rappel. Le bureau, la fenêtre, le stylo et la calculatrice sont des SVG écrits dans `index.html`.
- **Échéancier TVA** : 60 jours après la période (art. 71 et 86 LTVA) ; décompte annuel à fin février avec acomptes au 30 mai, 30 août et 30 novembre (page « Décompte annuel » de l'AFC, lue le 25.12.2026) ; comptes annuels à six mois ; export `.ics`.
- **TVA** dans les deux sens : 8,1 %, 2,6 % et 3,8 %.
- **Coût d'un salaire** : AVS, AI, APG 5,3 % et assurance-chômage 1,1 % de chaque côté, plafond de CHF 148’200 par an (taux au 1er janvier 2026, à revoir chaque année dans `AVS`, `AC`, `PLAFOND` et dans la légende du tableau). LPP, LAA, perte de gain, allocations et frais de caisse se saisissent d'après les contrats, sans valeur proposée. Feuille A4 à imprimer.
- **Bouclement** : pièces à réunir selon la situation de l'entreprise (liste écrite dans `index.html`, filtrée par `data-si`), coches, liste A4 à imprimer. Forme, personnel, TVA et clôture sont partagés avec le registre et l'échéancier (`etat`).
- **Rendez-vous** : dix prochains jours ouvrables, jours fériés vaudois exclus.

Essai local : servir le dossier avec n'importe quel serveur statique (`npx serve .`).
Police IBM Plex Sans, licence SIL OFL dans `polices/LICENCE.txt`.
