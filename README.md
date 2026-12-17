# Salma Fit & Glow : page de réservation

```text
├── index.html
├── style.css
├── script.js
├── assets/
│   ├── salma-portrait.webp   portrait vertical, 640 x 800
│   ├── before-1.webp         avant, 640 x 800
│   ├── after-1.webp          après, même cadrage que l’avant
│   └── og-image.jpg          1200 x 630
└── README.md
```

## 1. Configuration (`script.js`, en haut)

| Clé | Valeur |
|---|---|
| `whatsappNumber` | Format `212XXXXXXXXX`. La valeur actuelle ressemble à un exemple : à confirmer. |
| `coachName` | Utilisé dans le message WhatsApp. |
| `activeOffer` | Enregistré dans la feuille. |
| `googleSheetsUrl` | URL `/exec` du script ci-dessous. |
| `clarityId`, `metaPixelId` | Vide = rien n’est chargé. |

## 2. Google Sheets

Créer une feuille avec un onglet `Leads` et ces colonnes : Date, Nom, WhatsApp, Objectif, Offre, Engagement, Source. Puis **Extensions > Apps Script** :

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (!/^212[67]\d{8}$/.test(d.phone)) return ContentService.createTextOutput('rejected');
  const safe = v => String(v || '').slice(0, 200).replace(/^([=+\-@])/, "'$1"); // bloque les formules
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Leads')
    .appendRow([new Date(), safe(d.name), "'" + d.phone, safe(d.goal), safe(d.offer), safe(d.commitment), safe(d.source)]);
  return ContentService.createTextOutput('ok');
}
```

**Déployer > Nouveau déploiement > Application Web**, exécuter en tant que « Moi », accès « Tout le monde ». Coller l’URL dans `googleSheetsUrl`.

La page n’attend pas la réponse et ne peut pas la lire : vérifier qu’une ligne de test arrive bien. Une demande peut ouvrir WhatsApp sans être envoyée par la visiteuse : la feuille compte des demandes préparées.

## 3. Mesure

| Événement | Clarity | Meta |
|---|---|---|
| Page vue | automatique | `PageView` |
| Clic sur un CTA | `cta_clicked` | |
| Début du formulaire | `form_started` | |
| Demande valide | `lead_submitted` | `Lead` |

Ni nom, ni numéro, ni objectif ne sont envoyés à Meta ou Clarity. Dans Meta Events Manager, laisser la correspondance avancée automatique désactivée, puis vérifier `Lead` avec « Tester les événements ».

Liens à suivre (la source arrive dans la feuille) :
`https://votre-domaine.ma/?utm_source=instagram&utm_medium=bio`
`https://votre-domaine.ma/?utm_source=tiktok&utm_medium=bio`

## 4. Avant la mise en ligne

- [ ] Remplacer `https://votre-domaine.ma/` dans `index.html`.
- [ ] Mettre le vrai numéro dans `SITE_CONFIG` **et** dans la politique de confidentialité (`index.html`).
- [ ] Portrait : changer le `src` et le `alt` de l’image hero, retirer `data-demo` et les deux `preconnect` Unsplash.
- [ ] Ajouter les photos avant/après avec l’accord écrit de la cliente.
- [ ] Faire relire les textes juridiques et vérifier les démarches CNDP (loi 09-08).
- [ ] Il n’y a pas de bandeau de consentement : trancher ce point avant d’activer Clarity ou Meta Pixel.
- [ ] Tester le parcours complet depuis le navigateur d’Instagram et de TikTok, sur Android et iPhone.
