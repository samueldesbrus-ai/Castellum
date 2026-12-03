# Ex Ruinis — mode Duel : cahier des charges

Décisions prises avec Samuel (décembre 2026). À relire avant de coder une étape.

## Principe
- Duel à 2, face à face, sur une carte tirée au hasard (forêts, rochers, filons d'or en périphérie). Pas de Corvin.
- Victoire : prendre le donjon adverse. Partie d'environ 45 min.
- La partie tourne sur le serveur (Cloudflare Worker + Durable Object, dossier `serveur/`) : si un joueur s'absente, son royaume continue.
- Rejoindre : lien WhatsApp/partage + code à 4 lettres. Reprise possible.
- Réglages : taille de carte, brouillard de guerre, pillards (gardent les filons d'or).
- Bouton « Duel à deux » masqué tant que ce n'est pas prêt : visible avec `?duel` dans l'adresse.

## Héros (couleur reprise par les troupes)
| Héros | Couleur | Atout |
|---|---|---|
| Le Prince | bleu | constructions moins chères |
| La Chasseresse | vert | archers portée + |
| Le Chevalier des Marches | rouge | lanciers plus robustes |
| La Duchesse | violet/or | impôt +20 % |
Départ en seigneur (pas de prince déchu) : donjon en bois, feu de camp, 2 villageois.
Visuels reçus (déc. 2026) : planches A (repos + course) et B (actions) des 4 héros, cartes, bannières, blasons ; troupes lancier, archer, ouvrier recolorées aux 4 couleurs (a/duel/).

## Étapes
1. ✅ Serveur, salon, carte partagée, héros qui bougent, brouillard, mini-carte.
2. Royaumes (économie) — voir ci-dessous.
   - 2a ✅ villageois et répartition, formation au donjon, maisons/atelier/carrière sur hexagones, chantiers, améliorations plafonnées par le donjon, impôt à l'aube, jour/nuit.
   - 2b à faire : palissades sur les côtés d'hexagones + porte, tour de guet.
3. Armées et combat : l'armée suit le héros + drapeau de ralliement ; victoire quand le donjon tombe.
4. Brouillard/pillards/atouts des héros.
5. Équilibrage 45 min avec les testeurs.

## Étape 2 — royaumes
- Villageois : récoltent seuls dès le départ. Panneau de répartition (bois / pierre / or), chacun va au plus proche.
- Nouveaux villageois : formés au donjon contre de l'or ; logement fourni par les maisons.
- Or : impôt des maisons à chaque aube (principal) + filons en périphérie (risqué).
- Jour/nuit : impôt à l'aube ; la nuit on voit moins loin.
- Construction : placement libre en touchant la carte, sur une grille d'hexagones visible seulement pendant la construction (vert = libre, rouge = gêné par rocher/arbre/bâtiment). Tailles : maison et tour = 1 hexagone, atelier et carrière = 2, donjon = 7.
- Palissades : par segments fixes = côtés d'hexagones (on touche les côtés à fermer), + porte.
- Bâtiments : maison (impôt + logement), atelier de bûcheron, carrière (dépôts près des ressources), tour de guet (vision dans le brouillard, tir plus tard), palissade/porte.
- Améliorations : chaque bâtiment a des niveaux, plafonnés par le niveau du donjon (bois → pierre → château). Logique « tower defense » : arbitrer l'allocation des ressources.
- Chantiers avec durée : un villageois y travaille ; chantier vulnérable.
