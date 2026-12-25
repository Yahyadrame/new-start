# NS-071 et NS-081 : accords vocaux et photos

Validé par le porteur du projet le 25/12.

## But

Avant le lancement, chacun peut reprendre ses accords, les mineurs n'ont pas de photos lues et
l'export contient ce que l'IA a vu dans les photos.

## Trois petites PR

1. **Mineurs (NS-081)** : pas de lecture des photos avant la majorité (`isAdult`, qui attend
   19 ans d'écart d'année) ni si l'année de naissance manque. La photo part quand même.
   `GET /onboarding/photo-consent` ajoute `allowed` ; à `false`, l'appli ne demande rien.
2. **Retrait (NS-071)** : deux interrupteurs dans Profil › Mes données. Le retrait ne supprime
   pas les vocaux déjà envoyés (ils expirent à 30 jours).
3. **Export (NS-081)** : `mediaDescription` ajouté à `/me/export`.

## Approches pour les mineurs

- A, pas de lecture (retenue) : simple et prudente.
- B, accord d'un parent : un parcours de plus et un avis juridique.
- C, décider plus tard : le risque reste jusqu'à la production.

## Hors périmètre

Transfert hors UE, contrat Groq, essai du refus des images sur le vrai modèle.
