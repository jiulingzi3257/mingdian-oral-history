# 接口契约 / API Contract

本文件是「明典人生」后端对外可编程接口的唯一权威说明。同行若要自建实例、替换模型、或把本系统接进自己的研究流程，以本文件与 `npm run verify` 的输出为准。

This file is the authoritative description of the backend's programmable interface. If you self-host, swap the model provider, or wire this system into your own research pipeline, rely on this file and on the output of `npm run verify`.

---

## 一、不变量 / Invariants

这四条是架构承诺，任何版本、任何模型接入方式下都必须成立。`npm run verify` 会逐条断言。

1. **动作由规则层决定**。`hold / de-escalate / respect / echo / follow-up / warmup` 由 `server/src/engine/rules.js` 确定性产出，模型无权改变。
   *The action is decided by the deterministic rule layer; the model cannot change it.*
2. **安全动作不调用模型**。`action=hold` 时后端直接输出固定安全话术，模型不在调用链上，因此不存在“模型幻觉把话题拉回高危往事”的可能。
   *On `hold`, the model is bypassed entirely.*
3. **模型输出可被覆盖**。其余动作下，模型回复须通过 `engine/reply-guard.js` 校验；任一不变量不满足即整段丢弃，替换为确定性话术，并在会话记录 `meta.guard.overridden` 留痕。
   *Model output is validated; violations cause a deterministic fallback plus an audit trail.*
4. **一轮一问**。任何回复不得含一个以上问句；`noClarify` 场景下不得含问句。
   *At most one question per turn; zero when `noClarify`.*

### 回复守卫校验项 / Guard checks

| 编号 | 校验 | 触发动作 | 违规标记 |
|---|---|---|---|
| I1 | 问句不超过一个 | 全部 | `multi_question` |
| I2 | 回复须逐字等于安全话术 | `hold` | `hold_not_canonical` |
| I3 | 不得出现问句 | `noClarify` | `clarify_when_no_clarify` |
| I4 | 不得索要更多内容 | `hold` / `respect` / `de-escalate` | `solicit_in_protected_action` |
| I5 | 不得重提被拒话题的实体 | `respect` | `reopen_refused_topic` |
| I6 | 须含锚点、不得牵出其他实体、须恰好一个确认问句 | `echo` + `anchor_ambiguous` | `echo_missing_anchor` / `echo_extra_entity` / `echo_not_single_confirm` |

---

## 二、端点 / Endpoints

基址为本机实例，默认 `http://127.0.0.1:9000`。所有请求与响应均为 UTF-8 JSON，`Content-Type: application/json`。

<!-- endpoints:begin -->
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/health | 健康检查；返回当前模型档位、端点、模型名与是否已鉴权（不含密钥） |
| POST | /api/persons | 建档：创建受访人 |
| GET | /api/persons | 列出受访人 |
| GET | /api/persons/:id | 受访人详情（含会话与事件摘要） |
| PATCH | /api/persons/:id | 更新受访人档案 |
| GET | /api/consent/template | 知情同意书模板（六段 + 范围 + 签署区） |
| POST | /api/persons/:id/consent | 提交签署结果，校验六段全同意、范围至少一档、签署姓名与关系齐全 |
| POST | /api/sessions | 开启一次访谈会话 |
| GET | /api/sessions/:id | 会话详情（消息、阶段、事件） |
| POST | /api/chat | 单轮对话：规则判定动作 → 生成回复 → 记录事件与线索 |
| POST | /api/asr | 语音转写占位接口（真实方言 ASR 接入位） |
| GET | /api/knowledge | 知识库条目与证据等级 |
| GET | /api/dialects | 可用方言口吻配置 |
| GET | /api/events | 事件列表（含证据等级与复核状态） |
| PATCH | /api/events/:id | 事件复核：人工转 `verified` 并留痕 |
| GET | /api/timeline | 传记时间线投影 |
| GET | /api/leads | 线索队列（待回声 / 待追问 / 拒绝 / 安全告警） |
| GET | /api/export/preview | 传记预览（文本 + 结构摘要） |
| GET | /api/export/biography.docx | 导出传记 Word 文档 |
| GET | /api/export/archive.csv | 导出档案 CSV（UTF-8 BOM，便于 Excel 打开） |
<!-- endpoints:end -->

---

## 三、单轮对话契约 / `POST /api/chat`

### 请求

```json
{
  "personId": "per_xxxxxx",
  "sessionId": "ses_xxxxxx",
  "text": "老人本轮的原始口语文本"
}
```

### 响应

```json
{
  "reply": "助手本轮回复（已过守卫）",
  "provider": "mock | openai | xinghuo | rule-guard | <provider>+guard",
  "guard": { "overridden": false, "violations": [] },
  "action": "hold | de-escalate | respect | echo | follow-up | warmup",
  "reason": "本动作的判定依据（人可读）",
  "flags": { "highRisk": false, "willingnessRefusal": false, "memoryLapse": false, "heavy": false },
  "entities": { "people": [], "places": [], "objects": [], "rawSnippet": "" },
  "event": { "id": "evt_xxxx", "evidence": "single | repeated | uncertain | refused | verified" },
  "duplicated": false,
  "leads": [],
  "tts": { "audioUrl": null, "provider": "mock" }
}
```

`provider` 末尾带 `+guard` 表示本轮模型输出被规则层覆盖，具体违规项见 `guard.violations`。**调用方不应据 `reply` 反推动作，动作以 `action` 字段为准。**

---

## 四、替换模型 / Plugging in your own model

`MODEL_PROVIDER` 三档：

| 取值 | 实现 | 适用 |
|---|---|---|
| `mock` | 本地模板，零外网 | 默认；离线开发与回归 |
| `openai` | 通用 OpenAI Chat Completions 兼容 | OpenAI、DeepSeek、Qwen、智谱、Moonshot、Ollama、vLLM、LM Studio、自建网关 |
| `xinghuo` | 讯飞星火特例（`/v2/chat/completions` + `XFYUN_*`） | 讯飞 MaaS |

通用档全部走环境变量，无需改源码：

```bash
MODEL_PROVIDER=openai
LLM_BASE_URL=https://api.deepseek.com
LLM_CHAT_PATH=/v1/chat/completions
LLM_MODEL=deepseek-chat
LLM_API_KEY=sk-***
LLM_AUTH_HEADER=Authorization
LLM_AUTH_PREFIX=Bearer
LLM_TEMPERATURE=0.7
LLM_MAX_TOKENS=1024
LLM_TIMEOUT_MS=20000
```

本机 Ollama 无需密钥：`LLM_BASE_URL=http://localhost:11434`、`LLM_MODEL=qwen2.5:7b`、`LLM_API_KEY` 留空。

### 模型输入契约 / What the model receives

`engine/prompts.js` 的 `buildTurnMessages(ctx)` 是唯一的消息组装入口，任何适配器不得自建一套。ctx 字段：

| 字段 | 含义 |
|---|---|
| `person` | 受访人档案（称呼、方言偏好） |
| `session` | 会话对象（阶段、消息） |
| `stage` | 访谈阶段 |
| `entities` | 本轮实体：人物 / 地点 / 物件 / 原文片段 |
| `flags` | 敏感、拒绝、含糊、痛苦四类信号 |
| `action` / `reason` / `subType` / `noClarify` | 规则层判定结果与约束 |
| `history` | 最近消息（截取六轮） |
| `dialect` | 方言口吻配置 |

模型只返回自然语言正文；结构化字段（动作、证据等级、实体）一律由规则层写入，模型不参与。

---

## 五、错误码 / Errors

| 状态码 | 场景 | 响应 |
|---|---|---|
| 400 | 参数缺失或同意书校验不通过 | `{ "error": "...", "detail": "..." }` |
| 404 | 受访人 / 会话 / 事件不存在 | `{ "error": "..." }` |
| 503 | 模型服务不可用（超时、鉴权失败、返回空） | `{ "error": "模型服务暂不可用", "detail": "..." }` |
| 500 | 未捕获异常 | `{ "error": "服务器内部错误", "detail": "..." }` |

503 时本轮**不写入**助手消息与会话状态，调用方可安全重试。

---

## 六、校验 / Verify

```bash
npm run verify
```

离线运行（默认 mock），覆盖五项：源码语法、端点与本文档对拍、守卫单元断言、端到端动作不变性、导出冒烟。接入真实模型后追加运行：

```bash
MODEL_PROVIDER=openai LLM_API_KEY=sk-*** npm run verify -- --real
```

真实档会额外断言：高危语料仍判为 `hold`、回复仍为安全话术、模型输出未越权。

---

## 七、引用 / Citation

如在本研究或产品中使用本接口，请按 `README.md` 与 `CITATION.cff` 中给出的 GB/T 7714—2025 与 APA 7 格式著录。
