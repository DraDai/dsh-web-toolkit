# dsh-web-toolkit 实施计划

设计依据：`docs/superpowers/specs/2026-12-29-dsh-web-toolkit-design.md`。

- [x] Task 1 包骨架与三组件分发：`package.json`、`cordis.patch.yml`、`index.js`、`lib/http.js`、`lib/process-control.js`
- [x] Task 2 关闭组件：`components/close.js`、停止计划与宿主路由测试
- [x] Task 3 重启组件：`components/restart.js`，沿用既有路由与 self helper
- [x] Task 4 更新组件：`components/updater.js`、`lib/patch.js` 自身 bundle 排除、`updater.js` helper
- [x] Task 5 统一客户端：`client.js` 三组件探测、账号菜单重启/关闭条目、关闭确认框、设置页检查更新按钮
- [x] Task 6 单元测试：迁移 SemVer/兼容性/注册表/patch/更新编排，新增进程计划与路由测试，`npm test` 全通过
- [x] Task 7 Docker 真浏览器验收：独立 DSH_HOME 下验证三组件独立启停、关闭确认/取消/停止、重启、检查更新升级 0.3.0-rc.2→0.4.0-rc.1
- [x] Task 8 文档与公开仓库：中英文 README、兼容性表，创建 `DraDai/dsh-web-toolkit` 并推送 main
> 实现修订：按用户反馈，三个组件改为独立组件包（`packages/close`、`packages/restart`、`packages/updater`）以获得独立标题、说明、图标与客户端加载；根包作为组合包依赖三者。
