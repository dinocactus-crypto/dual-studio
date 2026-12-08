/* ==========================================================================
   DualStudio · 个人专属语料语块库 (corpus.js)
   说明：后续有新语料传给 AI 时，直接在此文件追加/更新条目即可；
         app.js 会按 id 自动增量合并进本地浏览器，绝不覆盖你已写过的造句与状态。
   分类原则：
   - 'writing' : 书面化表达，或书面与口语皆自然的通用表达（通用项设置 alsoSpoken: true，界面自动打括号「（口语也能用）」）
   - 'speaking': 纯口语化表达（短语动词、日常交际句、个人经历叙事，不建议放进学术写作）
   ========================================================================== */
(function () {
  'use strict';

  const MASTER_CORPUS = [
    /* ==================== 一、写作语块（含书面专属 + 书面/口语双栖通用） ==================== */
    {
      id: 'ck_w_01',
      register: 'writing',
      alsoSpoken: false,
      term: 'an upward / a downward trend',
      zh: '上升 / 下降趋势（注意 upward 元音开头用 an）',
      example: 'Italy and Portugal saw an upward trend.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 Overview：试着写「1990至2010年间，太阳能发电量呈上升趋势，而煤炭消耗呈下降趋势。」',
        '📊 Task 1 主体段：试着写「前十年该国出生率呈明显的下降趋势。」'
      ]
    },
    {
      id: 'ck_w_02',
      register: 'writing',
      alsoSpoken: false,
      term: 'peak at + 数字',
      zh: '达到……的最高点/峰值（过去时 peaked at，不写 shaped）',
      example: 'Sweden peaked at just over 10 tonnes in 1977.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 折线图：试着写「英国失业率在 2009 年达到略高于 8% 的峰值。」',
        '📊 Task 1 柱状图：试着写「地铁客流量在早上 8 点达到约 15 万人的峰值。」'
      ]
    },
    {
      id: 'ck_w_03',
      register: 'writing',
      alsoSpoken: false,
      term: ', after which ...',
      zh: '在那之后……（逗号后接完整主谓句，替代生硬的 then 连两个动词）',
      example: '..., after which its emissions fell sharply.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 先升后降：试着把「销量在 2015 年升至 500 万，在那之后急剧下跌」连成一句。',
        '📊 Task 1 流程图：试着写「原料被加热两小时，在那之后它们被送往冷却罐。」'
      ]
    },
    {
      id: 'ck_w_04',
      register: 'writing',
      alsoSpoken: false,
      term: 'level off at + 数字',
      zh: '在（某数值）处趋于平稳 / 走平（英式过去时 levelled off）',
      example: "Italy's figure levelled off at about 8 tonnes.",
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 先涨后平：试着写「手机普及率在 2015 年升至近 95%，随后稳定在这一水平。」',
        '📊 Task 1 曲线收尾：试着写「房价在快速上涨后，在大约每平米 5000 美元处趋于平缓。」'
      ]
    },
    {
      id: 'ck_w_05',
      register: 'writing',
      alsoSpoken: true,
      term: 'overtake + 对象',
      zh: '（在数量/排名/销量上）超过、反超（过去时 overtook，绝不说 took over）',
      example: 'Italy overtook Sweden in the 1980s.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 交叉点：试着写「网购比例在 2018 年反超了实体店购物。」',
        '🗣️ 口语 Part 3 / Task 2（科技与生活）：聊聊「在很多城市，电动汽车的数量很快就会超过传统燃油车。」'
      ]
    },
    {
      id: 'ck_w_06',
      register: 'writing',
      alsoSpoken: false,
      term: 'remain the highest throughout the period',
      zh: '在整个时期内始终保持最高（替代中式直译 at all the time）',
      example: 'The UK remained the highest throughout the period.',
      origin: '剑11 T3 小作文批改',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 极值线：试着写「在四个类别中，住房支出在整个统计期内始终最高。」',
        '📊 Task 1 多国对比：试着写「美国的研发投入在整个 30 年间一直保持最高。」'
      ]
    },
    {
      id: 'ck_w_07',
      register: 'writing',
      alsoSpoken: false,
      term: 'stand at around + 数字',
      zh: '（在某时间起点/节点）数值处于大约……',
      example: 'In 1967, emissions in the UK stood at around 11 tonnes.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 交代起点：试着写「2000 年初，选修法语的学生比例约为 15%。」',
        '📊 Task 1 表格静态点：试着写「1980 年该市老年人口比例大约在 9%。」'
      ]
    },
    {
      id: 'ck_w_08',
      register: 'writing',
      alsoSpoken: false,
      term: 'compared with only + 数字 + in + 对象',
      zh: '相比之下，某对象里只有……（悬殊数据对比最好用的半句）',
      example: '..., compared with only about 1 tonne in Portugal.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 高低反差：前半句写完最高国（如约 80%），后半句用该结构接「相比之下某国只有约 12%」。',
        '📊 Task 1 柱状图对比：对比大学生与高中生每天阅读纸质书的时长差距。'
      ]
    },
    {
      id: 'ck_w_09',
      register: 'writing',
      alsoSpoken: true,
      term: 'the gap between A and B narrowed considerably',
      zh: 'A 与 B 之间的差距大幅缩小',
      example: '..., although the gap between the UK and Portugal narrowed considerably.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 男女/两国差距：试着写「过去二十年里，男女薪酬之间的差距明显缩小了。」',
        '📝 Task 2 / 🗣️ 口语 Part 3（网络与教育）：聊聊「在线课程让大城市和偏远地区之间的教育差距大幅缩小。」'
      ]
    },
    {
      id: 'ck_w_10',
      register: 'writing',
      alsoSpoken: false,
      term: 'Despite this decline, ...',
      zh: '尽管有所下降，……（用于第一名虽然跌了但依然第一的丝滑衔接）',
      example: 'Despite this decline, the UK remained the highest of the four.',
      origin: '剑11 T3 重写',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 老大微跌：前句写报纸销量下降，后句接「尽管有所下降，它仍然是老年群体最主要的新闻来源。」',
        '📝 Task 2 让步衔接：前句写实体书店数量减少，后句接「尽管有所下降，纸质阅读依然不可替代。」'
      ]
    },
    {
      id: 'ck_w_11',
      register: 'writing',
      alsoSpoken: true,
      term: 'the other two + 名词 (不说 the rest two)',
      zh: '另外两个……（总共已知有几个，除去前面提到的，剩下的用 the other + 数字）',
      example: '..., while those for the other two countries decreased.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 分组对比：四个城市里先说了两个上涨，接着写「而另外两个城市的游客量则有所下降。」',
        '🗣️ 口语 Part 1/2（朋友或室友）：比如「我有三个好朋友，一个留在老家，另外两个去了外地读研。」'
      ]
    },
    {
      id: 'ck_w_12',
      register: 'writing',
      alsoSpoken: false,
      term: 'decline from A in [年] to B in [年]',
      zh: '从某年的 A 下降到某年的 B（一口气交代起止年份与起止数值）',
      example: "The UK's figure declined from almost 11 tonnes in 1967 to nearly 9 tonnes in 2007.",
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 整体缓降线：试着写「家庭平均每周做家务的时间从 1920 年的 50 小时下降到 2019 年的略高于 10 小时。」',
        '📊 Task 1 表格题：写某个年龄段吸烟率从 2000 年到 2020 年的起止变化。'
      ]
    },
    {
      id: 'ck_w_13',
      register: 'writing',
      alsoSpoken: false,
      term: 'for the rest of the period',
      zh: '在该时期的剩余时间里（注意 rest of 后面必须有 the period，不能写 rest of years）',
      example: '..., before levelling off at about 8 tonnes for the rest of the period.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 后半程平稳或持续趋势：试着写「该数字在 1995 年跌至谷底，随后在剩余时期内一直保持低位波动。」'
      ]
    },
    {
      id: 'ck_w_14',
      register: 'writing',
      alsoSpoken: false,
      term: 'stay higher until the end',
      zh: '一直保持在更高水平直到期末（搭配 overtook 使用，注意 until 只有一个 l）',
      example: 'Italy overtook Sweden in the 1980s and stayed higher until the end.',
      origin: '剑11 T3 闭卷',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 双线反超后：试着写「邮轮游客数在 2016 年反超住岛游客，并一直保持更高直到统计结束。」'
      ]
    },
    {
      id: 'ck_w_15',
      register: 'writing',
      alsoSpoken: true,
      term: 'make a big difference',
      zh: '产生很大影响 / 带来明显改变（后常接 to sth/sb）',
      example: 'Improving the contrast can make a big difference.',
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      topicHints: [
        '📝 Task 2（环保/教育/健康）：试着写「政府对公共交通的补贴能对减少城市拥堵产生很大作用 (make a big difference to...)。」',
        '🗣️ 口语 Part 2（改变生活的小习惯/物品）：聊聊「每天抽 20 分钟散步对我的睡眠质量带来了很大改善。」'
      ]
    },
    {
      id: 'ck_w_16',
      register: 'writing',
      alsoSpoken: true,
      term: 'by hand（永远单数）',
      zh: '手工地 / 用手做（固定不加冠词、不加 s）',
      example: 'Fragile photos are done by hand.',
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      topicHints: [
        '📊 Task 1 流程图 / 📝 Task 2 传统文化：试着写「易碎的水果由工人手工挑选并装盒」或「手工制作的传统工艺品往往更有纪念意义。」',
        '🗣️ 口语 Part 2（收到或送出的礼物）：聊聊「我朋友亲手做了一张贺卡送给我。」'
      ]
    },
    {
      id: 'ck_w_17',
      register: 'writing',
      alsoSpoken: true,
      term: 'make use of the chance to do',
      zh: '利用这个机会去做某事（中性偏正式，大作文与口语皆宜）',
      example: 'Dozens of pupils make use of the chance to learn to ride.',
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      topicHints: [
        '📝 Task 2（间隔年 Gap Year / 大学实习）：试着写「大学生应当利用实习的机会去积累真实工作经验。」',
        '🗣️ 口语 Part 2（一次难忘的课程或活动）：聊聊「在社区开放日那天，我利用这个机会体验了急救培训。」'
      ]
    },
    {
      id: 'ck_w_18',
      register: 'writing',
      alsoSpoken: true,
      term: 'take a break from + 地方 / 事',
      zh: '暂时离开某地喘口气 / 从繁忙某事中抽身休息一下',
      example: 'Suzhou is where I can take a break from Shanghai.',
      origin: '口语·苏州（你自己说的）',
      defaultStatus: 'mastered',
      topicHints: [
        '🗣️ 口语 Part 1/2（喜欢的短途旅行地/放松方式）：换个场景再造一句「周末去公园散步能让我暂时从屏幕和功课里抽身放松。」',
        '📝 Task 2（间隔年 / 职场压力）：试着写「高中毕业后先从学业中抽身休整一年（take a break from formal study），有助于年轻人想清职业方向。」'
      ]
    },

    /* ==================== 二、纯口语语块（自然松弛，专供口语 Part 1–3） ==================== */
    {
      id: 'ck_s_01',
      register: 'speaking',
      alsoSpoken: true,
      term: 'have a look through sth (and see)',
      zh: '翻看、浏览一下某物（再看看情况）',
      example: "I'll have a look through the photos and see.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      topicHints: [
        '🗣️ 口语 Part 1（拍照/购物/读书习惯）：聊聊「买书之前，我习惯先翻看一下目录和前几页。」',
        '🗣️ 口语 Part 2（找旧物/整理房间）：聊聊「上周末我翻看了一下手机里的老照片。」'
      ]
    },
    {
      id: 'ck_s_02',
      register: 'speaking',
      alsoSpoken: true,
      term: 'roughly sort sth out into groups',
      zh: '把某物大致按类别理一理 / 分成几组',
      example: "I've roughly sorted out the photos into groups.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      topicHints: [
        '🗣️ 口语 Part 2（学到的实用方法/整理学习资料）：聊聊「复习雅思错题时，我会先把它们大致按错因分成几类。」',
        '🗣️ 口语 Part 1（日常家务或电脑文件整理）：聊聊把桌面文件或衣服大致归类。'
      ]
    },
    {
      id: 'ck_s_03',
      register: 'speaking',
      alsoSpoken: true,
      term: "That's one thing I can't do.",
      zh: '那可真是一件我做不来的事（非常自然的口语接话与自嘲表态）',
      example: "I'm afraid that's one thing we can't do.",
      origin: '剑16 T2 听力 Part 1',
      defaultStatus: 'todo',
      topicHints: [
        '🗣️ 口语 Part 1（熬夜/早起/做复杂菜/极限运动）：比如先说「我朋友能通宵复习第二天还不困」，接着接「那可真是我做不来的事。」'
      ]
    },
    {
      id: 'ck_s_04',
      register: 'speaking',
      alsoSpoken: true,
      term: "didn't come about（计划没实现）",
      zh: '（原本的计划、想法）最后没成 / 没能实现',
      example: "A plan to turn it into a tourist centre didn't come about.",
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      topicHints: [
        '🗣️ 口语 Part 2（计划被推迟或改变的经历）：聊聊「我们原本打算冬天去露营的计划，因为大暴雪最后没成行。」'
      ]
    },
    {
      id: 'ck_s_05',
      register: 'speaking',
      alsoSpoken: true,
      term: 'bring sb up to date with sth',
      zh: '向某人同步最新情况 / 跟某人更新近况',
      example: "I'd like to bring you up to date with the changes.",
      origin: '剑16 T2 听力 Part 2',
      defaultStatus: 'todo',
      topicHints: [
        '🗣️ 口语 Part 2（和许久未见的朋友聊天 / 团队小组作业）：聊聊「每次和老朋友打视频，我们都会互相更新一下彼此最近的近况。」'
      ]
    },
    {
      id: 'ck_s_06',
      register: 'speaking',
      alsoSpoken: true,
      term: 'wander around with no real plan',
      zh: '不带目的地随便逛逛、溜达（松弛感拉满的口语神句）',
      example: 'I wander around the gardens with no real plan.',
      origin: '口语·苏州（你自己说的）',
      defaultStatus: 'mastered',
      topicHints: [
        '🗣️ 口语 Part 1/2（周末放松 / 逛老街或宜家）：换个过去时或新地点试一下：「到了一个新城市，我喜欢不查攻略，在老街区里随便溜达。」'
      ]
    }
  ];

  window.StudioCorpus = {
    MASTER_CORPUS
  };
})();
