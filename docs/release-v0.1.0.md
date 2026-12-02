# v0.1.0 发布说明 / Release Notes

发布日期 / Released: 2026-12-03
协议 / License: Apache-2.0

---

## 一、这次发布了什么 / What ships

**确定性规则层 + 可换模型的全栈访谈原型。** 访谈中的六个动作（`hold` / `de-escalate` / `respect` / `echo` / `follow-up` / `warmup`）由 `server/src/engine/rules.js` 判定，模型只负责把话讲得像人。

- **通用模型档**：`MODEL_PROVIDER=openai` 接任何 OpenAI chat 兼容端点（DeepSeek、通义、智谱、Moonshot、本地 Ollama / vLLM / LM Studio、自建网关），只改环境变量，不改源码。`xinghuo` 仅覆盖讯飞星火的特有路径与鉴权（继承通用实现后覆写）。
- **回复守卫**：`engine/reply-guard.js` 对模型输出做六项校验（一问、安全话术逐字、`noClarify` 零问句、保护动作不索求、`respect` 不重提被拒实体、`echo` 只锚定且一个确认问句）。违规即整段丢弃、替换为确定性话术，并写入会话 `meta.guard` 留痕。
- **安全动作不经过模型**：`hold` 由规则层直接输出固定话术（`provider: "rule-guard"`），模型不在调用链上——"幻觉把话题拉回高危往事"在结构上不可能，而不是靠提示词约束。
- **契约校验**：`npm run verify`（离线 23 项：源码语法、端点与 `docs/api-contract.md` 对拍、守卫单元断言、端到端五条语料、三种导出冒烟），含空跑门禁——若语料没触发 `hold` 或 `respect` 直接判失败，防止测试静默通过。
- **知情同意先行**：未签署不得开会话（403 `CONSENT_REQUIRED`），六段逐条同意、两档授权分开勾选、签署记录带版本号。
- **产出**：网页时间轴、Word 传记（`.docx`）、结构化档案（CSV with BOM）；事件卡保留 `versions[]` 各版原话，不合并成定论。

## 二、边界 / Known boundaries

- **不做心理治疗**。识别到临床抑郁、创伤或高危信号时只提示寻求专业帮助，不评估、不诊断、不随访。
- **实体抽取是粗匹配**：人物靠亲属称谓、地点靠后缀字、物件仅限食物词表；旧物、场所、地名覆盖有限（MVP）。
- **方言只到口吻层**：称呼与语气词层面，语音转写（ASR）与合成（TTS）仍是可替换占位，未接真实引擎。
- **数据层是本地 JSON 文件**（`server/data/db.json`），适合单机或内网有状态运行；公网部署前须改为外部托管存储、密钥走平台管理。
- **知识库证据偏西方/机构样本**，岭南社区认知正常老人的直接证据有限，外推需谨慎。

## 三、未验证项 / Not yet verified

这两条写在明处，不藏在文档角落：

1. **`npm run verify -- --real` 从未实跑**。接入真实模型后"门禁仍守得住"目前是设计与离线断言，不是实测结论。理由：本轮无可用的真实模型密钥。
2. **`hold` 话术只有一套**，未按高危类型（绝望 / 自伤 / 受虐 / 丧亲）细分共情，也未经临床或社工专业审校。单套话术在真实场景中的适当性未知。

## 四、快速开始 / Quick start

```bash
npm run install:all
npm run build && npm start      # http://127.0.0.1:9000
npm run verify                  # 离线契约与门禁校验，23 项
```

默认 `MODEL_PROVIDER=mock`，零外网即可跑通全流程。接真实模型见 README「环境变量」与 `docs/api-contract.md` 第四节。

## 五、引用 / Citation

本版本对应 tag `v0.1.0`，被引元数据见根目录 `CITATION.cff`。GB/T 7714—2025 与 APA 7 两种格式的具体著录样例见 `README.md` 的「引用本项目」一节。
