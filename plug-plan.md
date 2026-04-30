# VS Code 插件开发计划书 V2.0（UI 重构版）

**主题：提示词存储 / 计划规划 / 中英翻译 / API 配置与秘钥存储 / 提示词优化（可联网调用 API）**
**定位：个人本地工具箱，不读项目文件、不需要发布上线，打包 VSIX 本地安装即可**
**项目名称**：Workflow Box（暂定）
**核心理念**：将日常工作流封装在 VS Code 侧边栏的“抽屉”中，即用即走，高度可定制。
**UI 核心**：Sidebar Webview View + Accordion/Drawer System。

---

## 1. 项目概述

你要做的是一个“个人工作流增强”型 VS Code 扩展：把日常使用 AI / 写需求 / 写计划 / 翻译 / 优化提示词这一套流程，集中在 VS Code 内完成。

核心价值：

* **Prompt 可复用**：常用提示词/模板快速检索、插入、收藏、版本化。
* **计划规划可生成**：Daily/Weekly/迭代计划模板一键生成、可维护。
* **翻译随手用**：选区/剪贴板一键中英互译，输出到剪贴板/替换/注释。
* **API 秘钥安全存储**：API Key 不落地明文，使用 VS Code 的 SecretStorage 存储。([Visual Studio Code][1])
* **提示词优化可升级**：在线 LLM 优化（可配置 API），失败自动降级。

---

## 2. 目标与非目标

### 2.1 目标（必须实现）

1. **Prompt 库**

   * 新增/编辑/删除/搜索/分类/收藏/最近使用
   * 一键插入到编辑器 / 复制到剪贴板 / 输出到临时文档
2. **计划规划**

   * Daily / Weekly / Sprint 模板
   * 支持日期变量、任务清单、复盘区块
3. **中英翻译**

   * 自动识别方向（可强制方向）
   * 输出模式：替换选区 / 插入到下方 / 复制 / 新文档
4. **API 配置与秘钥管理**

   * “网站（Endpoint）+ 格式（请求/响应映射）+ 秘钥（Secret）”全套管理
   * 秘钥使用 SecretStorage 加密并且不参与 Settings Sync（默认不跨机同步）([Visual Studio Code][1])
5. **提示词优化**
   * 在线：调用你配置的 LLM API，进行润色/结构化/增强约束/生成示例等
6. **MCP 存储与检索**

   * 保存 MCP 配置：名称、功能说明、代码/启动方式、关联 API Key（SecretStorage）
   * 支持按名称查询/筛选已有 MCP（QuickPick/命令面板）

### 2.2 非目标（明确不做/后续再说）

* 不扫描/索引项目文件或代码（除非用户手动选区/粘贴）
* 不做 Marketplace 上架、不做账号体系
* 不做复杂团队协作（共享库、云同步等）

---

## 3. 用户场景与工作流（日常会怎么用）

### 场景 A：写代码时快速套 Prompt

1. 选中一段需求/错误信息/代码片段
2. 运行 `Prompt: Insert` 或 `AI: Make Prompt from Selection`
3. 自动拼好结构化 Prompt → 复制到剪贴板/插入到当前文档

### 场景 B：做计划

1. 运行 `Plan: Insert Daily Plan`
2. 自动生成当天 Markdown 模板（带日期、TODO、优先级、复盘）
3. 当天结束运行 `Plan: Insert Retrospective` 或 `Plan: Close Day`

### 场景 C：翻译

1. 选中注释/文档段落
2. `Translate: Auto` → 自动识别中英方向
3. 结果写入注释或复制到剪贴板

### 场景 D：在线优化提示词

1. 在 Prompt 编辑器/选区里选中提示词
2. 运行 `Polish: Online (Clarify/Structure/Strict)`
3. 插件联网请求（使用 SecretStorage 中的 key）→ 将优化结果替换/插入

---

## 4. 交互与 UI 设计（V2.0 UI 重构版）

目标：彻底移除 TreeView，核心界面采用 Sidebar Webview View + React + 抽屉式交互；命令面板/QuickPick 作为辅助入口。([Visual Studio Code][3])

### 4.1 总体布局结构：“顶栏 + 多层抽屉”

页面作为 `WebviewView` 常驻 Activity Bar 侧边栏。

* **固定顶栏（Sticky Header）**
  * 左侧：全局搜索框（实时过滤全部抽屉内容）
  * 右侧：全局操作按钮（新增/刷新/设置）
  * 视图切换：列表/卡片/双栏等
* **滚动内容区（Drawers）**
  * 由多个 Drawer/Accordion 板块组成
  * 主要板块：Quick Actions / Prompt Library / Daily Plan / Smart Translator / Services

### 4.2 抽屉组件设计（Drawer/Accordion）

**折叠态**

* 图标 + 标题 + 徽标数（数量/状态）
* 点击整行展开/收起，带流畅过渡动画
* 右侧保留“快速新增”按钮

**展开态**

* 内容区带层级底色或轻微内阴影
* 内部列表支持拖拽排序与分组移动
* 列表项悬停时显示操作栏（复制/插入/编辑/删除）

### 4.3 视觉风格与主题自适应（Theming）

**CSS 变量映射（核心 token）**

* 背景：`var(--vscode-sideBar-background)`
* 抽屉背景：`var(--vscode-sideBarSectionHeader-background)`
* 文字：`var(--vscode-foreground)` / `var(--vscode-descriptionForeground)`
* 强调色：`var(--vscode-activityBarBadge-background)` 或 `var(--vscode-button-background)`
* 边框/分割线：`var(--vscode-panel-border)`
* 输入框：`var(--vscode-input-background)` / `var(--vscode-input-foreground)`
* 字体：`var(--vscode-font-family)`

**动态响应**

* 主题切换时自动跟随 token 变更
* 对复杂组件（图表/高亮）按需监听主题变化并重渲染

### 4.4 详细模块设计（侧边栏抽屉）

#### Prompt 库（Prompt Library）

* 一级抽屉：分类（Coding/Writing/Analysis）
* 二级列表：Prompt 标题
* 详情预览：点击列表项，在当前项下方展开“嵌套抽屉”，展示内容预览、变量输入与发送按钮
* 交互：一键插入、双击行内编辑标题

#### 工作计划（Plan Dashboard）

* 顶部 Tab：`Daily` / `Weekly`
* 清单式任务列表，支持 checkbox 勾选与拖拽排序
* 生成器：点击“生成”按钮弹出侧边栏内 Modal，选择模板后自动填充

#### 沉浸式翻译（Translator Drawer）

* 上部：源文本输入（支持获取选区/剪贴板）
* 中部：方向切换按钮 + 语言下拉
* 下部：结果框 + 复制/替换按钮组
* 输入停止 500ms 后自动翻译（可配置开关）

#### 服务与配置（Services Drawer）

* 展示服务列表与 Key 状态指示（绿/红点）
* 点击服务项展开密钥输入与保存按钮，保存后显示 `******`
* 支持 Test Profile 与请求预览
* MCP 配置与服务并列分组，支持快速检索/测试连接

#### 快捷指令（Quick Actions）

* 最近使用 Prompt / 翻译快捷按钮
* 收藏项一键插入/复制

### 4.5 高交互细节与状态反馈

* 搜索框聚焦时自动展开匹配抽屉，未匹配项变暗或折叠
* 重要操作采用“预览 → 应用”流程，减少误操作
* Drawer 展开/收起 120-180ms 动效，列表排序淡入淡出
* 顶部 Toast 提示成功/失败，明确当前状态
* 侧边栏聚焦时仍支持常用快捷键（如 Ctrl+Enter 发送）

### 4.6 入口策略（命令面板 + QuickPick）

* 命令面板与 QuickPick 保留为高频入口
* 从命令触发时自动唤起侧边栏并定位到对应抽屉/条目

### 4.7 操作设置与偏好（Preference Panel）

在顶栏“设置”按钮中提供轻量级偏好面板（不必跳转 VS Code Settings），用于快速调整交互策略与显示密度。

* **显示密度**：`Compact / Comfortable / Spacious`（影响列表行高、卡片间距、字号）
* **视图模式**：列表 / 卡片 / 双栏（宽屏时启用左右分栏）
* **交互偏好**：单击展开 / 双击编辑、操作栏常显 / 悬浮显示
* **自动行为**：搜索自动展开匹配抽屉、翻译/优化的自动执行开关与 debounce 时间
* **动效级别**：完整 / 减弱 / 关闭（遵守 prefers-reduced-motion）
* **确认策略**：删除前确认、网络发送前预览、危险操作二次确认
* **状态提示**：是否显示顶部状态条、保存中/已保存的状态提示

### 4.8 排版与布局细化（Typography / Layout）

* **栅格与间距**：统一 8pt spacing scale（4/8/12/16/24/32），减少杂乱视觉
* **信息层级**：标题 > 副标题 > 元信息，强化对比与行距，避免一屏信息“扁平化”
* **列表行结构**：左侧图标 + 主标题 + 次要说明 + 右侧操作区，保证行内对齐
* **标签与状态**：使用小型 Chip/Badge 表达分类、收藏、最近使用、可用/不可用
* **双栏布局**（可选）：左侧列表、右侧详情/预览，提高编辑与预览并行效率
* **文本可读性**：主文本 13–14px，辅文本 11–12px，行高 1.4–1.6

### 4.9 状态与反馈细节（Empty / Loading / Error）

* 空状态提供引导动作（新增 / 导入 / 示例模板）
* 加载与刷新使用 Skeleton 或 shimmer，避免页面跳动
* 保存中/已保存显示轻量状态条或图标反馈

### 4.10 键盘与可访问性

* 全部可交互元素有明确 focus 状态（沿用 VS Code token）
* Drawer/列表支持方向键导航与 Enter 操作
* 提供可读的 aria-label 与可聚焦顺序

---

## 5. 数据与存储设计（本地自用、可备份、可迁移）

### 5.1 存储策略总览

VS Code 提供多种存储选择：全局状态、工作区状态、以及可写目录（storageUri / globalStorageUri）([Visual Studio Code][1])

建议你这样分层：

1. **结构化内容（Prompts/Plans/Profiles）**

   * 存在 `context.globalStorageUri` 下的 JSON 文件（可导出/备份）
   * 适合大数据、可版本迁移([Visual Studio Code][1])

2. **轻量状态（最近使用、UI 折叠状态、上次选择）**

   * 用 `context.globalState`（KV 存储）([Visual Studio Code][1])

3. **敏感信息（API Keys）**

   * 用 `context.secrets`（SecretStorage，加密、平台相关实现、不参与同步）([Visual Studio Code][1])

> SecretStorage 的实现通常依赖系统 Keychain / Credential Vault / libsecret 等，并且 VS Code 还会额外加密以增加安全性。([GitHub][6])

### 5.2 建议的本地文件布局

在 `globalStorageUri` 目录下维护：

* `prompts.json`
* `plans.json`
* `profiles.json`（API Profiles 元数据，不含秘钥）
* `mcps.json`（MCP 配置元数据，不含秘钥）
* `migrations.json`（schemaVersion、迁移记录）
* `scratchpad.md`（可选：插件专属临时笔记页）

### 5.3 数据模型（建议 Schema）

#### Prompts（prompts.json）

```json
{
  "schemaVersion": 1,
  "items": [
    {
      "id": "p_001",
      "title": "Refactor: Make it cleaner",
      "category": "coding",
      "tags": ["refactor", "typescript"],
      "content": "You are a senior engineer...\n\nConstraints: ...\nOutput: ...",
      "variables": ["lang", "framework", "outputFormat"],
      "favorite": true,
      "createdAt": "2025-12-29T00:00:00.000Z",
      "updatedAt": "2025-12-29T00:00:00.000Z",
      "lastUsedAt": "2025-12-29T00:00:00.000Z"
    }
  ]
}
```

#### Plans（plans.json）

```json
{
  "schemaVersion": 1,
  "templates": [
    {
      "id": "t_daily",
      "title": "Daily Plan (Markdown)",
      "content": "# Daily Plan - {{date}}\n\n## Top 3\n- [ ] ...\n\n## Tasks\n- [ ] ...\n\n## Notes\n\n## Retro\n- What went well:\n- What to improve:\n"
    }
  ],
  "history": [
    {
      "id": "h_001",
      "templateId": "t_daily",
      "generatedAt": "2025-12-29T00:00:00.000Z",
      "output": "clipboard"
    }
  ]
}
```

#### API Profiles（profiles.json，不含 key）

```json
{
  "schemaVersion": 1,
  "profiles": [
    {
      "id": "svc_translate_1",
      "name": "My Translator",
      "type": "translation",
      "baseUrl": "https://api.example.com",
      "method": "POST",
      "path": "/translate",
      "headers": {
        "Content-Type": "application/json",
        "Authorization": "Bearer {{secret:apiKey}}"
      },
      "bodyTemplate": {
        "source": "{{inputText}}",
        "sourceLang": "{{sourceLang}}",
        "targetLang": "{{targetLang}}"
      },
      "responseTextPath": "data.translatedText",
      "timeoutMs": 20000
    }
  ]
}
```

> `{{secret:apiKey}}` 表示运行时从 SecretStorage 注入，不在文件里保存明文。

#### MCPs（mcps.json，不含 key）

```json
{
  "schemaVersion": 1,
  "items": [
    {
      "id": "mcp_001",
      "name": "Local MCP Tools",
      "function": "检索本地文档并返回摘要",
      "code": "node C:\\tools\\mcp\\server.js",
      "apiKeySecretId": "mcp_001.apiKey",
      "tags": ["local", "docs"],
      "createdAt": "2025-12-29T00:00:00.000Z",
      "updatedAt": "2025-12-29T00:00:00.000Z"
    }
  ]
}
```

> `code` 记录 MCP 的入口或启动命令；`apiKeySecretId` 是 SecretStorage 的索引键。

---

## 6. API 秘钥存储与管理设计（“网站 + 格式 + 秘钥”）

### 6.1 为什么必须用 SecretStorage

* SecretStorage 用于“敏感信息加密存储”，并且不同平台实现不同，且默认不跨机器同步([Visual Studio Code][1])
* 对“自己本地用”的扩展，这是最标准、最省心的选择

### 6.2 你要实现的“秘钥管理能力”

建议做成一组命令 + 侧边栏 Webview 的 Services 抽屉：

**命令：**

* `Service: Add Profile`（新增 API Profile 元数据）
* `Service: Edit Profile`（编辑 endpoint / 请求格式 / 响应映射）
* `Service: Set API Key`（输入 key → SecretStorage.store）
* `Service: Delete API Key`
* `Service: Test Profile`（发一个最小请求验证可用性）

**Services 抽屉（Sidebar Webview）**

* 显示 Profile 名称、类型（translation/llm）、状态（是否已配置 key）
* 以状态点/徽标标识可用性（已配置/未配置/测试失败）
* **不显示 key 值**（最多显示 “已配置/未配置”），保存后回显 `******`

### 6.3 安全细节建议（自用也值得做）

* **默认开启“发送前预览确认”**（可配置关闭）
* key 输入使用 `showInputBox({ password: true })`
* 日志中不记录请求头/请求体原文（避免泄露）
* 可选：剪贴板自动清空（例如复制结果后 N 秒清空；你可以参考社区同类扩展的做法，但实现上你自己掌控即可）

### 6.4 MCP 存储与管理（仅存储）

* MCP 配置保存于 `mcps.json`，API Key 仅存 SecretStorage（`apiKeySecretId` 作为索引）
* **字段集合**：`id` / `name` / `function` / `code` / `apiKeySecretId` / `createdAt` / `updatedAt`（`tags` 可选）
* 需要支持新增/编辑/删除/设置 Key/测试连接等命令
* QuickPick/命令面板支持按名称模糊检索与快速定位

---

## 7. 翻译功能设计（离线兜底 + 在线增强）

### 7.1 命令设计

* `Translate: Auto (Copy)`：自动检测方向，翻译后复制
* `Translate: ZH → EN (Replace)`
* `Translate: EN → ZH (Replace)`
* `Translate: To Comment`：结果插入为注释（适合代码注释双语）
* `Translate: Settings`：切换默认输出策略/默认服务

### 7.2 文本保护策略（强烈建议）

翻译前对以下片段“冻结”，避免破坏格式：

* 反引号代码：`` `code` ``
* Markdown 代码块：`lang ... `
* URL、路径、`{{变量}}`、`${var}`

实现思路：

1. 用正则分段，替换成占位 token（如 `__BLOCK_1__`）
2. 翻译仅对“可翻译段”执行
3. 翻译后再把 token 还原

### 7.3 Provider 设计

* `BuiltinProvider`：离线词库/规则兜底（不追求完美，只保证“永远能用”）
* `ApiProvider`：走你配置的 translation profile（联网）

失败策略：

* 若网络/鉴权失败 → 提示原因 → 自动降级 Builtin（或直接报错，由用户设置决定）

---

## 8. 提示词优化（Polish）设计

### 8.1 离线规则优化（必做）

提供 3 种“策略”，对选区/Prompt 内容生效：

1. **Clarify（更清晰）**

   * 补齐缺失信息提示：目标、输入、输出、约束
2. **Structure（更结构化）**

   * 自动生成标准段落：Role / Task / Context / Constraints / Output format / Examples / Checklist
3. **Strict（更强约束）**

   * 强制输出格式（如 JSON、表格、Diff）
   * 增加自检清单（边界条件、复杂度、错误处理）

这三种离线策略可完全 deterministic，稳定可靠，且不需要模型。

### 8.2 在线 LLM 优化（可联网调用）

在 `profiles.json` 中再新增 `type = "llm"` 的 profile，支持：

* OpenAI-compatible / 自建 endpoint / 任何自定义 JSON API
* 将“待优化 prompt + 指令模板”发给服务，返回优化结果

建议内置三套 prompt（模板），让用户可编辑：

* `polish_clarify.md`
* `polish_structure.md`
* `polish_strict.md`

同样支持输出策略：

* 替换选区 / 插入下方 / 新建文档 / 复制

### 8.3 优化词功能增强（离线 + 在线）

**离线增强（规则化即可落地）**

* Prompt Lint：检测缺失字段（目标/输入/输出/约束/格式），给出修复建议
* 结构化模板：一键生成 Role / Task / Context / Constraints / Output / Checklist
* 格式约束：内置 JSON/表格/Markdown 输出模板（可配置字段）
* 变量辅助：提示缺失变量、展示变量清单与默认值

**在线增强（可选联网）**

* 多版本对比：一次生成 2–3 个变体（清晰/结构/严格）
* 质量评分：输出 0–100 分 + 改进理由（仅解释，不替用户判断）
* 示例生成：给出简短输入/输出样例，便于验证可用性
* 语义压缩：当输入过长时，先压缩再优化（可选开关）

**安全与可控**

* 默认“发送前预览确认”，支持脱敏模式
* 输出前展示“改动摘要 + Diff”
* 支持一键回退到上一个版本

### 8.4 优化词工作流（从编辑到应用）

1. 选区/粘贴 Prompt → 进入优化工作台
2. 选择策略（Clarify/Structure/Strict/Custom）
3. 配置约束（语气/受众/长度/输出格式）
4. 生成结果 → 预览 Diff → 应用（替换/插入/复制/新文档/保存为 Prompt）

---

## 9. 功能清单总览（MVP / V1 / V2）

### 9.1 MVP（先做这些就能天天用）

1. Prompt：新增/检索/插入/收藏/最近
2. Plan：Daily/Weekly 模板插入
3. Translate：Auto + Replace + Copy
4. API Profiles：新增 profile + Set key（SecretStorage）+ Test
5. Polish：离线三策略（Clarify/Structure/Strict）
6. MCP：新增/编辑/删除 + Set Key（SecretStorage）+ 按名称查询

### 9.2 V1（体验升级）

* 侧边栏 Webview View：顶栏 + 抽屉式主界面（Quick Actions / Prompt / Plan / Translator / Services）
* Prompt/Plan/Services/MCPs 抽屉式管理与快速检索
* Prompt 变量系统：`{{date}} {{lang}} {{outputFormat}}`
* Prompt 优化工作台（Webview 双栏 / Diff / 应用历史）
* Scratchpad：插件专属笔记页
* 导入/导出（JSON）

### 9.3 V2（更像“工具箱产品”）

* Webview 编辑器：Prompt/Plan/Profile 可视化编辑
* 版本历史（Prompt revisions）
* 工作区级别的 Profiles（与 global profiles 并存）
* 组合命令：`Translate + Polish`、`Selection → Ask AI Prompt` 等
* Prompt Lint + 质量评分 + 多版本对比（可配置）

---

## 10. 命令与快捷键设计（建议默认配置）

命令体系遵循：

* `prompt.*`
* `plan.*`
* `translate.*`
* `service.*`
* `mcp.*`
* `polish.*`
* `tool.*`

> VS Code 的 commands、keybindings、menus、views 等都通过 package.json 的 contributes 字段声明，这是标准贡献机制。([Visual Studio Code][7])

示例命令表（你可以直接照抄到 `package.json` 的 contributes.commands）：

| Command ID                | 标题（Command Palette）        | 建议快捷键         | 说明                  |
| ------------------------- | -------------------------- | ------------- | ------------------- |
| `prompt.insert`           | Prompt: Insert             | `alt+p`       | QuickPick 搜索并插入     |
| `prompt.addFromSelection` | Prompt: Add from Selection | `alt+shift+p` | 选区保存为 prompt        |
| `prompt.manage`           | Prompt: Manage             |               | 管理（编辑/删除/导入导出）      |
| `plan.insertDaily`        | Plan: Insert Daily         | `alt+d`       | 插入每日计划模板            |
| `plan.insertWeekly`       | Plan: Insert Weekly        | `alt+w`       | 插入每周计划模板            |
| `translate.autoCopy`      | Translate: Auto (Copy)     | `alt+t`       | 自动方向，复制结果           |
| `translate.zh2enReplace`  | Translate: ZH→EN (Replace) |               | 强制方向替换              |
| `translate.en2zhReplace`  | Translate: EN→ZH (Replace) |               | 强制方向替换              |
| `service.addProfile`      | Service: Add Profile       |               | 新增 API Profile      |
| `service.setKey`          | Service: Set API Key       |               | SecretStorage 存 key |
| `service.test`            | Service: Test Profile      |               | 发最小请求验证             |
| `mcp.add`                 | MCP: Add                  |               | 新增 MCP 配置           |
| `mcp.setKey`              | MCP: Set API Key          |               | SecretStorage 存 key |
| `mcp.search`              | MCP: Search by Name       |               | 按名称检索/选择 MCP      |
| `polish.clarify`          | Polish: Clarify            | `alt+c`       | 离线清晰化               |
| `polish.structure`        | Polish: Structure          | `alt+s`       | 离线结构化               |
| `polish.online`           | Polish: Online             |               | 在线 LLM 优化           |

---

## 11. 技术选型与项目结构

### 11.1 技术选型（推荐）

* TypeScript（扩展与 Webview 端共用）
* Node 环境（VS Code 扩展运行在 Node 环境中）
* Webview View API（侧边栏主界面）([Visual Studio Code][3])
* Webview 端：React 18 + VS Code Webview UI Toolkit（自带主题适配）
* 图标库：Codicons
* 构建工具：Vite（打包 Webview 资源）
* 样式方案：CSS Modules 或 Tailwind（建议加前缀避免冲突）
* 通信机制：`webview.postMessage` <-> `window.addEventListener('message')`
* 网络：使用 `fetch` + AbortController + timeout（或你熟悉的 http client）

### 11.2 推荐目录结构

```
my-extension/
  src/
    extension/
      extension.ts               # activate/register commands
      sidebarProvider.ts         # WebviewViewProvider
      commands/
        promptCommands.ts
        planCommands.ts
        translateCommands.ts
        serviceCommands.ts
        mcpCommands.ts
        polishCommands.ts
      storage/
        jsonStore.ts             # 读写 globalStorageUri 下的 json
        migrations.ts
        secretStore.ts           # SecretStorage 包装
      providers/
        translation/
          builtinProvider.ts
          apiProvider.ts
        polish/
          rulesProvider.ts
          llmProvider.ts
        http/
          httpClient.ts          # timeout/retry/redaction
      services/
        profileService.ts
        promptService.ts
      messages/
        messageRouter.ts
      templates/
        plans/
        polish/
      utils/
        textProtect.ts
        variableRender.ts
        languageDetect.ts
    webview/
      index.tsx
      App.tsx
      components/
        common/
          Drawer.tsx
          TopBar.tsx
          IconButton.tsx
        prompts/
        plans/
        translator/
        services/
      styles/
        main.css
      utils/
        vscode.ts                # acquireVsCodeApi 封装
  package.json
  vite.config.ts
  tsconfig.json
```

Webview View 的实现思路是：在 package.json 贡献 view container / webview view，然后实现 WebviewViewProvider 并注册。([Visual Studio Code][3])

QuickPick 作为高频交互，按官方交互建议可用分组、分隔符增强可读性。([Visual Studio Code][4])

### 11.3 Webview 通信协议（RPC 风格）

* 前端发：`{ command: 'savePrompt', payload: { ... } }`
* 后端回：`{ command: 'savePromptSuccess', payload: { id: 'p_001' } }`
* 统一处理：成功/失败都有标准字段，便于 Toast 与状态更新

---

## 12. 网络请求与“格式（请求/响应映射）”设计

### 12.1 Profile 驱动的请求构造

每个 profile 定义：

* baseUrl / path / method
* headers（支持 `{{secret:apiKey}}`、`{{inputText}}` 等变量）
* bodyTemplate（JSON 对象模板）
* timeoutMs
* responseTextPath（dot-path）

执行流程：

1. 用户触发翻译/在线润色
2. 选择 profile（或用默认 profile）
3. 从 SecretStorage 取出 key（若不存在 → 引导设置）
4. 渲染 headers/body
5. 发送请求
6. 解析 JSON 响应并抽取文本
7. 输出到编辑器/剪贴板/新文档

### 12.2 “发送前预览确认”（强烈推荐默认开启）

预览内容包含：

* 目标服务名、URL（不展示 key）
* 将发送的文本（可允许“只显示前 N 字符”）
* 勾选：是否脱敏（可选）

---

## 13. 配置项设计（contributes.configuration）

你至少需要这些 settings：

* `toolbox.defaultOutput`: `"clipboard" | "replace" | "insertBelow" | "newDoc"`
* `translate.defaultProfileId`
* `polish.defaultProfileId`
* `network.confirmBeforeSend`: boolean
* `network.timeoutMs`: number
* `redaction.enabled`: boolean
* `redaction.patterns`: string[]（正则字符串数组）
* `prompt.variables.defaultLang` 等

所有配置项通过 contributes.configuration 暴露给用户设置，是 VS Code 扩展的标准方式。([Visual Studio Code][7])

---

## 14. 里程碑与任务拆解（不含上线部署）

### Phase 1：双端工程 + UI 骨架

* 工程初始化：Extension Host + Webview（React + Vite）
* WebviewViewProvider 注册与侧边栏挂载
* 顶栏 + Drawer 基础组件 + 主题 token 验证
* JSONStore / SecretStore 基础层

### Phase 2：Prompt Drawer + 通信层

* Prompt 数据加载与 CRUD
* 抽屉列表 + 详情嵌套抽屉
* 前后端消息协议打通（插入/复制/保存）
* 拖拽排序与收藏/最近

### Phase 3：Plan / Translator / Services / MCP

* Plan Tab + Todo List + 生成器 Modal
* Translator 面板与 500ms debounce（可配置）
* Services/MCP 抽屉：状态指示 + SecretStorage + Test Profile
* 命令面板 / QuickPick 与抽屉联动

### Phase 4：Polish 工作台 + 体验打磨

* Polish 双栏工作台 + Diff 预览 + 应用历史
* Toast 反馈、动效与键盘快捷键
* 状态记忆（抽屉开合/选中项/上次筛选）

---

## 15. 测试与质量保障

建议最低做到：

* 单元测试（纯逻辑）：

  * variableRender、textProtect、languageDetect
  * profile 渲染与响应解析
* 集成测试（命令执行）：

  * 插入/替换逻辑
  * SecretStorage 包装（可 mock）
* 网络层：

  * mock fetch，覆盖超时、429、401、解析失败

---

## 16. 本地打包与安装（不发布 Marketplace）

你不需要发布扩展；只要打包成 VSIX，本地安装即可。官方文档明确支持“打包为可安装的 VSIX 文件并分享/安装”。([Visual Studio Code][8])

建议流程：

1. 使用 `vsce package` 打包 VSIX（vsce 是官方工具链的一部分）([Visual Studio Code][8])
2. VS Code 中通过 “Install from VSIX…” 安装
3. 更新时重新打包并覆盖安装

---

## 17. 风险与应对

### 17.1 秘钥安全风险

* SecretStorage 安全性依赖系统密钥链，但仍需要警惕恶意扩展或环境风险（尤其你机器装了很多第三方扩展时）。([GitHub][6])
  应对：
* 不显示 key 明文
* 不记录含 key 的日志
* 默认预览确认
* 仅在需要时注入 key 到请求

### 17.2 数据损坏/迁移

* JSON schemaVersion + migrations
* 每次写入前备份一个 `.bak`（可选）

### 17.3 API 格式多样导致适配复杂

应对：

* 先实现“自定义 JSON 请求 + dot-path 响应提取”的最小通用方案
* 后续再加更强的映射（如 JSONPath）作为增强

---

## 18. 交付物清单（你最终会得到什么）

* 一份可本地安装的 `.vsix`
* 一个侧边栏 Webview 工具箱 + 命令面板高频命令
* 本地可备份的 prompts/plans/profiles JSON
* SecretStorage 存储的 API keys
* 翻译与在线优化能力（可选联网）

---

## 19. 附录：你可以直接拿去当 README 的“使用说明骨架”

1. 安装：VSIX 安装
2. 初始化：创建/导入 prompts.json
3. 添加 Prompt：选区 → `Prompt: Add from Selection`
4. 插入 Prompt：`Prompt: Insert`
5. 设置翻译服务：`Service: Add Profile` → `Service: Set API Key` → `Service: Test Profile`
6. 翻译：`Translate: Auto (Copy)`
7. 优化提示词：`Polish: Structure` 或 `Polish: Online`



[1]: https://code.visualstudio.com/api/extension-capabilities/common-capabilities?utm_source=chatgpt.com "Common Capabilities | Visual Studio Code Extension API"
[2]: https://code.visualstudio.com/api/extension-guides/command?utm_source=chatgpt.com "Commands | Visual Studio Code Extension API"
[3]: https://code.visualstudio.com/api/extension-guides/webview#webview-views?utm_source=chatgpt.com "Webview Views | Visual Studio Code Extension API"
[4]: https://code.visualstudio.com/api/ux-guidelines/quick-picks?utm_source=chatgpt.com "Quick Picks | Visual Studio Code Extension API"
[6]: https://github.com/microsoft/vscode-discussions/discussions/748?utm_source=chatgpt.com "Where are the VS Code extension secrets stored exactly?"
[7]: https://code.visualstudio.com/api/references/contribution-points?utm_source=chatgpt.com "Contribution Points | Visual Studio Code Extension API"
[8]: https://code.visualstudio.com/api/working-with-extensions/publishing-extension?utm_source=chatgpt.com "Publishing Extensions | Visual Studio Code Extension API"
