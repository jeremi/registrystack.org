# First step

A register of surveyors' licences in the fictional country of Solmara, on its own. An officer registers a licence, reads it, then tries to edit it directly. The register refuses the edit.

The two lines that refuse it are in `registry.yaml`:

```yaml
mutationPolicy:
  patch: proposal-required
```

The officer gets 400, because the change needs a proposal. A person who may not edit licences at all gets 403.

## What you need

- [rstack](https://docs.registrystack.org/configure/run-a-project-with-rstack-dev/) with the Base Registry Engine (`breg`) product
- Docker, running

## Start and stop

In this folder:

```sh
rstack dev start .
rstack dev stop
```

The first start runs the steps in `journeys.yaml`. Look for `Journey first-licence passed`. Stopping keeps the local data.

## Limits

- All data is synthetic.
- The rule covers edits. An officer can still register a new licence that is already active.
- No action changes a licence here. The [licence register](../licence-register/) adds one, with a review.

## Saved output

In the repository, `responses/` holds what the runs on v0.60.0 printed, without paths, keys and log lines. `list-licences.txt` is the output of `rstack breg list licences --as officer`. `edit-the-record-directly.json` is the refused edit in the same register.

- `start-without-the-rule.txt` is the run without the two lines above.
- `add-a-clerk.diff` adds a clerk who can read licences and cannot change them. The test then passes.
- `let-the-clerk-edit.diff` gives the clerk permission to edit. `start-when-the-clerk-may-edit.txt` is the result.
