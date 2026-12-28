/* ==========================================================================
   DualStudio · 个人专属语料语块库 (corpus.js)
   机制：「写前点菜（推送 2 个待使用）→ 写中实时词干检测变绿 → 考官精修核验自动升为已用熟」
   状态流转：
   - 'todo'     : 待使用（写作文前自动优先推送）
   - 'mastered' : 已用熟（在真实作文中用对自动核销并附带日期，如「已用熟（12-07）」）
   分类原则：
   - 'writing'  : 书面化表达，或书面与口语皆自然的通用表达（alsoSpoken: true 自动标注「（口语也能用）」）
   - 'speaking' : 纯口语化表达（短语动词、日常交际句、个人经历叙事，不放进学术写作）
   ========================================================================== */
(function () {
  'use strict';

  const MASTER_CORPUS = [
    /* ==================== 一、素材页 21 条核心写作语块（完整同步） ==================== */
    {
      id: 'ck_w_01',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'an upward / a downward trend',
      zh: '上升 / 下降趋势（注意 upward 元音开头用 an，动词搭配 saw / showed，不用 experienced）',
      example: 'Italy and Portugal saw an upward trend.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'mastered',
      defaultMasteredDate: '12-07',
      matchPatterns: [
        '\\b(?:an\\s+upward|a\\s+downward)\\s+trend\\b'
      ],
      shellFrame: '[对象A] saw an upward trend, while [对象B] saw a downward trend.',
      shellSwaps: [
        'Online shopping / High-street stores（网购 vs 实体店）',
        'Solar power / Coal consumption（太阳能 vs 煤炭消耗）',
        'BCIT lab hours / Lecture hours（实验课时 vs 理论课时）'
      ],
      topicHints: [
        '📊 换壳微练：把 Italy and Portugal 换成你熟悉的「太阳能发电量 / 煤炭消耗」或「网购 / 实体店」。'
      ]
    },
    {
      id: 'ck_w_02',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'peak at + 数字',
      zh: '在（某数值）达到峰值/最高点（过去时 peaked at，不写 shaped）',
      example: 'Sweden peaked at just over 10 tonnes in 1977.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'mastered',
      defaultMasteredDate: '12-07',
      matchPatterns: [
        '\\bpeak(?:s|ed|ing)?\\s+at\\b'
      ],
      shellFrame: '[对象] peaked at [数字] in [年份/时间].',
      shellSwaps: [
        'SkyTrain passengers / 150,000 / 8 am（天车早高峰客流）',
        'Vancouver rainfall / 180 mm / November（温哥华十一月降雨量）',
        'Tourist numbers in France / 90 million / 2019（法国游客量）'
      ],
      topicHints: [
        '📊 换壳微练：只替换主语、数字和时间（如温哥华降雨量、天车早高峰人数、法国游客数）。'
      ]
    },
    {
      id: 'ck_w_03',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: ', after which …',
      zh: '在那之后……（逗号后接完整主谓句，替代生硬的 then 连两个动词）',
      example: '…, after which its emissions fell sharply.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      matchPatterns: [
        ',\\s*after\\s+which\\b',
        '\\bafter\\s+which\\s+(?:it|its|they|their|the|this|these|sales|figures?|numbers?|emissions?)\\b'
      ],
      shellFrame: '[对象] rose to [数字] in [年份], after which [代词+主谓变化].',
      shellSwaps: [
        'Sales rose to 5 million in 2015 / they fell sharply（销量先升后跌）',
        'The temperature reached 30°C at noon / it dropped quickly（气温午后回落）',
        'Raw milk is heated for 20 minutes / it is cooled in a tank（流程图先后工序）'
      ],
      topicHints: [
        '📊 Task 1 先升后降 / 流程图：前半句写完第一阶段，打逗号接 `, after which + 完整主谓句`。'
      ]
    },
    {
      id: 'ck_w_04',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'level off at + 数字',
      zh: '在（某数值）处趋于平稳 / 走平（英式 levelled off / 美式 leveled off 皆可）',
      example: "Italy's figure levelled off at about 8 tonnes.",
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\blevel(?:s|led|ed|ling|ing)?\\s+off\\s+at\\b'
      ],
      shellFrame: "[对象]'s figure levelled off at about [数字].",
      shellSwaps: [
        "Canada's recycling rate / 65%（加拿大回收率走平）",
        'Smartphone ownership / 95%（智能手机普及率趋稳）',
        'Monthly rent in Burnaby / $2,200（本拿比房租趋于平稳）'
      ],
      topicHints: [
        '📊 Task 1 曲线走平段：先涨或先跌后不再明显波动，用 `levelled off at + 大约数字`。'
      ]
    },
    {
      id: 'ck_w_05',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1', 't2'],
      term: 'overtake + 对象',
      zh: '（在数量/排名/比例上）超过、反超（过去时 overtook，绝不说 took over）',
      example: 'Italy overtook Sweden in the 1980s.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:overtake|overtakes|overtook|overtaken|overtaking)\\b'
      ],
      shellFrame: '[对象A] overtook [对象B] in [年份/时间段].',
      shellSwaps: [
        'Online courses / Traditional classes / 2020（网课人数反超线下）',
        'Electric cars / Petrol cars / Norway（电车销量反超油车）',
        'Home cooking / Takeaway food / my daily routine（自己做饭反超外卖）'
      ],
      topicHints: [
        '📊 Task 1 交叉反超点：两条线交叉时直接写 `A overtook B in [年份]`。'
      ]
    },
    {
      id: 'ck_w_06',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'remain the highest throughout the period',
      zh: '在整个时期内始终保持最高（替代中式直译 at all the time）',
      example: 'The UK remained the highest throughout the period.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bremain(?:s|ed|ing)?\\s+the\\s+(?:highest|largest|lowest|biggest|most\\s+popular)\\b[^.!?]{0,30}\\bthroughout\\s+the\\s+(?:whole\\s+|entire\\s+)?period\\b'
      ],
      shellFrame: '[对象] remained the highest throughout the period.',
      shellSwaps: [
        'Housing costs（住房支出始终最高）',
        'The US research budget（美国研发预算全程第一）',
        'Driving to campus（开车通勤比例全程最高）'
      ],
      topicHints: [
        '📊 Task 1 Overview / 极值线：某条线从头到尾都没被超越时必用。'
      ]
    },
    {
      id: 'ck_w_07',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'stand at around + 数字',
      zh: '（在某时间起点/静态节点）数值处于大约……（过去时 stood at around）',
      example: 'In 1967, emissions in the UK stood at around 11 tonnes.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:stand|stands|stood|standing)\\s+at\\s+(?:around|about|roughly|approximately|nearly|just\\s+over|just\\s+under|\\d)'
      ],
      shellFrame: 'In [起始年份], [统计项] in [地点/对象] stood at around [数字].',
      shellSwaps: [
        '2000 / French learners / Canada / 15%（加拿大法语学习者起点）',
        '2010 / daily coffee spending / Vancouver / $4（温哥华每日咖啡开销）',
        '1990 / female engineering students / BCIT / 12%（BCIT 工科女生起点）'
      ],
      topicHints: [
        '📊 Task 1 Details 首句交代起点数据最稳的句式：`In [年份], X stood at around [数字].`'
      ]
    },
    {
      id: 'ck_w_08',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'compared with only + 数字 + in + 对象',
      zh: '相比之下，某对象只有……（悬殊高低对比最好用的半句尾巴）',
      example: '…, compared with only about 1 tonne in Portugal.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bcompared\\s+with\\s+only\\b'
      ],
      shellFrame: '[最高对象数据句], compared with only [较小数字] in [低值对象].',
      shellSwaps: [
        'Rent took up 45% in Vancouver / 18% / smaller cities（大城市与小城房租对比）',
        '80% of students used laptops in BCIT / 15% / high schools（电脑使用率悬殊对比）',
        'France welcomed 89 million visitors / 12 million / Sweden（游客数量对比）'
      ],
      topicHints: [
        '📊 Task 1 悬殊对比：前半句写最高项，打逗号直接挂 `, compared with only + 小数字 + in + 对象`。'
      ]
    },
    {
      id: 'ck_w_09',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1', 't2'],
      term: 'the gap between A and B narrowed considerably',
      zh: 'A 与 B 之间的差距大幅缩小（Task 1 两条线靠拢 & Task 2 城乡/贫富差距通杀）',
      example: '…, although the gap between the UK and Portugal narrowed considerably.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bgap\\s+between\\s+[^.,;!?]{2,70}?\\s+narrow(?:s|ed|ing)?(?:\\s+considerably|\\s+significantly|\\s+sharply|\\s+markedly)?\\b'
      ],
      shellFrame: 'The gap between [对象A] and [对象B] narrowed considerably.',
      shellSwaps: [
        'urban schools / rural schools（城乡学校差距大幅缩小）',
        'male engineers / female engineers（男女工程师比例差距缩小）',
        'online prices / store prices（线上线下价格差距缩小）'
      ],
      topicHints: [
        '📊 Task 1 两线差距收窄 / 📝 Task 2 在线教育缩小城乡差距皆可直接套用。'
      ]
    },
    {
      id: 'ck_w_10',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1', 't2'],
      term: 'Despite this decline, …',
      zh: '尽管有所下降，……（指代前一句的下跌趋势，引出“依然保持第一/依然重要”）',
      example: 'Despite this decline, the UK remained the highest of the four.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bdespite\\s+this\\s+(?:decline|drop|fall|decrease|reduction)\\b'
      ],
      shellFrame: '[某对象下降的前置句]. Despite this decline, [它依然最高/依然重要].',
      shellSwaps: [
        'Printed book sales fell by 20% / paper textbooks remain popular at BCIT（纸质教材依然常用）',
        'Cinema ticket sales dropped / big-screen movies remain irreplaceable（电影院仍不可替代）',
        'TV viewing hours fell / television remained the main news source for seniors（电视仍是老人首选）'
      ],
      topicHints: [
        '📊 Task 1 第一名微跌但仍第一，或 📝 Task 2 让步转折衔接神句。'
      ]
    },
    {
      id: 'ck_w_11',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1', 't2'],
      term: 'the other two + 名词（不说 the rest two）',
      zh: '另外两个……（总数已知时，除去前面提过的，剩下的用 the other + 数字 + 复数名词）',
      example: '…, while those for the other two countries decreased.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bthe\\s+other\\s+(?:two|three|four|\\d+)\\s+[a-z]+\\b'
      ],
      shellFrame: '[前一组趋势], while figures for the other two [复数名词] [相反趋势].',
      shellSwaps: [
        'two courses at BCIT are lab-based / courses / focus on theory（另外两门课偏重理论）',
        'Vancouver and Burnaby grew rapidly / cities / saw slower growth（另外两个城市增速较慢）',
        'one roommate cooks Chinese food / roommates / prefer pasta（另外两个室友爱做意面）'
      ],
      topicHints: [
        '📊 Task 1 四选二分组对比必用：千万别写成 `the rest two`，固定写 `the other two + 复数名词`。'
      ]
    },
    {
      id: 'ck_w_12',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'decline from A in [年] to B in [年]',
      zh: '从某年的 A 下降到某年的 B（一句话干净利落交代起止年份与起止数据）',
      example: "The UK's figure declined from almost 11 tonnes in 1967 to nearly 9 tonnes in 2007.",
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bdeclin(?:e|es|ed|ing)\\s+from\\b[^.!?]{2,75}?\\bto\\b'
      ],
      shellFrame: "[对象]'s figure declined from [起点数] in [起始年] to [终点数] in [结束年].",
      shellSwaps: [
        'Weekly housework time / 50 hours / 1920 / 11 hours / 2019（每周做家务时长下降）',
        "France's coal share / 40% / 1980 / 5% / 2020（法国煤炭占比下降）",
        'Cash payments in Canada / 60% / 2010 / 20% / 2022（加拿大现金支付比例下降）'
      ],
      topicHints: [
        '📊 Task 1 整体缓降曲线：一口气串起 `from [数据A] in [年1] to [数据B] in [年2]`。'
      ]
    },
    {
      id: 'ck_w_13',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'for the rest of the period',
      zh: '在该时期的剩余时间里（注意必须有 the period，不能写 for the rest of years）',
      example: '…, before levelling off at about 8 tonnes for the rest of the period.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bfor\\s+the\\s+rest\\s+of\\s+the\\s+period\\b'
      ],
      shellFrame: '[前半程变化], before [趋稳/保持某状态] for the rest of the period.',
      shellSwaps: [
        'Enrolment rose to 400 in 2015 / staying steady（BCIT 某专业招生人数后半程稳定）',
        ' Coffee prices jumped to $5 in 2021 / remaining stable（咖啡价格后半程持平）',
        'Exports fell to 2 million tonnes in 2000 / staying low（出口量在剩余时期保持低位）'
      ],
      topicHints: [
        '📊 Task 1 图表后半截走势不变时收尾专用：`for the rest of the period`。'
      ]
    },
    {
      id: 'ck_w_14',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'stay higher until the end',
      zh: '一直保持在更高水平直到期末（常接在 overtook 后面，注意 until 只有一个 l）',
      example: 'Italy overtook Sweden in the 1980s and stayed higher until the end.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bstay(?:s|ed|ing)?\\s+(?:higher|lower|ahead|above)\\s+until\\s+the\\s+end\\b'
      ],
      shellFrame: '[对象A] overtook [对象B] in [年份] and stayed higher until the end.',
      shellSwaps: [
        'Streaming services / Cable TV / 2017（流媒体反超有线电视并保持领先）',
        'Cruise passengers / Hotel guests / 2016（邮轮游客反超住岛游客直到期末）',
        'Mobile payments / Credit cards / 2018（移动支付反超并一直更高）'
      ],
      topicHints: [
        '📊 Task 1 反超后未再被追上：`overtook B in [年] and stayed higher until the end` 黄金连招。'
      ]
    },
    {
      id: 'ck_w_19',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1'],
      term: 'reach + 数字（reach 后面不加 to）',
      zh: '达到（某数值）（及物动词直接跟数字，严禁画蛇添足写 reach to！）',
      example: "A's figure reached 5 tonnes in 2020.",
      origin: '12-07 自测第 7 句',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\breach(?:es|ed|ing)?\\s+(?!to\\b)(?:around|about|nearly|almost|just\\s+over|just\\s+under|over|more\\s+than|roughly|\\$|€|£|\\d)'
      ],
      shellFrame: "[对象]'s figure reached [数字] in [年份].",
      shellSwaps: [
        "Portugal's emissions / 5 tonnes / 2007（葡萄牙排放升至 5 吨）",
        'Burnaby SkyTrain ridership / 80,000 / 2023（本拿比天车客流达 8 万）',
        'My daily study time / 6 hours / last week（上周每天学习达 6 小时）'
      ],
      topicHints: [
        '📊 Task 1 升至终点/高点：`reached + 数字`（检查自己有没有顺手多敲一个 to！）。'
      ]
    },
    {
      id: 'ck_w_20',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1', 't2'],
      term: 'the number of + 名词 + 动词（主语是数量）',
      zh: '……的数量（核心主语是 number 而不是后面的人/物，所以谓语配 peaked / rose / fell，一般现在时用单数）',
      example: 'The number of metro passengers peaked at around 150,000 at 8 am.',
      origin: '12-07 Gemini 造句',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bthe\\s+number\\s+of\\s+[a-z]+'
      ],
      shellFrame: 'The number of [可数复数名词] [趋势动词] [数字/时间].',
      shellSwaps: [
        'international students at BCIT / rose steadily to 6,000（BCIT 留学生数量稳步上升）',
        'home-cooked meals I made / increased last month（上个月自己做饭的次数增加了）',
        'electric buses in Vancouver / reached 200 in 2024（温哥华电动公交数量达 200 辆）'
      ],
      topicHints: [
        '📊 Task 1 & Task 2 高频主语结构：`The number of + 复数名词 + 趋势动词`。'
      ]
    },
    {
      id: 'ck_w_21',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1', 't2'],
      term: 'emissions from + 来源',
      zh: '来自（某能源/行业）的排放（介词固定用 from，不说 emissions of the coal）',
      example: 'Emissions from coal fell over the period.',
      origin: '12-07 Gemini 造句',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bemissions?\\s+from\\s+[a-z]+\\b'
      ],
      shellFrame: 'Emissions from [来源名词，不乱加the] [趋势动词] over the period.',
      shellSwaps: [
        'private cars / rose steadily（来自私家车的排放稳步上升）',
        'natural gas / levelled off（来自天然气的排放趋于平稳）',
        'factories / declined sharply（来自工厂的排放大幅下降）'
      ],
      topicHints: [
        '📊 Task 1 环保能源图表 & 📝 Task 2 环境类议论文必考搭配：`emissions from coal / cars / factories`。'
      ]
    },
    {
      id: 'ck_w_22',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'fall back to + 数字',
      zh: '（冲高后）回落到某数值（过去时 fell back to，画面感极准）',
      example: 'The number of openings fell back to 4,000 in 2015.',
      origin: '剑17 T4 自己写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:fall|falls|fell|fallen|falling)\\s+back\\s+to\\b'
      ],
      shellFrame: 'The number of [复数名词] fell back to [数字] in [年份].',
      shellSwaps: [
        'museum visitors / 30,000 / 2021（博物馆游客回落到 3 万）',
        'new cafe openings in Vancouver / 120 / 2022（温哥华新开咖啡馆数回落）',
        'flight bookings to France / 2 million / autumn（秋季赴法机票预订量回落）'
      ],
      topicHints: [
        '📊 Task 1 涨上去又跌回原位附近时，用 `fell back to + 数字` 比普通 fell 精准得多。'
      ]
    },
    {
      id: 'ck_w_23',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1'],
      term: 'bounce back to + 数字',
      zh: '（跌落后）反弹回升到某数值（过去时 bounced back to）',
      example: 'Closures bounced back to just over 5,000 in 2016.',
      origin: '剑17 T4 自己写',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bbounc(?:e|es|ed|ing)\\s+back\\s+to\\b'
      ],
      shellFrame: '[主语] bounced back to [大约数字] in [年份].',
      shellSwaps: [
        'Restaurant sales / pre-pandemic levels / 2023（餐饮营业额反弹回升）',
        'Tourism in France / 80 million / 2022（法国旅游人数反弹至 8000 万）',
        'Gym attendance / just over 500 / January（一月健身房出勤人数反弹）'
      ],
      topicHints: [
        '📊 Task 1 V型探底后回升专用：`bounced back to + 数字`。'
      ]
    },
    {
      id: 'ck_w_24',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'closures / openings（不说 closing shops / opening shops）',
      zh: '关店数量 / 新开店数量（直接用名词复数 closures / openings，简洁地道）',
      example: 'Closures overtook openings in 2012.',
      origin: '剑17 T4 批改',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:shop\\s+)?(?:closures|openings)\\b'
      ],
      shellFrame: '[Closures / Shop openings] [趋势或对比动词] in [年份].',
      shellSwaps: [
        'Shop openings / peaked at 7,000 / 2011（新开店数在 2011 年达峰值）',
        'Closures / fell sharply to 600 / 2015（关店数在 2015 年骤降）',
        'Bookstore openings / overtook closures / 2023（新开书店数反超关店数）'
      ],
      topicHints: [
        '📊 Task 1 商业店铺开张与倒闭题：直接用 `openings` 和 `closures` 当主语，别写啰嗦又别扭的 `opening shops`。'
      ]
    },
    {
      id: 'ck_w_25',
      register: 'writing',
      alsoSpoken: false,
      taskTags: ['t1'],
      term: 'the figure for + 对象（for 不用 of）',
      zh: '某对象的数据/数值（Task 1 避免重复主语的第一万能替换词，介词固定用 for！）',
      example: 'The figure for openings rose steadily to just over 6,000.',
      origin: '剑17 T4 批改',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bthe\\s+figures?\\s+for\\b',
        '\\bthose\\s+for\\b'
      ],
      shellFrame: 'The figure for [对象] [趋势动词] to [数字].',
      shellSwaps: [
        'Canada / rose steadily to 45%（加拿大的数据稳步升至 45%）',
        'Burnaby / stood at around 30,000（本拿比的数据约为 3 万）',
        'online courses / nearly doubled in 2021（网课的数据在 2021 年几乎翻倍）'
      ],
      topicHints: [
        '📊 Task 1 任何图表都能塞进正文段：`The figure for + 国家/类别`（牢记介词是 for 不是 of！）。'
      ]
    },

    /* ==================== 二、听力与口语沉淀的写作/双栖通用语块（适合 Task 2 & 口语） ==================== */
    {
      id: 'ck_w_15',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t2', 'speaking'],
      term: 'make a big difference',
      zh: '产生很大影响 / 带来明显改变（后常接 to sth/sb）',
      example: 'Improving the contrast can make a big difference.',
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:make|makes|made|making)\\s+a\\s+(?:big|huge|significant|great|real)\\s+difference\\b'
      ],
      shellFrame: '[做某件具体的事] can make a big difference to [受益对象/结果].',
      shellSwaps: [
        'Cooking at home / my monthly budget in Vancouver（自己做饭对每月开销影响很大）',
        'Hands-on lab practice at BCIT / students’ job readiness（BCIT 实验课对就业能力作用大）',
        'Government subsidies for SkyTrain / reducing city traffic（公共交通补贴对减堵作用显著）'
      ],
      topicHints: [
        '📝 Task 2 论证措施有效性 / 🗣️ 口语改变生活的小习惯：`... can make a big difference to ...`'
      ]
    },
    {
      id: 'ck_w_16',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t1', 't2', 'speaking'],
      term: 'by hand（永远单数）',
      zh: '手工地 / 用手做（固定不加冠词、不加 s）',
      example: 'Fragile photos are done by hand.',
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bby\\s+hand\\b'
      ],
      shellFrame: '[某物品] are [picked / made / sorted] by hand.',
      shellSwaps: [
        'Ripe coffee beans / picked by hand（流程图：成熟咖啡豆由人工采摘）',
        'Traditional French pastries / made by hand（法国传统糕点手工制作）',
        'Delicate circuit boards in BMET labs / soldered by hand（精密电路板手工焊接）'
      ],
      topicHints: [
        '📊 Task 1 流程图人工工序 & 📝 Task 2 传统手工艺高频词：`by hand`。'
      ]
    },
    {
      id: 'ck_w_17',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t2', 'speaking'],
      term: 'make use of the chance to do',
      zh: '利用这个机会去做某事（大作文教育/职场话题与口语经历皆自然）',
      example: 'Dozens of pupils make use of the chance to learn to ride.',
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:make|makes|made|making)\\s+use\\s+of\\s+the\\s+(?:chance|opportunity)\\s+to\\b'
      ],
      shellFrame: '[某群体] should make use of the chance to [动词原形短语].',
      shellSwaps: [
        'BCIT students / gain hospital clinical experience（BCIT 学生利用实习机会积累医院经验）',
        'Young people on a gap year / explore different careers（间隔年年轻人利用机会探索职业）',
        'Visitors in France / practise speaking French with locals（去法国旅游利用机会练法语）'
      ],
      topicHints: [
        '📝 Task 2 建议段 / 教育实习类：`Students can make use of the chance to ...`'
      ]
    },
    {
      id: 'ck_w_18',
      register: 'writing',
      alsoSpoken: true,
      taskTags: ['t2', 'speaking'],
      term: 'take a break from + 地方 / 事',
      zh: '暂时离开某地喘口气 / 从繁忙某事中抽身休息一下',
      example: 'Suzhou is where I can take a break from Shanghai.',
      origin: '口语·苏州（你自己说的）',
      defaultStatus: 'mastered',
      defaultMasteredDate: '12-07',
      matchPatterns: [
        '\\b(?:take|takes|took|taken|taking)\\s+a\\s+break\\s+from\\b'
      ],
      shellFrame: '[活动/地点] helps [某人] take a break from [压力来源/忙碌地点].',
      shellSwaps: [
        'Cooking dinner / me / heavy coursework（做晚饭帮我从繁重课业里抽身放松）',
        'Walking in Deer Lake Park / students / screens and exams（本拿比鹿湖散步远离屏幕和考试）',
        'A gap year / high school graduates / formal study（大作文：间隔年从学业中短暂休整）'
      ],
      topicHints: [
        '🗣️ 口语放松方式 / 📝 Task 2 间隔年与职场减压都能直接用。'
      ]
    },

    /* ==================== 三、纯口语语块（自然松弛，专供口语 Part 1–3） ==================== */
    {
      id: 'ck_s_01',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: 'have a look through sth (and see)',
      zh: '翻看、浏览一下某物（再看看情况）',
      example: "I'll have a look through the photos and see.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:have|has|had|having|take|took)\\s+a\\s+look\\s+through\\b'
      ],
      shellFrame: "I usually have a look through [某物] before I [做某决定].",
      shellSwaps: [
        'the recipe and fridge / start cooking（做饭前先翻看下菜谱和冰箱）',
        'BCIT course outlines / buy textbooks（买教材前先浏览下课程大纲）',
        'online reviews / book a hotel in France（订酒店前先翻看评价）'
      ],
      topicHints: [
        '🗣️ 口语 Part 1 日常习惯（买书、做饭、网购前翻看浏览）。'
      ]
    },
    {
      id: 'ck_s_02',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: 'roughly sort sth out into groups',
      zh: '把某物大致按类别理一理 / 分成几组',
      example: "I've roughly sorted out the photos into groups.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\bsort(?:s|ed|ing)?\\b[^.!?]{0,35}\\binto\\s+groups\\b'
      ],
      shellFrame: 'I roughly sorted [某物] out into groups.',
      shellSwaps: [
        'my IELTS grammar mistakes（把雅思语法错题大致按错因归类）',
        'my BCIT lab notes（把实验笔记大致分门别类）',
        'my winter clothes in Surrey（把冬天的衣服大致理成几类）'
      ],
      topicHints: [
        '🗣️ 口语 Part 2 学习方法 / 整理资料时非常地道自然的表达。'
      ]
    },
    {
      id: 'ck_s_03',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: "That's one thing I can't do.",
      zh: '那可真是一件我做不来的事（自然的口语接话与自嘲表态）',
      example: "I'm afraid that's one thing we can't do.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      matchPatterns: [
        "\\bone\\s+thing\\s+(?:i|we)\\s+(?:can't|cannot|couldn't|could\\s+not)\\s+do\\b"
      ],
      shellFrame: "[别人能做的某件难事], but that's one thing I can't do.",
      shellSwaps: [
        'My friend can stay up all night studying（通宵熬夜复习我是真做不来）',
        'Some people love extreme sports like bungee jumping（极限运动我真做不来）',
        'Skipping breakfast before an 8 am class（早八不吃早饭我可受不了）'
      ],
      topicHints: [
        '🗣️ 口语 Part 1 聊不擅长的事（熬夜、早起、极限运动）一秒拉满自然度。'
      ]
    },
    {
      id: 'ck_s_04',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: "didn't come about（计划没实现）",
      zh: '（原本的计划、想法）最后没成 / 没能实现',
      example: "A plan to turn it into a tourist centre didn't come about.",
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      matchPatterns: [
        "\\b(?:didn't|did\\s+not|never)\\s+come\\s+about\\b"
      ],
      shellFrame: "Our plan to [原定计划] didn't come about because [原因].",
      shellSwaps: [
        'go camping in Whistler / heavy snow（去惠斯勒露营的计划因大雪没成行）',
        'visit France last summer / flight delays（去年夏天去法国的计划没成）',
        'cook hotpot at home / we forgot to buy ingredients（在家煮火锅没成）'
      ],
      topicHints: [
        '🗣️ 口语 Part 2 计划改变 / 延期经历题的高分短语动词。'
      ]
    },
    {
      id: 'ck_s_05',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: 'bring sb up to date with sth',
      zh: '向某人同步最新情况 / 跟某人更新近况',
      example: "I'd like to bring you up to date with the changes.",
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      matchPatterns: [
        '\\b(?:bring|brings|brought|bringing)\\s+\\w+\\s+up\\s+to\\s+date\\s+with\\b'
      ],
      shellFrame: 'I called [某人] to bring [代词] up to date with [近况/进展].',
      shellSwaps: [
        'my parents in Sichuan / them / my life in Surrey（跟爸妈更新在素里的近况）',
        'my teammate / her / our BCIT project changes（跟队友同步项目最新改动）',
        'my best friend / her / my IELTS preparation（跟好友更新雅思备考进度）'
      ],
      topicHints: [
        '🗣️ 口语 Part 2 与亲友联系或团队沟通话题。'
      ]
    },
    {
      id: 'ck_s_06',
      register: 'speaking',
      alsoSpoken: true,
      taskTags: ['speaking'],
      term: 'wander around with no real plan',
      zh: '不带目的地随便逛逛、溜达（松弛感拉满的口语神句）',
      example: 'I wander around the gardens with no real plan.',
      origin: '口语·苏州（你自己说的）',
      defaultStatus: 'mastered',
      defaultMasteredDate: '12-07',
      matchPatterns: [
        '\\bwander(?:s|ed|ing)?\\s+around\\b[^.!?]{0,40}\\bno\\s+real\\s+plan\\b'
      ],
      shellFrame: 'On weekends, I like to wander around [熟悉的地点] with no real plan.',
      shellSwaps: [
        'old streets in France（在法国老街区随便溜达）',
        'Granville Island market in Vancouver（在温哥华格兰维尔岛市集闲逛）',
        'IKEA or local bookstores（在宜家或书店不带目的地逛逛）'
      ],
      topicHints: [
        '🗣️ 口语 Part 1/2 旅行或周末休闲放松必杀句。'
      ]
    }
  ];

  /* ---- 通用词干与模糊正则生成器（为将来手动添加的新语块自动生成写中实时检测规则） ---- */
  const IRREGULAR_VERB_FORMS = {
    rise: '(?:rise|rises|rose|risen|rising)',
    fall: '(?:fall|falls|fell|fallen|falling)',
    see: '(?:see|sees|saw|seen|seeing)',
    stand: '(?:stand|stands|stood|standing)',
    overtake: '(?:overtake|overtakes|overtook|overtaken|overtaking)',
    take: '(?:take|takes|took|taken|taking)',
    make: '(?:make|makes|made|making)',
    grow: '(?:grow|grows|grew|grown|growing)',
    go: '(?:go|goes|went|gone|going)',
    come: '(?:come|comes|came|coming)',
    bring: '(?:bring|brings|brought|bringing)',
    have: '(?:have|has|had|having)',
    be: '(?:be|am|is|are|was|were|been|being)',
    do: '(?:do|does|did|done|doing)',
    keep: '(?:keep|keeps|kept|keeping)',
    stay: '(?:stay|stays|stayed|staying)',
    peak: '(?:peak|peaks|peaked|peaking)',
    reach: '(?:reach|reaches|reached|reaching)',
    level: '(?:level|levels|levelled|leveled|levelling|leveling)',
    decline: '(?:decline|declines|declined|declining)',
    narrow: '(?:narrow|narrows|narrowed|narrowing)',
    bounce: '(?:bounce|bounces|bounced|bouncing)',
    remain: '(?:remain|remains|remained|remaining)',
    wander: '(?:wander|wanders|wandered|wandering)'
  };

  function escapeRegExp(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function inflectWordToken(word) {
    const low = word.toLowerCase();
    if (IRREGULAR_VERB_FORMS[low]) return IRREGULAR_VERB_FORMS[low];
    if (low.length <= 2) return escapeRegExp(low);
    if (low.endsWith('e')) {
      const stem = escapeRegExp(low.slice(0, -1));
      return `(?:${escapeRegExp(low)}|${stem}es|${stem}ed|${stem}ing)`;
    }
    const escW = escapeRegExp(low);
    return `${escW}(?:s|es|ed|ing)?`;
  }

  function buildFallbackRegexForTerm(term) {
    if (!term) return null;
    // 1. 剥除中文括号说明、省略号与加号占位词
    let cleaned = String(term)
      .replace(/（[^）]*）/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\[[^\]]*\]/g, ' WILDCARD ')
      .replace(/\+\s*[\u4e00-\u9fa5A-Za-z]+/g, ' ')
      .replace(/[….,]+/g, ' ')
      .replace(/\b(?:sth|sb)\b/gi, ' WILDCARD ')
      .replace(/\bA\s+and\s+B\b/g, ' WILDCARD ')
      .trim();

    // 若包含斜杠并列（如 an upward / a downward trend 或 closures / openings），优先拆分支
    if (cleaned.includes('/')) {
      const parts = cleaned.split('/').map(p => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const subPatterns = parts.map(p => {
          const toks = p.split(/\s+/).filter(Boolean).map(t => (t === 'WILDCARD' ? '[^.!?]{1,35}?' : inflectWordToken(t)));
          return toks.join('\\s+');
        }).filter(Boolean);
        if (subPatterns.length) {
          try {
            return new RegExp(`\\b(?:${subPatterns.join('|')})\\b`, 'i');
          } catch (_) {}
        }
      }
    }

    const tokens = cleaned.split(/\s+/).filter(t => t && !/[\u4e00-\u9fa5]/.test(t));
    if (!tokens.length) return null;

    const patternBody = tokens.map((tok, idx) => {
      if (tok === 'WILDCARD') return '[^.!?]{1,45}?';
      // 第一个词常为动词，支持词尾屈折
      if (idx === 0 || IRREGULAR_VERB_FORMS[tok.toLowerCase()]) {
        return inflectWordToken(tok);
      }
      return escapeRegExp(tok);
    }).join('\\s+');

    try {
      return new RegExp(`\\b${patternBody}`, 'i');
    } catch (_) {
      return null;
    }
  }

  /**
   * 实时判断当前草稿正文中是否已用上指定语块（支持词干屈折与句式通配）
   */
  function doesTextMatchChunk(draftText, chunkItem) {
    const txt = String(draftText || '').trim();
    if (!txt || !chunkItem) return false;

    const patterns = Array.isArray(chunkItem.matchPatterns) ? chunkItem.matchPatterns : [];
    if (patterns.length > 0) {
      for (let i = 0; i < patterns.length; i++) {
        try {
          const re = new RegExp(patterns[i], 'i');
          if (re.test(txt)) return true;
        } catch (_) {}
      }
      return false;
    }

    const fallbackRe = buildFallbackRegexForTerm(chunkItem.term);
    return fallbackRe ? fallbackRe.test(txt) : false;
  }

  /**
   * 为没有预设 shellFrame 的手动新增语块自动基于原例句生成挖空换壳模板
   */
  function getShellFrameForChunk(chunkItem) {
    if (!chunkItem) return '';
    if (chunkItem.shellFrame) return chunkItem.shellFrame;
    const ex = String(chunkItem.example || '').replace(/^[….]+/, '').trim();
    if (!ex) return `试着把「${chunkItem.term}」放进一个和 BCIT、温哥华日常或做饭有关的句子里...`;
    // 自动将原例句中的年份、具体数字和常见国名替换为挖空槽位
    let frame = ex
      .replace(/\b(?:19|20)\d{2}s?\b/g, '[年份]')
      .replace(/\b\d+(?:[.,]\d+)?(?:\s*(?:tonnes?|%|million|thousand|hours?|km))?\b/gi, '[数字]')
      .replace(/\b(?:the\s+UK|Sweden|Italy|Portugal|Shanghai|Suzhou)\b/g, '[熟悉对象/地点]');
    return frame;
  }

  function getShellSwapsForChunk(chunkItem) {
    if (chunkItem && Array.isArray(chunkItem.shellSwaps) && chunkItem.shellSwaps.length) {
      return chunkItem.shellSwaps;
    }
    if (chunkItem && chunkItem.register === 'speaking') {
      return [
        'BCIT 上课与实验日常',
        '在温哥华自己做饭 vs 点外卖',
        '去法国或周边短途旅行'
      ];
    }
    return [
      'Online courses vs Traditional classes（网课 vs 线下课）',
      'Vancouver SkyTrain passengers（温哥华天车通勤客流）',
      'Tourism in France / Canada（法国或加拿大旅游数据）'
    ];
  }

  window.StudioCorpus = {
    MASTER_CORPUS,
    doesTextMatchChunk,
    getShellFrameForChunk,
    getShellSwapsForChunk
  };
})();
