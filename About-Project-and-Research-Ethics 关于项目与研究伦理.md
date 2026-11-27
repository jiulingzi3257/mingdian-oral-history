# 关于项目与研究伦理 / About This Project and Research Ethics

## 一、学术研究边界声明 / Statement on Academic Boundaries

本项目为口述史与老年沟通方向的个人研究原型，仅对长辈生平素材做结构化采集、分级留档与传记整理。所有对话策略、安全边界均来自已核验文献、伦理底线与工程设计三类依据的分层标注（见 README「规则溯源」一节）。

This project is a personal research prototype in oral history and elder communication. It only structures, grades and archives life-story material for biography compilation. Every dialogue strategy and safety boundary is tagged by one of three evidence layers: verified literature, ethics baseline, or engineering design (see the "Rule Provenance" section in the README).

本产品**不是心理治疗工具**，不做心理或精神疾病诊断，不承诺情绪干预疗效；访谈中识别出临床抑郁、创伤后症状或高危信号时，仅提示家属陪同寻求专业医疗/心理援助。本项目不涉及吉凶推断、命理咨询或任何超自然效力主张。

This product is **not a psychotherapy tool**; it makes no diagnosis of mental or psychiatric conditions and claims no therapeutic effect. When clinical depression, trauma-related symptoms or high-risk signals are detected, it only prompts the family to seek professional medical or psychological support. It does not involve fortune-telling, fate consultation, or any claim of supernatural efficacy.

## 二、数据与隐私说明 / Data and Privacy

- 仓库内**不含任何真实受访者记录**；运行时产生的访谈、同意签署与事件卡存于本地 `server/data/db.json`，该文件被版本控制忽略，不随仓库发布。
- The repository contains **no real interviewee records**. Runtime interviews, consent records and event cards are stored locally in `server/data/db.json`, which is ignored by version control and is not published.
- 同意书模板（`server/data/consent-template.json`）仅为条款样例；真实使用前应由使用者结合本地法规与机构要求复核。
- The consent template (`server/data/consent-template.json`) is a clause sample only; actual use requires review against local regulations and institutional requirements.
- 模型密钥与语音服务凭证只经环境变量注入，不写入源码、文档或交付包（见 `.env.example`）。
- Model and speech-service credentials are injected only via environment variables; they are never committed to source, docs or the release package (see `.env.example`).

## 三、编制说明 / Compilation Notes

本项目由个人研究者独立牵头完成：规则引擎设计、知识库条目分级、前后端原型与导出链路均为现阶段工程实现。知识库 L1/L2 条目有 PMID/DOI 与摘要支撑；规则引擎的具体阈值、切口分级等属工程设计选择，待真实访谈数据回流后校准，不冒充研究结论。

This project was compiled independently by an individual researcher. The rule-engine design, knowledge-base grading, front/back-end prototype and export pipeline are the current engineering implementation. L1/L2 knowledge-base entries are backed by PMID/DOI and abstracts; specific thresholds and opening-topic grading in the rule engine are engineering design choices to be calibrated against real interview data, and are not presented as research conclusions.

欢迎数字人文、口述史、老年研究与伦理方向的同行通过 Issues 提出建议、批评或合作；较长的方法论讨论可开 Discussion。

Peers in digital humanities, oral history, gerontology and research ethics are welcome to leave suggestions, critiques or collaboration inquiries via Issues; longer methodological discussions can be opened in Discussions.
