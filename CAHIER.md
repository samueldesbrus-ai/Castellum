# Ex Ruinis — cahier des charges commun (solo + duel)

À lire en premier par toute nouvelle discussion. Décisions prises avec Samuel (décembre 2026).
Le dépôt et l'adresse restent « Castellum » : https://samueldesbrus-ai.github.io/Castellum/

## Nuit du 3 au 4 décembre : Samuel délègue la fin du projet
Consigne : « Passe en revue toutes mes remarques, toutes nos décisions, tout ce qui reste à régler. Arbitre, tranche, décide. À mon réveil le jeu est prêt. »
Ses 4 réponses avant de dormir :
- **Solo : refonte complète** sur le moteur du duel (hexagones, mêmes bâtiments), avec actes, cartes et histoire. **L'ancienne campagne reste jouable en secours.**
- **Duel : 12 à 15 minutes** par partie.
- **Acte II en entier** : rivière et pont, moulin, scierie, atelier de siège et catapultes, lanternes ; dans le duel aussi quand ça a du sens.
- **4 héros en duel** : le Prince, la Duchesse, le Chevalier des Marches et **l'Archère des Lisières** (ex-Chasseresse du duel ; la clé interne reste `chasseresse`). Chacun a 3 stades.

### Ce qu'on retient des jeux de référence (recherche de cette nuit)
- **Kingshot** reprend l'ouverture de **Thronefall** : joystick, on sauve des réfugiés, on défend sa base, attaque automatique à portée. Peu de barrière, beaucoup de retour visuel, très « regardable ».
- **Thronefall** : enlever toute complexité inutile (bâtir le jour, défendre la nuit), arbres d'amélioration évidents, alliés, ennemis et bâtiments lisibles d'un coup d'œil. Piège identifié par ses auteurs : l'effet boule de neige des jeux de stratégie.
- **Clash Royale** : partie courte et bornée ; la dernière minute double la production (« double élixir ») pour finir en apothéose ; prolongation en mort subite, puis départage par la tour la plus abîmée.
- **Juice** (« Juice it or lose it ») : chaque action a un retour visuel ET sonore (éclat, secousse légère, chiffres qui volent, particules), sans noyer la lecture du jeu ; sur mobile beaucoup jouent sans le son, donc le visuel doit suffire.
- **Pédagogie** (principe Mala Luna) : une carte explique chaque mécanisme à sa première apparition, une seule chose à la fois.

## Registre de la relecture (tout ce qui restait à régler) et arbitrages
| # | Point | Origine | Arbitrage |
|---|---|---|---|
| 1 | Le cahier disait « remparts sur côtés d'hexagones » | décision du 3 déc. après-midi | **Caduc** : palissades tracées librement (décision de 23 h). |
| 2 | Duel « ~45 min » | décision initiale | **12 à 15 min** (réponse du 4 déc.) : économie accélérée, cor de guerre à 9 min, mort subite à 13 min (ajusté le 4 déc. après audit : des parties allaient jusqu'à 17 min), départage à 17 min. |
| 3 | « Bloquant : secret Cloudflare absent » | cahier | **Réglé** (clé posée le 3 déc., serveur redéployé à chaque publication). |
| 4 | Chasseresse du duel ≠ Chasseresse du solo (Elia) | audit | **Archère des Lisières** dans le duel ; Elia reste la prisonnière du solo. |
| 5 | Le prince porte sa couronne alors qu'il la perd dans la cinématique | session solo | Les stades du prince (chef du hameau → seigneur → reconquête) racontent la remontée ; on garde. |
| 6 | Aucune carte pédagogique dans le duel | audit | Cartes au premier contact dans les deux modes (but, impôt, palissade, caserne, drapeau, raid, cor, mort subite…). |
| 7 | « Je ne sais pas quoi faire » (Paul) | testeurs | Écran « Le but » + objectifs (fait) ; en campagne, chapitres guidés. |
| 8 | Saccadé (Paul) | testeurs | Lissage déjà en place ; à revérifier à chaque publication (images par seconde mesurées). |
| 9 | Herbe uniforme (Paul) | testeurs | Taches + **décor de sol** du pack (herbes sèches, fleurs, coquelicots, dalles, mares, roseaux). |
| 10 | Bâtiments vus de face (Paul) | testeurs | Réglé avec les bâtiments vus de haut ; caserne, forge, moulins, atelier de siège ajoutés. |
| 11 | Ordres aux recrues | décision du 3 déc. | À faire dans le moteur commun : toucher une recrue puis un lieu. |
| 12 | Héros qui évoluent avec le donjon | décision du 3 déc. | Planches reçues : 3 stades pour les 4 héros. |
| 13 | Jeu « 100× plus long », école, maison sur maison, mariages | ami testeur | Campagne en 2 actes + mode libre ; maisons à 3 niveaux (= maison sur maison) ; école et dynastie : plus tard. |
| 14 | Corvin battu « en 15 flèches et son fort en 40 » | ami testeur | Le fort de Corvin devient un vrai royaume (château, tours, palissades, garnison) qu'il faut assiéger. |
| 15 | Grande armée contre grande armée à la fin | Samuel | Bataille finale de la campagne : armée de Corvin à la porte du château. |
| 16 | Musique trop épique le jour, attaques trop fréquentes, trop de guidage | Paul | On garde le jour calme ; raids une nuit sur deux au début ; guidage discret (objectif dans un coin). |
| 17 | Bâtiments espacés, pas collés | Samuel | Pas de règle dure : on garde le libre placement, le bot laisse un passage. |
| 18 | Duel jamais joué entre deux vrais appareils | audit | Test automatique à deux navigateurs sur le vrai serveur Cloudflare avant publication. |
| 19 | Voix (vrai sound design) | Samuel | Pas de voix : les bruitages et la musique suffisent ; possible plus tard (voix off de la cinématique). |
| 20 | Rivière, moulin, lumières, catapultes | testeurs | Acte II + duel (rivière avec ponts entre les camps et une partie des filons). |

| 21 | Le héros bâtit lui-même | Kingshot, « construire en marchant » | **Fait** : immobile (ou de passage) dans la zone pointillée d'un de ses chantiers, il y travaille. Solo et duel. |
| 22 | Perdre 1 h de campagne sur une nuit ratée | relecture | **Tranché** : en campagne, les hommes du baron et les Écorcheurs **pillent** le donjon (or, bois, pierre) et brûlent les bâtiments, mais ne le prennent pas (même règle que les pillards du duel). À l'aube ils se replient ; au crépuscule une alerte prévient des nuits d'attaque. |
| 23 | Catapultes impossibles quand l'armée est pleine | simulation | **Tranché** : les engins de siège ont leur propre limite (3), hors armée. |
| 24 | Villageois et soldats coincés (forêts, portes, bâtiments en deux hexagones) | testeurs + simulation | **Corrigé** : ils se faufilent entre les troncs, visent le milieu des portes, ne restent plus collés à un détour, et un soldat au contact frappe même à travers un obstacle. Un soldat ne reste plus inactif à côté d'un ennemi placé juste au-dessus de lui. |
| 25 | Duel caché derrière `?duel` | relecture | Le bouton **Duel à deux** est visible sur l'accueil, avec « S'entraîner contre un bot ». |
| 27 | Images du pack pas encore placées | Samuel | **Fait** : forge en ruine au hameau, relevée quand Brun est libre ; puits au chapitre 2 ; champs de blé au pied des maisons de niveau 2 et 3 (solo et duel) ; chantier en terre battue ; ruine de pierre aux brèches du fort. Laissées de côté : pièces de palissade et tuiles d'eau (doublons de ce qui marche). |
| 26 | Ancienne campagne | Samuel | Bouton discret « Ancienne campagne » sur l'accueil, sa sauvegarde est intacte. |

| 28 | Audit externe (4 déc., ChatGPT) | Samuel | **Fait** : prénoms des statistiques réservés à la clé `STATS_CLE` (secret Cloudflare), chiffres seuls en public ; « Retour » après « S'entraîner contre un bot » rend le vrai menu du duel ; chargement en deux temps (« Jouer » actif en 1,4 s au lieu de 11,7 s à 10 Mbit/s) ; flèche vers le feu et « Glisse le doigt… » au tout début ; objectif et mini-carte séparés à 320 px ; le clavier reste dans les cartes de récit ; mort subite à 13 min. **Gardé** : la demande de prénom au lancement de la campagne (souhait de Samuel), facultative, désormais invisible du public. |

| 29 | Badruk | Samuel (planche du 4 déc.) | **Fait** : héros imprévisible de la campagne. Passe tous les 4 à 10 min environ (parfois pas du tout), marche vers le prince, son nom est toujours affiché. Au contact : un cadeau (or, bois ou pierre, pièces qui volent), un coup de main (chantier fini, deux lanciers, soins) ou une phrase étrange. S'il n'est pas rejoint en 30 s, il repart. Première rencontre : carte de récit « Badruk ». |
| 30 | Vendre ses bâtiments | Samuel (4 déc.) | **Fait** : bouton « Vendre » dans le panneau de chaque bâtiment construit (pas le donjon), campagne et duel. Rend la moitié de tout ce qu'il a coûté, niveaux compris (moins s'il est abîmé, jamais sous 30 %), et la totalité du chantier en cours (« Annuler le chantier » pour un bâtiment pas encore fini). Deux touches pour confirmer, la place est libérée aussitôt, les ressources volent jusqu'à la réserve. Version 10 du protocole. |
| 31 | Formation visible | Samuel (5 déc.) | **Fait** : en bas à gauche, le portrait de chaque recrue en formation (soldats, catapultes, villageois), un anneau doré qui se remplit, les secondes restantes et « ×N » quand plusieurs attendent. Le panneau de la caserne montre aussi la file en images. |
| 32 | Souches et herbe | Samuel (5 déc.) | Les vraies souches s'effacent 40 s après la coupe ; ce qui ressemblait à des souches, c'étaient les touffes de la texture d'herbe, très agrandies au zoom. **Fait** : l'herbe est dessinée plus fine (×0,62) et la minicarte n'affiche plus les arbres coupés. |
| 33 | Musique selon la menace | Samuel (5 déc.) | **Fait** : la musique épique ne joue que si des ennemis sont à moins de ~1300 px du héros ou ~1500 px du donjon (et 12 s après). Nuit calme : seulement les grillons et le feu. Volume de l'épique baissé (0,45 → 0,36). |
| 34 | Armée en rangs, défense au drapeau | Samuel (5 déc.) | **Fait** : les soldats se rangent en formation (lanciers devant, cavaliers, archers derrière), derrière le héros, autour du drapeau ou du lieu ordonné. Au drapeau ou sur un lieu gardé, ils attaquent tout ce qui approche dans ~420 px / ~360 px puis reprennent leur place. |
| 35 | Sélection d'une partie de l'armée | Samuel (5 déc.) | **Fait** : toucher un soldat prend le groupe rangé autour de lui ; le bandeau permet de garder ou retirer un type (lanciers, archers, cavaliers) et de choisir combien (− / +), les plus proches d'abord. Toucher son héros les fait revenir le suivre. |
| 36 | Garnison des tours | Samuel (5 déc.) | **Fait** : on envoie des soldats dans une de ses tours (2 places pour la tour de guet, 3 pour la tour d'archers, 4 pour la tour de pierre). À l'abri, ils tirent d'en haut (archers ×1,15, les autres lancent ×0,6), dessinés sur la tour. Bouton « Faire descendre la garnison ». Si la tour tombe ou est vendue, ils sortent. Remplace l'ancien « un archer envoyé se fond dans la tour ». |
| 37 | La nuit en campagne | Samuel (5 déc.) | **Fait** : le jour dure ~2 min 45 (horloge ralentie ×0,55), un bouton « 🌙 Lancer la nuit » (deux touches) la fait tomber tout de suite ; la nuit, les villageois rentrent dormir à la maison la plus proche ou au donjon (des « z » montent) et repartent à l'aube. En duel, rien ne change : l'horloge est commune aux deux joueurs. Version 11 du protocole. |
| 38 | La ruine du donjon | Samuel (5 déc.) | Les joueurs ne comprenaient pas qu'il faut toucher la ruine. **Fait** : un anneau doré qui respire autour d'elle, une bulle « 👆 Touche la ruine pour la relever », et près d'elle un gros bouton « 🔨 Relever le donjon · 40 bois » (ou « Il faut 40 bois »). |
| 39 | Bannières d'attaque | Samuel (5 déc.), d'après Thronefall | **Fait** : la vague de la nuit est tirée dès le jour ; bannières rouges et « ⚔️ N assaillants cette nuit » là où elle entrera, flèche rouge au bord de l'écran, nombre en pastille sur le bouton 🌙. La nuit, une flèche rouge montre les assaillants hors de l'écran. |
| 40 | Bilan de l'aube | Samuel (5 déc.) | **Fait** : après chaque nuit d'attaque, une carte « Aube du jour N » : assaillants abattus, bâtiments perdus, impôt du matin (qui vole jusqu'à la réserve) ; une étoile si rien n'a été perdu, compteur d'étoiles. |
| 41 | Vibrations | Samuel (5 déc.) | **Fait** : courtes vibrations aux moments forts (chantier fini, recrue, butin, coffre, bâtiment perdu, héros tombé, pillage, brèche, aube). Android seulement (l'iPhone ne les permet pas sur le web). Réglage dans la pause. |
| 42 | Ergonomie mobile | Samuel (5 déc.) | **Fait** : zone de toucher des soldats et villageois ≈ 34 px d'écran quel que soit le zoom ; minicarte repliable en boussole (repliée d'office sur téléphone) ; objectif sur une ligne ; bouton 🌙 dans la barre du bas ; panneaux en 16 px, boutons de 48 px, longues explications repliées sur deux lignes (un toucher les déplie). |
| 43 | Escouades | Samuel (5 déc.), d'après Bad North | **Fait** : dans le bandeau de sélection, « Escouade 1 2 3 » enregistre le groupe ; des boutons ronds à droite le rappellent d'une touche. En campagne, le temps ralentit (×0,35) pendant qu'on choisit où envoyer ses soldats. |
| 44 | Faune | Samuel (5 déc.) | Les sangliers et les ours de l'ancienne campagne n'avaient pas été repris. **Fait** : 4 sangliers près de la colline, une bête près d'un coffre sur deux (sanglier près du hameau, ours au-delà de 3 500 px), 18 en tout. Elles flânent autour de leur gîte, chargent à 240 px et ne poursuivent pas au-delà de 480 px. Sanglier 55 PV, 5 or ; ours 200 PV, 14 or. Carte de première rencontre. |
| 45 | Le destrier | Samuel (5 déc.) | **Fait** : le destrier du père, caché dans une clairière à ~3 km du hameau, avec un vieil écuyer ; une fois monté, le prince va 35 % plus vite pour toute la campagne. Dessin provisoire (le cavalier vert) en attendant une planche de cheval. |
| 46 | Badruk, 3e rencontre | Samuel (5 déc.) | **Fait** : à la troisième rencontre, sa vieille bourse : +10 or à chaque aube pour toute la campagne. Version 12 du protocole. |

## Campagne solo (nouvelle, sur le moteur du duel) — état au 4 décembre
- `duel/campagne.js` : la salle de campagne (chapitres, objectifs, cages, avant-poste, fort de Corvin à palissades de pierre, sortie du baron, acte II avec ponts effondrés, lanternes, moulin à eau, repaire des Écorcheurs, mode libre). Sauvegarde automatique + sauvegarde de l'aube.
- `duel/recit.js` : l'écran de la campagne (cartes de récit qui mettent en pause, bandeau de chapitre, objectifs discrets dans un coin, ruine à relever, errants à leurs feux, limites des terres connues, pause, victoire).
- 9 chapitres : I. Les cendres · Le hameau · Les captifs (Elia) · Le seigneur (Brun) · L'avant-poste · Le vieux capitaine (Aldric) · La reconquête — II. Au-delà du fleuve · Les Écorcheurs. Puis « Ton fief ».
- Les alliés libérés (Elia, Brun, Aldric) suivent l'armée, ne comptent pas dedans et se relèvent au donjon 30 s après être tombés. Brun : soldats +20 % de vie. Aldric : armée +6.

## Protocole de vérification avant chaque publication
1. **Tailles** : `python3 outils/verif_tailles.py` (serveur local lancé à la racine). Cibles : héros = 1,00 ; villageois, soldats, pillards = 0,82 à 0,95 du héros. Le script sort en erreur au-delà de 8 % d'écart.
2. **Déplacements** : simulation de 45 min contre le bot ; aucun villageois immobile, chaque enceinte a une porte.
3. **Partie complète** : bot contre bot, une partie se termine entre 12 et 18 min ; écran de fin affiché.
4. **Sauvegardes du solo** : l'ancienne campagne se recharge ; la nouvelle campagne se sauvegarde et reprend.
5. **Captures téléphone** (390 × 844) de chaque écran touché, regardées avant d'annoncer.
6. **Réseau** : deux navigateurs sur le vrai serveur, le second rejoint par le code, les deux voient la même partie.
7. **Campagne** : `node outils/sim_campagne.mjs 150` sur plusieurs graines (`GRAINE=11`…) : chaque partie va jusqu'à « VICTOIRE FINALE », villageois bloqués < 5 % des contrôles. Puis `python3 outils/test_campagne.py 12 8` : la campagne jouée en accéléré dans le navigateur, une capture par chapitre, zéro erreur de page.

## Règle d'or : un seul jeu
- Solo et duel partagent **les mêmes systèmes**, écrits une seule fois dans `duel/` (modules communs `monde.js`, `regles.js`, `combat.js`, utilisés aussi par le serveur `serveur/`).
- Le dessin de base (planches, arbres, feu, son, cartes) reste dans `index.html`, partagé par les deux modes.
- Chaque nouveau mécanisme est expliqué par une carte pédagogique la première fois (principe hérité de Mala Luna).

## Orientation des bâtiments (4 déc.)
- 4 orientations : face, face en miroir, dos, dos en miroir (`o` = 0 à 3 dans `S.bat`). Par défaut tournés vers le donjon ; bouton « ⇆ Façade » à la pose.
- Vues de dos : `a/bat/<nom>-dos.webp`, déclarées dans `DOS` (`duel/royaume.js`). Sans vue de dos, la face est retournée. Cahier des charges : `outils/VUES-DE-DOS.md`.
- Un errant garde son apparence en devenant villageois (`skinErrant`, transmis dans `vilCompact`).

## Ordres aux recrues (décidé le 3 déc., solo et duel)
- On touche une recrue (villageois ou soldat), puis un lieu ou un bâtiment.
- Arrivée selon l'endroit : arbre/rocher/filon → elle y récolte ; chantier → elle construit ; tour → elle s'y poste ; ailleurs → elle garde l'endroit.

## Duel
- Duel à 2, face à face, carte aléatoire (forêts, rochers, filons d'or en périphérie, une rivière avec ses ponts). Pas de Corvin. Victoire : prendre le donjon adverse.
- Serveur : Cloudflare Worker + Durable Object (`serveur/`) ; si un joueur s'absente, son royaume continue. Rejoindre par lien + code à 4 lettres. Chat avec messages rapides.
- Réglages : taille de carte, brouillard, pillards (gardent les filons, raids certaines nuits).
- Bouton Duel visible avec `?duel`. Duel contre un bot hors ligne : `?bot`.

### Héros (couleur reprise par les troupes)
| Héros | Couleur | Atout |
|---|---|---|
| Le Prince | bleu | constructions moins chères |
| L'Archère des Lisières | vert | archers portée + |
| Le Chevalier des Marches | rouge | lanciers plus robustes |
| La Duchesse | violet/or | impôt +20 % |

## Solo — campagne
- Histoire : prince déchu par le baron Corvin, part d'une ruine pour rebâtir son royaume. Cinématique d'ouverture, phrase finale « Ce n'est pas le nom ou les richesses qui font un prince, mais la grandeur de son âme ».
- Campagne en actes : acte I (reconquête jusqu'à Corvin), acte II (le fleuve), puis mode libre. Dynastie : plus tard.
