# dsh-web-toolkit 设计文档

日期：2026-12-29（实现期间按用户反馈修订组件元数据方案）

## 目标

把「关闭 DSH Web」「重启」「检查更新」合并为一个插件 `@dradai/dsh-web-toolkit`（新仓库 `DraDai/dsh-web-toolkit`），以一个组合包（bundle）内的三个独立组件提供；旧仓库 `dsh-web-restart` 与 `dsh-web-updater` 保留不动。

## 用户已确认的决策

- 仓库与包名：新建 `dsh-web-toolkit`，包名 `@dradai/dsh-web-toolkit`。
- 组件形态：三个独立组件，可在插件详情页分别启停。
- 组件元数据：三个组件需要各自的标题、说明与图标（实现中按用户反馈从共享元数据改为独立组件包）。
- 关闭确认：点击「关闭 DSH Web」先弹二次确认框。
- 入口位置：关闭 DSH Web 在账号菜单「退出登录」（未登录为「登录」）下方；重启在其上方；检查更新仍留在 设置 → 通用 → 版本与更新 的「当前版本」同一行右侧。
- 本次只在独立仓库与 Docker 独立实例开发验收，不触碰 live profile、服务与旧仓库。

## 方案取舍

1. **单包内三个子路径行（初版，已放弃）**：一个包内用 `@dradai/dsh-web-toolkit/close` 等子路径作为行名，虽然可为每行提供独立 locale/icon，但 DSH 客户端模块表要求同一包只能有一个活跃 Loader 来源，多行会导致客户端模块不加载（页面上只有宿主路由生效、没有菜单/按钮）；同时旧实现下组件共享标题图标也已被用户指出不合适。
2. **一个仓库/一个组合包 + 三个独立组件包（最终采用）**：根包 `@dradai/dsh-web-toolkit` 只提供组合包清单与三个组件的 `file:./packages/*` 依赖，每个组件包（`-close` / `-restart` / `-updater`）自带宿主模块、客户端脚本、locale 与图标；DSH 插件管理器显示三个独立标题、说明、图标，组件可独立启停，每个组件的客户端仅在该组件行启用时加载。安装仍只需一个仓库/命令。
3. 三个完全独立的插件仓库：不符合「一个插件、三个组件」，不采用。

## 结构

```
dsh-web-toolkit/
  package.json            # @dradai/dsh-web-toolkit；bundle patch 与三个组件依赖
  cordis.patch.yml        # insert 三行：web-close / web-restart / web-updater
  locale/ icon.svg         # 组合包展示元数据
  packages/close/          # @dradai/dsh-web-toolkit-close
  packages/restart/        # @dradai/dsh-web-toolkit-restart
  packages/updater/        # @dradai/dsh-web-toolkit-updater（含 updater.js helper 与 lib/）
  test/ docs/ LICENSE README.md README.zh.md
```

每个组件包自带 `index.js`（宿主路由）、`client.js`（客户端注入与交互）、`locale/{zh,en}.json`、`icon.svg`，并在 `package.json` 声明 `dsh.client`（platform web，inject locale）。根 `cordis.patch.yml`：

```yaml
- insert:
    - id: web-close
      name: '@dradai/dsh-web-toolkit-close'
    - id: web-restart
      name: '@dradai/dsh-web-toolkit-restart'
    - id: web-updater
      name: '@dradai/dsh-web-toolkit-updater'
```

## 组件行为

### 关闭 DSH Web（web-close）

- 账号菜单项位于「退出登录/登录」下方；点击弹出确认框（取消/关闭 DSH Web）。
- 宿主路由：`GET /api/dsh-web-close/status` 与 `POST /api/dsh-web-close/close`（仅 owner，JSON POST）。
- 复用重启的进程模式检测：systemd 用户服务下执行 `systemctl --user --no-block stop <unit>`；否则延迟退出当前进程。
- 确认后客户端显示「正在关闭 DSH Web…」，连续两次请求状态接口失败或连接拒绝后显示「DSH Web 已关闭，可以关闭此页面。」；超时仍存活则提示关闭失败。
- 环境变量：`DSH_WEB_TOOLKIT_MODE` / `DSH_WEB_TOOLKIT_SERVICE` 可强制或覆盖；兼容旧的 `DSH_WEB_RESTART_MODE` / `DSH_WEB_RESTART_SERVICE`。

### 重启（web-restart）

- 沿用现有 `dsh-web-restart` 实现：菜单项位于「意见反馈」与「退出登录/登录」之间，点击后重启并轮询 `bootId` 变化刷新页面。
- 路由：`GET /api/dsh-web-restart/status`、`POST /api/dsh-web-restart/restart`。
- systemd 模式 `systemctl --user --no-block restart <unit>`；否则启动 detached Node helper 等待旧进程退出后原命令重启。

### 检查更新（web-updater）

- 沿用现有 `dsh-web-updater` 实现：设置 → 通用 → 版本与更新 的「当前版本」同一行右侧注入按钮，检查更高 RC（忽略 alpha），确认后更新、重启并逐组件行恢复兼容插件。
- 路由：`GET /api/dsh-web-updater/health`（仅回环匿名）、`GET /api/dsh-web-updater/status`、`POST /api/dsh-web-updater/check`、`POST /api/dsh-web-updater/update`。
- 更新停用名单排除自身组合包 `@dradai/dsh-web-toolkit`（三个组件行同属该组合包，更新期间保持启用）；恢复阶段保持按组件行检查兼容性的行为，不兼容组件留在禁用覆盖中并写入结果；清理孤立标记；超过 10 分钟的 running 状态视为过期。
- 继续使用 `$DSH_HOME/dsh-web-updater/` 状态/备份目录与 `# dsh-web-updater:disabled` 标记。

## 独立启停机制

- 每个组件是独立包，只在对应 Loader 行启用时进入客户端模块表；关闭组件行会卸载其宿主路由与客户端脚本，对应菜单项/按钮消失；重新启用后恢复。
- 重启与关闭客户端各自扫描账号菜单：以本地化文案定位「意见反馈」与「退出登录/登录」，重启插入其前、关闭插入其后，互不依赖最后一项的顺序；MutationObserver 处理 React 重渲染后的重新挂载。

## 兼容、安装与约束

- `engines.dsh`：`^0.3.0-rc.2 || ^0.4.0-rc.1`；README 兼容性表列出已验证的 `0.3.0-rc.2`、`0.4.0-rc.1`，Node.js 24。
- 安装：GitHub 安装时包管理器按根包 `file:./packages/*` 依赖安装组件；本地目录安装前需在仓库执行 `pnpm install`，让组件依赖链接就绪。
- 安装新包前需卸载旧的 `@dradai/dsh-web-restart` 与 `@dradai/dsh-web-updater`，避免重复菜单项与路由冲突。
- 关闭和重启会中断当前会话；关闭后需手动重新启动；self 模式下若外部另有自动拉起 supervisor，关闭进程可能被重新拉起。

## 验证

- 单元测试：SemVer/注册表/兼容性/patch/更新编排/进程计划/关闭与重启路由/组件包元数据与客户端 id 校验；`npm test` 32 项全部通过。
- Docker 独立实例（独立 `DSH_HOME`，不挂载宿主 `~/.dsh`，不触碰 live 8080），真实浏览器验证：
  1. 插件详情页三个组件显示各自独立的标题、说明与图标；
  2. 账号菜单顺序为 设置/意见反馈/重启/登录/关闭 DSH Web；关闭确认框可取消；确认后服务停止并显示已关闭提示；
  3. 单独停用「关闭 DSH Web」组件后其菜单项消失，重启与设置页检查更新仍可用；重新启用后恢复；
  4. 重启后页面自动恢复；
  5. 检查更新→去更新→确认更新 0.3.0-rc.2→0.4.0-rc.1：期间仅停用其他组合包组件行（不含自身），完成后兼容的两个组件行恢复、不兼容包跳过、patch 只剩不兼容包禁用块，界面显示更新结果与跳过列表；
  6. 通过 GitHub 实际安装（`github:DraDai/dsh-web-toolkit`）验证组件依赖、三组件元数据与界面入口。

## 非目标

- 不改变「检查更新」的 UI 位置与更新语义。
- 不迁移或修改 live profile、live 的 `cordis.patch.yml`、live 依赖与 `dsh-web.service`。
- 不改动旧仓库 `dsh-web-restart`、`dsh-web-updater`。
- 不发布 npm 包、不创建 Release/tag（除非之后另行要求）。
