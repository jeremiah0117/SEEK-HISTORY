# 实际执行回执

此目录只存真实执行结果；template.json 是空白模板，不代表已生成、已审核或已集成。

固定路径（相对本目录）：
- `pilot.json`：SH-CHAR-BALAAM-V01、SH-CHAR-BALAK-V01、SH-COVER-001-V01、SH-SCENE-001-V01
- `batch-1.json`：SH-CHAR-JOHA-V01、SH-CHAR-ORPAH-V01、SH-CHAR-ABIDAN-V01、SH-CHAR-MOSES-V01、SH-CHAR-ZIMRI-V01、SH-CHAR-COZBI-V01、SH-CHAR-PHINEHAS-V01、SH-CHAR-OSHNA-V01、SH-SCENE-002-V01、SH-SCENE-003-V01、SH-SCENE-004-V01、SH-SCENE-005-V01、SH-SCENE-006-V01
- `style-reference.json`：STYLE-REF
- `pilot-review.json`：GATE-PILOT
- `optional.json`：DERIVE-HERO
- `map-brief.json`：MAP-BRIEF
- `browser-qa.json`：QA-BROWSER
- `integration-qa.json`：QA-INTEGRATED

填写前读 ../handoff.md；同批次保留所有已记录条目，未成功填 blocked/failed 和原因。目标研发分支中可读取回执才算已回填；如独立分支未合并，须回报分支和 PR。不得把 delivered 当成 approved。
