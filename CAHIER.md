# Ex Ruinis — cahier des charges commun (solo + duel)

À lire en premier par toute nouvelle discussion. Décisions prises avec Samuel (décembre 2026).
Le dépôt et l'adresse restent « Castellum » : https://samueldesbrus-ai.github.io/Castellum/

## Décisions du 3 déc., 23 h
- **Échelle C** : bâtiments ×1,25 (hexagones de 156 au lieu de 125, le socle d'une maison couvre exactement un hexagone), personnages ×0,85 (héros 99 px, villageois et soldats ~86). Appliqué au duel ; le solo suivra avec son passage sur hexagones.
- **Palissades tracées librement au doigt** (retour à l'idée de départ : murs qui pivotent selon le tracé) : pans droits de 110 px à n'importe quel angle, portes automatiques, chemins calculés sur la grille d'hexagones, et toute enceinte fermée reçoit ses portes. Remplace les côtés d'hexagones.

## Protocole de vérification avant chaque publication
1. **Tailles** : `python3 outils/verif_tailles.py` (serveur local lancé à la racine). Cibles (duel) : héros = 1,00 ; villageois, soldats, pillards = 0,82 à 0,95 du héros (Jeanne, la vieille dame, un peu plus petite). Le script sort en erreur au-delà de 8 % d'écart.
2. **Déplacements** : simulation de 45 min contre le bot ; aucun villageois immobile, chaque enceinte a une porte.
3. **Partie complète** : le bot doit pouvoir prendre un donjon passif ; écran de fin affiché.
4. **Sauvegardes du solo** : rejouer une ancienne sauvegarde sur la nouvelle version.
5. **Captures téléphone** (390 × 844) de chaque écran touché, regardées avant d'annoncer.

## Règle d'or : un seul jeu
- Solo et duel partagent **les mêmes systèmes**, écrits une seule fois dans `duel/` (modules communs `monde.js`, `regles.js`, utilisés aussi par le serveur `serveur/`). Le solo (`index.html`) s'y branche progressivement.
- Avant de publier : `git pull`, rejouer une ancienne sauvegarde sur la nouvelle version, ne rien écraser du travail d'une autre discussion.
- Chaque nouveau mécanisme est expliqué par une carte pédagogique la première fois (principe hérité de Mala Luna).

## Décisions communes (3 déc. 2026)
1. **Ville sur hexagones dès l'acte I du solo**, comme en duel : placement libre en touchant la carte (grille verte/rouge visible seulement en construction), bâtiments améliorables plafonnés par le niveau du donjon, chantiers avec durée, impôt à l'aube, villageois formés au donjon et répartis par panneau. Les ronces et gravats de l'acte I deviennent du terrain à dégager avant de bâtir (on garde le récit « reconstruire sur les ruines »). Il faudra rééquilibrer l'acte I et convertir les sauvegardes.
2. **Remparts sur les côtés d'hexagones**, en solo comme en duel : on touche les côtés à fermer, les portes se posent où l'on veut. Les ouvriers et soldats doivent toujours trouver une porte (chemin calculé sur la grille).
3. **Le héros évolue avec le niveau du donjon**, en solo comme en duel (apparence et armes, comme le prince aujourd'hui). Planches par stade à prévoir pour les 4 héros du duel.
4. **Prochain chantier commun : remparts et tours** (palissades, portes, tour de guet, tour d'archers), dans les modules communs, branchés dans le duel puis dans le solo.

## Décisions après l'audit (3 déc., 22 h)
- **Construire en marchant et en déposant** (esprit Kingshot), dans les deux modes : on choisit le bâtiment, on le pose sur un hexagone, puis le héros y apporte les ressources.
- **Villageois formés au donjon** dans les deux modes (le solo s'y aligne).
- **La Chasseresse du duel est un autre personnage** que celle du solo : à renommer.
- Duel : écran « Le but » + 9 objectifs pour savoir quoi faire ; coffres d'or à explorer ; économie de l'or revue (départ 30, impôt 6/10/15, donjon 25 puis 70 or).
- Images demandées à ChatGPT : bâtiments en vue de haut à 40° (style Ex Ruinis, plus de chaume Mala Luna), 3 stades du prince.

## Remparts et tours communs (décidé le 3 déc.)
- **Tracé** : on glisse le doigt d'un coin d'hexagone à l'autre, le coût s'affiche en direct.
- **Portes automatiques** : le jeu en place sur le tracé (au moins une par enceinte, environ une tous les 6 côtés, de préférence face au donjon et aux ressources). Les siens passent, les ennemis la cassent. Ouvriers et soldats calculent leur chemin par les portes.
- **Une seule tour qui s'améliore** : tour de guet (vision dans le brouillard) → tour d'archers → tour de pierre, niveau plafonné par le donjon.
- **Tir** : la tour d'archers est livrée avec un archer ; on peut en poster un deuxième en renfort.

- **Rendu** : pas d'image 2D simplement pivotée ou étirée. Les côtés d'hexagones n'ont que 3 orientations à l'écran (face, diagonale gauche, diagonale droite) : chaque élément (palissade, porte fermée/ouverte, mur de pierre) a son dessin par orientation (la diagonale droite = miroir de la gauche).
- **Déplacements** : villageois et soldats calculent un vrai chemin (recherche sur la grille d'hexagones, côtés murés infranchissables sauf portes de leur camp). Plus de marche dans le vide contre un mur.

## Ordres aux recrues (décidé le 3 déc., solo et duel)
- On touche une recrue (villageois ou soldat), puis un lieu ou un bâtiment.
- Arrivée selon l'endroit : arbre/rocher/filon → elle y récolte ; chantier → elle construit ; tour → elle s'y poste ; ailleurs → elle garde l'endroit.

## Ce qui existe aujourd'hui
| | Solo (`index.html`) | Duel (`duel/`) |
|---|---|---|
| Ville | emplacements cachés sous les ronces | hexagones, améliorations, impôt |
| Remparts | enceinte en anneau, 4 portes (correctif du 3 déc.) | pas encore (étape 2b) |
| Combat | lanciers, archers, tours, cor, Corvin en 3 temps | pas encore (étape 3) |
| Héros | prince qui évolue, vie qui remonte (hors combat, près du feu) | 4 héros fixes, récolte et charge dans les bras |
| Son, cartes | musique, bruitages, cartes pédagogiques | quasi rien |
| Divers | pause, sauvegarde locale, mode libre après la victoire | serveur Cloudflare, bot adversaire (`?bot`), brouillard, mini-carte, carte aléatoire |

## Solo — campagne
- Histoire : prince déchu par le baron Corvin, part d'une ruine pour rebâtir son royaume. Cinématique d'ouverture, phrase finale « Ce n'est pas le nom ou les richesses qui font un prince, mais la grandeur de son âme ».
- Campagne en actes : les 7 chapitres actuels = acte I ; chaque acte suivant repart du fief du joueur. Priorité : acte I solide avant de concevoir l'acte II (nouvelles terres, nouvel ennemi, maison à étage, école, caserne).
- Après la victoire : mode libre dans le fief. Idée « dynastie » (marier ses enfants) mise de côté.
- Retours testeurs (Les politicards) : musique moins épique le jour, moins de guidage, attaques moins fréquentes ; remparts à une seule porte et ouvriers bloqués (corrigé le 3 déc.).

## Idées des testeurs à placer (3 déc.)
- **Perspective** (Paul) : maisons vues de face alors que la carte et le héros sont vus du ciel. Il faut des bâtiments dessinés en vue 3/4 plongée (même angle que la grille d'hexagones) : planches à générer.
- Planches du prince par stade (prince1, prince2…) absentes du dépôt : le code les attend.
- Aller plus loin sur la carte : une **rivière** avec de l'eau qui permet un **moulin**, des **lumières** (lanternes, éclairage du fief la nuit), des **ateliers de siège pour construire des catapultes** (acte II du solo et duel).
- **Chat** dans le multijoueur (lot 1).
- Mode libre : pouvoir continuer à bâtir (corrigé provisoirement : nouvelles parcelles de maisons ; la ville sur hexagones réglera la question).

## Duel
- Duel à 2, face à face, carte totalement aléatoire (forêts, rochers, filons d'or en périphérie). Pas de Corvin. Victoire : prendre le donjon adverse. ~45 min.
- Serveur : Cloudflare Worker + Durable Object (`serveur/`) ; si un joueur s'absente, son royaume continue. Rejoindre par lien + code à 4 lettres.
- Réglages : taille de carte, brouillard, pillards (gardent les filons).
- Bouton Duel masqué : visible avec `?duel`. Duel contre un bot hors ligne : `?bot`.
- **Bloquant : secret `CLOUDFLARE_API_TOKEN` absent du dépôt**, le serveur n'est pas en ligne.

### Héros (couleur reprise par les troupes)
| Héros | Couleur | Atout |
|---|---|---|
| Le Prince | bleu | constructions moins chères |
| La Chasseresse | vert | archers portée + |
| Le Chevalier des Marches | rouge | lanciers plus robustes |
| La Duchesse | violet/or | impôt +20 % |

Départ en seigneur : donjon en bois, feu de camp, 2 villageois. Visuels : planches A (repos + course) et B (actions) des 4 héros, cartes, bannières, blasons ; troupes lancier, archer, ouvrier aux 4 couleurs (`a/duel/`).
À trancher : la Chasseresse est aussi une prisonnière libérée dans le solo (cohérence de l'univers).

### Étapes
1. ✅ Serveur, salon, carte partagée, héros, brouillard, mini-carte.
2. Royaumes : 2a ✅ (villageois, hexagones, chantiers, améliorations, impôt, jour/nuit, récolte du héros) ; 2b ✅ remparts (tracé au doigt, portes auto, calcul de chemin), tour guet → archers → pierre avec archer + renfort, chat, son du duel.
3. ✅ Armées et combat (3 déc., 22 h 30) : caserne (lanciers, puis archers au niveau 2), armée qui suit le héros, drapeau 🚩 (elle y marche, casse les murs, attaque), héros qui se bat et se relève au donjon en 10 s, tours d'archers qui tirent, pillards qui gardent les filons et attaquent une nuit sur deux, donjon qui tombe = victoire. Taille de l'armée : 4 + 4 par niveau de donjon.
4. Brouillard, pillards, atouts des héros.
5. Équilibrage 45 min avec les testeurs.

### Règles de ville (communes)
- Villageois : récoltent seuls ; répartition bois / pierre / or, chacun va au plus proche. Nouveaux villageois formés au donjon contre de l'or, logés par les maisons.
- Or : impôt des maisons à chaque aube + filons (risqués).
- Tailles : maison et tour = 1 hexagone, atelier et carrière = 2, donjon = 7.
- Bâtiments : maison, atelier de bûcheron, carrière, tour de guet, palissade et porte ; niveaux plafonnés par le donjon (bois → pierre → château).
- Chantiers avec durée, un villageois y travaille, chantier vulnérable.
