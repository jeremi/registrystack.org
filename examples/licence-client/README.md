# Licence client

A program that lists the licences in the [licence register](../licence-register/) and asks to reinstate the suspended one. `reinstate.mjs` and `reinstate.py` do the same in Node.js and Python.

The licence stays suspended until a colleague approves and the register applies the change.

## What you need

- A fresh installation of [rstack v0.63.0](https://docs.registrystack.org/v/0.63.0/configure/run-a-project-with-rstack-dev/). Keep any earlier installation and its data separate.
- Docker, running
- `jq`
- Node.js 24.11 or later, or Python 3.11 or later with [uv](https://docs.astral.sh/uv/)

## Run it

In the `licence-register` folder, start the register and connect to it:

```sh
rstack install breg casework
rstack dev check .
rstack dev start .
source ../licence-client/connect.sh &&
  cd ../licence-client
```

`connect.sh` asks rstack for the register's address and a token for the officer. The token lasts up to one hour or until the run ends. Keep its file private.

If two versions share this machine, put the new executable directory first on your PATH. Set `install_root` and `bin_dir` to the directories you chose for 0.63. Pass both options to every `rstack` command, including when you stop the register. From `licence-register`, use the commands below in place of the default ones.

Si deux versions coexistent sur ce poste, placez le nouveau répertoire des exécutables en tête de votre PATH. Affectez à `install_root` et à `bin_dir` les chemins choisis pour la version 0.63. Précisez les deux options à chaque commande `rstack`, y compris pour arrêter le registre. Depuis `licence-register`, lancez les commandes suivantes à la place de celles indiquées plus haut.

```sh
rstack --install-root "$install_root" --bin-dir "$bin_dir" install breg casework
rstack --install-root "$install_root" --bin-dir "$bin_dir" dev check .
rstack --install-root "$install_root" --bin-dir "$bin_dir" dev start .
source ../licence-client/connect.sh --install-root "$install_root" --bin-dir "$bin_dir" &&
  cd ../licence-client
```

With Node.js:

```sh
npm --prefix . install @registrystack/client-node@0.63.0
node reinstate.mjs
```

With Python:

```sh
uv venv &&
  uv pip install registry-stack-client==0.63.0
uv run --no-project python reinstate.py
```

`output.txt` holds the output of a run with the 0.63 development build. The order of the licences and the proposal's ID can differ.

Run a program again and it prints the same proposal. The key is built from the licence and its revision, so a repeat doesn't open a second one.

When you finish, return to `licence-register`. For the default installation, run `rstack dev stop`. For a separate installation use the command below.

Pour arrêter le registre, revenez dans `licence-register`. Avec les répertoires par défaut, lancez `rstack dev stop`. Si vous avez choisi d’autres répertoires, utilisez cette commande.

```sh
rstack --install-root "$install_root" --bin-dir "$bin_dir" dev stop
```

## Limits

- All data is synthetic.
