# Licence register with signed answers

The [licence register](../licence-register/) with Registry Evidence added. A planning office asks if a surveyor's licence is active. Registry Evidence reads the status in the register and returns a signed yes or no. The office does not receive the licence record.

The run asks the same question twice. The answer is `false` while the licence is suspended and `true` after a colleague approves the change.

## What you need

- [rstack](https://docs.registrystack.org/configure/run-a-project-with-rstack-dev/) with the Base Registry Engine (`breg`), Registry Casework (`casework`) and Registry Evidence (`evidence`) products
- Docker, running

## Start and stop

From the `examples` folder:

```sh
rstack dev start licence-evidence
rstack dev stop licence-evidence
```

The first start runs the steps in `journeys.yaml`. Stopping keeps the local data.

## Limits

- All data is synthetic.
- The answer reads the stored status. It does not check an expiry date.
- The rule on changes covers edits. An officer can still register a new licence that is already active.
- No action suspends a licence.
- If you change the action or what the reviewer sees, generate the schema again with `rstack breg generate schemas`. Then copy the schema and its two digests into the Casework project.

## Saved responses

`responses/` holds the two signed answers from one run. `response.body` is the signed form. `decodedPayload` is the same payload, decoded for reading. `signing-key.json` is the public key that the service returned in that run. `as` names the person in `journeys.yaml` who sent the request. The files leave out every header except `Content-Type`.
