# SEEK-HISTORY · 什亭迷局 V8 视觉协作回路

## 固定入口与数据职责
- `index.html`：离线工作台，包含当次资产台账快照；可手动导入最新权威 JSON 与回执以实时查看，不直接写 Git。
- `task-queue.json`：稳定任务 ID、依赖、优先级、预计交付路径、用途。新增任务先修改队列并注明版本，不复写原任务 ID。
- `../../../../../../shared-assets/asset-catalog.json`：唯一正式图像状态台账；planned_path 不是实际 file_path。工作台显示的任务结果不能代替审核。
- `receipts/`：实际执行结果、验证和阻塞记录。模板不是已完成回执。

## 执行顺序
1. Pilot：先找回主海报已认可的原图并记录风格、巴兰/巴勒肖像、什亭营地；当前台账尚未批准任何图。QA-BROWSER 可并行。
2. GATE-PILOT：历史、权利、美术分别审核，真实审批后才进入 Batch 1 的8角色+5场景，并允许正式接入。
3. 阅读器接入：仅使用真实可读且正式批准资产。场景须核对使用段落；保持 HTML 正文区域完全不动；完成资源、文本、交互、打印、浏览器实测后才标 integrated。
4. 后续候选：按需主图横裁、SVG 地图、时间轴；须独立立项及审核。未列为需求的道具、纹理、图标不用先生产。

## 回执写入规则
固定路径见队列；以 `receipts/template.json` 为结构起点。result 允许 pending / delivered / blocked / failed / verified，delivered 只表示真实交付、不等于 approved。每批覆盖更新时保留其他任务条目；失败保留原因。JSON 顶层 delivery_commit 若与回执同一提交无法自引用，填 null，最终回复报告实际提交号；也可随后追加已验证提交号。审核字段必须来自真实审核，不自填专家或用户批准。非图片任务不适用像素/生成提示字段，可为 null；写 tests、evidence_paths、notes。回执不得包含令牌或敏感信息。

## 返回与续接
用户说“之前的任务已完成（批次：pilot）”时，读取目标研发分支最新 HEAD、task-queue.json、固定回执、资产总台账、实际文件。若回执在独立分支，核对该分支/PR 与目标分支状态；未合并不得宣称目标分支已有文件。核对真实二进制、SHA-256、尺寸、审核记录、引用路径；未满足则输出阻塞清单。通过才接入 visual-v1，并再次运行原文及浏览器验收。提交研发分支，团队审核后合并 main。若未同步 Git，用户需提供实际 ZIP 或分支/PR；聊天消息本身不是文件同步。

## 可直接交给执行 Agent 的提示词

你是 SEEK-HISTORY（寻见）《槐树下的毒饵：什亭迷局》V8 视觉协作执行 Agent。
仓库：https://github.com/jeremiah0117/SEEK-HISTORY
目标研发分支：shittim-v8-visual-pilot（不得写 main；先同步最新 HEAD，不强推、不覆盖他人改动）。
入口：projects/script-mystery/works/shittim/design/collaboration/index.html
读取机器清单：projects/script-mystery/works/shittim/design/collaboration/task-queue.json
交付协议：projects/script-mystery/works/shittim/design/collaboration/handoff.md
先读取 AGENTS.md、catalog.json、shared-assets/asset-catalog.json、shared-assets/production-standard.md、docs/standards/historical-integrity.md、作品 design/history/ 全部规范及 visual-v1/pilot-assets.json；每项再读原始角色或主 DOCX 对应段落。以最新台账和真实文件为准，不把 planned 当成成品。
执行所选任务（若未指定，只执行 pilot：主海报、巴兰、巴勒、什亭营地及 STYLE-REF；不要提前生成其他13张）。主海报优先找回用户此前认可的高清油画质感原图；保留细节、不过度写实、不粗糙。不要用新随机图替代。肖像统一风格；有可复用的源图优先派生，不重复随机生成。使用历史前缀、资产提示、具体来源约束、统一禁用后缀。图像仅 F 艺术演绎，不新增证据，不改写原始 V8/V5。
每项真实文件放入 task-queue.json 中 expected_path 对应的仓库相对路径（如已存在，先核对内容、版本和审核，不覆盖已发布资产）。生成源图保留真实路径，网页优先 WebP；尺寸/体积是建议目标。实际生成或派生后计算 SHA-256，记录尺寸、字节、工具/模型、日期、完整提示词、参考来源、授权、历史依据和审核状态。未通过独立审核仅 draft/review，不自行批准。若工具无法生成、上传、审核或运行浏览器，登记 blocked 与实际原因，禁止伪造成功。
保存回执到任务指定 receipt_path。pilot/batch-1 采用每批单一 JSON，保留既有条目按 task_id 更新；其他回执按固定路径。回执遵循 receipts/template.json；实际图片入库后同步权威 shared-assets/asset-catalog.json 的 file_path、sha256、creator_tool、review 等真实字段及 catalog 统计；不要改原始母本，不擅自立项候选。仅在已获团队批准的条件下升级资产状态。
完成后在研发分支提交实际图片、回执、台账修改（可用独立子分支/PR，回执必须说明 head 分支和提交号，等待合并至目标研发分支）；检查真实文件路径、格式、尺寸、校验值与回执一致。严禁用空文件、外链、占位图或假审核充数。若 Git 不可写，交付保留相对目录的 ZIP 与回执，明确未提交。
返回简短总结：批次、完成/阻塞 ID、回执路径、真实文件路径、提交号/PR、待审核项。用户回到原聊天只需回复“之前的任务已完成（批次：pilot）”，后续 Agent 从固定路径重读仓库并核验接入。


## 2026-12-08 · 互动试玩接管补充

继承本协议，当前开发在 `shittim-interactive-prototype`，目标仍为 `shittim-v8-visual-pilot`。R03 真实候选已恢复，具体文件及校验值见台账和最新 pilot/style-reference 回执。旧阻塞回执另存 archive-r03，不再把“无法上传真实图片”作为当前结论。游戏研发继续使用本目录 task-queue.json；跨阶段入口见根目录 docs/agent/MASTER-PROMPT.md、PROJECT-STATE.md 和 HANDOFF.md。

运行 `python scripts/sync-collaboration.py` 可从最新权威 JSON 更新工作台快照；不需要联网 fetch。主海报 V02 仍保留原图，未通过 Pilot 历史/权利/人物美术审核。候选仅进入团队试玩，正式阅读器原文和审核关卡保持。
