# FADE — app coiffure homme (MVP v0)

Photo de face → forme du visage → 6 coupes recommandées → **passeport coiffeur** (quoi dire au coiffeur).
2 coupes offertes, 4 verrouillées derrière le paywall. On juge la coupe, jamais la personne. 18+.

> "FADE" est un nom de travail — renomme-le librement (dans `app/layout.js` et `app/page.js`).

## Déployer en 3 étapes (~15 min)
1. **GitHub** : crée un repo *neuf et vide*, dépose ce dossier (respecte l'arborescence `app/api/analyze/route.js`).
2. **Vercel** : vercel.com → Add New → Project → importe le repo. Framework détecté : Next.js. Deploy.
3. **Clé** : Vercel → Settings → Environment Variables :
   - `ANTHROPIC_API_KEY` = ta clé (console.anthropic.com)
   - `ANTHROPIC_MODEL` = `claude-sonnet-4-6` (vérifie sur docs.claude.com si l'appel échoue)
   Puis Redeploy.

En local : `npm install` puis `npm run dev` (copie `.env.example` en `.env.local`).

## Ce qui est fait
- Analyse forme du visage + 6 coupes + passeport coiffeur (API vision, tool_use, sortie structurée).
- Clé API **côté serveur uniquement** (`app/api/analyze/route.js`).
- Design "atelier de barbier" : charbon + laiton, fiche technique monospace, animation de scan.
- Free value avant paywall (anti-arnaque) : forme + 2 coupes complètes offertes.

## Garde-fous (ne pas retirer)
- Le prompt système interdit : score d'attractivité, jugement mâchoire/peau/symétrie, évaluation de calvitie.
- "Ta photo n'est jamais conservée" affiché. Pas d'empreinte biométrique stockée.
- 18+, désabonnement transparent annoncé.

## À brancher ensuite
- **Stripe** : le bouton "Tout débloquer" est un placeholder (`alert`). Un Payment Link suffit pour la v0.
- **V2** : l'essayage visuel (génération d'image) — la brique dure, à ajouter quand les vidéos prouvent la demande.

## La semaine
- J1-2 : déployer, tester sur tes propres photos, ajuster le prompt.
- J3 : Payment Link Stripe + soigner la carte de partage.
- J4-7 : 15-20 vidéos. KPI = une vidéo > 50k vues, pas l'euro.

— L99
