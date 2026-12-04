# Vues de dos des bâtiments — cahier des charges

Chaque bâtiment a 4 orientations : face, face en miroir, dos, dos en miroir. Le jeu tourne
automatiquement chaque bâtiment vers le donjon ; le bouton « ⇆ Façade » change l'orientation à la pose.
Il manque seulement **la vue de dos** de chaque image (16 images).

## Règles
- Même bâtiment, **tourné de 180°** : on voit l'arrière. L'entrée (porte, ouverture) est cachée ou tournée vers le **haut-droite**.
- **Même cadrage que l'image de face** : même taille d'image, même socle hexagonal au même endroit, même échelle, même hauteur.
- Même angle de caméra (vue trois-quarts plongeante), même style peint, mêmes matériaux et couleurs.
- La lumière reste celle du monde : elle vient du **même côté de l'image** que sur la vue de face.
- **Fond transparent** (PNG), aucun décor, aucun texte, aucune ombre hors du socle.
- Nom du fichier : le nom de l'image de face + `-dos` (ex. `maison-1-dos.png`).

Une fois les images reçues : les convertir en `a/bat/<nom>-dos.webp` et ajouter `<nom>` (ex. `'bat/maison-1'`)
dans l'ensemble `DOS` de `duel/royaume.js`.
