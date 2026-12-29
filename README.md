# @dradai/dsh-web-toolkit

English | [中文](README.zh.md)

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.2%20%7C%200.4.0--rc.1%20%7C%200.4.1--alpha.1-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

A DeepSeek Harness bundle that provides three independently toggleable components for DSH Web: Close DSH Web, Restart DSH Web, and Check for updates.

## Compatibility

| Item | Value |
|---|---|
| DSH (`engines.dsh`) | `^0.3.0-rc.2 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| Verified DSH | `0.3.0-rc.2`, `0.4.0-rc.1`, `0.4.0-rc.2`, `0.4.1-alpha.1` |
| Node.js | 24 |

## Screenshots

**Three independent components** — each has its own title, description, and icon in Plugins:

![Components](docs/screenshots/en/components.png)

**Account menu** — Restart above Sign out and Close DSH Web below it:

![Account menu](docs/screenshots/en/account-menu.png)

**Close DSH Web** — confirmation dialog and the closed state:

![Close confirmation](docs/screenshots/en/close-confirm.png)

![Closed](docs/screenshots/en/closed.png)

**Check for updates** — button beside Current version and the result after upgrading with an incompatible plugin skipped:

![Update available](docs/screenshots/en/update-available.png)

![Update done](docs/screenshots/en/update-done.png)

## Installation

From GitHub:

```sh
dsh plugin --profile web add github:DraDai/dsh-web-toolkit
```

From a local checkout (install the bundle's component dependencies first):

```sh
pnpm install
dsh plugin --profile web add /path/to/dsh-web-toolkit
```

The bundle depends on three local component packages under `packages/`; package managers install them with the bundle, and each component loads only while its row is enabled. If the older standalone `@dradai/dsh-web-restart` or `@dradai/dsh-web-updater` plugins are installed, remove them first: they add the same menu items and routes and would duplicate entries.

## Components

Open **Plugins → DSH Web 工具集** to enable or disable each component independently. Each component has its own title, description, icon, host routes, and client script.

| Component | Package | Entry point | Behavior |
|---|---|---|---|
| Close DSH Web | `@dradai/dsh-web-toolkit-close` | Account menu, below Sign out / Sign in | Shows a confirmation dialog, then stops the systemd user unit or exits the host process. |
| Restart DSH Web | `@dradai/dsh-web-toolkit-restart` | Account menu, between Feedback and Sign out / Sign in | Restarts the DSH Web host and reloads the page once the new process answers. |
| Check for updates | `@dradai/dsh-web-toolkit-updater` | Settings → General → Version & Updates, right side of the Current version row | Finds the newest higher RC (ignoring alpha), then updates DSH Web after confirmation. |

## Update flow

1. Back up `cordis.patch.yml`, `package.json`, and `pnpm-lock.yaml` under `$DSH_HOME/dsh-web-updater/backups/`.
2. Append `disabled: true` overrides to `cordis.patch.yml` for active plugin rows of other bundles. Core bundles and this toolkit bundle stay enabled so the UI and progress routes remain available.
3. Run `npm install -g @deepseek-ai/dsh@<target>`.
4. Restart DSH Web through the systemd user unit, or through a detached self-respawn helper when systemd is not detected.
5. Re-enable disabled rows one by one using `engines.dsh` first and `@deepseek-ai/dsh*` peerDependencies as fallback. Incompatible rows stay disabled and are reported in the result; marker-owned disable blocks and orphan markers are cleaned up.

If installation or verification fails, the helper restores the backed-up patch and attempts to reinstall and restart the previous DSH version. A `running` state older than 10 minutes is treated as stale and does not block a later update.

## Independent components

Each component is a separate package with its own `dsh.client` declaration. While a component row is enabled, its host routes and client UI are loaded; disabling the row removes its account-menu item or Settings button without affecting the other two components. With HMR enabled, row toggles take effect in the open page; otherwise they apply after a restart.

## HTTP routes

All routes except the loopback health check require owner access (`auth: required`). POST routes require `content-type: application/json` where noted.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/dsh-web-close/status` | Host boot identity and process info |
| `POST` | `/api/dsh-web-close/close` | Schedule stopping DSH Web (JSON body required) |
| `GET` | `/api/dsh-web-restart/status` | Host boot identity and process info |
| `POST` | `/api/dsh-web-restart/restart` | Schedule restarting DSH Web (JSON body required) |
| `GET` | `/api/dsh-web-updater/status` | Current DSH version, last check, last update state |
| `POST` | `/api/dsh-web-updater/check` | Check the latest RC immediately |
| `POST` | `/api/dsh-web-updater/update` | Start an update with `{ "version": "<target>" }` (JSON body required) |
| `GET` | `/api/dsh-web-updater/health` | Loopback-only `{ ok, version, bootId }` for the helper |

## Configuration

| Variable | Purpose |
|---|---|
| `DSH_WEB_TOOLKIT_MODE` | Force `self` or `systemd` process control when auto-detection is not appropriate. |
| `DSH_WEB_TOOLKIT_SERVICE` | Override the systemd user unit name (for example `dsh-web.service`). |
| `DSH_WEB_RESTART_MODE` / `DSH_WEB_RESTART_SERVICE` | Legacy aliases honored when the toolkit variables are unset. |
| `DSH_CLI_PACKAGE_DIR` | Override the installed `@deepseek-ai/dsh` package directory used to read the current version. |
| `DSH_HOME` / `DSH_PROFILE` | Select the DSH home and profile managed by the updater (defaults: `~/.dsh`, `web`). |

## Requirements and limitations

- Requires a POSIX host with `@deepseek-ai/dsh` installed globally through npm, or `DSH_CLI_PACKAGE_DIR` pointing at its package directory.
- Closing and restarting interrupt active sessions. After closing, DSH Web must be started manually; in self mode, an external supervisor that automatically restarts the process may bring it back.
- Check for updates only manages `@deepseek-ai/dsh` RC versions; it does not manage plugin versions, plugin configuration, or remote hosts. npm registry access is required.
- The account-menu items and the current-version button attach to existing localized host UI; future DSH UI changes may require updates.
- Updating plugin rows relies on profile HMR for immediate row-level effects; otherwise changes take effect on the next restart.

## Development and tests

```sh
pnpm install
npm test
```

Repository layout: `cordis.patch.yml` inserts the three component rows; `packages/close`, `packages/restart`, and `packages/updater` contain each component's host module, client script, locale files, and icon; `packages/updater/lib` holds the update orchestration.

## License

MIT — see [LICENSE](LICENSE).

Repository: https://github.com/DraDai/dsh-web-toolkit
