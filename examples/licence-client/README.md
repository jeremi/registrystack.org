# Licence client

A program that lists the licences in the [licence register](../licence-register/) and asks to reinstate the suspended one. `reinstate.mjs` and `reinstate.py` do the same in Node.js and Python.

The licence stays suspended until a colleague approves.

## What you need

- The licence register, running
- `jq`
- Node.js 24.11 or later, or Python 3.11 or later with [uv](https://docs.astral.sh/uv/)

## Run it

In the `licence-register` folder, start the register and connect to it:

```sh
rstack dev start .
source ../licence-client/connect.sh
cd ../licence-client
```

`connect.sh` asks rstack for the register's address and a token for the officer. The token is valid for one hour. Keep its file private.

With Node.js:

```sh
npm --prefix . install @registrystack/client-node@0.60.0
node reinstate.mjs
```

With Python:

```sh
uv venv &&
  uv pip install registry-stack-client==0.60.0
uv run --no-project python reinstate.py
```

`output.txt` holds the output of one run. The order of the licences and the proposal's ID can differ.

Run a program again and it prints the same proposal. The key is built from the licence and its revision, so a repeat doesn't open a second one.

## Limits

- All data is synthetic.
- The program reuses its key while the licence keeps the same revision. To ask again after a rejection, use a new key.
