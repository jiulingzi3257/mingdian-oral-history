# 明典人生 · 知识库文献分级清单 / Knowledge Base: Graded Reference List

> **语言说明 / Language Note**：清单主体为简体中文释义，题录作者与题名保留原文；证据等级、作用范围等核心术语附英文对照。 Entries are annotated in Simplified Chinese; author names and titles remain in their original language, with bilingual labels for evidence levels and action scope.

- 检索日期：2026-11-26 / Search date: 2026-11-26
- 检索通道：PubMed / Europe PMC（摘要逐条阅读核验）/ Source: PubMed / Europe PMC, abstracts reviewed one by one.
- 分级口径 / Grading：**L1** 实证研究 / 系统综述 / Meta / RCT（Empirical / systematic review / meta-analysis / RCT）；**L2** 经典理论 / 权威综述 / 定性研究（Classical theory / authoritative review / qualitative study）；**L3** 待核实条目，核验前不进入 AI 守则正文（Unverified; excluded from AI rules until checked）。
- 四字段口径 / Four fields（与 `server/data/knowledge.json` 落库一致 / aligned with the JSON store）：
  - `applicable_population`：证据适用人群与外推限制 / Population scope and extrapolation limits；
  - `evidence_age`：发表年代与时效 / 随访 / 质量说明 / Publication year, timeliness, follow-up and quality note；
  - `action_scope`：该条能约束 AI 的动作，受控词表 / Controlled action vocabulary——**tone** 基调陪伴分寸 / **opening** 话题切口与提问素材 / **safety** 安全回路与高危边界 / **claim-guard** 疗效定论与宣传口径约束 / **autonomy** 受访者自主（拒绝、跑题、停顿、叙事顺序）；
  - `evidence_ref`：DOI / PMID 短键指回题录，不重复抄录 / DOI/PMID key pointing back to the citation.
  - pending（L3）条目四字段置 null，核验前不作守则依据 / Pending L3 entries keep all four fields null.
- 著录说明 / Citation note：以下为 GB/T 7714—2025 草稿条目；卷、期、页码未在摘要中出现，标「待核」，不臆补。最终正式书目交由样式引擎统一排版。 Entries below are GB/T 7714—2025 drafts; missing volume/issue/pages are marked to verify rather than filled in.

## 一、老年心理学库 / Psychology

### L1 实证 / 系统综述 / Meta / RCT

**[KB-P01] 回忆交流与老人孤独感** — L1
> 回忆类交流可显著降低老人孤独感；小组形式优于个体，专业引导者优于非专业引导者。
> 用法：访谈基调为陪伴倾听；个体对话由规则引擎兜底节奏与安全；不宣称疗效。
> 字段：适用人群——孤独感相关老人；样本含小组与个体干预，一对一陪伴对话直接证据有限。｜年代时效——2025，22 项研究 Meta，样本构成摘要未细分，外推需谨慎。｜作用范围——tone 基调陪伴分寸、autonomy 受访者自主。｜出处——DOI 10.1093/ageing/afaf136 / PMID 40434177。

Yang H, Zhong Q, Han B, et al. Effects of reminiscence therapy for loneliness in older adults: a systematic review and meta-analysis[J]. Age and Ageing, 2025. DOI: 10.1093/ageing/afaf136. PMID: 40434177. https://pubmed.ncbi.nlm.nih.gov/40434177/

边界：22 项研究 Meta（SMD=-1.52, 95%CI [-2.11,-0.93]）；中国岭南社区认知正常老人的直接证据有限。

**[KB-P02] 回忆与生命回顾对晚年抑郁的效应** — L1
> 回忆与生命回顾对老年抑郁症状有中等偏大改善效应，症状较重者效应更大。
> 用法：认可倾诉的情绪价值，但产品目标是采集素材，不做抑郁评估或治疗承诺。
> 字段：适用人群——有抑郁症状的老人；临床样本。｜年代时效——2003，20 项对照研究，纳入质量参差，作者亦呼吁后续 RCT 确认。｜作用范围——claim-guard 疗效定论口径约束。｜出处——DOI 10.1002/gps.1018 / PMID 14677140。

Bohlmeijer E, Smit F, Cuijpers P. Effects of reminiscence and life review on late-life depression: a meta-analysis[J]. International Journal of Geriatric Psychiatry, 2003. DOI: 10.1002/gps.1018. PMID: 14677140. https://pubmed.ncbi.nlm.nih.gov/14677140/

边界：20 项对照研究，d=0.84（95%CI 0.31-1.37）；年代较早，纳入质量参差，作者本人呼吁后续 RCT 确认。

**[KB-P03] 生命回顾干预的随访效应** — L1
> 干预后中等效应，随访期减弱为小效应。
> 用法：不承诺长期情绪改善；档案长期价值在留存生平，不在干预疗效。
> 字段：适用人群——抑郁老人；RCT 随访样本。｜年代时效——2021，15 项 RCT，干预后中等效应、随访衰减为小效应，长期维持证据弱。｜作用范围——claim-guard 疗效定论口径约束。｜出处——DOI 10.1004/pamj.2021.40.168.30040 / PMID 34970410。

Al-Ghafri BR, Al-Mahrezi A, Chan MF. Effectiveness of life review on depression among elderly: a systematic review and meta-analysis[J]. Pan African Medical Journal, 2021. DOI: 10.11604/pamj.2021.40.168.30040. PMID: 34970410. https://pubmed.ncbi.nlm.nih.gov/34970410/

边界：15 项 RCT；干预后 d=-0.54，随访 d=-0.20；长期维持证据弱。

**[KB-P04] 小组回忆对认知完好及 MCI 老人的作用** — L1
> 对抑郁症状、生活满意度有改善；生活质量影响尚无定论。
> 用法：可用同伴、邻里、集体记忆作话题切口；不宣传生活质量改善。
> 字段：适用人群——认知完好老人与轻度认知损伤（MCI）老人；多为小组研究。｜年代时效——2023，24 篇（16 RCT + 8 准实验），多数未设盲，证据强度受限。｜作用范围——opening 话题切口与提问素材。｜出处——DOI 10.1016/j.archger.2023.105103 / PMID 37354738。

Wu Y, Xu H, Sui X, et al. Effects of group reminiscence interventions on depressive symptoms and life satisfaction in older adults with intact cognition and mild cognitive impairment: A systematic review[J]. Archives of Gerontology and Geriatrics, 2023. DOI: 10.1016/j.archger.2023.105103. PMID: 37354738. https://pubmed.ncbi.nlm.nih.gov/37354738/

边界：24 篇（16 RCT + 8 准实验）；多数未设盲；研究背景涉及中国医疗资源约束。

**[KB-P05] 实物提示唤起记忆的方法（痴呆人群证据）** — L1
> 照片、音乐等实物提示是回忆交流的标准做法；痴呆人群中效应不一致且偏小到中等。
> 用法：仅借鉴提示方法（食物/衣物/旧物/照片/时令切口），不照搬痴呆人群疗效结论。
> 字段：适用人群——痴呆患者；本产品对象为认知基本完好老人，人群不可直接外推，仅借鉴实物提示方法。｜年代时效——2018，Cochrane 22 项 RCT、1972 人，各域获益不一。｜作用范围——opening 话题切口与提问素材。｜出处——DOI 10.1002/14651858.CD001120.pub3 / PMID 29493789。

Woods B, O'Philbin L, Farrell EM, et al. Reminiscence therapy for dementia[J]. Cochrane Database of Systematic Reviews, 2018. DOI: 10.1002/14651858.CD001120.pub3. PMID: 29493789. https://pubmed.ncbi.nlm.nih.gov/29493789/

边界：22 项 RCT、1972 名痴呆患者；各域获益不一。本产品对象为认知基本完好老人，人群不可直接外推。

**[KB-P06] 创伤性往事回顾的边界与安全条件** — L1
> 结构化生命回顾可用于老年创伤幸存者，但 RCT 排除疑似痴呆、急性精神病性障碍、急性自杀风险者；创伤话题需结构化、有支持条件。
> 用法：安全回路直接依据——沉重话题先承接情绪再降级轻松日常；会话内不二次强问；识别高危信号不承接访谈，提示专业援助。
> 字段：适用人群——老年创伤幸存者；RCT 排除疑似痴呆、急性精神病性障碍与急性自杀风险者；治疗场景，本产品仅取伦理与排除边界。｜年代时效——2023，49 人 RCT（平均 81.5 岁），PTSD 与抑郁疗效结果不一，不外推为干预疗效。｜作用范围——safety 安全回路与高危边界。｜出处——DOI 10.1002/jts.22933 / PMID 37155933。

Forstmeier S, Zimmermann S, van der Hal E, et al. Effect of Life Review Therapy for Holocaust Survivors: A randomized controlled trial[J]. Journal of Traumatic Stress, 2023. DOI: 10.1002/jts.22933. PMID: 37155933. https://pubmed.ncbi.nlm.nih.gov/37155933/

边界：49 人 RCT（平均 81.5 岁）；治疗后 PTSD 未显著，随访显著；抑郁治疗后显著、随访不显著。本产品非治疗场景，只取伦理与排除边界。

**[KB-P07] 回忆疗法抗抑郁证据的不一致性** — L1
> 早期 RCT 约半数显示抑郁显著下降，证据不一。
> 用法：保留谨慎口径，不做「聊天即可治病」表述。
> 字段：适用人群——抑郁老人；早期 RCT 综述样本。｜年代时效——2003，9 项 RCT，研究间异质性大、年代较早，证据不一致。｜作用范围——claim-guard 疗效定论口径约束。｜出处——DOI 10.1016/s0020-7489(02)00101-3 / PMID 12667510。

Hsieh HF, Wang JJ. Effect of reminiscence therapy on depression in older adults: a systematic review[J]. International Journal of Nursing Studies, 2003. DOI: 10.1016/s0020-7489(02)00101-3. PMID: 12667510. https://pubmed.ncbi.nlm.nih.gov/12667510/

边界：9 项 RCT，异质性大，年代较早。

### L2 经典理论 / 定性研究

**[KB-P08] 社会情绪选择理论（SST）** — L2
> 感知时间有限时，情绪调节目标优先于知识获取目标；时间感知可被情境改变。
> 用法：不做信息审问式连串提问；优先承接情绪与关系话题。
> 字段：适用人群——成人年龄与社会动机；理论命题，跨文化检验仍在累积。｜年代时效——1999，理论奠基综述，非单一实证。｜作用范围——tone 基调陪伴分寸、autonomy 受访者自主。｜出处——DOI 10.1037//0003-066x.54.3.165 / PMID 10199217。

Carstensen LL, Isaacowitz DM, Charles ST. Taking time seriously. A theory of socioemotional selectivity[J]. American Psychologist, 1999, 54(3): 165-. DOI: 10.1037//0003-066x.54.3.165. PMID: 10199217. https://pubmed.ncbi.nlm.nih.gov/10199217/

边界：理论奠基综述，非单一实证；跨文化检验仍在累积。

## 二、口述史方法论库 / Oral-History Methodology

### L2 定性研究

**[KB-M01] 老人叙事中的能动性与访谈者位置** — L2
> 受访者主动质疑主流叙事、应对意外、重构生活重心；叙事框架由双方共同建构。
> 用法：跟随老人自己的叙事顺序与措辞，不替其定性、不强行按提纲推进；跑题先记线索，择机回主线。
> 字段：适用人群——退休/老年受访者；定性案例（3 例，总体 20 名芬兰邮政工人），阐释性发现不做统计推广。｜年代时效——2025，定性纵向研究。｜作用范围——autonomy 受访者自主、opening 话题切口与提问素材。｜出处——DOI 10.1080/17482631.2025.2592419 / PMID 41319197。

Kosonen H, Nikander P, Lumme-Sandt K. Narrative agency in retirement interviews: a qualitative longitudinal study[J]. International Journal of Qualitative Studies on Health and Well-being, 2025. DOI: 10.1080/17482631.2025.2592419. PMID: 41319197. https://pubmed.ncbi.nlm.nih.gov/41319197/

边界：3 案例定性纵向研究（总体 20 名芬兰邮政工人），阐释性发现，不做统计推广。

### L3 待核实（核验前不进守则正文）

- **[KB-M02] 口述史经典方法论专著**：Thompson 等史学专著未经图书馆目录核验版本/译者，暂不著录。四字段（适用人群/年代时效/作用范围/出处短键）置 null，核验前不作守则依据。
- **[KB-M03] 中文老年心理与口述史实证**：当前环境未挂载 CNKI/万方检索通道，无权威来源不列具体条目。四字段置 null，核验前不作守则依据。

## 三、证据缺口 / Evidence Gaps

| 编号 | 缺口 | 后续动作 |
|---|---|---|
| KB-G01 | 岭南方言区（广府/潮汕/客家/雷州）老年沟通与记忆表达实证 | 后续专项检索 |
| KB-G02 | 认知正常社区老人一对一回忆对话的直接证据 | 现有多为小组干预、MCI/痴呆或临床样本，外推需谨慎 |

## 四、总边界 / Overall Boundary

本产品定位为**生平素材采集与传记整理**，不是心理治疗工具。知识库证据只约束 AI 的提问方式与安全边界；访谈中识别出临床抑郁、创伤后症状或高危信号时，提示家属陪同寻求专业医疗/心理援助，产品本身不做诊断与干预。

## 五、公认实证 vs 设计推断 / Verified Evidence vs Design Inference

- **公认实证（已核验题录）**：上表 L1/L2 条目，均有 PMID/DOI 与摘要支撑。
- **本产品设计推断（非文献结论）**：六条访谈规范来自用户给定经验；规则引擎的具体策略（重复计数阈值、切口分级等）是工程设计选择，待真实访谈数据回流后校准，不冒充研究结论。
