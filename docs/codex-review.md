# 天枢的 Codex 审查

天枢可以把一条简短的审查请求交给本机 Codex CLI，再把结论写回同一个任务。第一版只审天枢仓库里已经提交的单笔改动。它会为每次审查开一个临时 Codex 回合。

## 使用

主机需要已有的 Node 24、Git、DSH 0.2.2-rc.4 和已登录的 Codex CLI。Windows 上使用 `codex.exe`；如果看门狗启动时的 PATH 找不到它，在看门狗环境中将 `STEWARD_CODEX_EXE` 设为该可执行文件的绝对路径。

启动 DSH Web 时给 `butler/desktop/start-dsh-0.2.ps1` 加 `-EnableCodexReview`，或让启动脚本继承 `STEWARD_ENABLE_CODEX_REVIEW=1`。该选项在进程启动时加载。工具可在启用后通过 DSH Web 或它的现有配对入口调用。

在天枢对话里可以说「请 Codex 审查提交 335c609，确认独立 ZCode 探针记录了什么错误码，并带回文件行号」。`tianshu_review_submit` 送入任务，`tianshu_review_status` 最多等待 30 秒并返回同一任务的状态和结论。

也可以在仓库根目录直接检查这一段链路。

```powershell
node --no-warnings butler/pm/codex-review.mjs submit --id review-example --commit 335c609 --question "确认记录的错误码，附证据"
node --no-warnings butler/pm/codex-review.mjs status --id review-example --wait 30
```

请求用同一任务 ID 重试时保留原来的提交和问题。若改问另一件事，使用新 ID。记录写入天枢控制面的本地数据库，测试可用 `BUTLER_DB` 指向单独的 SQLite 文件。

## 状态怎么读

| 状态 | 已有的证据 |
| --- | --- |
| `queued` | 请求已入库。用同一个 ID 重送可以再次启动领取，同一行只能被领取一次。 |
| `dispatching` | 本机有一个 worker 已领取，还没见到 Codex 的回合开始事件。 |
| `running` | Codex 已发出 `turn.started`。模型最终是否生成回复仍待确认。 |
| `replied` | Codex 正常退出并报告回合完成，最终文本已写回。 |
| `failed` | 本地启动或读取提交失败，或者 Codex 明确报告回合失败。 |
| `uncertain` | 请求被领取后五分钟未收到终态，或者 Codex 退出但未确认最终回复。继续查同一个 ID，晚到的结果仍可回写。 |

审查输入是任务问题和 Git 根据固定提交号生成的差异，超过 96 KiB 的差异会被拒绝。审查主题在本机存储，差异会随 Codex 使用已配置的模型服务。CLI 以只读模式启动，并关闭 shell、应用连接、插件和 hooks。需要更广的文件上下文时，先缩小问题或拆分提交。这条通道只提供审查，合并和删除继续通过各执行端的现有流程处理。
