# dsh-model-cascader

[![Registry Check](https://img.shields.io/github/actions/workflow/status/danniod/dsh-model-cascader/registry.yml?branch=main&label=Registry%20Check)](https://github.com/danniod/dsh-model-cascader/actions/workflows/registry.yml)
[![npm](https://img.shields.io/npm/v/dsh-model-cascader?label=npm)](https://www.npmjs.com/package/dsh-model-cascader)
[![License](https://img.shields.io/github/license/danniod/dsh-model-cascader?label=License)](./LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-2563eb)](./package.json)

[English](README.md) | 简体中文

DSH 输入框模型菜单的级联模型选择器。

## 截图

![级联模型选择器](docs/images/dsh-model-selector-1-zh.png)

![从默认面板切回级联选择器](docs/images/dsh-model-selector-2-zh.png)

![突出显示当前模型的级联选择器](docs/images/dsh-model-selector-3-zh.png)

## 使用

两个入口都会打开级联选择器：

- **输入框模型按钮**——点击后定位在当前供应商和当前模型上打开，面板保持打开直到你关闭它。
- **`/model` 指令**——运行 `/model` 弹出同样的双框界面，宽度与输入框一致；选完模型或推理等级即关闭。

面板内操作：

1. 左栏选择供应商，右栏列出该供应商的模型；搜索框按名称或 id 同时过滤两栏，不区分大小写。
2. 点击 **模型提供商**、**模型名称** 或 **倍率** 表头排序，按升序 → 降序 → 默认循环；供应商排序与模型排序互相独立，并跨会话记住。
3. **仅输入框面板**：**单击**模型或推理等级立即生效但不关闭面板，**双击**同一控件生效并关闭。一次打开中可同时修改两者。
4. **键盘**：**Tab** 或 **←/→** 切换供应商/模型两栏，**↑/↓** 在当前栏内移动高亮（到头循环），**Enter** 确认。导航时搜索框保持焦点，可以继续输入过滤。`/model` 弹窗中确认即关闭；输入框面板遵循上面的单击规则。
5. **Esc** 或点击面板外部关闭。

其它控件：

- 齿轮按钮打开 DSH 的模型设置。
- **默认面板**切到自带选择器；自带面板底部的「级联选择器」行切回来。其他插件添加到自带模型菜单的选项会收纳到级联面板最下方的「其他」项下，点击展开后选择即可在菜单右侧的独立弹窗中打开对应面板（窗口过窄时就地打开）。切到默认模式后 `/model` 也使用自带平铺列表。
- 底部的 **智能体团队协作** 开关只在根会话显示，圆圈 i 提示解释其作用；关闭前会先要求确认。

## 功能

这个客户端插件以优先级 `-1` **遮蔽**自带的输入框模型座位（`conversation.input.model`）。点击输入框里的模型按钮打开的是我们的面板，而不是内置的平铺列表。它复刻了座位的交互外壳——触发器、传送门菜单、点击外部和 Esc 关闭——只把写死的列表换成两栏级联。

- **左栏**列出供应商，**右栏**列出所选供应商的模型。两栏高度固定，各有独立滚动条。
- 打开时右栏定位到当前会话的供应商，并把当前模型滚入视野。
- 搜索按供应商/模型名称和 id 过滤两栏，不区分大小写。
- 排序表头按 **升序 → 降序 → 默认** 循环。模型名称、模型倍率、供应商顺序三者互相独立，选择会持久化到 `localStorage`。
- 模型行渲染供应商自己的标签槽位（`conversation.input.model.label`）——连接插件注册的倍率提示、促销标签、负载图标等装饰——最右侧仍是插件自己的倍率列。
- **单击**提交模型或推理等级并保持面板打开；**双击**同一控件只提交一次并关闭面板。失败时面板保持打开，并通过宿主 toast 提示。
- 底部推理等级是一颗分段胶囊（各档之间单条竖线），与右侧 `provider / model` 提示同处一行，空间不足时换行。
- **面板自由切换**——顶部视图栏的菜单图标「默认面板」按钮切换到自带的模型选择器；自带面板菜单底部会增加一行「级联选择器」切回来。选择会通过 `localStorage` 跨会话记住。
- **齿轮按钮**先关闭菜单，再通过官方 `openSettings('models')` 通道打开设置的模型分区（从 `settings.notice` 槽位捕获，带快捷键兜底），避免设置面板被仍未关闭的菜单遮挡。
- **`/model` 指令弹窗**同样使用双框级联界面：本插件以优先级 `-1` 遮蔽自带的 `command-popup` 浮层单元，所以调用 `/model` 弹出的是供应商/模型两栏（含搜索、排序与推理等级），而不是自带平铺列表。其它 `popupSelect` 指令仍使用自带平铺外壳；切到「默认面板」模式时 `/model` 也回到自带平铺列表。
- **智能体团队协作开关**位于两栏下方——仅在根会话且宿主挂载了 agent-team 单元时出现。说明藏在圆圈 i 提示里（点击展开；再次点击、Esc 或点击外部关闭）。在已经用过模型的会话里关闭团队协作会先要求内联确认，确认/取消按钮靠右。

所有模型数据和选择状态都走自带服务——共享的会话级 `ModelDirectory`（`ctx.modelDirectories.directoryFor`）和会话投影——所以输入框触发器、会话投影和这个座位不会互相矛盾。

## 安装

### npm 安装

在 DSH 里打开 **Plugins** → **Add plugin**，输入 `dsh-model-cascader` 确认。或者用命令行安装，它会装包并把插件加入 profile 的 `dsh.profile.bundles`：

```bash
dsh plugin --profile web add dsh-model-cascader
```

把 `web` 换成你的 profile 名（桌面端是 `desktop`，操作前需先完全退出 DSH）。新开一个会话或刷新页面即可看到级联面板。

### DSH profile 安装

编辑 `~/.dsh/profiles/<name>/package.json`，同时加依赖和 bundle 选择：

```json
{
  "dependencies": {
    "dsh-model-cascader": "^1.0.0"
  },
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-model-cascader"]
    }
  }
}
```

保留已有的 bundles，把 `dsh-model-cascader` 加进数组即可。然后在 profile 目录里安装依赖并重启 DSH：

```bash
cd ~/.dsh/profiles/<name>
pnpm install
# 或：dsh plugin --profile <name> install
```

### 从源码安装

```bash
npm install          # 安装 esbuild
npm run build        # src/ → client.js
```

然后在 DSH 里把这个目录作为插件添加（**Plugins** → **Add plugin** → 选择目录），或者让 agent 用 `plugin_manager` 的 `install_bundle` 安装。

## 开发

```bash
npm run dev          # 监听 src/，改动时重建 client.js
npm run build:min    # 压缩产物
npm test             # 纯函数单元测试
```

`client.js` 是**构建产物**——不要直接编辑，源码在 `src/`。DSH 的浏览器模块系统要求产物调用 `window.__ModuleLoader__.load({ id, factory(require) { … } })`；`scripts/build-client.mjs` 用 esbuild 打包并包裹，保持 `react` 和 `react/jsx-runtime` 为外部依赖，由页面提供。

产物改动后需要重装插件（或重启 DSH）加载新版本。想在运行中的 webview 里不重启生效，聚焦窗口按 Cmd+R。

## 倍率来源

DSH 的模型目录不带价格或倍率数据——只有供应商、模型 id、名称、描述和推理等级。所以倍率由本插件自带：

1. `src/rates.js` 里的 `RATES` 表——按你实际用的路由修改；
2. 从模型名称或 id 解析 `2x` / `2.5×` / `x0.3` / `×1.5` 形式的提示；
3. 名称和 id 都没有时，从行的徽标（badge）里解析同样的提示；
4. 都没有则为 `1×`。

这些是**相对值**，仅用于排序，不是计费事实。

## 发布到 npm

包以 `dsh-model-cascader` 发布（已去掉 `private`、用 `files` 白名单、配置 `repository`/`homepage`/`bugs`、`prepack` 重建产物、`prepublishOnly` 跑测试）。发布由 GitHub Actions 用 **npm Trusted Publishing (OIDC)** 自动完成——不需要长期 npm token。工作流（`.github/workflows/publish.yml`）申请 `id-token: write`，使用 Node 22 和 npm 11.5.1+，在推送 `v*` 标签时触发。

在 [npmjs.com](https://www.npmjs.com/) 上做一次性配置，进入包的 **Settings → Trusted publishing → Add trusted publisher**（GitHub Actions）：

- **Organization or user：** `danniod`
- **Repository：** `dsh-model-cascader`
- **Workflow filename：** `publish.yml`
- **Environment name：** 留空
- **Allowed actions：** 勾选 `npm publish`

工作流文件名区分大小写，必须带 `.yml` 扩展名。新建的 trusted publisher 必须在 2 天内完成首次成功发布，否则会过期（过期就删掉重加）。

然后打标签并推送：

```bash
git tag v1.0.0
git push origin v1.0.0
```

`npm pack --dry-run` 会列出实际发布的文件。发布前确认 tarball 里包含 `index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`、`README.md`、`README.zh.md` 和 `docs/`。

更多细节见 [npm 的 trusted publishing 文档](https://docs.npmjs.com/trusted-publishers/)。

## 目录结构

`src/`

| 文件 | 作用 |
| --- | --- |
| `client.jsx` | 插件入口：语言、显示模式存储、座位挂载/卸载、原生返回行、设置/团队通道 |
| `OtherOptions.jsx` | 级联面板中收纳其他插件选项的可展开「其他」区块 |
| `other-options.js` | 镜像其他插件的选项槽条目并识别其 id |
| `ModelSeat.jsx` | 触发器、传送门菜单、模型提交、切回默认面板按钮 |
| `panel.jsx` | 两栏级联，含搜索、排序表头、推理胶囊和当前选择底部行 |
| `ModelLabel.jsx` | 渲染 `conversation.input.model.label` 槽位当前生效的组件，无组件时回退到目录名称和徽标 |
| `team.jsx` | 智能体团队协作开关及内联关闭确认 |
| `InfoTip.jsx` | 圆圈 i 提示，支持点击/Esc/外部点击关闭 |
| `GearOption.jsx` | 打开模型设置的齿轮项 |
| `catalog.js` | 搜索过滤、排序和默认供应商解析（纯函数） |
| `effort.js` | 推理等级选项 |
| `rates.js` | 倍率表和解析 |
| `sort-state.js` | 排序状态持久化（`localStorage`） |
| `seat-css.js`、`styles.js` | 使用 `--dsw-*` 主题变量的组件样式 |
| `locale.js`、`locale/*.json` | 中英文字典 |

`scripts/`

| 文件 | 作用 |
| --- | --- |
| `build-client.mjs` | esbuild + ModuleLoader 包裹 |
| `catalog.test.mjs` | 纯函数单元测试 |
| `sort-state.test.mjs` | 排序持久化测试 |
