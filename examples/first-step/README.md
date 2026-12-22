# First step

A register of surveyors' licences in the fictional country of Solmara, on its own. An officer registers a licence, reads it, then tries to edit it directly. The register refuses the edit.

The two lines that refuse it are in `registry.yaml`:

```yaml
mutationPolicy:
  patch: proposal-required
```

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
