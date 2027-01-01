# Licence notice

A notice that tells a surveyor in the fictional country of Solmara that their licence is active again, in English or French.

1. An application sends the English notice. Registry Notifications answers `202`, which means queued.
2. The application repeats the request with the same `Idempotency-Key` and gets the same message ID.
3. The French notice gets its own key because it is a separate message.
4. The test gateway reports that it delivered the English notice.

## What you need

- A fresh installation of [rstack v0.63.0](https://docs.registrystack.org/v/0.63.0/configure/run-a-project-with-rstack-dev/). Keep any earlier installation and its data separate.
- Docker, running

## Start and stop

Run these commands in this folder.

```sh
rstack install notifications
rstack dev check .
rstack dev start .
```

The first start runs the steps in `journeys.yaml`. Look for `Journey tell-the-holder passed`. Stopping keeps the local data.

Run `rstack dev stop` in the same folder when you finish.

## Send the same request twice

The keys in `journeys.yaml` are fixed for the local test. An application generates a random key for each new notice. Keep names, email addresses and licence, case, record and revision numbers out of keys.

While the project is running, try `send-notice.sh` with Bash, curl, jq and OpenSSL.
Use `rstack dev status .` to find the run ID. Replace `RUN_ID` in both commands.

```sh
rstack dev status RUN_ID
rstack dev token RUN_ID --as application
```

Set `NOTIFICATIONS_URL` to the local URL after `notifications` in the status report.
Set `HEADER_FILE` to the private file path after `notifications headers` in the token report.
Use this synthetic revision to send a new English notice, retry it and send a separate French notice.

```sh
history_json='{"items":[{"createdAt":"2026-12-22T12:00:00Z",
  "domainData":{"holder":"Amina Diallo","reference":"SUR-0042","status":"active"}}]}'
printf '%s\n' "$history_json" | bash send-notice.sh "$NOTIFICATIONS_URL" "$HEADER_FILE" en
printf '%s\n' "$history_json" | bash send-notice.sh "$NOTIFICATIONS_URL" "$HEADER_FILE" en
printf '%s\n' "$history_json" | bash send-notice.sh "$NOTIFICATIONS_URL" "$HEADER_FILE" fr
```

Compare the three message IDs. The first two match. The third is different.
Before sending, the script saves the request and its key in `.notice/request-en.json` and `.notice/request-en.key` (or `request-fr.json` and `request-fr.key`).
Pass a different folder as the fourth argument for a new notice, even if the text is identical.

If the reply is lost, repeat the same command with the same input and caller. The script refuses a different request for a saved key. If the files are lost or the service returns `410`, check the original submission before sending again.

### Essayer en français

Lancez le projet avec les commandes ci-dessus. Relevez l’identifiant avec `rstack dev status .` et remplacez `RUN_ID` dans les commandes `status` et `token`.
Utilisez l’adresse locale de `notifications` pour `NOTIFICATIONS_URL` et le chemin du fichier privé indiqué après `notifications headers` pour `HEADER_FILE`.

Avec les données fictives de `history_json`, répétez la commande qui se termine par `fr`. Vous devez retrouver le même identifiant de message. Si la réponse se perd, gardez la même requête, le même compte et le même dossier.
Pour un nouvel avis, passez un nouveau dossier en quatrième argument. Le script génère une clé aléatoire par avis. N’y mettez aucune donnée personnelle ni aucun numéro de licence, de dossier, de fiche ou de révision.
En cas de perte des fichiers ou de réponse `410`, vérifiez le résultat du premier envoi avant de recommencer.

## Limits

- All data is synthetic.
- The notice goes to a test gateway on your computer. No real message leaves it.
- The application asks for the notice. Neither the register nor the review does.

`providers/mail-gateway/` is based on the `sms-gateway` example in the Notifications starter.

## Saved responses

The repository records the original run’s release and date in `licence-register/responses/captured.json`. The English retry reuses its saved key. The French notice has a separate key.

In the repository, `responses/` holds real requests and responses. `as` names the person in `journeys.yaml` who sends the request. The files leave out every header except `Content-Type` and `Idempotency-Key`.

`same-key-other-content.json` is not in `journeys.yaml`. It uses the key of the English notice with another date, and gets `409`.
