# Licence letter

A letter that tells a surveyor in the fictional country of Solmara that their licence is active again. Registry Document Generation combines a Typst template with the licence data and returns a PDF.

One run shows two things:

1. An application sends the data and gets the letter.
2. Registry Document Generation refuses a request without the holder's name.

## What you need

- A fresh installation of [rstack v0.63.0](https://docs.registrystack.org/v/0.63.0/configure/run-a-project-with-rstack-dev/). Keep any earlier installation and its data separate.

## Start and stop

Run these commands in this folder.

```sh
rstack install document-generation
rstack dev check .
rstack dev start .
```

The first start runs the steps in `journeys.yaml`. Look for `Journey reinstatement-letter passed`.

`make-letter.sh` shows how an application can turn the latest revision of a licence into a request. It needs `curl` and `jq`.

Run `rstack dev stop` in the same folder when you finish.

## Limits

- All data is synthetic.
- The application asks for the letter. Neither the register nor the review does.
- The letter has no digital seal.

## Saved responses

The repository records the original run’s release and date in `licence-register/responses/captured.json`.

In the repository, `responses/` holds two real requests and their responses from one run. `letter-page-1.png` is the page of the PDF. `as` names the person in `journeys.yaml` who sends the request. The files leave out every header except `Content-Type`.
