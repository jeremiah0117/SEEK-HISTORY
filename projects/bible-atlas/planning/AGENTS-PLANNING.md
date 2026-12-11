# Codex 接续策划任务（草案）

当前只允许策划、检索并维护元数据。不得下载、生成、缓存、上传图像，不得部署。

1. 读取 BIBLE-66-VISUAL-PLAN.md、book-visual-plan.json、EXTERNAL-ART-INDEX.md、external-art-index.json。
2. 验证66卷唯一编号及所有主图、配图槽位；先执行8卷试点的官方馆藏检索。
3. 作品以机构+馆藏ID去重；以多对多关联书卷和槽位。保留来源链接、馆藏号、作者、年代、权利证据链接、检查日期。缺失信息用null，不猜测。
4. 仅检索元数据，禁止直接调用图像下载端点；限制并发，遵守机构API条款。对链接可用性和授权分别验证。
5. 对每个槽位标记 found / gap / review_required；对作品分别记录 source_verified、rights_verified、approved、download_status。候选链接不等同审核通过。
6. 对经文、历史与神学准确性分别审核。生成详细提示词是后续步骤，须在视觉标准与试点通过之后。
7. 输出覆盖率、缺口、版权待核清单与下轮任务；提交前校验JSON、编号与重复链接。未获授权不提交远程仓库。
