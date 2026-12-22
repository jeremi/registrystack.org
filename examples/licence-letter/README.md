# Licence letter

A letter that tells a surveyor in the fictional country of Solmara that their licence is active again. Registry Render combines a Typst template with the licence data and returns a PDF.

One run shows two things:

1. An application sends the data and gets the letter.
2. Registry Render refuses a request without the holder's name.

## What you need

- [rstack](https://docs.registrystack.org/configure/run-a-project-with-rstack-dev/) with the Registry Render (`render`) product

## Start and stop

In this folder:

```sh
rstack dev start .
rstack dev stop
```

The first start runs the steps in `journeys.yaml`. Look for `Journey reinstatement-letter passed`.

`make-letter.sh` shows how an application can turn the latest revision of a licence into a request. It needs `curl` and `jq`.

## Limits

- All data is synthetic.
- The application asks for the letter. Neither the register nor the review does.
- The letter has no digital seal.

## Saved responses

In the repository, `responses/` holds two real requests and their responses from one run. `letter-page-1.png` is the page of the PDF. `as` names the person in `journeys.yaml` who sends the request. The files leave out every header except `Content-Type`.
