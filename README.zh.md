# @dradai/dsh-web-toolkit

[English](README.md) | 中文

[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.2%20%7C%200.4.0--rc.1%20%7C%200.4.1--alpha.1-4d6bfe?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness)

一个 DeepSeek Harness 组合包插件，为 DSH Web 提供三个可独立启停的组件：关闭 DSH Web、重启 DSH Web 与检查更新。

## 兼容性

| 项目 | 值 |
|---|---|
| DSH（`engines.dsh`） | `^0.3.0-rc.2 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| 已验证 DSH | `0.3.0-rc.2`、`0.4.0-rc.1`、`0.4.0-rc.2`、`0.4.1-alpha.1` |
| Node.js | 24 |

## 功能截图

**三个独立组件**——在插件详情页各自拥有标题、说明与图标：

![独立组件](docs/screenshots/zh/components.png)

**账号菜单**——重启在退出登录上方，关闭 DSH Web 在下方：

![账号菜单](docs/screenshots/zh/account-menu.png)

**关闭 DSH Web**——确认弹窗与关闭完成提示：

![关闭确认](docs/screenshots/zh/close-confirm.png)

![已关闭](docs/screenshots/zh/closed.png)

**检查更新**——当前版本同行右侧按钮，以及升级完成（不兼容插件保持停用）：

![发现更新](docs/screenshots/zh/update-available.png)

![更新完成](docs/screenshots/zh/update-done.png)

## 安装

从 GitHub 安装：

```sh
dsh plugin --profile web add github:DraDai/dsh-web-toolkit
```

从本地目录安装（先在仓库里安装组件依赖）：

```sh
pnpm install
dsh plugin --profile web add /path/to/dsh-web-toolkit
```

本包依赖 `packages/` 下的三个组件包，包管理器会随组合包一起安装；每个组件仅在其行启用时加载。如果已安装旧的独立插件 `@dradai/dsh-web-restart` 或 `@dradai/dsh-web-updater`，请先卸载，否则会重复出现菜单项与路由。

## 组件

在 **插件 → DSH Web 工具集** 中可以分别启用或关闭每个组件。每个组件有自己的标题、说明、图标、宿主路由和客户端脚本。

| 组件 | 包名 | 入口位置 | 行为 |
|---|---|---|---|
| 关闭 DSH Web | `@dradai/dsh-web-toolkit-close` | 账号菜单「退出登录/登录」下方 | 弹出确认框，确认后停止 systemd 用户服务或退出宿主进程。 |
| 重启 DSH Web | `@dradai/dsh-web-toolkit-restart` | 账号菜单「意见反馈」与「退出登录/登录」之间 | 重启 DSH Web 宿主，新进程响应后自动刷新页面。 |
| 检查更新 | `@dradai/dsh-web-toolkit-updater` | 设置 → 通用 → 版本与更新 的「当前版本」同一行右侧 | 查找高于当前版本的最新 RC（忽略 alpha），确认后更新 DSH Web。 |

## 更新流程

1. 将 `cordis.patch.yml`、`package.json`、`pnpm-lock.yaml` 备份到 `$DSH_HOME/dsh-web-updater/backups/`。
2. 向 `cordis.patch.yml` 追加 `disabled: true` 覆盖，停用其他组合包的活跃插件行；核心组合包与本工具集组合包保持启用，以维持界面与进度接口可用。
3. 执行 `npm install -g @deepseek-ai/dsh@<目标版本>`。
4. 通过 systemd 用户单元重启 DSH Web；未检测到 systemd 时由独立的 detached helper 自拉起。
5. 按原顺序逐个恢复停用过的行：先按 `engines.dsh` 判定兼容性，缺失时回退到 `@deepseek-ai/dsh*` 的 `peerDependencies`；不兼容的行保持停用并写入结果，同时清理带标记的禁用块与孤立标记。

安装或验证失败时，helper 会恢复备份的 patch，并尝试回退安装并重启原 DSH 版本。超过 10 分钟的 `running` 状态会被视为过期，不会阻塞后续更新。

## 独立组件

每个组件是独立包，各自声明 `dsh.client`。组件行启用时加载对应的宿主路由与客户端脚本；关闭某组件会移除它的账号菜单项或设置页按钮，不影响另外两个组件。启用 HMR 时切换组件行可在已打开页面中生效，否则在下次重启后生效。

## HTTP 路由

除仅回环的健康检查外，所有路由都要求 owner 权限（`auth: required`）。标注需要 JSON 的 POST 路由要求 `content-type: application/json`。

| 方法 | 路径 | 用途 |
|---|---|---|
| `GET` | `/api/dsh-web-close/status` | 宿主启动标识与进程信息 |
| `POST` | `/api/dsh-web-close/close` | 安排关闭 DSH Web（要求 JSON body） |
| `GET` | `/api/dsh-web-restart/status` | 宿主启动标识与进程信息 |
| `POST` | `/api/dsh-web-restart/restart` | 安排重启 DSH Web（要求 JSON body） |
| `GET` | `/api/dsh-web-updater/status` | 当前 DSH 版本、最近检查与最近更新状态 |
| `POST` | `/api/dsh-web-updater/check` | 立即检查最新 RC |
| `POST` | `/api/dsh-web-updater/update` | 用 `{ "version": "<目标版本>" }` 启动更新（要求 JSON body） |
| `GET` | `/api/dsh-web-updater/health` | 仅回环的 `{ ok, version, bootId }`，供 helper 轮询 |

## 配置

| 变量 | 用途 |
|---|---|
| `DSH_WEB_TOOLKIT_MODE` | 自动识别不适用时强制 `self` 或 `systemd` 进程控制模式。 |
| `DSH_WEB_TOOLKIT_SERVICE` | 覆盖 systemd 用户单元名（例如 `dsh-web.service`）。 |
| `DSH_WEB_RESTART_MODE` / `DSH_WEB_RESTART_SERVICE` | 未设置新变量时兼容使用的旧别名。 |
| `DSH_CLI_PACKAGE_DIR` | 覆盖用于读取当前版本的 `@deepseek-ai/dsh` 安装目录。 |
| `DSH_HOME` / `DSH_PROFILE` | 选择更新器管理的 DSH 主目录与 profile（默认 `~/.dsh`、`web`）。 |

## 要求与限制

- 需要 POSIX 宿主，且 `@deepseek-ai/dsh` 以全局 npm 方式安装，或通过 `DSH_CLI_PACKAGE_DIR` 指向其包目录。
- 关闭与重启会中断正在进行的会话。关闭后需手动重新启动 DSH Web；在 self 模式下，若外部 supervisor 会自动拉起进程，关闭后可能被重新启动。
- 检查更新只管理 `@deepseek-ai/dsh` 的 RC 版本，不管理插件版本、插件配置或远端机器；需要可访问 npm registry。
- 账号菜单项与「当前版本」行按钮基于宿主本地化文案与 DOM 结构挂载；未来 DSH 界面调整可能需要更新插件。
- 更新插件行时依赖 profile 的 HMR 来即时生效，否则在下次重启时生效。

## 开发与测试

```sh
pnpm install
npm test
```

仓库结构：根目录 `cordis.patch.yml` 插入三个组件行；`packages/close`、`packages/restart`、`packages/updater` 分别包含组件的宿主模块、客户端脚本、本地化文件与图标；`packages/updater/lib` 是更新编排逻辑。

## 许可

MIT — 见 [LICENSE](LICENSE)。

仓库：https://github.com/DraDai/dsh-web-toolkit
