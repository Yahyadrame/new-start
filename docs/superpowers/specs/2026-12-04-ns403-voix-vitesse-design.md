# NS-403 : une voix par personnage et vitesse réglable

> Voix par personnage retirées après essai (trop robot). En place : voix par défaut et une seconde voix britannique au plus, hauteur intacte. La vitesse et le silence restent.

## Besoin
Après essai de « Regarder » sur téléphone : conversation trop rapide, une seule voix, vitesse à régler (porteur, 04/12).

## Choix
- **A, retenue : voix du téléphone** (0 €, résultat variable selon l'appareil).
- B, écartée pour l'instant : fichiers audio fabriqués à l'avance (plus naturels, peut-être payants, plus longs). À reprendre si A ne convainc pas.

## Comportement
- Chaque personnage garde sa hauteur de voix et, si le téléphone a plusieurs voix anglaises, sa propre voix.
- Vitesse : 0,5×, 0,75×, 1×, 1,25×, 1,5×, 2×. Départ à 0,75×.
- Environ 1 s de silence entre deux répliques ; Pause, Précédente et Suivante l'interrompent.
- La liste de vitesses est un `<select>` natif (choix technique : un toucher au lieu de cycler sur six valeurs).
- « Écouter » des cartes part aussi à 0,75×.

## Limites
L'appareil ne dit pas si une voix est masculine ou féminine : un personnage peut recevoir une voix qui ne lui va pas.

## Hors périmètre
Mémorisation de la vitesse, fichiers audio, changement d'API.
