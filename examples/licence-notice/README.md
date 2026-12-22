# Licence notice

A notice that tells a surveyor in the fictional country of Solmara that their licence is active again, in English or French.

One run shows three things:

1. An application sends the notice. Registry Messaging answers `202`, which means queued.
2. The application repeats the request with the same `Idempotency-Key` and gets the same message.
3. The test gateway reports that it delivered the notice.

## What you need

- [rstack](https://docs.registrystack.org/configure/run-a-project-with-rstack-dev/) with the Registry Messaging (`messaging`) product
- Docker, running

## Start and stop

In this folder:

```sh
rstack dev start .
rstack dev stop
```

The first start runs the steps in `journeys.yaml`. Look for `Journey tell-the-holder passed`. Stopping keeps the local data.

`send-notice.sh` shows how an application can turn the latest revision of a licence into a request. It needs `curl` and `jq`.

## Limits

- All data is synthetic.
- The notice goes to a test gateway on your computer. No real message leaves it.
- The application asks for the notice. Neither the register nor the review does.

`providers/` comes unchanged from the Messaging starter of the release, where the folder is called `sms-gateway`.

## Saved responses

In the repository, `responses/` holds real requests and responses. `as` names the person in `journeys.yaml` who sends the request. The files leave out every header except `Content-Type` and `Idempotency-Key`.

`same-key-other-content.json` is not in `journeys.yaml`. It uses the key of the English notice with another date, and gets `409`.
