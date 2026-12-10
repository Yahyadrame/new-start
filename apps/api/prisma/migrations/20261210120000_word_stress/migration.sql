-- NS-312 : accent tonique des mots. Ajout seul, colonne facultative.
ALTER TABLE "Word" ADD COLUMN "stress" TEXT;
