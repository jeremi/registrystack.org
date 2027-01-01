# Licence register

A register of surveyors' licences in the fictional country of Solmara. A licence is suspended. An officer asks to reinstate it, and the register changes the licence only after a colleague approves.

One run shows four things:

1. The register refuses a direct edit of a licence.
2. Registry Casework refuses the officer who tries to review their own request.
3. A colleague approves, and the register applies the change.
4. The history keeps the suspended and the active version.

The last step registers a second licence, `SUR-0043`, and leaves it suspended for you to try.

## What you need

- A fresh installation of [rstack v0.63.0](https://docs.registrystack.org/v/0.63.0/configure/run-a-project-with-rstack-dev/). Keep any earlier installation and its data separate.
- Docker, running

## Start and stop

Run these commands in this folder.

```sh
rstack install breg casework
rstack dev check .
rstack dev start .
```

The first start runs the steps in `journeys.yaml`. Look for `Journey reinstate-a-licence passed`. Stopping keeps the local data.

Run `rstack dev stop` in the same folder when you finish.

## Limits

- All data is synthetic.
- The rule covers edits. An officer can still register a new licence that is already active.
- No action suspends a licence.
- If you change what reviewers see, run `rstack casework provider refresh ./casework --provider-id licences --breg-project ./registry --action-id reinstate-licence`. Review the changes before running the command again with `--apply`.

## Saved responses

In the repository, `responses/` holds real requests and responses from a run. `captured.json` gives the release and the date. `as` names the person in `journeys.yaml` who sent the request. The files leave out every header except `Content-Type`. `list-licences.txt` is the output of `rstack breg list licences --as officer` in another run, after the review.

`supervisor-reads-who-approved.json` comes from a separate run that also named a supervisor for the team. This project names none, so you cannot repeat that request without adding one.

`edit-without-the-policy.json` comes from a smaller project with the register only. It has no `mutationPolicy`, so the same edit returns 200. The licence identifiers differ between runs.
