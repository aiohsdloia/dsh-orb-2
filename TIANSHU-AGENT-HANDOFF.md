# 天枢工作交接

2026-11-27 · 交给在同一工作区继续维护天枢的 agent

工作区为 `C:\Users\10840\Documents\OpenLab\projects\dsh-orb-2`。本轮功能基准是 `3d43545`，在 `master`。接手时先读 [AGENTS.md](AGENTS.md)、[知识索引](KNOWLEDGE.md) 和最近的 [实测记录](notes/2026-11-27.md)，再核对 Git 和本机进程状态。天枢是个人电脑管家，OpenLab 是另一个项目，也是开发宿主。下文的「OpenLab 升级」是天枢要支持的实际协作场景。

## 用户要实现的体验

在「OpenLab 升级」里，已经有一个 ZCode 会话负责实现，也有一个 Codex 会话负责项目决策、派工和验收。用户目前亲自搬运工作包和结果。天枢要接手搬运工作，让已有会话保留各自的上下文。

用户可以当次指定找谁、让谁先做、是否并行、结果回给谁、在哪一步等确认。Codex 指挥 ZCode 是这个项目的一种常用分工。用户也可以只请 Codex 看方案、让 ZCode 复测、请独立帮手看日志，或暂停其中一步。接口应提供会话发现和绑定、短消息投递、状态查询与按原请求回执，由当次指令决定分工和顺序。关键操作如合并和破坏性删除继续由用户批准，审批要在实际执行端生效。

给原会话转发短工作包即可，带上工作区、分支或提交、任务目标和所需证据。只存在于原会话的决策和未完成上下文，继续由该会话保留。独立复核可以用新会话。若 ZCode 确实无法接入现有桌面会话，应和用户确定一个交接点，再把当前任务、已验证的提交和待办交给可续接的 CLI 会话。不要在同一个 checkout 并发安排两个写入者。

## 改动和证据

| 项目 | 当前状态 |
| --- | --- |
| 水墨视觉 | `1ee8269` 完成水墨图标、北斗星图和 DSH / OpenLab 双入口稿。后续 `bc1baa1` 已把水墨布局接入 [原生启动器](butler/desktop/launcher.ps1)，并移除旧图标生成脚本。[视觉资产](butler/assets/tianshu-picker.png)及[原视觉交接](TIANSHU-ART-HANDOFF.md)可作参考。原视觉交接中的「原生待接入」已过时。 |
| 旧主机指挥台 | [设计](docs/pm-courier-design.md)和[会话预设](butler/pm/courier-persona.md)保留在仓库。旧版靠 DSH Computer Use 读 ChatGPT / ZCode 窗口、粘贴工作包并定时检查。已有窗口操作和任务下发的历史验证。 |
| Agent HUD 对照 | `31b4287` 记录 **ADAPT** 决策。参考现成的会话寻址、短消息、排队、回复关联和投递不确定时避免重发。Agent HUD 已有 Codex Windows 桌面队列路径。已核对源码，尚未在本机对原 Codex 会话投递。Agent HUD 0.6.15 的 Windows 发行版未给 ZCode 安装收件 hook。 |
| 天枢 → Codex CLI → 天枢 | `3d43545` 增加 [DSH 提交和查询工具](butler/pm/dsh-review-plugin.mjs)、[后台 Codex 执行](butler/pm/codex-review.mjs)、[SQLite 状态和回执](butler/pm/review-store.mjs)、Web 启动选项及[回归测试](butler/control-plane/test/codex-review.mjs)。它为每个请求开一个临时只读 Codex 回合，仅审查天枢仓库的一笔固定 Git 提交，差异上限 96 KiB。同一任务 ID 只能领取一次。 |
| Windows 真实审查 | `dsh-proof-normal-1127` 由 DSH headless 提交、后台自动领取、Codex 回复，DSH 在同一回合取回同一 ID 的结论。审查目标 `335c609`，返回错误码 `1310` 和文件行号，用时约 128 秒。已验证同 ID 重送不会再跑一轮。Web 只核对配置能加载，当前 Web 实例与手机端未实测。 |
| ZCode CLI 和桌面 | `335c609` 记录本机桌面 `3.14.1.7714`、内置 CLI `0.16.9`。用户的桌面 API 模式每次启动需输入 Key。CLI 独立探针抵达模型服务后收到 HTTP `429`、Provider `1310`，没有模型回执，也无法确认 CLI 与桌面用了同一把 Key。本次测试未向已打开的桌面原会话投递。用户说明额度 11 月 30 日重置，复测前先核对实际恢复状态。 |

本轮验证和部署入口见 [Codex 审查用法](docs/codex-review.md)。在 `butler/control-plane` 下执行 `npm test` 可跑本机回归，无需联系模型服务。Web 工具通过 `start-dsh-0.2.ps1 -EnableCodexReview` 或启动环境中的 `STEWARD_ENABLE_CODEX_REVIEW=1` 加载。Windows 上随桌面的 Codex CLI 曾出现独立进程缺少软件包身份，无法启动 shell。试点由天枢准备固定提交的差异，Codex 直接审阅该差异。

## 接手后的第一条验收链

1. 从现有会话列表确认「OpenLab 升级」的两个目标。只读查到了 Codex 候选「Open Lab 项目协调接管与 Phase T 补测」，尚未确认它仍是用户当前认定的原会话。核对项目、会话 ID 和当前状态。向现有 Codex 对话发送用户可见消息前取得用户明确授权。
2. 先验证 Codex 原会话的一条只读消息。可用探针「仅根据已有会话回复 `OPENLAB_RELAY_ACK` 和最近一项待验收事项，不继续任务」。核对回合出现在同一会话，随后再验证由天枢发起的同类投递。临时审查成功只证明后台审查能力，不能替代这项验收。
3. ZCode 分两条验证。额度恢复后，验证两次独立 CLI 启动是否都能拿到机器可读回复，以及任务能否按会话 ID 续做。另查当前桌面版本是否提供可程序化投递到指定任务的入口。官方远控能打开并继续已有任务，这不足以证明天枢能用它做程序化投递。原会话收件成功与模型成功回执要分别记录。
4. 连接一轮实际工作包。Codex 指定任务和验收条件，ZCode 在约定的 checkout 做改动并回报，结果回到发单的 Codex 会话。检查能按任务 ID 对应原请求与回复，忙时可见排队，送达不确定时没有重复派单，用户能临时改变顺序或暂停。
5. 链路稳定后，再把派单、状态与关键操作审批接到已有远程渠道。首轮建议在本机完成，随后验证真实 Web 和手机入口。

技术参考可从 [Agent HUD 消息机制](https://agenthud.app/docs/zh/mcp/messaging/)、[固定版本的 Codex Windows 投递源码](https://github.com/jazzenchen/agent-hud-open/blob/c0b36aea7d334957be7b53ca3cf0f2eaff9b5327/src/crates/platform/src/delivery/codex/windows.rs)、[0.6.15 发布说明](https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.6.15) 和 [ZCode 官方远控](https://zcode.z.ai/cn/docs/remote-control) 开始。实际部署和审批授权遵循 [AGENTS.md](AGENTS.md) 及用户本轮的明确指令。交接文档本身不授予外发、合并、删代码、进程停止或推送权限。
