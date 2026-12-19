-- Étendre seulement : nouvelle table des expressions du jour, avec 30 expressions de départ.
CREATE TABLE "Surprise" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "expression" TEXT NOT NULL,
    "meaningFr" TEXT NOT NULL,
    "example" TEXT NOT NULL,
    "exampleFr" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Surprise_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Surprise" ("expression", "meaningFr", "example", "exampleFr", "updatedAt") VALUES
    ('Break a leg', 'Bonne chance', 'You have an exam today? Break a leg!', 'Tu as un examen aujourd''hui ? Bonne chance !', CURRENT_TIMESTAMP),
    ('No worries', 'Pas de souci', 'No worries, take your time.', 'Pas de souci, prends ton temps.', CURRENT_TIMESTAMP),
    ('I''m on my way', 'J''arrive', 'Don''t start without me, I''m on my way.', 'Ne commencez pas sans moi, j''arrive.', CURRENT_TIMESTAMP),
    ('It''s up to you', 'C''est toi qui vois', 'Pizza or rice? It''s up to you.', 'Pizza ou riz ? C''est toi qui vois.', CURRENT_TIMESTAMP),
    ('Hang in there', 'Tiens bon', 'Only two days left. Hang in there!', 'Plus que deux jours. Tiens bon !', CURRENT_TIMESTAMP),
    ('My bad', 'C''est ma faute', 'I forgot to call you, my bad.', 'J''ai oublié de t''appeler, c''est ma faute.', CURRENT_TIMESTAMP),
    ('Sounds good', 'Ça me va', 'Eight o''clock? Sounds good.', 'Huit heures ? Ça me va.', CURRENT_TIMESTAMP),
    ('I''m starving', 'Je meurs de faim', 'Let''s eat, I''m starving.', 'Mangeons, je meurs de faim.', CURRENT_TIMESTAMP),
    ('Take it easy', 'Vas-y doucement', 'You just got home, take it easy.', 'Tu viens de rentrer, vas-y doucement.', CURRENT_TIMESTAMP),
    ('Never mind', 'Laisse tomber', 'Never mind, I found my keys.', 'Laisse tomber, j''ai trouvé mes clés.', CURRENT_TIMESTAMP),
    ('I''ll let you know', 'Je te tiens au courant', 'I''ll let you know tonight.', 'Je te tiens au courant ce soir.', CURRENT_TIMESTAMP),
    ('That makes sense', 'C''est logique', 'You were tired? That makes sense.', 'Tu étais fatigué ? C''est logique.', CURRENT_TIMESTAMP),
    ('I''m not sure yet', 'Je ne sais pas encore', 'I''m not sure yet, maybe Saturday.', 'Je ne sais pas encore, peut-être samedi.', CURRENT_TIMESTAMP),
    ('Long time no see', 'Ça fait longtemps', 'Hey Sam, long time no see!', 'Salut Sam, ça fait longtemps !', CURRENT_TIMESTAMP),
    ('Catch you later', 'À plus tard', 'I have to go. Catch you later.', 'Je dois y aller. À plus tard.', CURRENT_TIMESTAMP),
    ('It''s not a big deal', 'Ce n''est pas grave', 'We missed the bus, it''s not a big deal.', 'On a raté le bus, ce n''est pas grave.', CURRENT_TIMESTAMP),
    ('I''m in', 'Je suis partant', 'A walk after lunch? I''m in.', 'Une balade après le déjeuner ? Je suis partant.', CURRENT_TIMESTAMP),
    ('Give me a hand', 'Donne-moi un coup de main', 'Can you give me a hand with this box?', 'Tu peux me donner un coup de main avec ce carton ?', CURRENT_TIMESTAMP),
    ('Keep in touch', 'On reste en contact', 'Have a good trip and keep in touch.', 'Bon voyage, et on reste en contact.', CURRENT_TIMESTAMP),
    ('It''s on me', 'C''est moi qui paie', 'Put your wallet away, it''s on me.', 'Range ton portefeuille, c''est moi qui paie.', CURRENT_TIMESTAMP),
    ('Figure it out', 'Trouver la solution', 'Don''t panic, we''ll figure it out.', 'Pas de panique, on va trouver la solution.', CURRENT_TIMESTAMP),
    ('I''m broke', 'Je suis fauché', 'No cinema for me, I''m broke.', 'Pas de cinéma pour moi, je suis fauché.', CURRENT_TIMESTAMP),
    ('Call it a day', 'S''arrêter là pour aujourd''hui', 'It''s late, let''s call it a day.', 'Il est tard, arrêtons-nous là.', CURRENT_TIMESTAMP),
    ('You bet', 'Bien sûr', 'Are you coming? You bet!', 'Tu viens ? Bien sûr !', CURRENT_TIMESTAMP),
    ('I''m running late', 'Je suis en retard', 'Start the meeting, I''m running late.', 'Commencez la réunion, je suis en retard.', CURRENT_TIMESTAMP),
    ('Help yourself', 'Sers-toi', 'There''s juice in the fridge, help yourself.', 'Il y a du jus au frigo, sers-toi.', CURRENT_TIMESTAMP),
    ('So far so good', 'Jusqu''ici tout va bien', 'How''s the new job? So far so good.', 'Et le nouveau travail ? Jusqu''ici tout va bien.', CURRENT_TIMESTAMP),
    ('I can''t make it', 'Je ne pourrai pas venir', 'Sorry, I can''t make it on Friday.', 'Désolé, je ne pourrai pas venir vendredi.', CURRENT_TIMESTAMP),
    ('Cheer up', 'Courage, souris', 'Cheer up, it''s almost the weekend.', 'Courage, c''est bientôt le week-end.', CURRENT_TIMESTAMP),
    ('Good for you', 'Bravo, tant mieux pour toi', 'You passed? Good for you!', 'Tu as réussi ? Bravo !', CURRENT_TIMESTAMP);
