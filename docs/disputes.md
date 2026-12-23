# D'une évaluation contestée à un ancrage

F-62 et ADR 0013 (« Contestation ») ; règles des ancrages dans `specs/docs/prompts.md` et
`specs/docs/content-validation.md`.

L'export contient des réponses réelles. Il ne se commite pas, ne se colle pas dans une
conversation ou un ticket, et se garde hors du dépôt. `.gitignore` écarte
`talk-contestations-*.json` et `disputes/`, mais pas un fichier renommé.

1. Dans l'application, marquer « Injuste » (sur le feedback ou dans l'historique), puis Réglages,
   « Exporter les évaluations contestées ».
2. Générer les brouillons :

   ```bash
   pnpm disputes:draft ~/Downloads/talk-contestations-AAAA-MM-JJ.json
   ```

   Le script ne recopie aucun texte de l'export : les fiches du corpus sont relues dans
   `content/`, le reste est marqué « À RÉÉCRIRE ».

3. Réécrire chaque « À RÉÉCRIRE » en gardant le défaut contesté (longueur, ton, structure), avec
   des personnes et des entreprises fictives. Aucun nom, lieu, client, chiffre ou tournure
   reconnaissable. Ce qui vient du carnet est réécrit en entier, contexte compris.
4. Pour une joute, `disputedTurn` indique le tour contesté : le retirer après la réécriture.
5. Coller le brouillon dans le fichier indiqué (`packages/prompts/src/<...>/anchors.ts`), avec un
   `id` propre à la liste.
6. Noter avant usage : par toi (`gradedBy: "user"`), ou en double notation à l'aveugle (skill
   `grade-anchors`, `gradedBy: "agent-consensus"`). Ne pas partir des notes contestées. Tant que
   l'ancrage reste `claude-proposal` et sans notes, il n'est pas utilisable.
7. Supprimer l'export une fois les ancrages notés.

Un ancrage ajouté modifie le jeu de test d'un prompt : suivre le skill `edit-prompt` avant de
fusionner (appels API, donc coût).
