# Licence register with signed answers

The [licence register](../licence-register/) with Registry Evidence added. A planning office asks if a surveyor's licence is active. Registry Evidence reads the status in the register and returns a signed yes or no. The office does not receive the licence record.

The run asks the same question twice. The answer is `false` while the licence is suspended and `true` after the register applies the approved change.

## What you need

- A fresh installation of [rstack v0.63.0](https://docs.registrystack.org/v/0.63.0/configure/run-a-project-with-rstack-dev/). Keep any earlier installation and its data separate.
- Docker, running

## Start and stop

Run these commands in this folder.

```sh
rstack install breg casework evidence
rstack dev check .
rstack dev start .
```

The first start runs the steps in `journeys.yaml`. Stopping keeps the local data.

Run `rstack dev stop` in the same folder when you finish.

## Limits

- All data is synthetic.
- The answer reads the stored status. It does not check an expiry date.
- The rule on changes covers edits. An officer can still register a new licence that is already active.
- No action suspends a licence.
- If you change what reviewers see, run `rstack casework provider refresh ./casework --provider-id licences --breg-project ./registry --action-id reinstate-licence`. Review the changes before running the command again with `--apply`.

## Saved responses

The repository records the original run’s release and date in `licence-register/responses/captured.json`.

In the repository, `responses/` holds the two signed answers from one run. `response.body` is the signed form. `decodedPayload` is the same payload, decoded for reading. `signing-key.json` is the public key that the service returned in that run. `as` names the person in `journeys.yaml` who sent the request. The files leave out every header except `Content-Type`.
