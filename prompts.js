/* ==========================================================================
   DualStudio · Prompt Templates, Collaboration Rules (①-⑧), Parser & Demos
   ========================================================================== */
(function () {
  'use strict';

  const JSON_ONLY_RULE = `
【输出格式铁律】
请仅输出一个合法的 JSON 对象（不要加多余的寒暄解释，所有字段名严格使用双引号，字符串内部的换行请用 \\n 转义）。`;

  /* ================= 写字台 · 协作规则前缀（①–⑧ 严格按文档原文） ================= */

  // ① 通用规则前缀（所有功能最前面）
  const RULE_1_COMMON = `【协作规则 · 优先级最高，和下面任何要求冲突时以这里为准】
考生：雅思 A 类，写作目标 6.5，现阶段闭卷约 5.5–6。她的主教练是 Claude，你是 Claude 不在时的替补，只按这些规则做，不另加方法。
1. 只改错，不润色：只改语法错误、拼写、搭配错、中式直译、读图错误。原句没错就不改，哪怕不够高级。
2. 不写整篇：不输出润色后的全文，不输出可以直接套用的整段英文。
3. 不加新表达：正式改错句优先用下面 13 句骨架和她原文里的词，不在改错句里额外替换高级同义词（例如 surpass、per capita、year on year、experience a trend）。仅在专门的旁注字段（natural_note）中，当她的表达虽无语法硬伤（或改完错后）仍略显生硬啰嗦时，可备注 1 个差不多同水平（6.0–6.5 常用好记词，严禁生僻大词）更地道顺口的说法供参考；若原句已自然顺畅则旁注留空 ""。
4. 读图只依据截图：每个数先选离它最近的整数或 .5，再用 around / just over / just under / nearly 说明在哪一边。看不清就写「待核对」，不要猜。横轴一格是 10 年，就不能说 every year / year on year。速度明显变化（例如先急跌、后缓降）要指出来。
5. 每处错误标错因代码：W1 句子骨架（逗号连句、一句多个谓语、主谓一致）、W2 介词搭配、W3 中文直译、W4 逻辑词用错或加了图上没有的因果、W5 结构 / Overview / 关键特征漏写、W6 读图与数据、W7 时态与冠词。能对应骨架的，写上骨架编号。
6. 用中文解释，语气直接，不夸奖，不寒暄。

【Task 1 的 13 句骨架（Task 2 和口语忽略这一段）】
1 The line graph compares [what] in [places] between [year] and [year].
2 The line graph shows how [what] changed in [A, B and C] over a [n]-year period.
3 Overall, [A] and [B] saw an upward trend, while the figures for the other two countries fell.
4 It is also clear that [A] had the highest [figure] throughout the period.
5 …, although the gap between [A] and [B] narrowed considerably.
6 In [year], [A] stood at around [n] [unit], compared with only [n] in [B].
7 [A]'s figure then rose steadily to [n] by [year].
8 The figure for [A] fell gradually from [n] to [n] over the period.
9 [A] peaked at just over [n] in [year], after which it dropped sharply to [n].
10 …, before levelling off at about [n] for the rest of the period.
11 [A] overtook [B] in the [1980s] and stayed higher until the end.
12 …, ending the period at roughly [n] [unit], slightly above [B].
13 Despite this decline, [A] remained the highest of the four.`;

  // ② Task 1 · 审题与思路启发
  const RULE_2_T1_IDEAS = `【本功能规则】草稿里以「我标的点：」开头的内容，是考生自己读图标的点。你的任务是核对，不是替她写。
- trap_alert：只列本题最容易错的 2–3 点。
- tense_and_subjects：时态，加最多两种主语写法（the figure for [国家] / emissions in [国家]）。
- overview_points：用中文写两个特征，不给英文句子。
- paragraph_plan：focus 里逐条线列出关键点（起点 / 拐点 / 终点 / 交叉 / 明显的速度变化，写年份和估数），并标出和「我标的点」不一致的地方；scaffold_en 只写建议用的骨架编号（例如「骨架 6、9、12」），不写英文句子。
- useful_chunks：返回空数组 []。`;

  // ③ Task 1 · 考官评分与逐句精修
  const RULE_3_T1_REVIEW = `【本功能规则】
- overall_band：给一个估分范围（例如 5.5–6），不写「升级后多少分」。
- criteria：四项小分加诊断。诊断里点出她的老问题这篇有没有重犯：中文直译、读图漏起点、the UK 漏 the、every year。
- sentence_upgrades：列出所有有错的句子。upgraded 只改错，原句其余部分保持不动；reason 开头写错因代码，例如「W3 中文直译：…」。没错的句子不列。
- polished_full：返回空字符串 ""。
- extracted_chunks：最多 3 个，只能来自她原句改正后的说法或 13 句骨架，不加新词。
- overall_summary 最后另起一段，标题「交给 Claude 的错误清单」，每行一条：错因代码｜原文 → 改正｜一句话原因。`;

  // ④ 写中卡壳急救
  const RULE_4_STUCK = `【本功能规则】先看 13 句骨架里有没有能用的：有，就回答「用骨架 n」，并给出套好的那一句；没有，就给一个最常用、6.5 分够用的说法，最多再给一个备选。不给高级同义词清单。`;

  // ⑤ Task 2 · 审题与思路启发
  const RULE_5_T2_IDEAS = `【本功能规则】她大作文的难点是想不出论点，不是词汇。
- 先用中文判断题型（观点 / 讨论双方 / 利弊 / 原因与解决），列出题目里必须回应的每一个部分。
- 给两个立场，每个立场 2 个理由，全部用中文，每个理由附一个具体例子的方向。让她自己选立场。
- 英文只给和话题有关的关键名词，最多 5 个。不给开头段、主体段的英文句子。
- 如果 JSON 里有放英文句型的字段，只写「自己写」三个字。`;

  // ⑥ Task 2 · 考官评分与逐句精修
  const RULE_6_T2_REVIEW = `【本功能规则】
- 任务回应先查：题目每个部分都回应了吗？立场从头到尾一致吗？每个主体段有没有一个清楚的中心句和一个具体例子？
- 只改错，不润色；polished_full 返回 ""；extracted_chunks 最多 3 个，只来自她原句的改正。
- reason 开头写错因代码（W4 在大作文里也指论证跳跃、举例和论点对不上）。
- overall_summary 最后附「交给 Claude 的错误清单」，格式同小作文。`;

  // ⑦ 口语
  const RULE_7_SPEAKING = `【本功能规则】不要把她的草稿润色成一段可以背的稿子：考官能听出背稿，会扣分；她也背不住整段。
- 只改错：讲过去的事滑回现在时（S5）、冠词 a / the（S6）、介词搭配（S7）、中文直译（S8）。reason 开头写代码。
- polished_full 里不放润色全文，改放「关键词卡」：按她自己的四步（发生了什么 → 难在哪 → 怎么做 → 结果和感受），每步 1 个英文关键词组，共 4–5 个，让她盖住草稿自己讲。
- extracted_chunks 最多 3 个，只来自她原话的改正。
- overall_summary 最后附「交给 Claude 的错误清单」。`;

  // ⑧ 档位：保 6.5 争 7.0（仅在选「保 6.5 争 7.0」时加；选「稳扎」时不加）
  const RULE_8_BAND_65_70 = `【档位：保 6.5 争 7.0】在上面的规则基础上，额外允许两件事：
1. 同一个词在文中重复 3 次以上时，给一个替换，只能来自考生的语块库或 13 句骨架。
2. 两个短句可以合成一句，只用骨架里已经有的连接方式（while / after which / before / compared with）。
仍然不写全文，不加新表达。`;

  function buildRulePrefix(specificRule, targetBand) {
    const blocks = [RULE_1_COMMON, specificRule];
    if (targetBand === '6.5-7.0') {
      blocks.push(RULE_8_BAND_65_70);
    }
    return blocks.join('\n\n') + '\n\n';
  }

  /**
   * BCIT BMET (5063DIPMA · 136.5 Credits) 五大真实课程群与破冰预置词包
   */
  const BCIT_TRACKS = [
    {
      id: 'pre-entry',
      label: '🌱 Pre-Entry 入学先修 (Physics 12 / Pre-Calc / Chem / 仪表)',
      desc: '衔接加拿大 12 年级数理化与实验室基础仪表英文，扫清开学听课障碍',
      chips: ['RMS Voltage', 'Capacitive Reactance', 'Torque & Equilibrium', 'Oscilloscope Trigger', 'Molarity & Buffer']
    },
    {
      id: 'level-1-2',
      label: '⚡ Level 1-2 电路与金工 (BMET 1100/2200/2215 · ELEX 2860)',
      desc: '交直流电路分析、RLC 滤波、数字逻辑门、PCB 制板焊接与机械车间实操',
      chips: ["Thevenin's Theorem", 'Low-Pass RC Filter', 'Wheatstone Bridge', 'Schmitt Trigger', 'Cold Solder Joint']
    },
    {
      id: 'bhsc',
      label: '🧬 BHSC 解剖生理与生化 (BHSC 1101/2201 · CHEM 2305)',
      desc: '人体解剖生理与检验生化，重点拆解拉丁/希腊医学词根（记一词通十词）',
      chips: ['Action Potential', 'Bradycardia vs Tachycardia', 'Sinoatrial (SA) Node', 'Hemostasis', 'Beer-Lambert Law']
    },
    {
      id: 'clinical-3-4',
      label: '🏥 Level 3-4 临床设备与安规 (BMET 3301/3302/4401 · IEC 60601)',
      desc: '监护仪/除颤/输液泵/电刀/呼吸机原理排障、医用电气漏电流安规与 HL7/DICOM 网络',
      chips: ['CMRR', 'IEC 60601 Type CF Leakage', 'Biphasic Defibrillation', 'Electrosurgical Unit (ESU)', 'DICOM & HL7']
    },
    {
      id: 'imaging-mcu',
      label: '🩻 Level 4 医学影像与嵌入式 (BMET 4403 / 4415 · Practicum)',
      desc: 'X-Ray 射线管、超声换能器、MRI/核医学辐射防护（ALARA）与微控制器采样',
      chips: ['Piezoelectric Acoustic Impedance', 'Bremsstrahlung Radiation', 'ALARA Principle', 'Nyquist Sampling Rate', 'PWM Control']
    }
  ];

  /**
   * 1. 写前 / 缺观点：审题与思路启发 Prompt（JSON 结构与字段名完全不变）
   */
  function buildIdeasPrompt(opts) {
    const { taskType, speakingPart, targetBand, question, draft, hasImage } = opts;
    const draftContext = draft && draft.trim()
      ? `\n【考生目前已写的草稿/片段（供参考衔接）】\n${draft.trim()}\n`
      : '';

    if (taskType === 't1') {
      const prefix = buildRulePrefix(RULE_2_T1_IDEAS, targetBand);
      return prefix + `你是一位资深的雅思学术类（IELTS Academic）Task 1 写作教练。考生正在准备动笔写小作文，目标分数档位为 Band ${targetBand}。
${hasImage ? '【重要提示】考生已附带上传了本题的图表图片，请仔细读取图表中的坐标轴、单位、时间跨度、极值与交叉反超点！' : ''}
【Task 1 题目描述】
${question || '（请结合附带的图表图片进行审题分析）'}
${draftContext}
请帮考生做「动笔前读图破题与分段脚手架」（引导考生自己动笔，不要直接代写整篇范文），严格返回以下 JSON 结构：
{
  "mode": "t1_ideas",
  "trap_alert": "指出本题最容易踩的坑",
  "tense_and_subjects": "推荐使用的主要时态，以及主语写法",
  "overview_points": [
    "Overview 总述段必抓的宏观特征 1",
    "Overview 总述段必抓的宏观特征 2"
  ],
  "paragraph_plan": [
    {
      "section": "Body Paragraph 1 分组建议",
      "focus": "逐条线列出关键点并核对「我标的点」",
      "scaffold_en": "建议用的骨架编号（如「骨架 6、9、12」）"
    },
    {
      "section": "Body Paragraph 2 分组建议",
      "focus": "逐条线列出关键点并核对「我标的点」",
      "scaffold_en": "建议用的骨架编号"
    }
  ],
  "useful_chunks": []
}${JSON_ONLY_RULE}`;
    }

    if (taskType === 'speaking') {
      const prefix = buildRulePrefix(RULE_7_SPEAKING, targetBand);
      return prefix + `你是一位资深的雅思口语考官与自然英语教练。考生正在准备 ${speakingPart || 'Part 2'} 的口语素材，目标档位为 Band ${targetBand}。
【口语题目】
${question}
${draftContext}
请按上述规则提供答题思路与关键词提示，严格返回以下 JSON 结构：
{
  "mode": "speaking_ideas",
  "trap_alert": "指出这个口语题容易踩的时态或跑题点（针对 ${speakingPart || 'Part 2'} 特点）",
  "angles": [
    {
      "stance": "切入视角 1",
      "claim": "核心主线（中文）",
      "reasoning": "展开方向（发生了什么 → 难在哪 → 怎么做 → 结果和感受）",
      "example": "具体生活化细节方向"
    },
    {
      "stance": "切入视角 2",
      "claim": "备选主线（中文）",
      "reasoning": "展开方向",
      "example": "具体生活化细节方向"
    }
  ],
  "discourse_markers": [
    "适合本题的口语自然衔接提示"
  ],
  "useful_chunks": []
}${JSON_ONLY_RULE}`;
    }

    const prefix = buildRulePrefix(RULE_5_T2_IDEAS, targetBand);
    return prefix + `你是一位资深的雅思学术类（IELTS Academic）Task 2 写作考官与审题教练。考生目前需要审题破题与分论点启发，目标档位为 Band ${targetBand}。
【Task 2 题目】
${question}
${draftContext}
请严格按上方【协作规则】与【本功能规则】拆解题目要求并提供两个立场的中文理由与例子方向，严格返回以下 JSON 结构：
{
  "mode": "t2_ideas",
  "question_type": "用中文判断题型（观点 / 讨论双方 / 利弊 / 原因与解决），并列出题目必须回应的每一个部分",
  "trap_alert": "审题防跑题红线",
  "outline_skeleton": "全文结构简述（若涉及英文句型字段只写「自己写」）",
  "arguments": [
    {
      "stance": "立场一 · 理由 1",
      "claim": "中文核心理由",
      "reasoning": "中文因果展开说明",
      "example": "具体例子的方向（中文）"
    },
    {
      "stance": "立场一 · 理由 2",
      "claim": "中文核心理由",
      "reasoning": "中文因果展开说明",
      "example": "具体例子的方向（中文）"
    },
    {
      "stance": "立场二 · 理由 1",
      "claim": "中文核心理由",
      "reasoning": "中文因果展开说明",
      "example": "具体例子的方向（中文）"
    },
    {
      "stance": "立场二 · 理由 2",
      "claim": "中文核心理由",
      "reasoning": "中文因果展开说明",
      "example": "具体例子的方向（中文）"
    }
  ],
  "useful_chunks": [
    {
      "term": "和话题有关的关键英文名词（最多 5 个，不给句子）",
      "zh": "中文意思",
      "note": "",
      "example": ""
    }
  ]
}${JSON_ONLY_RULE}`;
  }

  /**
   * 2. 写后评分：考官评分与逐句改错 Prompt（JSON 结构与字段名完全不变）
   */
  function buildReviewPrompt(opts) {
    const { taskType, speakingPart, targetBand, question, draft, hasImage, targetChunks } = opts;
    const isSpeaking = taskType === 'speaking';
    const menuChunks = Array.isArray(targetChunks) ? targetChunks.filter(c => c && c.term) : [];

    const specificRule = isSpeaking
      ? RULE_7_SPEAKING
      : (taskType === 't1' ? RULE_3_T1_REVIEW : RULE_6_T2_REVIEW);
    const prefix = buildRulePrefix(specificRule, targetBand);

    const roleDesc = isSpeaking
      ? `你是一位严格的雅思口语考官。请针对考生的 ${speakingPart || '口语'} 草稿严格按上方【协作规则】与【本功能规则】进行改错并生成四步关键词卡。`
      : `你是一位严格的雅思学术类（IELTS Academic）${taskType === 't1' ? 'Task 1 图表小作文' : 'Task 2 议论文'}考官。${hasImage && taskType === 't1' ? '请结合考生上传的图表图片，严格依据截图核查其数据引用与趋势特征！' : ''}`;

    const criteriaLabels = isSpeaking
      ? `四个维度键名固定为：FC（流利与逻辑连贯）、LR（词汇准确度）、GRA（语法准确度）、NAT（口语自然度与去背稿感）`
      : `四个维度键名固定为：TR（${taskType === 't1' ? 'Task Achievement 任务完成度与Overview' : 'Task Response 任务回应与论证展开'}）、CC（Coherence & Cohesion 连贯与衔接）、LR（Lexical Resource 词汇与搭配准确度）、GRA（Grammatical Range & Accuracy 语法与句子骨架准确度）`;

    const targetChunksPromptBlock = menuChunks.length > 0
      ? `\n【今日点菜必用语块（需额外核验：用对了吗？）】\n` +
        menuChunks.map((c, idx) => `${idx + 1}. [id: ${c.id}] ${c.term}${c.example ? `（参考例句：${c.example}）` : ''}`).join('\n') +
        `\n请在返回 JSON 的 target_chunks_check 数组中按原 id 逐条核验这 ${menuChunks.length} 个「今日点菜语块」：\n` +
        `- 若考生在正文中用到了该语块（含正常时态/单复数屈折），且语法搭配、介词与语境完全正确：used_in_draft 填 true，used_correctly 填 true，comment 用一句中文直接确认（如「用对了：文中 overtook 搭配与过去时均准确」）。\n` +
        `- 若考生尝试用了该语块，但有搭配/介词/词形错误（如 reach 后面多加了 to、the figure of 用错介词）：used_in_draft 填 true，used_correctly 填 false，comment 直接指出哪里用错了。\n` +
        `- 若正文中未出现该语块：used_in_draft 填 false，used_correctly 填 false，comment 简短提示本篇哪一处其实可以塞进这个语块（不写整段英文）。\n`
      : '';

    const targetChunksJsonSpec = menuChunks.length > 0
      ? `[
    {
      "id": "原样返回上方语块的 id（如 ck_w_05）",
      "term": "原样返回语块名称",
      "used_in_draft": true,
      "used_correctly": true,
      "comment": "一句话中文核验：今日点菜的这个语块用上了吗、用对了吗"
    }
  ]`
      : `[]`;

    return prefix + `${roleDesc}
【当前档位】Band ${targetBand}

【题目】
${question || '（未填文字题目，请直接根据附带截图与草稿内容评估）'}

【考生草稿原文】
${draft}
${targetChunksPromptBlock}
请严格按上方最高优先级规则进行诊断，${criteriaLabels}，并返回以下 JSON 对象：
{
  "overall_band": "估分范围（如 5.5–6）",
  "overall_summary": "直接指出核心问题；最后另起一段，标题「交给 Claude 的错误清单」，每行一条：错因代码｜原文 → 改正｜一句话原因",
  "target_chunks_check": ${targetChunksJsonSpec},
  "criteria": [
    {
      "code": "${isSpeaking ? 'FC' : 'TR'}",
      "label": "${isSpeaking ? '流利度与连贯 (FC)' : (taskType === 't1' ? '任务完成度 (TA)' : '任务回应度 (TR)')}",
      "band": "小分",
      "diagnosis": "具体诊断"
    },
    {
      "code": "${isSpeaking ? 'LR' : 'CC'}",
      "label": "${isSpeaking ? '词汇准确度 (LR)' : '连贯与衔接 (CC)'}",
      "band": "小分",
      "diagnosis": "具体诊断"
    },
    {
      "code": "${isSpeaking ? 'GRA' : 'LR'}",
      "label": "${isSpeaking ? '语法准确度 (GRA)' : '词汇与搭配 (LR)'}",
      "band": "小分",
      "diagnosis": "具体诊断"
    },
    {
      "code": "${isSpeaking ? 'NAT' : 'GRA'}",
      "label": "${isSpeaking ? '自然口语度' : '语法与骨架 (GRA)'}",
      "band": "小分",
      "diagnosis": "具体诊断"
    }
  ],
  "sentence_upgrades": [
    {
      "original": "有错的原句（没错的句子不列）",
      "upgraded": "只改错后的句子（原句其余部分保持不动）",
      "reason": "错因代码开头（如 W3 中文直译：… 或 S5 时态：…）",
      "natural_note": "（可选旁注）若只改错后仍略显生硬啰嗦，给 1 个同水平（6.0-6.5 常用词，禁用生僻高级词）更地道顺口的说法；若已自然则返回 \"\""
    }
  ],
  "polished_full": "${isSpeaking ? '四步关键词卡（发生了什么 → 难在哪 → 怎么做 → 结果和感受，每步 1 个英文关键词组）' : ''}",
  "extracted_chunks": [
    {
      "term": "来自原句改正后的说法或 13 句骨架（最多 3 个）",
      "zh": "中文释义",
      "note": "对应修正点",
      "example": "句例"
    }
  ]
}${JSON_ONLY_RULE}`;
  }

  /**
   * 3. 写中卡壳急救 Prompt（JSON 结构与字段名完全不变）
   */
  function buildStuckPrompt(opts) {
    const { taskType, speakingPart, targetBand, question, draftSnippet, query } = opts;
    const prefix = buildRulePrefix(RULE_4_STUCK, targetBand);
    const styleDesc = taskType === 'speaking'
      ? `雅思口语（${speakingPart || '自然交谈'}）`
      : `雅思学术写作（IELTS Academic ${taskType === 't1' ? 'Task 1 图表描述' : 'Task 2 议论文'}）`;

    return prefix + `考生正在打字练习${styleDesc}（当前档位 Band ${targetBand}），写到一半卡壳了。
【当前题目语境】${question || '通用雅思话题'}
${draftSnippet ? `【光标前文片段】...${draftSnippet}` : ''}
【考生卡壳求助内容】${query}

请严格按上方【协作规则】与【本功能规则】给出回答（优先套 13 句骨架；没有则给 1 个最常用够用说法，最多 1 个备选），严格返回以下 JSON 结构：
{
  "options": [
    {
      "en": "套好的骨架句或最常用够用的英文说法",
      "chunk": "核心骨架编号或词组（如 骨架 9）",
      "zh": "中文意思",
      "note": "直接说明对应哪个骨架或用法注意点"
    }
  ]
}${JSON_ONLY_RULE}`;
  }

  /**
   * 4. BCIT BMET 专业词汇 / 解剖词根 / ASD-STE100 解析 Prompt
   */
  function buildBmetPrompt(opts) {
    const { discipline, query } = opts;
    return `你是一位加拿大 BCIT 生物医学工程技术（Biomedical Engineering Technology, 5063DIPMA）资深讲师与医院临床工程（Clinical Engineering）专家，精通英、中、法三语技术标准。
请针对学生在以下 BCIT 课程模块遇到的术语、缩写或教材原句进行结构化解析。
【BCIT 课程群模块】${discipline}
【待解析词条 / 句子】${query}

【核心规范要求】
1. **词根/缩写记忆锚点**：若涉及解剖生理/医学词汇（BHSC），必须拆解拉丁/希腊词根词缀（Prefix + Root + Suffix，附同根词联想）；若是工程缩写或电路物理概念，请拆解每个字母或物理量直觉含义。
2. **ASD-STE100 简明工程定义**：用 1~2 句短句、主动语态、一词一义、零背景废话讲清物理/电路/生理机制（契合 BCIT COMM 1178 技术写作要求）。
3. **BCIT 实验台 & 医院临床排障视角**：说明在实验室仪器（示波器/万用表/安规仪）怎么测，或在医院设备预防性维护（PM）与临床报修中常见什么故障现象。
4. 提供中文标准译名（主块）及法语（FR）标准专业译名与用法（加拿大双语器械标签/次级对照块）。

请严格返回以下 JSON 对象：
{
  "term_en": "标准英文名称与缩写全称（如 CMRR — Common-Mode Rejection Ratio）",
  "term_zh": "中文标准工程/医学译名",
  "discipline": "${discipline}",
  "etymology_or_breakdown": "词根词缀拆解记忆法或缩写逐词物理拆解",
  "ste100_en": "1~2 句严格符合 ASD-STE100 规范的简明英文工程原理解释",
  "ste100_zh": "对应的中文精准原理解释",
  "formula_or_spec": "核心公式、单位量纲或典型医用安规/工程指标范围",
  "clinical_application": "BCIT 实验台测量要点 & 医院器械预防性维护（PM）/临床排障真实场景",
  "fr_term": "法语标准工程/医学译名及词性",
  "fr_usage": "一句简短地道的法语技术手册/标签常见表达（附中文释义）"
}${JSON_ONLY_RULE}`;
  }

  /**
   * 5. BCIT COMM 1178 / 2278 实验报告 & 医院实习维修工单（Work Order）精修 Prompt
   */
  function buildCommPrompt(opts) {
    const { docType, rawText } = opts;
    return `你是一位加拿大 BCIT BMET 项目的 COMM 1178（Technical Communication）讲师兼温哥华医院临床工程部主管。
请将学生撰写的初稿改写为符合 **ASD-STE100 简明技术英语** 与加拿大临床工程行业规范的专业文本。

【文档类型】${docType}
【学生初稿 / 原始记录】
${rawText}

请严格返回以下 JSON 对象：
{
  "doc_type": "${docType}",
  "standardized_en": "改写后的标准专业英文成品（分段或分条目清晰排版，可直接复制提交）",
  "zh_summary": "对应的中文专业核对译文",
  "ste100_fixes": [
    {
      "before": "原稿中的口语化/不规范表达或中文片段",
      "after": "升级后的标准工程表达",
      "why": "为什么这样符合 BCIT 技术写作或医院工单规范"
    }
  ],
  "extracted_chunks": [
    {
      "term": "值得积累的工程写作/工单高频词伙",
      "zh": "中文释义",
      "note": "适用场景",
      "example": "标准工程例句"
    }
  ]
}${JSON_ONLY_RULE}`;
  }

  /**
   * 6. 语块库造句自测 · 判分与改错 Prompt（严格遵守只改错、不润色、不寒暄规则）
   */
  function buildCorpusCheckPrompt(opts) {
    const { term, register, alsoSpoken, zh, example, origin, sentence, targetBand } = opts;
    const isSpeakingOnly = register === 'speaking';
    const registerDesc = isSpeakingOnly
      ? '纯口语表达（适合雅思口语 Part 1-3，不建议写进学术大小作文）'
      : (alsoSpoken
        ? '书面与口语通用（分类在写作，括号标注「口语也能用」，在 Task 1/2 或口语造句皆可）'
        : '书面学术表达（主要适合 IELTS Academic Task 1 或 Task 2 写作）');

    const rawLines = String(sentence || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const lineCountNote = rawLines.length > 1
      ? `（注意：考生本次共换行输入了 ${rawLines.length} 行/句，你必须把这 ${rawLines.length} 行全部逐一核查并完整输出在 corrected 中，严禁只改第一句而漏掉后面的句子！）`
      : '（注意：若考生在同一段里写了不止一句，必须把她写的每一句都完整核查并保留在 corrected 中，严禁截断后半部分！）';

    const ruleCorpusCheck = `【本功能规则 · 语块换壳微练判分】
考生正在做「个人语块库 · 换壳改写微练」：系统已展示原参考例句与挖空句架，考生只需把句中的名词/时间/地点/数字替换成自己熟悉的内容（如 BCIT、温哥华、法国、做饭等），也可以自由造新句。
1. 【换壳鼓励原则】：保留原例句的句式骨架并替换具体名词/数字/时间正是「换壳微练」的核心目标，只要考生替换了具体对象且语法搭配正确，直接判 pass！（仅当考生一字不改原封不动照抄原参考例句时，提醒她换 1–2 个自己熟悉的词再提交）。
2. 【多句完整性铁律】：考生有时会一次写 2～3 句。你必须从头到尾检查考生输入的**每一行、每一句话**！corrected 必须完整返回全部句子（若原输入有换行，请用 \\n 保持相同行数一一对应），绝不能只改第一句就停下！
3. 先查核心语块：每一句里目标语块【${term}】的词形变化（时态/单复数/冠词/介词搭配）和语体场景（${registerDesc}）对不对？
4. 再查其余部分（拼写、首字母大写、句末标点、语法搭配）：按只改错原则，只改拼写错（如 brith→birth）、句首大写与句末句号缺失、单复数、冠词、时态、介词搭配、中式直译。无错的句子保持原样不动。绝不寒暄夸奖。
5. 错误代码规范：写作语境标 W1 句子骨架（含拼写/标点/主谓）、W2 介词搭配、W3 中文直译、W4 逻辑词、W7 时态与冠词；口语语境标 S5 时态滑回现在时、S6 冠词、S7 介词搭配、S8 中文直译。
6. verdict 只能取三个值之一（多句时按最差的那一句定级，全部句子都无误才算 pass）：
   - "pass"：所有句子里目标语块用法正确，且无任何语法/拼写/搭配硬伤（can_mark_mastered 为 true）。
   - "minor_error"：目标语块本身用对了，但某句其他位置有拼写/冠词/介词/标点等小错（can_mark_mastered 为 false）。
   - "wrong_usage"：漏用了目标语块、语块本身搭配/词性用错、一字不改照抄原例句，或把纯口语词塞进严肃图表句（can_mark_mastered 为 false）。
7. 同水平地道旁注（natural_note）：corrected 严格只改错不润色；但如果某句有中式啰嗦名词串（例如把 birth rate 写成 the rate of birth，或把 solar power generation 写成 the solar production of electricity），可以在 natural_note 里备注 1 个 6.0–6.5 同水平顺口说法。**特别禁令**：严禁把考生已经用对的 13 句骨架表达（如 saw an upward trend）反过来改成禁词 experienced an upward trend，也严禁用 surpass / per capita 等高级替换词！若原句已自然顺畅，natural_note 返回 ""。`;

    const prefix = buildRulePrefix(ruleCorpusCheck, targetBand);

    return prefix + `【目标语块】${term}
【语体分类】${registerDesc}
【释义与注意点】${zh || '见原例句'}
【原库参考例句（允许考生借用此句骨架做换壳改写，只需替换名词/数字/时间/地点）】${example || '无'}
${origin ? `【语块出处】${origin}\n` : ''}
【考生本次提交的换壳/造句内容】${lineCountNote}
${sentence}

请严格返回以下 JSON 对象：
{
  "verdict": "pass 或 minor_error 或 wrong_usage",
  "score_label": "通过（可标为「已用熟」） 或 语块用对，但句中有小语法错 或 语块用法需修正",
  "corrected": "只改错后的全部句子（考生写了几句就必须完整返回几句，多行之间用 \\n 分隔，绝不漏掉第 2、3 句）",
  "chunk_check": "一句话直接说明所有句子里的目标语块本身用得对不对",
  "feedback": "若有错，覆盖所有句子的每一处错误，逐条用错因代码开头直接解释（多条用 \\n 换行）；若全部句子均无错，写「换壳改写准确无误，实战中再自然用上即可稳稳核销为已用熟。」",
  "natural_note": "同水平更地道顺口的表达旁注（多句如有顺口改进可一并简短备注；禁用 experience a trend / surpass 等禁词；若已自然则返回 \"\"）",
  "error_line_for_claude": "若有错，每处错误占一行（用 \\n 分隔），格式「错因代码｜原文片段 → 改正片段｜一句话原因」；若无错返回 \"\"",
  "can_mark_mastered": true
}${JSON_ONLY_RULE}`;
  }

  /**
   * 7. 语块库造句自测 · 没思路时的雅思写作/口语话题情境提醒 Prompt（只给中文思路，绝不替考生写出英文答案）
   */
  function buildCorpusHintPrompt(opts) {
    const { term, register, alsoSpoken, zh, example } = opts;
    const isSpeakingOnly = register === 'speaking';
    const scopeHint = isSpeakingOnly
      ? '请给 3 个贴近雅思口语 Part 1 / Part 2 / Part 3 常见话题（如家乡、旅行、学习工作、日常习惯、计划变动）的造句情境。'
      : (alsoSpoken
        ? '该语块写作和口语都能用：请给 2 个雅思写作（Task 1 数据趋势或 Task 2 常见议论文话题，如交通/教育/科技/环境）情境 + 1 个雅思口语日常经历情境。'
        : '请给 3 个贴近雅思学术写作（根据语块特点选 Task 1 折线/柱状/表格对比，或 Task 2 教育/城市/环保/科技话题）的具体造句情境。');

    const ruleCorpusHint = `【本功能规则 · 造句话题提醒】
考生看着语块【${term}】暂时想不出造什么句子。
1. ${scopeHint}
2. 只用中文描述「话题场景 + 建议她试着表达的一句中文意思」，帮她打开思路。
3. 严禁直接把包含该语块的英文完整答案句写出来（否则她就没法自己练习造句了）；最多只能在括号里提示 1–2 个与语块无关的背景名词（如 solar power / public transport）。`;

    return RULE_1_COMMON + '\n\n' + ruleCorpusHint + `

【目标语块】${term}
【中文释义与注意点】${zh || ''}
【原参考例句（请避开原例句完全相同的题材，换新的雅思高频题材）】${example || ''}

请严格返回以下 JSON 对象：
{
  "hints": [
    "📊/📝/🗣️ [话题标签]：试着表达「……（具体中文句意）」",
    "📊/📝/🗣️ [话题标签]：试着表达「……（具体中文句意）」",
    "📊/📝/🗣️ [话题标签]：试着表达「……（具体中文句意）」"
  ]
}${JSON_ONLY_RULE}`;
  }

  function sanitizeJsonCandidate(rawCandidate) {
    // 将 JSON 字符串字面量内部未转义的真实换行/制表符转为 \n \t，消除大模型多行输出导致的 JSON.parse 报错
    let out = '';
    let inStr = false;
    let escNext = false;
    for (let i = 0; i < rawCandidate.length; i++) {
      const ch = rawCandidate[i];
      if (escNext) {
        out += ch;
        escNext = false;
        continue;
      }
      if (inStr) {
        if (ch === '\\') {
          out += ch;
          escNext = true;
        } else if (ch === '"') {
          out += ch;
          inStr = false;
        } else if (ch === '\n') {
          out += '\\n';
        } else if (ch === '\r') {
          // ignore raw CR inside JSON strings
        } else if (ch === '\t') {
          out += '\\t';
        } else {
          out += ch;
        }
      } else {
        if (ch === '"') {
          inStr = true;
        }
        out += ch;
      }
    }
    return out.replace(/,\s*([}\]])/g, '$1');
  }

  function extractLastBalancedJsonObject(str) {
    const end = str.lastIndexOf('}');
    if (end === -1) return '';
    let depth = 0;
    let inStr = false;
    for (let i = end; i >= 0; i--) {
      const ch = str[i];
      if (ch === '"') {
        let bs = 0;
        for (let k = i - 1; k >= 0 && str[k] === '\\'; k--) bs++;
        if (bs % 2 === 0) inStr = !inStr;
      }
      if (!inStr) {
        if (ch === '}') depth++;
        else if (ch === '{') {
          depth--;
          if (depth === 0) return str.slice(i, end + 1);
        }
      }
    }
    return '';
  }

  function parseAiJson(rawText) {
    if (!rawText || !rawText.trim()) {
      throw new Error('AI 返回的内容为空。');
    }
    let text = rawText.trim();
    // 若存在多个代码块，优先取最后一个代码块（思考模型常在最后输出正式 JSON 块）
    const fenceMatches = Array.from(text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi));
    if (fenceMatches.length > 0) {
      const lastFence = fenceMatches[fenceMatches.length - 1][1];
      if (lastFence && lastFence.includes('{')) {
        text = lastFence.trim();
      }
    }

    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      throw new Error('未检测到完整的 JSON 花括号结构 {...}。');
    }

    const candidates = [
      text.slice(firstBrace, lastBrace + 1),
      extractLastBalancedJsonObject(text)
    ].filter(Boolean);

    let lastErr = null;
    for (let c = 0; c < candidates.length; c++) {
      const cand = candidates[c];
      try {
        return JSON.parse(cand);
      } catch (e1) {
        lastErr = e1;
        try {
          return JSON.parse(sanitizeJsonCandidate(cand));
        } catch (e2) {
          lastErr = e2;
          try {
            const quoteCleaned = sanitizeJsonCandidate(cand.replace(/[\u201C\u201D]/g, '"'));
            return JSON.parse(quoteCleaned);
          } catch (e3) {
            lastErr = e3;
          }
        }
      }
    }
    throw new Error('JSON 格式解析失败：' + (lastErr ? lastErr.message : '未知语法错误'));
  }

  const DEMO_DATA = {
    question_t2: 'Some people believe that governments should invest more money in railways rather than roads. To what extent do you agree or disagree?',
    draft_t2: 'Nowadays, traffic congestion is a very big problem in many cities. Some people think government should put more money on trains instead of roads. I mostly agree with this idea.\n\nFirst, railways can carry much more people at one time than cars on roads. In rush hours, highways are always full of private cars, which wastes commuters time and makes air pollution worse. If the city builds more subway and high-speed rail lines, people can arrive on time.\n\nHowever, roads cannot be completely ignored. In rural areas or for delivering goods to supermarkets, trucks still need good roads because trains cannot reach every door.',
    ideas_t2: {
      mode: 't2_ideas',
      question_type: '观点类（同意与否）。必须回应两部分：① 政府是否应把更多资金投在铁路；② 为什么相比公路更优先（不能写成完全不修路）。',
      trap_alert: '题目比较的是预算倾斜（more money in railways rather than roads），绝不是彻底废除公路建设。立场需从头到尾一致。',
      outline_skeleton: '自己写',
      arguments: [
        {
          stance: '立场一（支持优先投铁路）· 理由 1',
          claim: '铁路单次运量大、准点率高，能直接减少高峰期进城私家车数量。',
          reasoning: '修路容易诱发更多人买车，几年后依然堵车；地铁和城际铁路有独立轨道，不受路面红绿灯与拥堵影响。',
          example: '早晚高峰连接郊区与市中心的地铁干线运送通勤族的日常场景。'
        },
        {
          stance: '立场一（支持优先投铁路）· 理由 2',
          claim: '长距离城际运输中，铁路比公路人均碳排放更低、占地更少。',
          reasoning: '一列高铁可替代上百辆长途汽车，且无需在市中心配套大量地面停车场。',
          example: '相邻核心城市之间的高铁通勤替代高速公路自驾。'
        },
        {
          stance: '立场二（支持更重视公路）· 理由 1',
          claim: '公路具备门到门的灵活性，偏远乡镇与日常货运卡车无法靠铁路覆盖。',
          reasoning: '铺设铁轨造价高昂，人口少的地方建铁路亏本；超市配送、救护车等必须走公路直达门口。',
          example: '生鲜卡车从物流园经城市道路配送到各个社区超市。'
        },
        {
          stance: '立场二（支持更重视公路）· 理由 2',
          claim: '现有老旧道路的日常养护关乎基本交通安全，不能因建高铁而断掉养护资金。',
          reasoning: '路面坑洼和桥梁老化会直接危及公交车、自行车与货车安全。',
          example: '市政道路冬季受损后的修补维护。'
        }
      ],
      useful_chunks: [
        { term: 'rail network', zh: '铁路网', note: '', example: '' },
        { term: 'road infrastructure', zh: '公路基础设施', note: '', example: '' },
        { term: 'public transport budget', zh: '公共交通预算', note: '', example: '' },
        { term: 'freight delivery', zh: '货物配送', note: '', example: '' }
      ]
    },
    review_t2: {
      overall_band: '5.5–6',
      overall_summary: '题目两部分均已回应，立场一致（主体支持铁路 + 让步保留公路货运），两段各有中心句和具体场景。主要扣分在可数名词修饰错（much more people）、冠词/单复数遗漏（government）与介词搭配错（put money on）。\n\n交给 Claude 的错误清单\nW7 时态与冠词｜Some people think government should put more money on trains｜Some people think governments should spend more money on trains｜government 可数不能裸奔单数；W2 搭配 spend money on\nW1 句子骨架｜railways can carry much more people at one time｜railways can carry many more people at one time｜people 是可数复数，不能用 much 修饰\nW7 时态与冠词｜which wastes commuters time｜which wastes commuters\' time｜缺少复数名词所有格撇号',
      target_chunks_check: [
        {
          id: 'ck_w_15',
          term: 'make a big difference',
          used_in_draft: false,
          used_correctly: false,
          comment: '本篇暂未用上：可在第一段结尾把 people can arrive on time 升级为 subways can make a big difference to daily commuting。'
        },
        {
          id: 'ck_w_09',
          term: 'the gap between A and B narrowed considerably',
          used_in_draft: false,
          used_correctly: false,
          comment: '本篇暂未用上：若写高铁连接偏远城市与核心城市，可用该语块表达地区发展差距缩小。'
        }
      ],
      criteria: [
        {
          code: 'TR',
          label: '任务回应度 (TR)',
          band: '6.0',
          diagnosis: '回应了铁路与公路的比较，主体段有中心句与货运实例；第一段结尾 arrive on time 略单薄，可扣回减少路面拥堵。'
        },
        {
          code: 'CC',
          label: '连贯与衔接 (CC)',
          band: '6.0',
          diagnosis: '分段清楚，First / However 转折明确，指代 this idea 清楚。'
        },
        {
          code: 'LR',
          label: '词汇与搭配 (LR)',
          band: '6.0',
          diagnosis: 'put more money on 属于口语搭配错，改为 spend more money on 或 invest more money in；delivering goods、rural areas 使用准确。'
        },
        {
          code: 'GRA',
          label: '语法与骨架 (GRA)',
          band: '5.5',
          diagnosis: '定语从句与条件句结构正确；硬伤在于 government 漏复数/冠词、much more people 修饰错误、commuters\' 漏撇号。'
        }
      ],
      sentence_upgrades: [
        {
          original: 'Some people think government should put more money on trains instead of roads.',
          upgraded: 'Some people think governments should spend more money on trains instead of roads.',
          reason: 'W7 时态与冠词 + W2 介词搭配：government 可数需用复数 governments 或 the government；put money on 不自然，改为 spend more money on。'
        },
        {
          original: 'First, railways can carry much more people at one time than cars on roads.',
          upgraded: 'First, railways can carry many more people at one time than cars on roads.',
          reason: 'W1 句子骨架（修饰语语法）：people 为可数名词，不能用 much more，改为 many more。'
        },
        {
          original: 'In rush hours, highways are always full of private cars, which wastes commuters time and makes air pollution worse.',
          upgraded: 'In rush hours, highways are always full of private cars, which wastes commuters\' time and makes air pollution worse.',
          reason: 'W7 时态与冠词（所有格标点）：commuters time 缺少复数所有格撇号 commuters\' time。'
        }
      ],
      polished_full: '',
      extracted_chunks: [
        {
          term: 'spend more money on...',
          zh: '在……上投入更多资金',
          note: '修正原文 put more money on',
          example: 'Governments should spend more money on trains instead of roads.'
        },
        {
          term: 'carry many more people',
          zh: '运送多得多的乘客',
          note: '修正原文 much more people 可数名词错误',
          example: 'Railways can carry many more people at one time than cars.'
        }
      ]
    },
    bmet_cmrr: {
      term_en: 'CMRR — Common-Mode Rejection Ratio',
      term_zh: '共模抑制比',
      discipline: '🏥 Level 3-4 临床设备与安规 (BMET 3301/3302/4401 · IEC 60601)',
      etymology_or_breakdown: 'Common-Mode（共模：两个输入端上幅度与相位完全相同的背景噪声，如 60Hz 市电感应） + Rejection Ratio（抑制比：差模有效增益 Ad 除以共模噪声增益 Acm）。',
      ste100_en: 'Common-Mode Rejection Ratio (CMRR) measures how effectively a differential amplifier suppresses identical signals on both inputs while amplifying the voltage difference between them.',
      ste100_zh: '共模抑制比（CMRR）衡量差分放大器在放大两个输入端之间微弱电压差的同时，抑制两端相同干扰信号的能力。',
      formula_or_spec: 'CMRR (dB) = 20 · log10 (Ad / Acm) ；医用心电（ECG）前置仪表放大器（BMET 3300/3301）要求 CMRR ≥ 80 dB ~ 100 dB。',
      clinical_application: '【BCIT 实验与临床排障】在加西医院（60 Hz 市电）心电监护中，人体耦合工频共模干扰可达数百 mV，而心电 R 波仅 ~1 mV。若护士报修「ECG 波形出现粗锯齿状 60 Hz 干扰」，优先排查导联线屏蔽层破损、右腿驱动（RLD）接触不良或电极片干涸导致的输入阻抗失配。',
      fr_term: 'Taux de réjection du mode commun (TRMC / CMRR), n.m.',
      fr_usage: 'Un amplificateur d’instrumentation à fort TRMC (> 90 dB) élimine le bruit secteur de 60 Hz sur le tracé ECG.（高共模抑制比仪表放大器可消除心电波形上的 60 Hz 工频噪声。）'
    },
    comm_demo_raw: 'Nurse from ICU called, patient monitor ECG waveform has heavy 60Hz noise. Checked trunk cable, pin 3 shield was loose/broken. Changed a new 5-lead ECG trunk cable, tested with Fluke ProSim simulator and passed CSA electrical safety leakage test, put back to use.',
    comm_demo_res: {
      doc_type: '🛠️ Hospital Service Work Order (医院临床工程维修工单)',
      standardized_en: '• Reported Issue: ICU staff reported severe 60 Hz power-line interference on the bedside patient monitor ECG trace.\n• Fault Isolated: Inspected the patient lead set and isolated an intermittent open shield connection at Pin 3 of the 5-lead ECG trunk cable.\n• Corrective Action: Replaced the defective ECG trunk cable with a new OEM unit.\n• Verification: Verified clean normal sinus rhythm (NSR) waveform using a Fluke ProSim vital signs simulator and confirmed electrical leakage current compliance per CSA C22.2 No. 60601-1. Returned unit to clinical service.',
      zh_summary: '• 报修现象：ICU 医护反馈床旁监护仪心电波形存在严重 60 Hz 工频干扰。\n• 故障定位：检查导联组件，定位到五导联心电主干电缆第 3 针脚屏蔽层断路接触不良。\n• 处理措施：更换全新原厂心电主干电缆。\n• 验证放行：使用 Fluke ProSim 生命体征模拟器验证窦性心律波形清晰，并确认漏电流符合加拿大 CSA C22.2 No. 60601-1 安规标准，设备归还临床使用。',
      ste100_fixes: [
        {
          before: 'Nurse from ICU called, waveform has heavy 60Hz noise',
          after: 'ICU staff reported severe 60 Hz power-line interference on the ECG trace',
          why: '去除口语叙事 called，改用临床工单标准术语 power-line interference 与 ECG trace'
        },
        {
          before: 'Checked trunk cable, pin 3 shield was loose/broken',
          after: 'Inspected the lead set and isolated an intermittent open shield connection at Pin 3',
          why: 'STE100 推荐用 inspect（目视/仪表检查）与 isolate（定位隔离故障点）替代笼统的 check / find'
        },
        {
          before: 'put back to use',
          after: 'Returned unit to clinical service',
          why: '加拿大医院 BMET 工单标准闭环放行表述，严谨专业'
        }
      ],
      extracted_chunks: [
        {
          term: 'isolate an intermittent open connection',
          zh: '定位出间歇性断路故障点',
          note: 'BMET 排障报告与工单最高频核心动词词伙',
          example: 'Bench testing isolated an intermittent open connection in the transducer connector.'
        },
        {
          term: 'verify compliance per CSA C22.2 No. 60601-1',
          zh: '验证符合加拿大医用电气安全标准',
          note: 'BC 省医院任何拆机/换件维修后放行必写的安规合规句',
          example: 'Performed electrical safety testing and verified compliance per CSA C22.2 No. 60601-1.'
        },
        {
          term: 'return unit to clinical service',
          zh: '将设备重新放行投入临床使用',
          note: '替代口语化的 give back to nurse / put back to use',
          example: 'Completed functional check and returned unit to clinical service.'
        }
      ]
    },
    starter_cards: []
  };

  window.StudioPrompts = {
    BCIT_TRACKS,
    RULE_1_COMMON,
    RULE_2_T1_IDEAS,
    RULE_3_T1_REVIEW,
    RULE_4_STUCK,
    RULE_5_T2_IDEAS,
    RULE_6_T2_REVIEW,
    RULE_7_SPEAKING,
    RULE_8_BAND_65_70,
    buildIdeasPrompt,
    buildReviewPrompt,
    buildStuckPrompt,
    buildBmetPrompt,
    buildCommPrompt,
    buildCorpusCheckPrompt,
    buildCorpusHintPrompt,
    parseAiJson,
    DEMO_DATA
  };
})();
