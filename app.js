/* ==========================================================================
   DualStudio · Main Engine: Frosted Input Physics, Distinct Holidays & BCIT
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'dual_studio_ielts_bmet_v1';
  const CFG_KEY = 'dual_studio_ai_cfg_v1';
  const ATMOS_KEY = 'dual_studio_atmos_v2';
  const SYNC_KEY = 'dual_studio_cloud_sync_v1';

  const Prompts = window.StudioPrompts;

  const CITY_PRESETS = {
    surrey:  { id: 'surrey',  name: 'Surrey',  lat: 49.1913, lon: -122.8490 },
    burnaby: { id: 'burnaby', name: 'Burnaby', lat: 49.2500, lon: -123.0000 }
  };
  const PANZHIHUA_COORDS = { lat: 26.5823, lon: 101.7186 };

  const THEMES = [
    { id: 'obsidian',  icon: '🌙', label: '曜石暖夜' },
    { id: 'pine',      icon: '🌲', label: '松烟深林' },
    { id: 'parchment', icon: '📜', label: '暖砂羊皮纸' }
  ];

  const DOODLE_WHISPERS = [
    '❄️ 冰霜凝于窗框，好句成于笔端',
    '✒️ 清晰的逻辑比生僻大词更有力量',
    '🍵 不急不躁，把想说的话一句句理顺',
    '🫀 BCIT 5063DIPMA · 信号平稳清澈',
    '✨ 亲手造出的句子才真正长在身上',
    '🕯️ 护眼暖暗底色守护你的长时专注'
  ];

  /* ================= 1. State Management ================= */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function shortMonthDayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${m}-${day}`;
  }

  function createBlankDraft(taskType) {
    const type = taskType || 't2';
    const labelMap = { t2: 'Task 2 大作文', t1: 'Task 1 小作文', speaking: '口语改错 + 关键词卡' };
    return {
      id: uid('draft'),
      taskType: type,
      speakingPart: 'Part 2',
      targetBand: '6.0-6.5',
      title: `${labelMap[type]} · ${todayStr()}`,
      question: '',
      myPoints: '',
      draft: '',
      imageDataUrl: '',
      targetChunkIds: [],
      ideasResult: null,
      reviewResult: null,
      updatedAt: Date.now()
    };
  }

  const RETIRED_GEMINI_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']);

  function defaultConfig() {
    return {
      channelMode: 'nokey',
      provider: 'gemini',
      geminiKey: '',
      geminiModel: 'gemini-3.5-flash-lite',
      openaiBaseUrl: 'https://api.deepseek.com/v1',
      openaiKey: '',
      openaiModel: 'deepseek-chat'
    };
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (raw) {
        const merged = Object.assign(defaultConfig(), JSON.parse(raw));
        const cleanM = String(merged.geminiModel || '').replace(/^models\//i, '').trim();
        if (!cleanM || RETIRED_GEMINI_MODELS.has(cleanM)) {
          merged.geminiModel = 'gemini-3.5-flash-lite';
        } else {
          merged.geminiModel = cleanM;
        }
        return merged;
      }
    } catch (_) {}
    return defaultConfig();
  }

  function saveConfig(skipCloud) {
    try {
      aiCfg._updatedAt = Date.now();
      localStorage.setItem(CFG_KEY, JSON.stringify(aiCfg));
      if (!skipCloud && typeof scheduleCloudPush === 'function') scheduleCloudPush();
    } catch (_) {}
  }

  function defaultAtmos() {
    return {
      theme: 'obsidian',
      frostOn: true,
      snowAccumOn: true,
      cityId: 'surrey',
      cityName: 'Surrey',
      lat: CITY_PRESETS.surrey.lat,
      lon: CITY_PRESETS.surrey.lon,
      sceneMode: 'snow-cozy', // 默认开启冬夜漫雪与积雪（可随时在窗景菜单切回 auto 真实天气）
      holidayMode: 'auto',    // 'auto' | 'xmas' | 'newyear' | 'cny' | 'none'
      cachedLocalWeather: null,
      cachedPzhWeather: null,
      lastWeatherFetchTs: 0,
      _snowAccumGiftV1: true
    };
  }

  function loadAtmos() {
    try {
      const raw = localStorage.getItem(ATMOS_KEY);
      if (raw) {
        const merged = Object.assign(defaultAtmos(), JSON.parse(raw));
        if (!merged._snowAccumGiftV1) {
          merged._snowAccumGiftV1 = true;
          merged.snowAccumOn = true;
          merged.sceneMode = 'snow-cozy';
          try { localStorage.setItem(ATMOS_KEY, JSON.stringify(merged)); } catch (_) {}
        }
        return merged;
      }
    } catch (_) {}
    return defaultAtmos();
  }

  function saveAtmos() {
    try {
      localStorage.setItem(ATMOS_KEY, JSON.stringify(atmos));
    } catch (_) {}
  }

  const DEFAULT_NOTEBOOK_CHAPTERS = [
    // 小作文 Task 1（W1–W7）
    { id: 'nb_w1', kind: 't1', code: 'W1', title: '小作文 · 折线图' },
    { id: 'nb_w2', kind: 't1', code: 'W2', title: '小作文 · 柱状图' },
    { id: 'nb_w3', kind: 't1', code: 'W3', title: '小作文 · 饼图' },
    { id: 'nb_w4', kind: 't1', code: 'W4', title: '小作文 · 表格' },
    { id: 'nb_w5', kind: 't1', code: 'W5', title: '小作文 · 两图混合' },
    { id: 'nb_w6', kind: 't1', code: 'W6', title: '小作文 · 流程图' },
    { id: 'nb_w7', kind: 't1', code: 'W7', title: '小作文 · 地图' },
    // 大作文 Task 2（T2 四段 13-phase 体系）
    { id: 'nb_t2_1', kind: 't2', code: 'T2-1', title: '大作文 · 观点类（同意与否）' },
    { id: 'nb_t2_2', kind: 't2', code: 'T2-2', title: '大作文 · 讨论双方 + 个人观点' },
    { id: 'nb_t2_3', kind: 't2', code: 'T2-3', title: '大作文 · 利弊分析类' },
    { id: 'nb_t2_4', kind: 't2', code: 'T2-4', title: '大作文 · 原因与解决类' },
    { id: 'nb_t2_5', kind: 't2', code: 'T2-5', title: '大作文 · 双问题类' }
  ];

  // 小作文（严格按 Simon 4段式节奏速查表截图）与 大作文（2 + 5 + 5 + 1 = 13 phases）双套段落规格
  const NOTEBOOK_SCHEMAS = {
    t1: {
      targetTotalWords: 150,
      idealWordsHint: '~175 词（≥150 达标）',
      totalPhasesHint: '9–11 句 · 约 9–11 phases',
      promptHeader: '📈 AI 出题图表截图 / 题目（在此页面直接按 Ctrl+V 即可粘贴截图，支持多张图）',
      promptPlaceholder: '题目文字或课堂小提示（选填，也可在题目里用下方荧光笔划关键限定词）...',
      rhythmSummary: '⏱️ Simon 小作文 4段式节奏速查表（9–11 句 · 约 9–11 个信息点/Phases · ~175 词）',
      rhythmTableHtml: `
        <table class="nb-rhythm-table">
          <thead>
            <tr><th>段落</th><th>句子数量</th><th>包含信息点 / Phases</th><th>大致字数</th><th>核心原则</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>1. Intro</strong></td><td>1 句</td><td>1 phase（改写题目）</td><td>~25 词</td><td>简明扼要，不拖泥带水</td></tr>
            <tr><td><strong>2. Overview</strong></td><td>2 句</td><td>2 phases（2 个宏观特征）</td><td>~40 词</td><td>绝对不出现具体数字</td></tr>
            <tr><td><strong>3. Details-P3</strong></td><td>3 - 4 句</td><td>3 - 4 phases（3–4 个数据点/阶段）</td><td>~55 词</td><td>必须带具体数据，注重对比</td></tr>
            <tr><td><strong>4. Details-P4</strong></td><td>3 - 4 句</td><td>3 - 4 phases（3–4 个数据点/阶段）</td><td>~55 词</td><td>保持两段细节长度均衡</td></tr>
            <tr><td>总计</td><td>9 - 11 句</td><td>约 9 - 11 个信息点 / Phases</td><td>~175 词</td><td>20 分钟内轻松写完且不超时</td></tr>
          </tbody>
        </table>
      `,
      sections: [
        {
          key: 'intro', label: 'Intro', phaseBadge: '1 phase · 1句（改写题目）',
          ruleNote: '~25 词 · 简明扼要，不拖泥带水', approxWords: 25, minPhases: 1, maxPhases: 1,
          placeholder: '1 phase（1 句）：改写题目图表统计对象、地点与时间范围（简明扼要，不拖泥带水，~25 词）...'
        },
        {
          key: 'overview', label: 'Overview', phaseBadge: '2 phases · 2句（2个宏观特征）',
          ruleNote: '~40 词 · 绝对不出现具体数字', approxWords: 40, minPhases: 2, maxPhases: 2,
          placeholder: '2 phases（2 句）：写 2 个最显著的宏观特征（总体升降趋势 / 全程极值，绝对不出现具体数字，~40 词）...'
        },
        {
          key: 'details3', label: 'Details-P3', phaseBadge: '3–4 phases（3–4个数据点/阶段）',
          ruleNote: '~55 词 · 必须带具体数据，注重对比', approxWords: 55, minPhases: 3, maxPhases: 4,
          placeholder: '3–4 phases（3–4 句）：第一组 3–4 个关键数据点或阶段（必须带具体数据，注重高低/起止对比，~55 词）...'
        },
        {
          key: 'details4', label: 'Details-P4', phaseBadge: '3–4 phases（3–4个数据点/阶段）',
          ruleNote: '~55 词 · 保持两段细节长度均衡', approxWords: 55, minPhases: 3, maxPhases: 4,
          placeholder: '3–4 phases（3–4 句）：第二组 3–4 个关键数据点或阶段（交叉反超 / 平稳收尾，保持与上段长度均衡，~55 词）...'
        }
      ]
    },
    t2: {
      targetTotalWords: 250,
      idealWordsHint: '≥250 词（理想 ~265–285 词）',
      totalPhasesHint: '13 phases（2 + 5 + 5 + 1）',
      promptHeader: '📝 大作文题目 & 审题拆解（可在下方题干里用荧光笔划出必须回应的限定词；也支持 Ctrl+V 贴课件图）',
      promptPlaceholder: '在这里粘贴大作文英文真题或 AI 出的题目（试着用荧光笔把题干里的核心对象、比较词、问题部分划出来）...',
      rhythmSummary: '⏱️ 大作文 4段式 13-Phase 节奏速查表（Intro 2 + Body P1 5 + Body P2 5 + Conclusion 1）',
      rhythmTableHtml: `
        <table class="nb-rhythm-table">
          <thead>
            <tr><th>段落</th><th>Phases 节奏</th><th>每段内部推进逻辑</th><th>参考字数</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>1. Intro</strong></td><td>2 phases</td><td>① 改写话题背景引入 → ② 明确给出你的立场 / 核心总回答</td><td>~40–50 词</td></tr>
            <tr><td><strong>2. Body P1</strong></td><td>5 phases</td><td>① 中心句 Topic Sentence → ② 解释为什么 → ③ 因果推进/对比 → ④ 具体现实举例 → ⑤ 小结扣题</td><td>~95–105 词</td></tr>
            <tr><td><strong>3. Body P2</strong></td><td>5 phases</td><td>① 第二段中心句 → ② 解释机制 → ③ 展开推进 → ④ 具体现实举例 → ⑤ 小结扣回立场</td><td>~95–105 词</td></tr>
            <tr><td><strong>4. Conclusion</strong></td><td>1 phase</td><td>① 1 句总结两个主体段核心理由并重申立场（绝不引入新观点）</td><td>~25–35 词</td></tr>
            <tr><td>总计</td><td>13 phases</td><td>结构清晰、论证饱满，40 分钟稳稳写完</td><td>~265–285 词</td></tr>
          </tbody>
        </table>
      `,
      sections: [
        {
          key: 'intro', label: 'Intro', phaseBadge: '2 phases',
          ruleNote: '① 话题背景改写 → ② 明确立场 / 回答题目', approxWords: 45, minPhases: 2, maxPhases: 2,
          placeholder: '2 phases：Phase 1 改写题目话题背景；Phase 2 直接亮明你的清晰立场或总回答...'
        },
        {
          key: 'overview', label: 'Body P1', phaseBadge: '5 phases',
          ruleNote: '中心句 → 解释 → 推进 → 举例 → 扣题', approxWords: 100, minPhases: 5, maxPhases: 5,
          placeholder: '5 phases：① 中心句 (Topic Sentence) → ② 解释原因 → ③ 进一步因果推进 → ④ 具体例子 (For example...) → ⑤ 扣回本段论点...'
        },
        {
          key: 'details3', label: 'Body P2', phaseBadge: '5 phases',
          ruleNote: '中心句 → 解释 → 推进 → 举例 → 扣题', approxWords: 100, minPhases: 5, maxPhases: 5,
          placeholder: '5 phases：① 第二核心段中心句 → ② 解释原因 → ③ 展开/对比推进 → ④ 具体现实举例 → ⑤ 小结扣题...'
        },
        {
          key: 'details4', label: 'Conclusion', phaseBadge: '1 phase',
          ruleNote: '1 句总结核心理由并重申立场（不加新观点）', approxWords: 30, minPhases: 1, maxPhases: 1,
          placeholder: '1 phase：用 In conclusion, 一句话浓缩两个主体段的核心理由并重申你的立场...'
        }
      ]
    }
  };

  function createBlankNotebookPage(chapterTitle, pageNum) {
    return {
      id: uid('nbp'),
      title: `${chapterTitle || '课堂练习'} · 练习 ${pageNum || 1}`,
      date: todayStr(),
      promptNote: '',
      promptNoteHtml: '',
      images: [],
      sections: { intro: '', overview: '', details3: '', details4: '' },
      sectionsHtml: { intro: '', overview: '', details3: '', details4: '' },
      content: '',
      updatedAt: Date.now()
    };
  }

  function plainTextToSafeRichHtml(txt) {
    if (!txt) return '';
    return esc(txt).replace(/\r?\n/g, '<br>');
  }

  function sanitizeNotebookRichHtml(rawHtml) {
    if (!rawHtml || !String(rawHtml).trim()) return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = rawHtml;
    const validColors = new Set(['green', 'yellow', 'pink']);

    function cleanNode(node) {
      if (node.nodeType === 3) {
        return esc(node.nodeValue || '');
      }
      if (node.nodeType !== 1) return '';
      const tag = node.tagName.toLowerCase();
      if (tag === 'br') return '<br>';
      let inner = '';
      Array.from(node.childNodes).forEach(child => {
        inner += cleanNode(child);
      });
      if (tag === 'mark') {
        const hl = node.getAttribute('data-hl');
        if (validColors.has(hl) && inner) {
          return `<mark class="hl-mark" data-hl="${hl}">${inner}</mark>`;
        }
        return inner;
      }
      if (tag === 'div' || tag === 'p') {
        // contenteditable 换行产生的块级标签转为换行 <br>
        const prev = node.previousSibling;
        const needLeadingBr = prev && !(prev.nodeType === 1 && prev.tagName.toLowerCase() === 'br');
        return (needLeadingBr ? '<br>' : '') + inner;
      }
      return inner;
    }

    let out = '';
    Array.from(tmp.childNodes).forEach(ch => {
      out += cleanNode(ch);
    });
    // 若只有孤立的末尾 <br> 且无任何字符，归零以显示 placeholder
    const textCheck = tmp.textContent || '';
    if (!textCheck && !out.includes('<mark')) return '';
    return out;
  }

  function extractPlainFromRichEl(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('div, p').forEach(blk => {
      if (blk.previousSibling) blk.before('\n');
    });
    return (clone.textContent || '').replace(/\u00A0/g, ' ').replace(/\n{3,}/g, '\n\n');
  }

  function normalizeNotebookPageSections(p) {
    if (!p.sections || typeof p.sections !== 'object') {
      p.sections = { intro: '', overview: '', details3: '', details4: '' };
    }
    if (!p.sectionsHtml || typeof p.sectionsHtml !== 'object') {
      p.sectionsHtml = { intro: '', overview: '', details3: '', details4: '' };
    }
    if (typeof p.promptNoteHtml !== 'string') {
      p.promptNoteHtml = plainTextToSafeRichHtml(p.promptNote || '');
    }
    ['intro', 'overview', 'details3', 'details4'].forEach(k => {
      if (typeof p.sections[k] !== 'string') p.sections[k] = '';
      if (typeof p.sectionsHtml[k] !== 'string') p.sectionsHtml[k] = '';
    });
    const hasAnySec = Boolean(p.sections.intro || p.sections.overview || p.sections.details3 || p.sections.details4);
    if (!hasAnySec && typeof p.content === 'string' && p.content.trim()) {
      const blocks = p.content.trim().split(/\n\s*\n/);
      p.sections.intro = blocks[0] || '';
      p.sections.overview = blocks[1] || '';
      p.sections.details3 = blocks[2] || '';
      p.sections.details4 = blocks.slice(3).join('\n\n') || '';
    }
    ['intro', 'overview', 'details3', 'details4'].forEach(k => {
      if (!p.sectionsHtml[k] && p.sections[k]) {
        p.sectionsHtml[k] = plainTextToSafeRichHtml(p.sections[k]);
      }
    });
    p.content = [p.sections.intro, p.sections.overview, p.sections.details3, p.sections.details4]
      .map(s => String(s || '').trim())
      .filter(Boolean)
      .join('\n\n');
  }

  function inferChapterKind(ch) {
    if (ch.kind === 't1' || ch.kind === 't2') return ch.kind;
    if (/大作文|Task\s*2|^T2/i.test(`${ch.code || ''} ${ch.title || ''}`)) return 't2';
    return 't1';
  }

  function ensureNotebookData(targetStore) {
    if (!targetStore.notebook || !Array.isArray(targetStore.notebook.chapters) || !targetStore.notebook.chapters.length) {
      const chapters = DEFAULT_NOTEBOOK_CHAPTERS.map(ch => ({
        id: ch.id,
        kind: ch.kind || 't1',
        code: ch.code,
        title: ch.title,
        status: 'todo',
        updatedAt: 0,
        pages: [createBlankNotebookPage(ch.title, 1)]
      }));
      targetStore.notebook = {
        activeKind: 't1',
        activeChapterId: chapters[0].id,
        activePageByChapter: { [chapters[0].id]: chapters[0].pages[0].id },
        chapters
      };
      return;
    }
    const nb = targetStore.notebook;
    if (!nb.activePageByChapter || typeof nb.activePageByChapter !== 'object') nb.activePageByChapter = {};
    DEFAULT_NOTEBOOK_CHAPTERS.forEach((def, idx) => {
      if (!nb.chapters.some(c => c.id === def.id)) {
        nb.chapters.splice(Math.min(idx, nb.chapters.length), 0, {
          id: def.id,
          kind: def.kind || 't1',
          code: def.code,
          title: def.title,
          status: 'todo',
          updatedAt: 0,
          pages: [createBlankNotebookPage(def.title, 1)]
        });
      }
    });
    nb.chapters.forEach(ch => {
      ch.kind = inferChapterKind(ch);
      if (!Array.isArray(ch.pages) || !ch.pages.length) {
        ch.pages = [createBlankNotebookPage(ch.title, 1)];
      }
      ch.pages.forEach(p => {
        if (!Array.isArray(p.images)) p.images = [];
        if (typeof p.promptNote !== 'string') p.promptNote = '';
        if (typeof p.content !== 'string') p.content = '';
        normalizeNotebookPageSections(p);
      });
    });
    if (!nb.activeChapterId || !nb.chapters.some(c => c.id === nb.activeChapterId)) {
      nb.activeChapterId = nb.chapters[0].id;
    }
    const curCh = nb.chapters.find(c => c.id === nb.activeChapterId) || nb.chapters[0];
    if (nb.activeKind !== 't1' && nb.activeKind !== 't2') {
      nb.activeKind = curCh ? curCh.kind : 't1';
    }
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.drafts) && parsed.drafts.length > 0) {
          if (parsed.activeMode === 'vault') parsed.activeMode = 'ielts';
          parsed.drafts.forEach(d => {
            if (d.targetBand !== '6.0-6.5' && d.targetBand !== '6.5-7.0') {
              d.targetBand = '6.0-6.5';
            } else if (!d.question && !d.draft && !d.imageDataUrl) {
              d.targetBand = '6.0-6.5';
            }
            if (typeof d.myPoints !== 'string') d.myPoints = '';
          });
          if (!parsed.corpusProgress || typeof parsed.corpusProgress !== 'object') parsed.corpusProgress = {};
          if (!Array.isArray(parsed.customCorpus)) parsed.customCorpus = [];
          if (!Array.isArray(parsed.errorLog)) parsed.errorLog = [];
          ensureNotebookData(parsed);
          if (!['writing', 'corpus', 'errlog', 'notebook'].includes(parsed.ieltsSubView)) parsed.ieltsSubView = 'writing';
          return parsed;
        }
      }
    } catch (_) {}

    const firstDraft = createBlankDraft('t2');
    const initObj = {
      activeMode: 'ielts',
      ieltsSubView: 'notebook',
      activeDraftId: firstDraft.id,
      drafts: [firstDraft],
      cards: JSON.parse(JSON.stringify(Prompts.DEMO_DATA.starter_cards)),
      bmetHistory: [],
      corpusProgress: {},
      customCorpus: [],
      errorLog: []
    };
    ensureNotebookData(initObj);
    return initObj;
  }

  function saveStore(skipCloud) {
    try {
      if (!skipCloud) store._updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      const el = document.getElementById('autosaveStatus');
      if (el) el.textContent = '已自动保存 · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      const nbEl = document.getElementById('nbAutosaveHint');
      if (nbEl) nbEl.textContent = '✓ 已自动保存 · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      if (!skipCloud && typeof scheduleCloudPush === 'function') scheduleCloudPush();
    } catch (_) {
      showToast('⚠️ 本地存储空间接近上限，建议移除过大的图表原图或导出备份。');
    }
  }

  function defaultSyncConfig() {
    return {
      enabled: false,
      githubToken: '',
      gistId: '',
      pagesUrl: '',
      syncAiKey: true,
      lastSyncTs: 0
    };
  }

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_KEY);
      if (raw) return Object.assign(defaultSyncConfig(), JSON.parse(raw));
    } catch (_) {}
    return defaultSyncConfig();
  }

  function saveSyncConfig() {
    try {
      localStorage.setItem(SYNC_KEY, JSON.stringify(syncCfg));
    } catch (_) {}
  }

  let aiCfg = loadConfig();
  let atmos = loadAtmos();
  let store = loadStore();
  let syncCfg = loadSyncConfig();
  let cloudState = {
    pushTimer: null,
    inFlight: false,
    pendingPushAfterFlight: false,
    lastPullCheckTs: 0
  };

  let ui = {
    rightView: 'ideas',
    bmetSubMode: 'lexicon',
    lastCursorPos: null,
    timerSeconds: 0,
    timerInterval: null,
    vaultSourceFilter: 'all',
    vaultStatusFilter: 'all',
    vaultSearch: '',
    maskTerm: false,
    maskMeaning: false,
    pendingNoKeyCallback: null,
    currentBmetResult: null,
    whisperIdx: 0,
    reachedCelebratedForDraft: {},
    lastWordMilestone: 0,
    lastFrostKeyTs: 0,
    // Corpus Studio & Today Menu state
    corpusRegFilter: 'all',
    corpusStatusFilter: 'all',
    corpusSearch: '',
    corpusMaskTerm: false,
    activeCorpusId: '',
    hideCorpusExample: false,
    showHints: false,
    showHistory: false,
    latestCorpusGradeById: {},
    writingMenuPeekId: '',
    nbMenuPeekId: '',
    menuHitNotifiedKey: {},
    // Error & Review Log state
    errLogDateFilter: 'all',
    errLogKindFilter: 'all',
    errLogSearch: '',
    // Notebook Highlighter state ('green' | 'yellow' | 'pink' | 'clear' | '')
    activeHighlighterPen: ''
  };

  /* ================= 2. Utilities ================= */
  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const stack = $('toastStack');
    if (!stack) return;
    const div = document.createElement('div');
    div.className = 'toast-item';
    div.textContent = msg;
    stack.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 2800);
  }

  function getActiveDraft() {
    let found = store.drafts.find(d => d.id === store.activeDraftId);
    if (!found) {
      found = store.drafts[0] || createBlankDraft('t2');
      if (!store.drafts.length) store.drafts.push(found);
      store.activeDraftId = found.id;
    }
    return found;
  }

  function countEnglishWords(text) {
    if (!text || !text.trim()) return 0;
    const matches = text.trim().match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
    return matches ? matches.length : 0;
  }

  function countEnglishSentences(text) {
    if (!text || !text.trim()) return 0;
    const cleaned = text
      .trim()
      .replace(/\d+\.\d+/g, '0')
      .replace(/\b(?:e\.g|i\.e|U\.K|U\.S|vs|etc)\./gi, 'abbr');
    const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let count = 0;
    lines.forEach(line => {
      const parts = line.split(/[.!?]+/).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s));
      count += Math.max(parts.length, /[A-Za-z]/.test(line) ? 1 : 0);
    });
    return count;
  }

  function countParagraphs(text) {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\n\s*\n/).filter(Boolean).length;
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.add('hidden');
  }

  /* ================= 3. Weather, Distinct Holiday Stages & Frost Physics ================= */
  let fx = {
    activeScene: 'snow-gentle',
    activeHoliday: 'none',
    snowFlakes: [],
    rainStreaks: [],
    windowDrops: [],
    sunMotes: [],
    stars: [],
    shootingStar: null,
    // Holiday-specific continuous particle pools
    xmasBells: [],
    sleighArc: null,
    nyRockets: [],
    nyWillows: [],
    nyTimer: 0,
    cnyEmbers: [],
    // Interactive & Frost Rime micro-crystals
    sparks: [],
    frostCrystals: [],
    rafId: null,
    windX: 0,
    targetWindX: 0,
    mouseX: -999,
    mouseY: -999,
    snowRgb: '242, 238, 230',
    rainRgb: '175, 205, 235',
    sunRgb: '246, 200, 126'
  };

  function detectCalendarHoliday() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if (m === 12 && d >= 23 && d <= 26) return 'xmas';
    if ((m === 12 && d === 31) || (m === 1 && d <= 2)) return 'newyear';
    if (m === 2 && d >= 4 && d <= 10) return 'cny';
    return 'none';
  }

  function resolveEffectiveHoliday() {
    return atmos.holidayMode === 'auto' ? detectCalendarHoliday() : atmos.holidayMode;
  }

  function wmoToIconAndScene(code, isDay) {
    const day = Number(isDay) !== 0;
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return { icon: '❄️', scene: 'snow-gentle', desc: '降雪' };
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
      return { icon: '🌧️', scene: 'rain', desc: '降雨' };
    }
    if (code === 45 || code === 48) {
      return { icon: '🌫️', scene: 'rain', desc: '薄雾' };
    }
    if (code === 2 || code === 3) {
      return {
        icon: day ? (code === 2 ? '⛅' : '☁️') : '☁️',
        scene: day ? 'sunny' : 'starry',
        desc: code === 2 ? '多云' : '阴'
      };
    }
    return {
      icon: day ? '☀️' : '🌙',
      scene: day ? 'sunny' : 'starry',
      desc: day ? '晴朗' : '晴夜'
    };
  }

  function fallbackPzhIconByChinaClock() {
    const utcHours = new Date().getUTCHours();
    const cstHour = (utcHours + 8) % 24;
    return (cstHour >= 7 && cstHour < 19) ? '☀️' : '🌙';
  }

  async function fetchSingleWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,is_day,weather_code&timezone=auto`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('天气获取失败');
    const data = await resp.json();
    const c = data.current || {};
    return {
      temp: Math.round(Number(c.temperature_2m || 0)),
      isDay: Number(c.is_day ?? 1),
      code: Number(c.weather_code ?? 0)
    };
  }

  async function refreshAllWeather(force) {
    const now = Date.now();
    if (!force && atmos.lastWeatherFetchTs && (now - atmos.lastWeatherFetchTs < 30 * 60 * 1000) && atmos.cachedLocalWeather) {
      renderWeatherBadgesAndSyncScene();
      return;
    }

    try {
      const [localRes, pzhRes] = await Promise.allSettled([
        fetchSingleWeather(atmos.lat, atmos.lon),
        fetchSingleWeather(PANZHIHUA_COORDS.lat, PANZHIHUA_COORDS.lon)
      ]);

      if (localRes.status === 'fulfilled') atmos.cachedLocalWeather = localRes.value;
      if (pzhRes.status === 'fulfilled') atmos.cachedPzhWeather = pzhRes.value;
      atmos.lastWeatherFetchTs = now;
      saveAtmos();
    } catch (_) {}
    renderWeatherBadgesAndSyncScene();
  }

  function applyFrostSetting() {
    const on = atmos.frostOn !== false;
    document.documentElement.setAttribute('data-frost', on ? 'on' : 'off');
    const btn = $('btnToggleFrost');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.textContent = on ? '🧊 霜冻开启中' : '◌ 霜冻已关闭';
    }
    const accumOn = atmos.snowAccumOn !== false;
    const accumBtn = $('btnToggleSnowAccum');
    if (accumBtn) {
      accumBtn.classList.toggle('active', accumOn);
      accumBtn.textContent = accumOn ? '⛄ 积雪开启中' : '◌ 积雪已关闭';
    }
  }

  function getBeijingTimeHHMM() {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date());
    } catch (_) {
      const now = new Date();
      const cstHour = String((now.getUTCHours() + 8) % 24).padStart(2, '0');
      const cstMin = String(now.getUTCMinutes()).padStart(2, '0');
      return `${cstHour}:${cstMin}`;
    }
  }

  function updatePzhClockAndBadge() {
    const pzhGlyph = $('pzhWeatherGlyph');
    const pzhLbl = $('pzhWeatherLabel');
    const pzhBtn = $('pzhSilentBadge');
    const bjTime = getBeijingTimeHHMM();
    if (pzhGlyph && pzhBtn) {
      pzhBtn.removeAttribute('title');
      if (atmos.cachedPzhWeather) {
        const mapped = wmoToIconAndScene(atmos.cachedPzhWeather.code, atmos.cachedPzhWeather.isDay);
        pzhGlyph.textContent = mapped.icon;
        if (pzhLbl) pzhLbl.textContent = `${bjTime} · ${atmos.cachedPzhWeather.temp}°`;
      } else {
        pzhGlyph.textContent = fallbackPzhIconByChinaClock();
        if (pzhLbl) pzhLbl.textContent = bjTime;
      }
    }
  }

  function renderWeatherBadgesAndSyncScene() {
    // 1. 远方实时北京时间 + 气温胶囊（无任何城市字样）
    updatePzhClockAndBadge();

    // 2. 主城市天气胶囊与窗景决策
    let effectiveScene = atmos.sceneMode;
    const iconEl = $('localWeatherIcon');
    const lblEl = $('localWeatherLabel');
    const statusEl = $('weatherSyncStatus');

    const sceneIcons = {
      'rain': '🌧️',
      'snow-gentle': '❄️',
      'snow-cozy': '🌨️',
      'sunny': '☀️',
      'starry': '🌙',
      'off': '◌'
    };

    if (atmos.cachedLocalWeather) {
      const mapped = wmoToIconAndScene(atmos.cachedLocalWeather.code, atmos.cachedLocalWeather.isDay);
      if (atmos.sceneMode === 'auto') effectiveScene = mapped.scene;
      if (iconEl) iconEl.textContent = atmos.sceneMode === 'auto' ? mapped.icon : (sceneIcons[effectiveScene] || mapped.icon);
      if (lblEl) lblEl.textContent = `${atmos.cityName} · ${atmos.cachedLocalWeather.temp}°`;
      if (statusEl) statusEl.textContent = `实时气象：${atmos.cityName} 当前 ${mapped.desc} ${atmos.cachedLocalWeather.temp}°C`;
    } else {
      if (atmos.sceneMode === 'auto') effectiveScene = 'snow-gentle';
      if (iconEl) iconEl.textContent = sceneIcons[effectiveScene] || '❄️';
      if (lblEl) lblEl.textContent = atmos.cityName;
      if (statusEl) statusEl.textContent = `离线缓存模式（当前同步地设为 ${atmos.cityName}）`;
    }

    // 3. 三大节日独立舞台挂件与徽标切换（肉眼立辨！）
    const prevHol = fx.activeHoliday;
    const hol = resolveEffectiveHoliday();
    fx.activeHoliday = hol;

    const doodle = $('kineticDoodle');
    if (doodle) doodle.setAttribute('data-holiday', hol);

    if ($('stageXmasLights')) $('stageXmasLights').classList.toggle('hidden', hol !== 'xmas');
    if ($('stageNewYearShimmer')) $('stageNewYearShimmer').classList.toggle('hidden', hol !== 'newyear');
    if ($('stageCnyLanterns')) $('stageCnyLanterns').classList.toggle('hidden', hol !== 'cny');

    const miniTag = $('holidayMiniTag');
    if (miniTag) {
      const tagMap = {
        xmas: '🎄 XMAS EVE',
        newyear: '🎆 NEW YEAR',
        cny: '🏮 SPRING FEST'
      };
      if (tagMap[hol]) {
        miniTag.textContent = tagMap[hol];
        miniTag.classList.remove('hidden');
      } else {
        miniTag.classList.add('hidden');
      }
    }

    // 4. 窗景层与粒子池同步
    fx.activeScene = effectiveScene;
    if ($('windowMistOverlay')) $('windowMistOverlay').classList.toggle('hidden', effectiveScene !== 'rain');
    if ($('sunbeamOverlay')) $('sunbeamOverlay').classList.toggle('hidden', effectiveScene !== 'sunny');

    if (fx.syncParticles) fx.syncParticles(prevHol !== hol);
    syncWeatherModalPills();
  }

  function syncWeatherModalPills() {
    document.querySelectorAll('.city-preset-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cityPreset === atmos.cityId);
    });
    document.querySelectorAll('#sceneSelectorGrid .scene-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.scene === atmos.sceneMode);
    });
    document.querySelectorAll('#holidaySelectorGrid .scene-pill').forEach(b => {
      b.classList.toggle('active', b.dataset.hol === atmos.holidayMode);
    });
    applyFrostSetting();
  }

  function applyTheme(themeId) {
    const valid = THEMES.find(t => t.id === themeId) || THEMES[0];
    atmos.theme = valid.id;
    document.documentElement.setAttribute('data-theme', valid.id);
    if ($('themeIcon')) $('themeIcon').textContent = valid.icon;
    if ($('themeLabel')) $('themeLabel').textContent = valid.label;

    setTimeout(() => {
      const cs = getComputedStyle(document.documentElement);
      fx.snowRgb = cs.getPropertyValue('--snow-rgb').trim() || '242, 238, 230';
      fx.rainRgb = cs.getPropertyValue('--rain-rgb').trim() || '175, 205, 235';
      fx.sunRgb  = cs.getPropertyValue('--sun-rgb').trim()  || '246, 200, 126';
    }, 40);
    saveAtmos();
  }

  function setDoodleState(stateName, customWhisper) {
    const doodle = $('kineticDoodle');
    if (doodle) doodle.setAttribute('data-state', stateName);
    if (customWhisper) {
      const wEl = $('doodleWhisper');
      if (wEl) {
        wEl.style.opacity = '0';
        setTimeout(() => {
          wEl.textContent = customWhisper;
          wEl.style.opacity = '1';
        }, 140);
      }
    }
  }

  function pulseDoodleBump() {
    const doodle = $('kineticDoodle');
    if (!doodle) return;
    doodle.classList.add('typing-bump');
    setTimeout(() => doodle.classList.remove('typing-bump'), 240);
  }

  /* ---- Multi-Weather, Distinct Holiday Fireworks/Lanterns & Input Frost Engine ---- */
  function initAtmosCanvasEngine() {
    const canvas = $('atmosCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    window.addEventListener('mousemove', e => {
      fx.mouseX = e.clientX;
      fx.mouseY = e.clientY;
      const norm = (e.clientX / Math.max(window.innerWidth, 1)) - 0.5;
      fx.targetWindX = norm * 0.45;
      if (fx.brushSnowAtPoint) fx.brushSnowAtPoint(e.clientX, e.clientY);
    });

    window.addEventListener('touchmove', e => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      fx.mouseX = t.clientX;
      fx.mouseY = t.clientY;
      if (fx.brushSnowAtPoint) fx.brushSnowAtPoint(t.clientX, t.clientY);
    }, { passive: true });

    /* ---- ⛄ 飘雪落檐 & 窗台积雪物理层 (Snow Accumulation Engine) ---- */
    const BANK_BINS = 116;
    const LEDGE_BINS = 32;
    fx.snowBank = new Float32Array(BANK_BINS);
    fx.snowLedges = [];
    fx.lastLedgeScanTs = 0;
    fx.hasAnySnowAccum = false;

    function seedInitialSnowDusting() {
      if (atmos.snowAccumOn === false) return;
      const isSnowScene = fx.activeScene === 'snow-gentle' || fx.activeScene === 'snow-cozy';
      if (!isSnowScene) return;
      const baseH = fx.activeScene === 'snow-cozy' ? 4.2 : 2.5;
      for (let i = 0; i < BANK_BINS; i++) {
        if (fx.snowBank[i] < 1.2) {
          fx.snowBank[i] = baseH + Math.sin(i * 0.28) * 1.4 + Math.cos(i * 0.11) * 1.1;
        }
      }
      fx.hasAnySnowAccum = true;
    }

    function refreshSnowLedges(force) {
      const now = Date.now();
      if (!force && now - fx.lastLedgeScanTs < 700) return;
      fx.lastLedgeScanTs = now;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const nodes = document.querySelectorAll('.workspace-view.active .subbar, .workspace-view.active .card-block');
      const activeLedges = [];
      nodes.forEach(el => {
        if (el.offsetParent === null) return;
        const r = el.getBoundingClientRect();
        if (r.width < 110 || r.height < 36) return;
        if (r.top < 46 || r.top > vh - 40) return;
        if (r.right < 0 || r.left > vw) return;
        if (!el._snowLedgeBins) {
          el._snowLedgeBins = new Float32Array(LEDGE_BINS);
          // 初次进入雪天时给卡片檐顶铺一层极薄的绒雪底子，随后随落雪慢慢长厚
          if (atmos.snowAccumOn !== false && (fx.activeScene === 'snow-gentle' || fx.activeScene === 'snow-cozy')) {
            for (let k = 0; k < LEDGE_BINS; k++) {
              const edgeTaper = Math.sin((k / (LEDGE_BINS - 1)) * Math.PI);
              el._snowLedgeBins[k] = (1.1 + Math.sin(k * 0.65) * 0.45) * edgeTaper;
            }
          }
        }
        activeLedges.push({
          el,
          left: r.left,
          right: r.right,
          width: r.width,
          top: r.top,
          bins: el._snowLedgeBins
        });
      });
      fx.snowLedges = activeLedges;
    }

    window.addEventListener('scroll', () => refreshSnowLedges(true), { passive: true });

    fx.brushSnowAtPoint = function (px, py) {
      if (!fx.hasAnySnowAccum) return;
      const w = Math.max(window.innerWidth, 1);
      const h = window.innerHeight;
      let brushed = 0;

      // 1) 拂过底部窗台积雪坡
      const bIdx = Math.floor((px / w) * BANK_BINS);
      if (bIdx >= 0 && bIdx < BANK_BINS) {
        const surfY = h - fx.snowBank[bIdx];
        if (Math.abs(py - surfY) < 26 && fx.snowBank[bIdx] > 1.2) {
          for (let d = -4; d <= 4; d++) {
            const k = bIdx + d;
            if (k >= 0 && k < BANK_BINS) {
              const falloff = 1 - Math.abs(d) / 5;
              const removed = fx.snowBank[k] * 0.48 * falloff;
              fx.snowBank[k] = Math.max(0, fx.snowBank[k] - removed);
              brushed += removed;
            }
          }
        }
      }

      // 2) 拂过卡片顶檐积雪
      for (let li = 0; li < fx.snowLedges.length; li++) {
        const lg = fx.snowLedges[li];
        if (px >= lg.left && px <= lg.right && Math.abs(py - lg.top) < 18) {
          const lIdx = Math.floor(((px - lg.left) / lg.width) * LEDGE_BINS);
          for (let d = -2; d <= 2; d++) {
            const k = lIdx + d;
            if (k >= 0 && k < LEDGE_BINS && lg.bins[k] > 0.6) {
              const falloff = 1 - Math.abs(d) / 3;
              brushed += lg.bins[k] * 0.55 * falloff;
              lg.bins[k] *= (1 - 0.55 * falloff);
            }
          }
        }
      }

      // 扬起细碎飞雪晶粒！
      if (brushed > 1.3 && fx.frostCrystals.length < 70) {
        const burstN = Math.min(3, Math.ceil(brushed * 0.5));
        for (let s = 0; s < burstN; s++) {
          fx.frostCrystals.push({
            x: px + (Math.random() - 0.5) * 14,
            y: py + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 2.1,
            vy: -(0.8 + Math.random() * 1.6),
            r: 1.8 + Math.random() * 1.7,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.08,
            life: 0.95
          });
        }
        ensureLoopRunning();
      }
    };

    function makeSnowFlake(randY) {
      const depth = Math.random();
      const r = depth < 0.55 ? (0.9 + Math.random() * 1.3) : (depth < 0.88 ? (1.8 + Math.random() * 1.6) : (3.0 + Math.random() * 1.8));
      return {
        x: Math.random() * window.innerWidth,
        y: randY ? Math.random() * window.innerHeight : -12 - Math.random() * 40,
        r,
        vy: 0.28 + depth * 0.68 + Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.32,
        phase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.014,
        swayAmp: 0.25 + depth * 0.55,
        alpha: 0.16 + depth * 0.42,
        isCrystal: depth > 0.84,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.015
      };
    }

    function makeRainStreak(randY) {
      const depth = Math.random();
      return {
        x: Math.random() * (window.innerWidth + 120) - 60,
        y: randY ? Math.random() * window.innerHeight : -30 - Math.random() * 80,
        len: 11 + depth * 18,
        vy: 6.5 + depth * 6.5,
        vx: 1.1 + depth * 0.8,
        alpha: 0.09 + depth * 0.20
      };
    }

    function makeWindowDrop(randY) {
      const onLeft = Math.random() < 0.5;
      const edgeBand = Math.min(130, window.innerWidth * 0.11);
      const x = onLeft ? (10 + Math.random() * edgeBand) : (window.innerWidth - 10 - Math.random() * edgeBand);
      return {
        x,
        y: randY ? Math.random() * window.innerHeight : 20 + Math.random() * 120,
        r: 2.2 + Math.random() * 2.4,
        vy: 0.12 + Math.random() * 0.35,
        pauseTicks: Math.floor(Math.random() * 90),
        wobblePhase: Math.random() * Math.PI * 2,
        alpha: 0.32 + Math.random() * 0.28,
        trail: []
      };
    }

    function makeSunMote() {
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1.0 + Math.random() * 2.2,
        vx: (Math.random() - 0.45) * 0.18,
        vy: -0.08 - Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        alphaBase: 0.12 + Math.random() * 0.26
      };
    }

    function makeStar() {
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * (window.innerHeight * 0.65),
        r: 0.7 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.012 + Math.random() * 0.025,
        alphaBase: 0.15 + Math.random() * 0.38
      };
    }

    // 🎄 圣诞金色微光铃铛星尘
    function makeXmasBellDust() {
      const colors = ['#FFD166', '#EF476F', '#7CC5B6', '#FFF8E7'];
      return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 2.4 + Math.random() * 2.2,
        vy: 0.22 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.35 + Math.random() * 0.4
      };
    }

    // 🏮 春节上升暖橘孔明灯与金箔微光
    function makeCnyEmber(randY) {
      const isLanternOrb = Math.random() < 0.45;
      return {
        x: Math.random() * window.innerWidth,
        y: randY ? Math.random() * window.innerHeight : window.innerHeight + 15 + Math.random() * 60,
        r: isLanternOrb ? (3.5 + Math.random() * 3.2) : (1.5 + Math.random() * 1.8),
        vy: -(0.35 + Math.random() * 0.55),
        phase: Math.random() * Math.PI * 2,
        isLanternOrb,
        alpha: 0.45 + Math.random() * 0.4
      };
    }

    // 🎆 跨年高空升空烟花弹
    function launchNewYearRocket(customX) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = customX || (w * 0.12 + Math.random() * (w * 0.76));
      const targetY = 75 + Math.random() * Math.min(220, h * 0.28);
      const palettes = [
        ['#FDE68A', '#F59E0B', '#FFFBEB'],
        ['#FDA4AF', '#FDE68A', '#FECDD3'],
        ['#93C5FD', '#FDE68A', '#E0F2FE']
      ];
      fx.nyRockets.push({
        x,
        y: h * 0.55 + Math.random() * 80,
        targetY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(5.2 + Math.random() * 2.2),
        colors: palettes[Math.floor(Math.random() * palettes.length)],
        trail: []
      });
    }

    function explodeWillowRocket(rk) {
      const count = 32;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.0 + Math.random() * 2.8;
        fx.nyWillows.push({
          x: rk.x,
          y: rk.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: rk.colors[i % rk.colors.length],
          life: 1.0,
          decay: 0.0085 + Math.random() * 0.006,
          history: []
        });
      }
    }

    function drawCrystal(x, y, r, rot, rgb, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    }

    function drawFourPointStar(x, y, r, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
      ctx.restore();
    }

    // 🧊 输入框聚焦或打字时，从冰霜边缘震落细微六角冰晶！
    fx.spawnInputFrostRime = function (inputEl, count) {
      if (atmos.frostOn === false || !inputEl) return;
      const rect = inputEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const n = count || 3;
      for (let i = 0; i < n; i++) {
        // 沿输入框上边缘或左右冰花角落随机生成
        const onTop = Math.random() < 0.72;
        const px = onTop
          ? (rect.left + 8 + Math.random() * (rect.width - 16))
          : (Math.random() < 0.5 ? rect.left + 3 : rect.right - 3);
        const py = onTop ? (rect.top + 2) : (rect.top + 8 + Math.random() * Math.min(80, rect.height));

        fx.frostCrystals.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -0.35 + Math.random() * 0.85,
          r: 2.2 + Math.random() * 2.0,
          rot: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.06,
          life: 1.0
        });
      }
      ensureLoopRunning();
    };

    fx.syncParticles = function (holidayChanged) {
      const s = fx.activeScene;
      const h = fx.activeHoliday;

      fx.snowFlakes = [];
      fx.rainStreaks = [];
      fx.windowDrops = [];
      fx.sunMotes = [];
      fx.stars = [];
      fx.shootingStar = null;

      if (s === 'snow-gentle' || s === 'snow-cozy') {
        const count = s === 'snow-cozy' ? 102 : 48;
        for (let i = 0; i < count; i++) fx.snowFlakes.push(makeSnowFlake(true));
        seedInitialSnowDusting();
        refreshSnowLedges(true);
      } else if (s === 'rain') {
        for (let i = 0; i < 68; i++) fx.rainStreaks.push(makeRainStreak(true));
        for (let i = 0; i < 9; i++) fx.windowDrops.push(makeWindowDrop(true));
      } else if (s === 'sunny') {
        for (let i = 0; i < 30; i++) fx.sunMotes.push(makeSunMote());
      } else if (s === 'starry') {
        for (let i = 0; i < 38; i++) fx.stars.push(makeStar());
      }

      // Holiday continuous pools
      fx.xmasBells = [];
      fx.cnyEmbers = [];
      if (holidayChanged) {
        fx.nyRockets = [];
        fx.nyWillows = [];
        fx.sleighArc = null;
      }

      if (h === 'xmas') {
        for (let i = 0; i < 24; i++) fx.xmasBells.push(makeXmasBellDust());
        // 切换瞬间划过一道圣诞金星雪橇弧线
        fx.sleighArc = { x: -40, y: 115, vx: 6.2, vy: -0.45, life: 1.0, trail: [] };
      } else if (h === 'newyear') {
        if (holidayChanged) {
          launchNewYearRocket(window.innerWidth * 0.30);
          setTimeout(() => launchNewYearRocket(window.innerWidth * 0.68), 320);
        }
      } else if (h === 'cny') {
        for (let i = 0; i < 28; i++) fx.cnyEmbers.push(makeCnyEmber(true));
      }

      ensureLoopRunning();
    };

    fx.spawnCelebrationBurst = function (originX, originY) {
      const hol = fx.activeHoliday;
      if (hol === 'newyear') {
        launchNewYearRocket(window.innerWidth * 0.35 + Math.random() * window.innerWidth * 0.35);
      }
      const palette = hol === 'xmas'
        ? ['#FFD166', '#EF476F', '#2EC4B6', '#FFFDF7']
        : (hol === 'newyear'
          ? ['#FDE68A', '#FDA4AF', '#FFFBEB', '#93C5FD']
          : (hol === 'cny'
            ? ['#EF473A', '#FFD166', '#FF9F1C']
            : ['#7CC5B6', '#DBA165', '#7EA5DE', '#F4EFE6']));

      const total = 14;
      for (let i = 0; i < total; i++) {
        const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.3;
        const speed = 1.2 + Math.random() * 2.2;
        fx.sparks.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          r: 3.2 + Math.random() * 2.6,
          color: palette[i % palette.length],
          isIce: hol === 'none' || hol === 'xmas',
          rot: Math.random() * Math.PI,
          life: 1.0
        });
      }
      ensureLoopRunning();
    };

    function hasActiveWork() {
      return (
        fx.activeScene !== 'off' ||
        fx.activeHoliday !== 'none' ||
        fx.hasAnySnowAccum ||
        fx.sparks.length > 0 ||
        fx.frostCrystals.length > 0 ||
        fx.nyRockets.length > 0 ||
        fx.nyWillows.length > 0
      );
    }

    function ensureLoopRunning() {
      if (!fx.rafId && hasActiveWork()) {
        fx.rafId = requestAnimationFrame(tick);
      }
    }

    function tick() {
      if (document.hidden) {
        fx.rafId = requestAnimationFrame(tick);
        return;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (!hasActiveWork()) {
        fx.rafId = null;
        return;
      }

      fx.windX += (fx.targetWindX - fx.windX) * 0.03;

      // 1. SNOW & ORGANIC ACCUMULATION ON CARD LEDGES + WINDOWSILL
      const isSnowingNow = fx.activeScene === 'snow-gentle' || fx.activeScene === 'snow-cozy';
      const accumEnabled = isSnowingNow && atmos.snowAccumOn !== false;
      const maxBankH = fx.activeScene === 'snow-cozy' ? 22 : 13;
      const maxLedgeH = fx.activeScene === 'snow-cozy' ? 8.8 : 5.5;

      if (accumEnabled || fx.hasAnySnowAccum) {
        refreshSnowLedges(false);
      }

      for (let i = 0; i < fx.snowFlakes.length; i++) {
        const f = fx.snowFlakes[i];
        const prevY = f.y;
        f.phase += f.swaySpeed;
        f.rot += f.rotSpeed;
        f.x += f.vx + Math.sin(f.phase) * f.swayAmp + fx.windX;
        f.y += f.vy;

        if (f.x > w + 14) f.x = -10;
        if (f.x < -14) f.x = w + 10;

        let settled = false;
        if (accumEnabled && f.x >= 0 && f.x <= w) {
          // A) 落到可见卡片的顶檐（约 36% 雪花停驻在卡片沿上，其余继续飘落到下方）
          for (let li = 0; li < fx.snowLedges.length; li++) {
            const lg = fx.snowLedges[li];
            if (f.x > lg.left + 12 && f.x < lg.right - 12) {
              const lIdx = Math.min(LEDGE_BINS - 1, Math.max(0, Math.floor(((f.x - lg.left) / lg.width) * LEDGE_BINS)));
              const curCap = lg.bins[lIdx];
              const hitY = lg.top - curCap * 0.55;
              if (prevY <= hitY && f.y >= hitY && Math.random() < 0.36) {
                const edgeTaper = Math.sin(((lIdx + 0.5) / LEDGE_BINS) * Math.PI);
                const add = (0.16 + f.r * 0.085) * edgeTaper;
                lg.bins[lIdx] = Math.min(maxLedgeH * edgeTaper, curCap + add);
                if (lIdx > 0) lg.bins[lIdx - 1] = Math.min(maxLedgeH, lg.bins[lIdx - 1] + add * 0.45);
                if (lIdx < LEDGE_BINS - 1) lg.bins[lIdx + 1] = Math.min(maxLedgeH, lg.bins[lIdx + 1] + add * 0.45);
                fx.hasAnySnowAccum = true;
                settled = true;
                break;
              }
            }
          }

          // B) 落到屏幕最底沿窗台积雪坡
          if (!settled) {
            const bIdx = Math.min(BANK_BINS - 1, Math.max(0, Math.floor((f.x / Math.max(w, 1)) * BANK_BINS)));
            const surfY = h - Math.max(1, fx.snowBank[bIdx] * 0.72);
            if (f.y >= surfY) {
              const add = 0.22 + f.r * 0.12;
              fx.snowBank[bIdx] = Math.min(maxBankH, fx.snowBank[bIdx] + add);
              if (bIdx > 0) fx.snowBank[bIdx - 1] = Math.min(maxBankH, fx.snowBank[bIdx - 1] + add * 0.55);
              if (bIdx < BANK_BINS - 1) fx.snowBank[bIdx + 1] = Math.min(maxBankH, fx.snowBank[bIdx + 1] + add * 0.55);
              fx.hasAnySnowAccum = true;
              settled = true;
            }
          }
        }

        if (settled || f.y > h + 14) {
          f.y = -10 - Math.random() * 22;
          f.x = Math.random() * w;
          continue;
        }

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.r, f.rot, fx.snowRgb, f.alpha);
        } else {
          ctx.beginPath();
          ctx.fillStyle = `rgba(${fx.snowRgb}, ${f.alpha})`;
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 1B. 渲染与柔化（或晴雨天自然消融）卡片顶檐积雪 + 屏幕底沿窗台雪坡
      if (fx.hasAnySnowAccum) {
        let maxRemain = 0;

        // 柔化 & 渲染每一张可见卡片顶檐的蓬松积雪带
        for (let li = 0; li < fx.snowLedges.length; li++) {
          const lg = fx.snowLedges[li];
          const bins = lg.bins;
          let ledgePeak = 0;
          for (let k = 0; k < LEDGE_BINS; k++) {
            if (!accumEnabled) {
              bins[k] *= 0.955;
              if (bins[k] < 0.08) bins[k] = 0;
            } else if (k > 0 && k < LEDGE_BINS - 1) {
              bins[k] = bins[k] * 0.90 + (bins[k - 1] + bins[k + 1]) * 0.05;
            }
            if (bins[k] > ledgePeak) ledgePeak = bins[k];
          }
          if (ledgePeak > maxRemain) maxRemain = ledgePeak;
          if (ledgePeak < 0.25) continue;

          const padX = 11;
          const spanW = Math.max(10, lg.width - padX * 2);
          const baseY = lg.top + 1.2;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(lg.left + padX, baseY);
          for (let k = 0; k < LEDGE_BINS; k++) {
            const px = lg.left + padX + (k / (LEDGE_BINS - 1)) * spanW;
            const py = baseY - bins[k];
            if (k === 0) {
              ctx.lineTo(px, py);
            } else {
              const prevPx = lg.left + padX + ((k - 1) / (LEDGE_BINS - 1)) * spanW;
              const prevPy = baseY - bins[k - 1];
              ctx.quadraticCurveTo(prevPx, prevPy, (prevPx + px) * 0.5, (prevPy + py) * 0.5);
            }
          }
          ctx.lineTo(lg.right - padX, baseY);
          ctx.closePath();

          const lGrad = ctx.createLinearGradient(0, baseY - ledgePeak - 2, 0, baseY + 2);
          lGrad.addColorStop(0, `rgba(252, 254, 255, 0.86)`);
          lGrad.addColorStop(0.65, `rgba(${fx.snowRgb}, 0.62)`);
          lGrad.addColorStop(1, `rgba(${fx.snowRgb}, 0.16)`);
          ctx.fillStyle = lGrad;
          ctx.fill();
          ctx.restore();
        }

        // 柔化 & 渲染底部窗台起伏积雪坡
        let bankPeak = 0;
        for (let k = 0; k < BANK_BINS; k++) {
          if (!accumEnabled) {
            fx.snowBank[k] *= 0.962;
            if (fx.snowBank[k] < 0.1) fx.snowBank[k] = 0;
          } else if (k > 0 && k < BANK_BINS - 1) {
            fx.snowBank[k] = fx.snowBank[k] * 0.92 + (fx.snowBank[k - 1] + fx.snowBank[k + 1]) * 0.04;
          }
          if (fx.snowBank[k] > bankPeak) bankPeak = fx.snowBank[k];
        }
        if (bankPeak > maxRemain) maxRemain = bankPeak;

        if (bankPeak > 0.3) {
          // 远景浅雪坡阴影层
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, h + 2);
          for (let k = 0; k < BANK_BINS; k++) {
            const px = (k / (BANK_BINS - 1)) * w;
            const mirrorIdx = BANK_BINS - 1 - k;
            const py = h - (fx.snowBank[mirrorIdx] * 0.72 + 2.2);
            if (k === 0) ctx.lineTo(px, py);
            else {
              const prevPx = ((k - 1) / (BANK_BINS - 1)) * w;
              const prevPy = h - (fx.snowBank[BANK_BINS - k] * 0.72 + 2.2);
              ctx.quadraticCurveTo(prevPx, prevPy, (prevPx + px) * 0.5, (prevPy + py) * 0.5);
            }
          }
          ctx.lineTo(w, h + 2);
          ctx.closePath();
          ctx.fillStyle = `rgba(${fx.snowRgb}, 0.22)`;
          ctx.fill();

          // 前景主蓬松雪坡层
          ctx.beginPath();
          ctx.moveTo(0, h + 2);
          for (let k = 0; k < BANK_BINS; k++) {
            const px = (k / (BANK_BINS - 1)) * w;
            const py = h - fx.snowBank[k];
            if (k === 0) {
              ctx.lineTo(px, py);
            } else {
              const prevPx = ((k - 1) / (BANK_BINS - 1)) * w;
              const prevPy = h - fx.snowBank[k - 1];
              ctx.quadraticCurveTo(prevPx, prevPy, (prevPx + px) * 0.5, (prevPy + py) * 0.5);
            }
          }
          ctx.lineTo(w, h + 2);
          ctx.closePath();

          const bGrad = ctx.createLinearGradient(0, h - bankPeak - 4, 0, h);
          bGrad.addColorStop(0, `rgba(252, 254, 255, 0.84)`);
          bGrad.addColorStop(0.55, `rgba(${fx.snowRgb}, 0.64)`);
          bGrad.addColorStop(1, `rgba(${fx.snowRgb}, 0.36)`);
          ctx.fillStyle = bGrad;
          ctx.fill();

          // 雪脊银白微光亮线
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.lineWidth = 1.15;
          ctx.stroke();
          ctx.restore();
        }

        if (!accumEnabled && maxRemain < 0.2) {
          fx.hasAnySnowAccum = false;
        }
      }

      // 2. RAIN & SLIDING WINDOW DROPLETS
      if (fx.rainStreaks.length > 0) {
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.1;
        for (let i = 0; i < fx.rainStreaks.length; i++) {
          const r = fx.rainStreaks[i];
          r.x += r.vx + fx.windX * 0.8;
          r.y += r.vy;
          if (r.y > h + 25) { r.y = -25; r.x = Math.random() * (w + 100) - 50; }
          ctx.strokeStyle = `rgba(${fx.rainRgb}, ${r.alpha})`;
          ctx.beginPath();
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.vx * 1.8, r.y - r.len);
          ctx.stroke();
        }

        for (let i = 0; i < fx.windowDrops.length; i++) {
          const d = fx.windowDrops[i];
          const dx = d.x - fx.mouseX;
          const dy = d.y - fx.mouseY;
          if (dx * dx + dy * dy < 1600) d.y = h + 20;

          if (d.pauseTicks > 0) {
            d.pauseTicks--;
          } else {
            d.wobblePhase += 0.05;
            d.x += Math.sin(d.wobblePhase) * 0.18;
            d.y += d.vy;
            if (Math.random() < 0.012) d.pauseTicks = 25 + Math.floor(Math.random() * 50);
            if (Math.random() < 0.08) {
              d.trail.push({ x: d.x, y: d.y - d.r, a: d.alpha * 0.45 });
              if (d.trail.length > 10) d.trail.shift();
            }
          }
          if (d.y > h + 15) Object.assign(d, makeWindowDrop(false));

          for (let t = 0; t < d.trail.length; t++) {
            const pt = d.trail[t];
            pt.a *= 0.988;
            if (pt.a > 0.02) {
              ctx.beginPath();
              ctx.fillStyle = `rgba(${fx.rainRgb}, ${pt.a})`;
              ctx.arc(pt.x, pt.y, d.r * 0.36, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          ctx.beginPath();
          ctx.fillStyle = `rgba(${fx.rainRgb}, ${d.alpha})`;
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha * 0.9})`;
          ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. SUNNY MOTES
      for (let i = 0; i < fx.sunMotes.length; i++) {
        const m = fx.sunMotes[i];
        m.phase += 0.015;
        m.x += m.vx + Math.sin(m.phase) * 0.12;
        m.y += m.vy;
        if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        if (m.x > w + 10) m.x = -10;
        if (m.x < -10) m.x = w + 10;
        const a = m.alphaBase * (0.65 + 0.35 * Math.sin(m.phase * 1.5));
        ctx.beginPath();
        ctx.fillStyle = `rgba(${fx.sunRgb}, ${a})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. STARRY NIGHT
      if (fx.stars.length > 0) {
        for (let i = 0; i < fx.stars.length; i++) {
          const st = fx.stars[i];
          st.phase += st.speed;
          const a = st.alphaBase * (0.45 + 0.55 * Math.sin(st.phase));
          ctx.beginPath();
          ctx.fillStyle = `rgba(${fx.snowRgb}, ${a})`;
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!fx.shootingStar && Math.random() < 0.0016) {
          fx.shootingStar = { x: w * (0.25 + Math.random() * 0.65), y: 20 + Math.random() * 140, vx: -5.8, vy: 2.6, life: 1.0 };
        }
        if (fx.shootingStar) {
          const ss = fx.shootingStar;
          ss.x += ss.vx; ss.y += ss.vy; ss.life -= 0.025;
          const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 9, ss.y - ss.vy * 9);
          grad.addColorStop(0, `rgba(${fx.snowRgb}, ${ss.life * 0.75})`);
          grad.addColorStop(1, `rgba(${fx.snowRgb}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ss.x, ss.y);
          ctx.lineTo(ss.x - ss.vx * 9, ss.y - ss.vy * 9);
          ctx.stroke();
          if (ss.life <= 0) fx.shootingStar = null;
        }
      }

      // 5. HOLIDAY STAGE A: 🎄 CHRISTMAS GOLDEN BELL DUST & SLEIGH STAR-ARC
      if (fx.activeHoliday === 'xmas') {
        for (let i = 0; i < fx.xmasBells.length; i++) {
          const b = fx.xmasBells[i];
          b.phase += 0.03;
          b.x += Math.sin(b.phase) * 0.35 + fx.windX;
          b.y += b.vy;
          if (b.y > h + 12) { b.y = -10; b.x = Math.random() * w; }
          const tw = b.alpha * (0.5 + 0.5 * Math.sin(b.phase * 2));
          drawFourPointStar(b.x, b.y, b.r * 1.4, b.color, tw);
        }

        if (!fx.sleighArc && Math.random() < 0.0025) {
          fx.sleighArc = { x: -30, y: 80 + Math.random() * 110, vx: 5.8, vy: -0.35, life: 1.0, trail: [] };
        }
        if (fx.sleighArc) {
          const sl = fx.sleighArc;
          sl.x += sl.vx;
          sl.y += sl.vy + Math.sin(sl.x * 0.015) * 0.45;
          sl.trail.push({ x: sl.x, y: sl.y, a: 0.85 });
          if (sl.trail.length > 26) sl.trail.shift();
          for (let t = 0; t < sl.trail.length; t++) {
            const pt = sl.trail[t];
            pt.a *= 0.94;
            drawFourPointStar(pt.x, pt.y, 3.2 * (t / sl.trail.length), '#FFD166', pt.a);
          }
          drawFourPointStar(sl.x, sl.y, 6.2, '#FFFBEB', 0.95);
          if (sl.x > w + 60) fx.sleighArc = null;
        }
      }

      // 6. HOLIDAY STAGE B: 🎆 NEW YEAR CONTINUOUS WEEPING-WILLOW SKY FIREWORKS
      if (fx.activeHoliday === 'newyear') {
        fx.nyTimer++;
        if (fx.nyTimer > 135) {
          fx.nyTimer = 0;
          launchNewYearRocket();
        }
      }
      for (let r = fx.nyRockets.length - 1; r >= 0; r--) {
        const rk = fx.nyRockets[r];
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 10) rk.trail.shift();
        rk.x += rk.vx;
        rk.y += rk.vy;
        rk.vy *= 0.985;

        for (let t = 0; t < rk.trail.length; t++) {
          const pt = rk.trail[t];
          ctx.beginPath();
          ctx.fillStyle = `rgba(253, 230, 138, ${(t / rk.trail.length) * 0.65})`;
          ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }

        if (rk.y <= rk.targetY || rk.vy > -1.2) {
          explodeWillowRocket(rk);
          fx.nyRockets.splice(r, 1);
        }
      }
      for (let wIdx = fx.nyWillows.length - 1; wIdx >= 0; wIdx--) {
        const sp = fx.nyWillows[wIdx];
        sp.history.push({ x: sp.x, y: sp.y });
        if (sp.history.length > 8) sp.history.shift();
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.975;
        sp.vy = sp.vy * 0.975 + 0.038; // 柳叶烟花优雅下垂重力
        sp.life -= sp.decay;

        if (sp.life <= 0) {
          fx.nyWillows.splice(wIdx, 1);
          continue;
        }

        if (sp.history.length > 1) {
          ctx.save();
          ctx.strokeStyle = sp.color;
          ctx.globalAlpha = sp.life * 0.55;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(sp.history[0].x, sp.history[0].y);
          for (let k = 1; k < sp.history.length; k++) {
            ctx.lineTo(sp.history[k].x, sp.history[k].y);
          }
          ctx.stroke();
          ctx.restore();
        }
        drawFourPointStar(sp.x, sp.y, 2.8, sp.color, sp.life * 0.92);
      }

      // 7. HOLIDAY STAGE C: 🏮 CNY FLOATING SKY-LANTERN WARM EMBERS
      if (fx.activeHoliday === 'cny') {
        for (let i = 0; i < fx.cnyEmbers.length; i++) {
          const em = fx.cnyEmbers[i];
          em.phase += 0.025;
          em.x += Math.sin(em.phase) * 0.35 + fx.windX * 0.5;
          em.y += em.vy;
          if (em.y < -18) Object.assign(em, makeCnyEmber(false));

          if (em.isLanternOrb) {
            const grad = ctx.createRadialGradient(em.x, em.y, 0.5, em.x, em.y, em.r * 2.2);
            grad.addColorStop(0, `rgba(255, 220, 130, ${em.alpha})`);
            grad.addColorStop(0.5, `rgba(235, 82, 56, ${em.alpha * 0.65})`);
            grad.addColorStop(1, 'rgba(235, 82, 56, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(em.x, em.y, em.r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawFourPointStar(em.x, em.y, em.r * 1.4, '#FFD166', em.alpha * 0.75);
          }
        }
      }

      // 8. 🧊 INPUT FROST-RIME CRYSTALS (打字与聚焦时边缘震落的细微冰晶！)
      for (let fIdx = fx.frostCrystals.length - 1; fIdx >= 0; fIdx--) {
        const fc = fx.frostCrystals[fIdx];
        fc.x += fc.vx;
        fc.y += fc.vy;
        fc.vy += 0.022;
        fc.rot += fc.rotSpeed;
        fc.life -= 0.022;
        if (fc.life <= 0) {
          fx.frostCrystals.splice(fIdx, 1);
          continue;
        }
        drawCrystal(fc.x, fc.y, fc.r, fc.rot, '205, 240, 255', fc.life * 0.82);
      }

      // 9. CLICK CELEBRATION SPARKS
      for (let j = fx.sparks.length - 1; j >= 0; j--) {
        const sp = fx.sparks[j];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.032;
        sp.rot += 0.04;
        sp.life -= 0.015;
        if (sp.life <= 0) {
          fx.sparks.splice(j, 1);
          continue;
        }
        if (sp.isIce && j % 2 === 0) {
          drawCrystal(sp.x, sp.y, sp.r, sp.rot, fx.snowRgb, sp.life * 0.85);
        } else {
          drawFourPointStar(sp.x, sp.y, sp.r * 1.25, sp.color, sp.life * 0.9);
        }
      }

      fx.rafId = requestAnimationFrame(tick);
    }

    fx.syncParticles(false);
  }

  /* ================= 4. Interactive Untangle Progress Loom ================= */
  function updateUntangleLoom() {
    const d = getActiveDraft();
    const words = countEnglishWords(d.draft);
    const target = d.taskType === 't1' ? 150 : (d.taskType === 't2' ? 250 : 120);

    const s1 = Boolean(d.ideasResult || d.question.trim().length > 15);
    const s2 = words >= target;
    const s3 = Boolean(d.reviewResult);

    if ($('loomTag1')) $('loomTag1').classList.toggle('lit-1', s1);
    if ($('loomTag2')) $('loomTag2').classList.toggle('lit-2', s2);
    if ($('loomTag3')) $('loomTag3').classList.toggle('lit-3', s3);

    if ($('loomStrand1')) $('loomStrand1').classList.toggle('lit', s1);
    if ($('loomStrand2')) $('loomStrand2').classList.toggle('lit', s2);
    if ($('loomStrand3')) $('loomStrand3').classList.toggle('lit', s3);

    if ($('loomCenterNode')) $('loomCenterNode').classList.toggle('lit', s1 || s2);
    if ($('loomEndNode')) $('loomEndNode').classList.toggle('lit', s3);

    const statusBadge = $('loomRightStatus');
    if (statusBadge) {
      const doneCount = [s1, s2, s3].filter(Boolean).length;
      if (s3) {
        statusBadge.textContent = '✨ 已精修定稿';
        statusBadge.classList.add('done');
      } else if (doneCount > 0) {
        statusBadge.textContent = `理顺中 ${doneCount}/3`;
        statusBadge.classList.remove('done');
      } else {
        statusBadge.textContent = '待理顺 0/3';
        statusBadge.classList.remove('done');
      }
    }
  }

  /* ================= 5. Dual-Channel AI Dispatcher ================= */
  function updateChannelBadge() {
    const dot = $('channelDot');
    const lbl = $('channelLabel');
    const hasValidKey = aiCfg.channelMode === 'api' && (
      (aiCfg.provider === 'gemini' && aiCfg.geminiKey.trim()) ||
      (aiCfg.provider === 'openai' && aiCfg.openaiKey.trim())
    );

    if (hasValidKey) {
      dot.classList.add('online');
      lbl.textContent = aiCfg.provider === 'gemini' ? '⚡ Gemini 直连' : '⚡ API 直连';
    } else {
      dot.classList.remove('online');
      lbl.textContent = '📋 免 Key 半自动';
    }
  }

  function cleanApiKeyString(raw) {
    return String(raw || '').replace(/[\s"'`]/g, '').trim();
  }

  async function callDirectApi(promptText, imageDataUrl) {
    if (aiCfg.provider === 'gemini') {
      const key = cleanApiKeyString(aiCfg.geminiKey);
      if (!key) throw new Error('尚未填写 Gemini API Key');
      if (/^(ghp_|github_pat_)/i.test(key)) {
        throw new Error('当前框里填的是 GitHub 的 ghp_ 同步密钥，请换成 Google AI Studio 里 AIzaSy 开头的 Gemini Key');
      }
      let model = String(aiCfg.geminiModel || 'gemini-3.5-flash-lite').replace(/^models\//i, '').trim();
      if (!model || RETIRED_GEMINI_MODELS.has(model)) model = 'gemini-3.5-flash-lite';

      const parts = [{ text: promptText }];
      if (imageDataUrl && imageDataUrl.startsWith('data:image/')) {
        const commaIdx = imageDataUrl.indexOf(',');
        const meta = imageDataUrl.slice(5, commaIdx);
        const mimeType = meta.split(';')[0] || 'image/jpeg';
        const base64Data = imageDataUrl.slice(commaIdx + 1);
        parts.unshift({ inline_data: { mime_type: mimeType, data: base64Data } });
      }

      const doGeminiFetch = async (targetModel, useJsonMime) => {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(key)}`;
        const genCfg = useJsonMime
          ? { temperature: 0.35, maxOutputTokens: 4096, responseMimeType: 'application/json' }
          : { temperature: 0.35, maxOutputTokens: 4096 };
        return fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: genCfg
          })
        });
      };

      const sleepMs = ms => new Promise(res => setTimeout(res, ms));

      const discoverAvailableGeminiModels = async () => {
        const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
        if (!listResp.ok) return [];
        const listData = await listResp.json();
        const avail = (listData.models || [])
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => String(m.name || '').replace(/^models\//, ''))
          .filter(name => /^gemini-/i.test(name) && !RETIRED_GEMINI_MODELS.has(name) && !/tts|image|embedding|veo|imagen|audio/i.test(name));
        avail.sort((a, b) => {
          const score = s => (s.includes('3.5-flash-lite') ? 0 : (s.includes('flash-lite') ? 1 : (s.includes('3.5-flash') ? 2 : (s.includes('flash') ? 3 : 4))));
          return score(a) - score(b);
        });
        return avail;
      };

      const readErrDetail = async response => {
        let detail = `HTTP ${response.status}`;
        try {
          const ej = await response.json();
          if (ej.error && ej.error.message) detail = ej.error.message;
        } catch (_) {}
        return detail;
      };

      const isTransientOverload = (status, msg) =>
        status === 503 || status === 502 || status === 504 ||
        /high demand|overloaded|temporarily unavailable|spikes in demand|UNAVAILABLE/i.test(msg);

      let resp = await doGeminiFetch(model, true);
      if (!resp.ok) {
        let errDetail = await readErrDetail(resp);

        // A) 高峰拥堵（high demand / 503）：先等 0.9 秒原模型重试一次；若仍拥堵，自动无缝切换到账号下其他可用兄弟模型！
        if (isTransientOverload(resp.status, errDetail)) {
          await sleepMs(900);
          resp = await doGeminiFetch(model, true);
          if (!resp.ok) {
            errDetail = await readErrDetail(resp);
            let backupPool = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-pro'].filter(m => m !== model);
            try {
              const discovered = await discoverAvailableGeminiModels();
              discovered.forEach(dm => {
                if (dm !== model && !backupPool.includes(dm)) backupPool.push(dm);
              });
            } catch (_) {}

            for (let i = 0; i < Math.min(backupPool.length, 3); i++) {
              const altModel = backupPool[i];
              const altResp = await doGeminiFetch(altModel, true);
              if (altResp.ok) {
                resp = altResp;
                break;
              }
            }
          }
        }

        // B) 若仍未成功，处理模型下线/404 或 JSON mode 兼容降级
        if (!resp.ok) {
          const suggestedMatch = errDetail.match(/use\s+models\/([a-zA-Z0-9._-]+)/i);
          let fallbackModel = (suggestedMatch && suggestedMatch[1] && suggestedMatch[1] !== model) ? suggestedMatch[1] : '';
          if (!fallbackModel && (resp.status === 404 || /no longer available|not found|not supported for generateContent/i.test(errDetail))) {
            try {
              const avail = await discoverAvailableGeminiModels();
              fallbackModel = avail[0] || '';
            } catch (_) {}
          }

          if (fallbackModel && fallbackModel !== model) {
            model = fallbackModel;
            aiCfg.geminiModel = fallbackModel;
            saveConfig();
            resp = await doGeminiFetch(fallbackModel, true);
            if (!resp.ok) {
              const retryErr = await readErrDetail(resp);
              if (/responseMimeType|mime_type|JSON mode/i.test(retryErr)) {
                resp = await doGeminiFetch(fallbackModel, false);
              }
              if (!resp.ok) throw new Error(`Gemini 接口请求失败 (${retryErr})`);
            }
          } else if (/responseMimeType|mime_type|JSON mode/i.test(errDetail)) {
            resp = await doGeminiFetch(model, false);
            if (!resp.ok) throw new Error(`Gemini 接口请求失败 (${errDetail})`);
          } else {
            throw new Error(`Gemini 接口请求失败 (${errDetail})`);
          }
        }
      }

      const data = await resp.json();
      // 关键：过滤掉 Gemini 2.5 / 3.5 思考模型的 thought: true 内部推理片段，只取正式 JSON 回复！
      const rawParts = data?.candidates?.[0]?.content?.parts || [];
      const nonThoughtParts = rawParts.filter(p => !p.thought && typeof p.text === 'string');
      const outText = (nonThoughtParts.length ? nonThoughtParts : rawParts)
        .map(p => p.text || '')
        .join('\n')
        .trim();
      if (!outText) {
        const blockReason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason || '空响应';
        throw new Error(`Gemini 未返回有效文本 (${blockReason})`);
      }
      return Prompts.parseAiJson(outText);
    } else {
      const key = aiCfg.openaiKey.trim();
      if (!key) throw new Error('尚未填写 API Key');
      const base = (aiCfg.openaiBaseUrl || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
      const model = aiCfg.openaiModel || 'deepseek-chat';

      const resp = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          messages: [
            { role: 'system', content: 'You are a rigorous academic IELTS & BCIT BMET assistant. Always output strictly valid JSON only.' },
            { role: 'user', content: promptText }
          ]
        })
      });

      if (!resp.ok) {
        let errDetail = `HTTP ${resp.status}`;
        try {
          const errJson = await resp.json();
          if (errJson.error && errJson.error.message) errDetail = errJson.error.message;
        } catch (_) {}
        throw new Error(`API 请求失败 (${errDetail})`);
      }

      const data = await resp.json();
      const outText = data?.choices?.[0]?.message?.content || '';
      return Prompts.parseAiJson(outText);
    }
  }

  async function runAiWorkflow(opts) {
    const { title, promptText, imageDataUrl, loadingEl, loadingTextEl, loadingMsg, onSuccess } = opts;
    const canDirectApi = aiCfg.channelMode === 'api' && (
      (aiCfg.provider === 'gemini' && aiCfg.geminiKey.trim()) ||
      (aiCfg.provider === 'openai' && aiCfg.openaiKey.trim())
    );

    if (!canDirectApi) {
      openNoKeyWorkbench(title, promptText, imageDataUrl, onSuccess);
      return;
    }

    if (imageDataUrl && aiCfg.provider === 'openai') {
      showToast('💡 提示：纯文本兼容接口通常不支持直接看图，建议切换 Gemini 接口或使用免 Key 模式贴图。');
    }

    if (loadingEl) loadingEl.classList.remove('hidden');
    if (loadingTextEl && loadingMsg) loadingTextEl.textContent = loadingMsg;
    setDoodleState('thinking', '✨ AI 正在推演结构...');

    try {
      const parsed = await callDirectApi(promptText, imageDataUrl);
      if (loadingEl) loadingEl.classList.add('hidden');
      restoreModeDoodle();
      onSuccess(parsed);
    } catch (err) {
      if (loadingEl) loadingEl.classList.add('hidden');
      restoreModeDoodle();
      showToast('⚠️ 直连异常：' + err.message);
      openNoKeyWorkbench(title + '（直连备用通道）', promptText, imageDataUrl, onSuccess, err.message);
    }
  }

  function openNoKeyWorkbench(title, promptText, imageDataUrl, onSuccess, directErrMsg) {
    $('noKeyModalTitle').textContent = '📋 ' + title;
    $('noKeyPromptOutput').value = promptText;
    $('noKeyResponseInput').value = '';
    $('noKeyParseError').classList.add('hidden');
    $('noKeyImgAlert').classList.toggle('hidden', !imageDataUrl);
    const directBanner = $('noKeyDirectErrBanner');
    const directText = $('noKeyDirectErrText');
    if (directBanner && directText) {
      if (directErrMsg) {
        directText.textContent = '⚠️ 本次自动直连未成功，原因：' + directErrMsg;
        directBanner.classList.remove('hidden');
        directBanner.style.display = 'flex';
      } else {
        directBanner.classList.add('hidden');
        directBanner.style.display = '';
      }
    }
    ui.pendingNoKeyCallback = onSuccess;
    openModal('noKeyModal');
  }

  /* ================= 5B. Bidirectional GitHub Gist Cloud Sync (Phone ⇄ PC) ================= */
  const GIST_FILENAME = 'dual_studio_sync_v1.json';

  function updateCloudSyncBadge(stateText, isOnline) {
    const dot = $('cloudSyncDot');
    const lbl = $('cloudSyncLabel');
    if (!dot || !lbl) return;
    const active = typeof isOnline === 'boolean' ? isOnline : Boolean(syncCfg.enabled && syncCfg.githubToken && syncCfg.gistId);
    dot.classList.toggle('online', active);
    if (stateText) {
      lbl.textContent = stateText;
    } else if (active) {
      const timeStr = syncCfg.lastSyncTs
        ? new Date(syncCfg.lastSyncTs).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        : '已就绪';
      lbl.textContent = `☁️ 已同步 ${timeStr}`;
    } else {
      lbl.textContent = '☁️ 手机云同步';
    }
  }

  function buildCloudPayload() {
    // 为保证手机流量极速同步（<30KB），草稿列表里超大的 base64 图表截图不塞入高频同步包，只同步全部文字、状态、造句与纠错记录
    const lightDrafts = (store.drafts || []).map(d => {
      const copy = Object.assign({}, d);
      if (copy.imageDataUrl && copy.imageDataUrl.length > 40000) {
        delete copy.imageDataUrl;
      }
      return copy;
    });

    const payload = {
      schemaVersion: 1,
      pushedAt: Date.now(),
      store: {
        _updatedAt: store._updatedAt || Date.now(),
        activeMode: store.activeMode || 'ielts',
        ieltsSubView: store.ieltsSubView || 'writing',
        activeDraftId: store.activeDraftId || '',
        drafts: lightDrafts,
        cards: store.cards || [],
        bmetHistory: store.bmetHistory || [],
        corpusProgress: store.corpusProgress || {},
        customCorpus: store.customCorpus || [],
        errorLog: store.errorLog || [],
        notebook: store.notebook || null
      }
    };
    // 重要安全策略：绝不把 AIzaSy... 等 API Key 写入 GitHub Gist，防止触发 GitHub Secret Scanning 导致 Google 自动把 Key 作废！
    return payload;
  }

  function mergeRemoteIntoLocal(remotePayload) {
    if (!remotePayload || !remotePayload.store) return false;
    const rs = remotePayload.store;
    let changed = false;

    // 1. 逐语块智能合并 corpusProgress（按每个语块自己的 updatedAt 取最新状态，且合并所有历史造句不丢失！）
    const localCP = store.corpusProgress || {};
    const remoteCP = rs.corpusProgress || {};
    const allChunkIds = new Set([...Object.keys(localCP), ...Object.keys(remoteCP)]);
    const mergedCP = {};
    allChunkIds.forEach(cid => {
      const lp = localCP[cid];
      const rp = remoteCP[cid];
      if (lp && !rp) {
        mergedCP[cid] = lp;
      } else if (!lp && rp) {
        mergedCP[cid] = rp;
        changed = true;
      } else if (lp && rp) {
        const lTs = lp.updatedAt || 0;
        const rTs = rp.updatedAt || 0;
        const newer = rTs >= lTs ? rp : lp;
        // 合并 attempts 去重
        const attMap = new Map();
        [...(rp.attempts || []), ...(lp.attempts || [])].forEach(a => {
          if (!a || !a.sentence) return;
          const k = `${a.date || ''}::${a.sentence.trim()}`;
          if (!attMap.has(k)) attMap.set(k, a);
        });
        const mergedAttempts = Array.from(attMap.values()).slice(0, 25);
        const hintSet = Array.from(new Set([...(lp.aiHints || []), ...(rp.aiHints || [])]));
        mergedCP[cid] = {
          status: newer.status || 'todo',
          masteredDate: newer.masteredDate || lp.masteredDate || rp.masteredDate || '',
          usedInEssayCount: Math.max(lp.usedInEssayCount || 0, rp.usedInEssayCount || 0),
          draftSentence: newer.draftSentence || '',
          attempts: mergedAttempts,
          aiHints: hintSet,
          updatedAt: Math.max(lTs, rTs)
        };
        if (rTs > lTs || mergedAttempts.length !== (lp.attempts || []).length) changed = true;
      }
    });
    store.corpusProgress = mergedCP;

    // 2. 合并自定义新增语块 customCorpus
    const customMap = new Map();
    [...(rs.customCorpus || []), ...(store.customCorpus || [])].forEach(it => {
      if (it && it.id && !customMap.has(it.id)) {
        customMap.set(it.id, it);
      }
    });
    if (customMap.size !== (store.customCorpus || []).length) changed = true;
    store.customCorpus = Array.from(customMap.values());

    // 3. 合并纠错复盘本 errorLog（按 key: date::kind::topic 合并 records）
    const errMap = new Map();
    [...(store.errorLog || []), ...(rs.errorLog || [])].forEach(u => {
      if (!u || !u.key) return;
      if (!errMap.has(u.key)) {
        errMap.set(u.key, JSON.parse(JSON.stringify(u)));
      } else {
        const cur = errMap.get(u.key);
        const recSet = new Map();
        [...(cur.records || []), ...(u.records || [])].forEach(r => {
          if (!r) return;
          const rk = `${r.original || ''}::${r.corrected || ''}`;
          if (!recSet.has(rk)) recSet.set(rk, r);
        });
        cur.records = Array.from(recSet.values());
        cur.updatedAt = Math.max(cur.updatedAt || 0, u.updatedAt || 0);
      }
    });
    const mergedErrList = Array.from(errMap.values()).sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    if (JSON.stringify(mergedErrList) !== JSON.stringify(store.errorLog || [])) changed = true;
    store.errorLog = mergedErrList;

    // 4. 合并作文草稿 drafts（按 id 取 updatedAt 更新的一版，同时保留本机未上传的大体积图片）
    const localDraftMap = new Map((store.drafts || []).map(d => [d.id, d]));
    (rs.drafts || []).forEach(rd => {
      if (!rd || !rd.id) return;
      const ld = localDraftMap.get(rd.id);
      if (!ld) {
        // 如果是远端初始空白未写字的默认草稿且本地已有草稿，跳过无意义空白草稿堆积
        const isBlank = !rd.question && !rd.draft && !rd.ideasResult && !rd.reviewResult;
        if (!isBlank || localDraftMap.size === 0) {
          localDraftMap.set(rd.id, rd);
          changed = true;
        }
      } else if ((rd.updatedAt || 0) > (ld.updatedAt || 0)) {
        const preservedImg = rd.imageDataUrl || ld.imageDataUrl || '';
        localDraftMap.set(rd.id, Object.assign({}, rd, { imageDataUrl: preservedImg }));
        changed = true;
      }
    });
    store.drafts = Array.from(localDraftMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!store.drafts.some(d => d.id === store.activeDraftId) && store.drafts[0]) {
      store.activeDraftId = store.drafts[0].id;
    }

    // 5. 合并课堂习题本 notebook（逐章节、逐页按 updatedAt 保留最新内容与截图）
    if (rs.notebook && Array.isArray(rs.notebook.chapters)) {
      ensureNotebookData(store);
      const localNb = store.notebook;
      const localChMap = new Map(localNb.chapters.map(c => [c.id, c]));
      rs.notebook.chapters.forEach(rch => {
        if (!rch || !rch.id) return;
        const lch = localChMap.get(rch.id);
        if (!lch) {
          localNb.chapters.push(rch);
          changed = true;
        } else {
          if ((rch.updatedAt || 0) > (lch.updatedAt || 0) && rch.status) {
            lch.status = rch.status;
            lch.updatedAt = rch.updatedAt;
            changed = true;
          }
          const lPageMap = new Map((lch.pages || []).map(p => [p.id, p]));
          (rch.pages || []).forEach(rp => {
            if (!rp || !rp.id) return;
            const lp = lPageMap.get(rp.id);
            const rpHasData = Boolean((rp.content && rp.content.trim()) || (rp.promptNote && rp.promptNote.trim()) || (rp.images && rp.images.length));
            if (!lp) {
              if (rpHasData) {
                lch.pages.push(rp);
                changed = true;
              }
            } else if ((rp.updatedAt || 0) > (lp.updatedAt || 0)) {
              Object.assign(lp, rp);
              changed = true;
            }
          });
        }
      });
    }

    store._updatedAt = Math.max(store._updatedAt || 0, rs._updatedAt || 0);
    if (changed) {
      saveStore(true);
      renderActiveDraftToEditor();
      syncIeltsSubView();
      renderBmetHistory();
    }
    return changed;
  }

  function overwriteLocalWithRemote(remotePayload) {
    if (!remotePayload || !remotePayload.store) return false;
    const rs = remotePayload.store;
    store = Object.assign(loadStore(), {
      _updatedAt: rs._updatedAt || Date.now(),
      activeMode: (rs.activeMode && rs.activeMode !== 'vault') ? rs.activeMode : 'ielts',
      ieltsSubView: ['writing', 'corpus', 'errlog', 'notebook'].includes(rs.ieltsSubView) ? rs.ieltsSubView : 'writing',
      activeDraftId: rs.activeDraftId || '',
      drafts: (Array.isArray(rs.drafts) && rs.drafts.length) ? rs.drafts : [createBlankDraft('t2')],
      cards: Array.isArray(rs.cards) ? rs.cards : [],
      bmetHistory: Array.isArray(rs.bmetHistory) ? rs.bmetHistory : [],
      corpusProgress: (rs.corpusProgress && typeof rs.corpusProgress === 'object') ? rs.corpusProgress : {},
      customCorpus: Array.isArray(rs.customCorpus) ? rs.customCorpus : [],
      errorLog: Array.isArray(rs.errorLog) ? rs.errorLog : [],
      notebook: rs.notebook || store.notebook,
      _errLogBackfilled: true
    });
    ensureNotebookData(store);
    if (!store.drafts.some(d => d.id === store.activeDraftId) && store.drafts[0]) {
      store.activeDraftId = store.drafts[0].id;
    }
    saveStore(true);
    renderActiveDraftToEditor();
    syncIeltsSubView();
    renderBmetHistory();
    return true;
  }

  async function ensureOrSyncGist(mode) {
    // mode: 'pull' | 'push' | 'both' | 'force-push' | 'force-pull'
    if (!syncCfg.enabled || !syncCfg.githubToken.trim()) return;
    if (cloudState.inFlight) {
      if (mode === 'push') cloudState.pendingPushAfterFlight = true;
      return;
    }
    cloudState.inFlight = true;
    updateCloudSyncBadge('☁️ 同步中...', true);

    const headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${syncCfg.githubToken.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };

    try {
      // 如果还没有 gistId，先看看账号下是否已有同名同步 Gist，没有就自动新建一个私人加密 Gist
      if (!syncCfg.gistId.trim()) {
        const listResp = await fetch('https://api.github.com/gists?per_page=30', { headers, cache: 'no-store' });
        if (!listResp.ok) throw new Error(`GitHub Token 验证失败 (HTTP ${listResp.status})`);
        const gists = await listResp.json();
        const matchingGists = Array.isArray(gists)
          ? gists.filter(g => g.files && g.files[GIST_FILENAME]).sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0))
          : [];
        const found = matchingGists[0] || null;
        if (found) {
          syncCfg.gistId = found.id;
          saveSyncConfig();
        } else {
          const createResp = await fetch('https://api.github.com/gists', {
            method: 'POST',
            headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
            body: JSON.stringify({
              description: 'DualStudio Personal Study Sync (Private)',
              public: false,
              files: {
                [GIST_FILENAME]: { content: JSON.stringify(buildCloudPayload(), null, 2) }
              }
            })
          });
          if (!createResp.ok) throw new Error(`创建私人云同步库失败 (HTTP ${createResp.status})`);
          const created = await createResp.json();
          syncCfg.gistId = created.id;
          syncCfg.lastSyncTs = Date.now();
          saveSyncConfig();
          updateCloudSyncBadge();
          cloudState.inFlight = false;
          return;
        }
      }

      // 拉取云端最新数据（force-pull 为 100% 镜像覆盖本机；pull/both 为无损合并）
      if (mode === 'pull' || mode === 'both' || mode === 'force-pull') {
        const getResp = await fetch(`https://api.github.com/gists/${encodeURIComponent(syncCfg.gistId.trim())}`, {
          headers,
          cache: 'no-store'
        });
        if (!getResp.ok) throw new Error(`拉取云端进度失败 (HTTP ${getResp.status})`);
        const gistData = await getResp.json();
        const rawContent = gistData?.files?.[GIST_FILENAME]?.content;
        if (rawContent) {
          const remoteObj = JSON.parse(rawContent);
          if (mode === 'force-pull') {
            overwriteLocalWithRemote(remoteObj);
          } else {
            mergeRemoteIntoLocal(remoteObj);
          }
        }
      }

      // 推送数据回云端（force-push 直接用本机当前状态 100% 覆盖云端！）
      if (mode === 'push' || mode === 'both' || mode === 'force-push') {
        if (mode === 'force-push') {
          const nowTs = Date.now();
          store._updatedAt = nowTs;
          Object.keys(store.corpusProgress || {}).forEach(k => {
            if (store.corpusProgress[k]) store.corpusProgress[k].updatedAt = nowTs;
          });
          saveStore(true);
        }
        const patchResp = await fetch(`https://api.github.com/gists/${encodeURIComponent(syncCfg.gistId.trim())}`, {
          method: 'PATCH',
          headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
          body: JSON.stringify({
            files: {
              [GIST_FILENAME]: { content: JSON.stringify(buildCloudPayload(), null, 2) }
            }
          })
        });
        if (!patchResp.ok) throw new Error(`上传云端进度失败 (HTTP ${patchResp.status})`);
      }

      syncCfg.lastSyncTs = Date.now();
      saveSyncConfig();
      updateCloudSyncBadge();
    } catch (err) {
      updateCloudSyncBadge('☁️ 同步重试', false);
      const st = $('cloudSyncModalStatus');
      if (st) {
        st.textContent = '❌ 同步异常：' + err.message;
        st.style.color = 'var(--danger)';
      }
    } finally {
      cloudState.inFlight = false;
      if (cloudState.pendingPushAfterFlight) {
        cloudState.pendingPushAfterFlight = false;
        scheduleCloudPush();
      }
    }
  }

  function scheduleCloudPush() {
    if (!syncCfg.enabled || !syncCfg.githubToken.trim()) return;
    if (cloudState.pushTimer) clearTimeout(cloudState.pushTimer);
    cloudState.pushTimer = setTimeout(() => {
      ensureOrSyncGist('both');
    }, 1100);
  }

  function parseSyncInputOrMagicLink(rawInput) {
    const val = String(rawInput || '').trim();
    const idx = val.indexOf('#sync=');
    if (idx !== -1) {
      try {
        const encoded = val.slice(idx + 6).trim();
        const jsonStr = decodeURIComponent(escape(atob(encoded)));
        const parsed = JSON.parse(jsonStr);
        if (parsed && parsed.t) {
          return { token: String(parsed.t).trim(), gistId: String(parsed.g || '').trim() };
        }
      } catch (_) {}
    }
    return { token: val, gistId: '' };
  }

  function checkUrlHashSyncLogin() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sync=')) return false;
    try {
      const encoded = hash.slice(6).trim();
      const jsonStr = decodeURIComponent(escape(atob(encoded)));
      const parsed = JSON.parse(jsonStr);
      if (parsed && parsed.t) {
        syncCfg.enabled = true;
        syncCfg.githubToken = String(parsed.t).trim();
        if (parsed.g) syncCfg.gistId = String(parsed.g).trim();
        if (window.location.protocol.startsWith('http')) {
          syncCfg.pagesUrl = window.location.origin + window.location.pathname;
        }
        saveSyncConfig();
        // 注意：如果在微信内置浏览器里打开，不要擦除 #sync=，否则点「在 Safari/默认浏览器打开」时尾巴会被微信丢掉！
        const isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');
        if (!isWeChat) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        setTimeout(() => {
          showToast('📱 手机专属云同步已自动激活！正在同步你的全量数据...');
          ensureOrSyncGist('force-pull');
        }, 250);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function generateMobileMagicLink() {
    const token = (syncCfg.githubToken || '').trim();
    if (!token) return '';
    let baseUrl = (syncCfg.pagesUrl || '').trim();
    if (!baseUrl && window.location.protocol.startsWith('http')) {
      baseUrl = window.location.origin + window.location.pathname;
    }
    if (!baseUrl) return '';
    if (!baseUrl.endsWith('/') && !baseUrl.endsWith('.html')) baseUrl += '/';
    const payloadStr = JSON.stringify({ t: token, g: (syncCfg.gistId || '').trim() });
    const b64 = btoa(unescape(encodeURIComponent(payloadStr)));
    return `${baseUrl}#sync=${b64}`;
  }

  /* ================= 6. Mode Switching ================= */
  function restoreModeDoodle() {
    const hol = fx.activeHoliday;
    const holPrefix = hol === 'xmas' ? '🎄 ' : (hol === 'newyear' ? '🎆 ' : (hol === 'cny' ? '🏮 ' : ''));
    const modeWhispers = {
      ielts: `${holPrefix}✒️ 静心雕琢学术逻辑`,
      vault: `${holPrefix}🗂️ 遮挡回想 · 造句内化`,
      bmet:  `${holPrefix}🫀 BCIT 5063DIPMA · 工程精析`
    };
    const m = store.activeMode || 'ielts';
    setDoodleState(m, modeWhispers[m]);
  }

  function switchMode(mode) {
    store.activeMode = mode;
    saveStore();

    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    document.querySelectorAll('.workspace-view').forEach(v => {
      v.classList.toggle('active', v.id === 'view-' + mode);
    });

    const dot = $('brandAccentDot');
    if (dot) dot.classList.toggle('bmet-active', mode === 'bmet');

    restoreModeDoodle();

    if (mode === 'vault') renderVault();
    if (mode === 'bmet') renderBmetHistory();
  }

  /* ================= 7. Mode 1: IELTS Studio ================= */
  function renderDraftSelector() {
    const sel = $('draftHistorySelect');
    const tagMap = { t2: 'T2', t1: 'T1', speaking: '口语' };
    sel.innerHTML = store.drafts.map(d => {
      const snippet = (d.question || d.draft || '未命名练习').replace(/\s+/g, ' ').slice(0, 20);
      const selected = d.id === store.activeDraftId ? 'selected' : '';
      return `<option value="${esc(d.id)}" ${selected}>[${tagMap[d.taskType] || '练习'}] ${esc(snippet)}</option>`;
    }).join('');
  }

  function renderActiveDraftToEditor() {
    const d = getActiveDraft();
    renderDraftSelector();

    document.querySelectorAll('.task-btn').forEach(b => {
      if (store.ieltsSubView === 'corpus') {
        b.classList.toggle('active', b.dataset.task === 'corpus');
      } else if (store.ieltsSubView === 'errlog') {
        b.classList.toggle('active', b.dataset.task === 'errlog');
      } else if (store.ieltsSubView === 'notebook') {
        b.classList.toggle('active', b.dataset.task === 'notebook');
      } else {
        b.classList.toggle('active', b.dataset.task === d.taskType);
      }
    });

    const bandVal = d.targetBand === '6.5-7.0' ? '6.5-7.0' : '6.0-6.5';
    d.targetBand = bandVal;
    $('targetBandSelect').value = bandVal;
    $('questionInput').value = d.question || '';
    if ($('t1MyPointsInput')) $('t1MyPointsInput').value = d.myPoints || '';
    $('draftEditor').value = d.draft || '';

    const eyebrow = $('promptEyebrow');
    const subHint = $('promptSubHint');
    const spSeg = $('speakingPartSeg');
    const imgZone = $('t1ImageZone');
    const myPtsBox = $('t1MyPointsBox');

    if (d.taskType === 't1') {
      eyebrow.textContent = 'TASK 1 CHART / PROCESS PROMPT';
      subHint.textContent = '贴入图表截图，先在下方「我标的点」写好自己标的点，再点右侧「审题与思路启发」核对';
      spSeg.classList.add('hidden');
      imgZone.classList.remove('hidden');
      if (myPtsBox) myPtsBox.classList.remove('hidden');
      $('questionInput').placeholder = '粘贴 Task 1 题目说明（如：The chart below shows the percentage of households...），并在下方贴入图表截图...';
    } else if (d.taskType === 'speaking') {
      eyebrow.textContent = 'SPEAKING TOPIC / CUE CARD';
      subHint.textContent = '贴入话题卡或问题，把草稿打在下面，只改错并生成四步关键词卡（盖住草稿自己讲）';
      spSeg.classList.remove('hidden');
      imgZone.classList.add('hidden');
      if (myPtsBox) myPtsBox.classList.add('hidden');
      document.querySelectorAll('.sp-part-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.sp === (d.speakingPart || 'Part 2'));
      });
      $('questionInput').placeholder = '粘贴口语题目（如：Describe a skill that took you a long time to learn...）';
    } else {
      eyebrow.textContent = 'TASK 2 ESSAY PROMPT';
      subHint.textContent = '粘贴大作文题目；缺观点可直接点右侧「💡 审题与思路启发」';
      spSeg.classList.add('hidden');
      imgZone.classList.add('hidden');
      if (myPtsBox) myPtsBox.classList.add('hidden');
      $('questionInput').placeholder = '在这里粘贴 Task 2 大作文题目（如：Some people think governments should spend money on railways rather than roads...）';
    }

    renderT1ImagePreview(d.imageDataUrl);
    updateWordAndParaStats(false);

    if (d.ideasResult) {
      renderIdeasOutput(d.ideasResult);
    } else {
      $('ideasEmptyState').classList.remove('hidden');
      $('ideasResultContainer').classList.add('hidden');
    }

    if (d.reviewResult) {
      renderReviewOutput(d.reviewResult);
    } else {
      $('reviewEmptyState').classList.remove('hidden');
      $('reviewResultContainer').classList.add('hidden');
    }

    updateUntangleLoom();
  }

  function updateWordAndParaStats(fromTyping) {
    const d = getActiveDraft();
    const words = countEnglishWords(d.draft);
    const paras = countParagraphs(d.draft);
    const target = d.taskType === 't1' ? 150 : (d.taskType === 't2' ? 250 : 120);
    const reached = words >= target;

    const pill = $('wordCountPill');
    pill.textContent = d.taskType === 'speaking' ? `${words} 词` : `${words} / ${target} 词`;
    pill.classList.toggle('reached', reached);

    const ring = $('wordRingCircle');
    if (ring) {
      const ratio = Math.min(words / target, 1);
      const offset = 59.69 * (1 - ratio);
      ring.style.strokeDashoffset = offset.toFixed(2);
      ring.classList.toggle('reached', reached);
    }

    $('paraCountText').textContent = `${paras} 段落`;
    updateUntangleLoom();
    renderWritingTodayMenu(Boolean(fromTyping));

    if (fromTyping) {
      const milestone = Math.floor(words / 15);
      if (milestone !== ui.lastWordMilestone && words > 0) {
        ui.lastWordMilestone = milestone;
        pulseDoodleBump();
      }
      if (reached && !ui.reachedCelebratedForDraft[d.id]) {
        ui.reachedCelebratedForDraft[d.id] = true;
        setDoodleState('celebrate', '🎉 词数达标！写完可以点右侧考官精修啦');
        if (fx.spawnCelebrationBurst) fx.spawnCelebrationBurst(46, 30);
        setTimeout(() => restoreModeDoodle(), 2800);
      }
    }
  }

  function switchRightPanel(viewName) {
    ui.rightView = viewName;
    document.querySelectorAll('.cv-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.rview === viewName);
    });
    $('panelIdeas').classList.toggle('active', viewName === 'ideas');
    $('panelReview').classList.toggle('active', viewName === 'review');
  }

  function renderT1ImagePreview(dataUrl) {
    if (dataUrl) {
      $('t1DropEmpty').classList.add('hidden');
      $('t1PreviewWrap').classList.remove('hidden');
      $('t1PreviewImg').src = dataUrl;
    } else {
      $('t1DropEmpty').classList.remove('hidden');
      $('t1PreviewWrap').classList.add('hidden');
      $('t1PreviewImg').src = '';
    }
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxDim = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);

        const d = getActiveDraft();
        d.imageDataUrl = compressed;
        d.updatedAt = Date.now();
        saveStore();
        renderT1ImagePreview(compressed);
        showToast('📈 Task 1 图表已挂载！');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function insertIntoDraftEditor(snippet, addNewlines) {
    const editor = $('draftEditor');
    const val = editor.value;
    const pos = typeof ui.lastCursorPos === 'number' ? ui.lastCursorPos : val.length;
    const prefix = addNewlines && pos > 0 && !val.slice(0, pos).endsWith('\n') ? '\n\n' : '';
    const updated = val.slice(0, pos) + prefix + snippet + val.slice(pos);
    editor.value = updated;

    const d = getActiveDraft();
    d.draft = updated;
    d.updatedAt = Date.now();
    saveStore();
    updateWordAndParaStats(false);
    editor.focus();
    const nextCursor = pos + prefix.length + snippet.length;
    editor.setSelectionRange(nextCursor, nextCursor);
    ui.lastCursorPos = nextCursor;
  }

  function renderIdeasOutput(data) {
    $('ideasEmptyState').classList.add('hidden');
    const box = $('ideasResultContainer');
    box.classList.remove('hidden');

    let html = '';
    if (data.question_type) {
      html += `<div class="res-section"><div class="res-sec-title"><span>📌 题型判定</span></div><div style="font-weight:700; color:var(--teal); font-size:13.5px;">${esc(data.question_type)}</div></div>`;
    }
    if (data.trap_alert) {
      html += `<div class="alert-box"><strong>⚠️ 审题防坑提醒：</strong>${esc(data.trap_alert)}</div>`;
    }
    if (data.tense_and_subjects) {
      html += `<div class="res-section"><div class="res-sec-title"><span>🕒 时态与主语同义轮换</span></div><div class="idea-card"><div class="idea-chain">${esc(data.tense_and_subjects)}</div></div></div>`;
    }
    if (Array.isArray(data.overview_points) && data.overview_points.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>🔭 Overview 总述段核心特征（不堆具体数字）</span></div>${data.overview_points.map((pt, i) => `<div class="idea-card"><span class="idea-stance">宏观特征 ${i + 1}</span><div class="idea-chain">${esc(pt)}</div></div>`).join('')}</div>`;
    }
    if (Array.isArray(data.paragraph_plan) && data.paragraph_plan.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>📐 正文分组与关键点核对</span></div>${data.paragraph_plan.map((p, idx) => {
        const scaf = String(p.scaffold_en || '').trim();
        const canInsert = scaf && scaf !== '自己写' && !scaf.startsWith('骨架');
        return `<div class="idea-card"><span class="idea-stance">${esc(p.section || ('段落 ' + (idx + 1)))}</span><div class="idea-chain" style="white-space:pre-line;">${esc(p.focus || '')}</div>${scaf ? `<div class="scaffold-subbox"><strong>建议骨架：</strong>${esc(scaf)}${canInsert ? `<button type="button" class="btn xs ghost" data-insert-text="${esc(scaf)}" style="margin-left:6px;">↙ 插入正文</button>` : ''}</div>` : ''}</div>`;
      }).join('')}</div>`;
    }
    if (data.outline_skeleton && String(data.outline_skeleton).trim()) {
      const skText = String(data.outline_skeleton).trim();
      html += `<div class="res-section"><div class="res-sec-title"><span>🗺️ 全文结构</span>${skText !== '自己写' ? `<button type="button" class="btn xs outline" data-insert-block="${esc(skText)}">↙ 贴入左侧当提纲参照</button>` : ''}</div><div class="idea-card" style="white-space:pre-line; font-size:12.5px;">${esc(skText)}</div></div>`;
    }
    const argsList = data.arguments || data.angles || [];
    if (Array.isArray(argsList) && argsList.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>💡 分论点与因果展开逻辑链（防没话写）</span></div>${argsList.map(arg => `<div class="idea-card"><span class="idea-stance">${esc(arg.stance || '切入角度')}</span><div class="idea-claim">${esc(arg.claim || '')}</div><div class="idea-chain"><strong>逻辑链：</strong>${esc(arg.reasoning || '')}</div><div class="idea-chain"><strong>具象例子：</strong>${esc(arg.example || '')}</div></div>`).join('')}</div>`;
    }
    if (Array.isArray(data.discourse_markers) && data.discourse_markers.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>🎙️ 自然口语连接词（去背诵感）</span></div><div class="idea-card">${data.discourse_markers.map(m => `<div class="idea-chain">• ${esc(m)}</div>`).join('')}</div></div>`;
    }
    if (Array.isArray(data.useful_chunks) && data.useful_chunks.length) {
      html += renderChunkListHtml('✨ 本题高契合度地道词伙', data.useful_chunks);
    }
    box.innerHTML = html;
  }

  function extractClaudeErrorList(data) {
    const summary = String(data?.overall_summary || '');
    const markerIdx = summary.indexOf('交给 Claude 的错误清单');
    if (markerIdx !== -1) {
      return summary.slice(markerIdx).trim();
    }
    if (Array.isArray(data?.sentence_upgrades) && data.sentence_upgrades.length) {
      const lines = data.sentence_upgrades.map(u => `${u.reason || ''}｜${u.original || ''} → ${u.upgraded || ''}`);
      return '交给 Claude 的错误清单\n' + lines.join('\n');
    }
    return summary.trim();
  }

  function renderReviewOutput(data) {
    $('reviewEmptyState').classList.add('hidden');
    const box = $('reviewResultContainer');
    box.classList.remove('hidden');

    const activeDraft = getActiveDraft();
    const isSpeaking = activeDraft.taskType === 'speaking';
    const polishedText = String(data.polished_full || '').trim();

    let html = `
      <div class="overall-banner">
        <div class="band-circle">
          <span class="b-lbl">BAND</span>
          <span class="b-num">${esc((data.overall_band || '-').toString().split(' ')[0])}</span>
        </div>
        <div style="flex:1; min-width:0;">
          <div style="font-weight:800; font-size:14px; margin-bottom:4px; color:var(--ink);">预估表现：${esc(data.overall_band || '')}</div>
          <div class="overall-summary">${esc(data.overall_summary || '')}</div>
        </div>
      </div>
    `;
    if (Array.isArray(data.target_chunks_check) && data.target_chunks_check.length) {
      const allCorpus = getAllCorpusItems();
      html += `
        <div class="target-chunks-verify-card">
          <div class="tcv-header">
            <span>🎯 今日点菜的 ${data.target_chunks_check.length} 个语块用对了吗？</span>
            <span class="muted-hint" style="font-weight:500;">实战用对即自动核销为「已用熟」</span>
          </div>
          ${data.target_chunks_check.map(chk => {
            const matchedItem = allCorpus.find(x => x.id === chk.id || x.term.toLowerCase() === String(chk.term || '').toLowerCase());
            const ok = Boolean(chk.used_correctly);
            const used = Boolean(chk.used_in_draft) || ok;
            const dt = chk._autoUpgradedDate || matchedItem?.masteredDate || '';
            const itemCls = ok ? 'tcv-ok' : (used ? 'tcv-err' : '');
            const badgeHtml = ok
              ? `<span class="tcv-badge b-ok">✅ 用对了 · 已用熟${dt ? `（${esc(dt)}）` : ''}</span>`
              : (used
                ? `<span class="tcv-badge b-warn">⚠️ 有尝试但搭配需修正</span>`
                : `<span class="tcv-badge b-miss">⭕ 本篇未用上</span>`);
            return `
              <div class="tcv-item ${itemCls}">
                <div class="tcv-top">
                  <span class="tcv-term">${esc(chk.term || matchedItem?.term || '')}</span>
                  ${badgeHtml}
                </div>
                ${chk.comment ? `<div class="tcv-comment">${esc(chk.comment)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    if (Array.isArray(data.criteria) && data.criteria.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>📊 考官四维分项诊断</span></div><div class="criteria-grid-2">${data.criteria.map(c => `<div class="crit-card"><div class="crit-head"><span class="crit-name">${esc(c.label || c.code)}</span><span class="crit-score">${esc(c.band || '-')}</span></div><div class="crit-text">${esc(c.diagnosis || '')}</div></div>`).join('')}</div></div>`;
    }
    if (Array.isArray(data.sentence_upgrades) && data.sentence_upgrades.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>🔍 逐句改错对比（只改错 · 旁注同水平地道参考）</span></div>${data.sentence_upgrades.map((item, idx) => {
        const natNote = String(item.natural_note || '').trim();
        return `<div class="diff-card"><div class="diff-orig"><strong>原句：</strong>${esc(item.original || '')}</div><div class="diff-upg"><strong>改正：</strong>${esc(item.upgraded || '')}</div><div class="diff-why"><span>💡 ${esc(item.reason || '')}</span><button type="button" class="btn xs outline" data-replace-idx="${idx}">替换正文原句</button></div>${natNote ? `<div class="natural-sidenote-box" style="margin-top:7px;"><span class="ns-badge">💬 同水平地道旁注</span><span>${esc(natNote)}</span></div>` : ''}</div>`;
      }).join('')}</div>`;
    }
    if (polishedText) {
      const summaryLabel = isSpeaking
        ? '🗂️ 口语四步关键词卡（盖住草稿自己讲）'
        : '📄 展开查看参考文本';
      html += `<div class="res-section"><details class="polished-details-box" ${isSpeaking ? 'open' : ''}><summary style="cursor:pointer; font-weight:700; font-size:13px; color:var(--ink);">${summaryLabel}</summary><div class="polished-details-body">${esc(polishedText)}</div></details></div>`;
    }
    if (Array.isArray(data.extracted_chunks) && data.extracted_chunks.length) {
      html += renderChunkListHtml('🗂️ 原句修正与骨架提取（如需积累请收进看板语块库）', data.extracted_chunks);
    }

    html += `
      <div class="claude-copy-bar">
        <span class="muted-hint">Claude 有额度时发给它核对记看板：</span>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn sm teal" data-copy-claude="errors">📋 复制错误清单</button>
          <button type="button" class="btn sm outline" data-copy-claude="both">📋 复制「原文 + 错误清单」</button>
        </div>
      </div>
    `;
    box.innerHTML = html;
  }

  function renderChunkListHtml(heading, chunks, customSource) {
    return `
      <div class="res-section">
        <div class="res-sec-title">
          <span>${esc(heading)}</span>
        </div>
        ${chunks.map(ck => `
          <div class="extracted-chunk-row">
            <div>
              <div><span class="ec-term">${esc(ck.term || '')}</span><span class="ec-zh">${esc(ck.zh || '')}</span></div>
              ${ck.note ? `<div class="ec-sub">💡 ${esc(ck.note)}</div>` : ''}
              ${ck.example ? `<div class="ec-sub" style="color:var(--ink-muted);">例：${esc(ck.example)}</div>` : ''}
            </div>
            <div style="display:flex; gap:5px; flex-shrink:0;">
              ${!customSource ? `<button type="button" class="btn xs ghost" data-insert-text="${esc(ck.term || '')}">↙ 插入</button>` : ''}
              <button type="button" class="btn xs outline" data-copy-chunk="${esc((ck.term || '') + (ck.zh ? ' — ' + ck.zh : ''))}">📋 复制</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  /* ================= 7B. IELTS Personal Corpus, Today's Menu & Shell-Swap Studio ================= */
  function syncInitialCorpusMasteryFromVault() {
    if (!store.corpusProgress || typeof store.corpusProgress !== 'object') {
      store.corpusProgress = {};
    }
    if (store._corpusSync21V1) return;
    store._corpusSync21V1 = true;

    // 同步素材页已标为「能造句（12-07）」的条目为「已用熟（12-07）」
    ['ck_w_01', 'ck_w_02', 'ck_w_18', 'ck_s_06'].forEach(cid => {
      if (!store.corpusProgress[cid]) {
        store.corpusProgress[cid] = {
          status: 'mastered',
          masteredDate: '12-07',
          usedInEssayCount: 1,
          draftSentence: '',
          attempts: [],
          aiHints: [],
          updatedAt: Date.now()
        };
      } else {
        if (cid === 'ck_w_01' || cid === 'ck_w_02') {
          store.corpusProgress[cid].status = 'mastered';
        }
        if (store.corpusProgress[cid].status === 'mastered' && !store.corpusProgress[cid].masteredDate) {
          store.corpusProgress[cid].masteredDate = '12-07';
        }
      }
    });
    saveStore(true);
  }

  function ensureCorpusProgress(id, defaultStatus, defaultMasteredDate) {
    if (!store.corpusProgress || typeof store.corpusProgress !== 'object') {
      store.corpusProgress = {};
    }
    if (!store.corpusProgress[id]) {
      const isMast = defaultStatus === 'mastered';
      store.corpusProgress[id] = {
        status: isMast ? 'mastered' : 'todo',
        masteredDate: isMast ? (defaultMasteredDate || '') : '',
        usedInEssayCount: isMast ? 1 : 0,
        draftSentence: '',
        attempts: [],
        aiHints: []
      };
    }
    return store.corpusProgress[id];
  }

  function formatCorpusStatusText(item, compact) {
    if (item && item.status === 'mastered') {
      const dt = item.masteredDate ? `（${item.masteredDate}）` : '';
      return compact ? `✅ 已用熟${dt}` : `✅ 状态：已用熟${dt}（点击可改回待使用）`;
    }
    return compact ? '⏳ 待使用' : '⏳ 状态：待使用（实战用对自动升为已用熟，也可点此手动切换）';
  }

  function getAllCorpusItems() {
    const masterList = (window.StudioCorpus && Array.isArray(window.StudioCorpus.MASTER_CORPUS))
      ? window.StudioCorpus.MASTER_CORPUS
      : [];
    const customList = Array.isArray(store.customCorpus) ? store.customCorpus : [];
    const combined = [...customList, ...masterList];

    return combined.map(raw => {
      const prog = store.corpusProgress && store.corpusProgress[raw.id];
      const status = prog?.status || (raw.defaultStatus === 'mastered' ? 'mastered' : 'todo');
      const masteredDate = prog?.masteredDate || (status === 'mastered' ? (raw.defaultMasteredDate || '') : '');
      const usedInEssayCount = Number(prog?.usedInEssayCount || 0);
      const attempts = Array.isArray(prog?.attempts) ? prog.attempts : [];
      const draftSentence = typeof prog?.draftSentence === 'string' ? prog.draftSentence : '';
      const aiHints = Array.isArray(prog?.aiHints) ? prog.aiHints : [];
      const baseHints = Array.isArray(raw.topicHints) ? raw.topicHints : [];
      const defaultTags = raw.register === 'speaking'
        ? ['speaking']
        : (raw.alsoSpoken ? ['t1', 't2', 'speaking'] : ['t1', 't2']);
      return {
        id: raw.id,
        isCustom: Boolean(raw.isCustom),
        register: raw.register === 'speaking' ? 'speaking' : 'writing',
        alsoSpoken: Boolean(raw.alsoSpoken),
        taskTags: Array.isArray(raw.taskTags) && raw.taskTags.length ? raw.taskTags : defaultTags,
        matchPatterns: Array.isArray(raw.matchPatterns) ? raw.matchPatterns : [],
        shellFrame: raw.shellFrame || '',
        shellSwaps: Array.isArray(raw.shellSwaps) ? raw.shellSwaps : [],
        term: raw.term || '',
        zh: raw.zh || '',
        example: raw.example || '',
        origin: raw.origin || '',
        status,
        masteredDate,
        usedInEssayCount,
        draftSentence,
        attempts,
        allHints: [...baseHints, ...aiHints]
      };
    });
  }

  /* ---- 🎯 写前「今日点菜」选词器 + 写中「实时词干检测变绿」 + 写后自动核销 ---- */
  function getEligiblePoolsForTask(taskType) {
    const t = taskType || 't2';
    const all = getAllCorpusItems();
    let primary = [];
    let secondary = [];

    if (t === 't1') {
      primary = all.filter(it => it.taskTags.includes('t1'));
      secondary = all.filter(it => it.register === 'writing' && !it.taskTags.includes('t1'));
    } else if (t === 't2') {
      primary = all.filter(it => it.taskTags.includes('t2'));
      secondary = all.filter(it => it.register === 'writing' && !it.taskTags.includes('t2'));
    } else {
      primary = all.filter(it => it.taskTags.includes('speaking') || it.register === 'speaking' || it.alsoSpoken);
      secondary = all.filter(it => !primary.some(p => p.id === it.id));
    }
    return { primary, secondary, all };
  }

  function pickRandomFromPool(list, count, excludeSet) {
    const avail = list.filter(it => !excludeSet.has(it.id));
    const shuffled = avail.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
    const picked = shuffled.slice(0, count);
    picked.forEach(p => excludeSet.add(p.id));
    return picked.map(p => p.id);
  }

  function pickTargetChunkIdsForTask(taskType, count, excludeIds) {
    const { primary, secondary } = getEligiblePoolsForTask(taskType);
    const ex = new Set(Array.isArray(excludeIds) ? excludeIds : []);
    const result = [];

    // 1) 优先从完全匹配当前题型的「待使用 (todo)」池里挑
    const primTodo = primary.filter(it => it.status === 'todo');
    result.push(...pickRandomFromPool(primTodo, count - result.length, ex));

    // 2) 若排除旧词后不够，允许从同题型 todo 其余项补齐
    if (result.length < count && primTodo.length > result.length) {
      const keepEx = new Set(result);
      result.push(...pickRandomFromPool(primTodo, count - result.length, keepEx));
    }

    // 3) 若当前题型 todo 不足 2 个，从相近语体 todo 补充
    if (result.length < count) {
      const secTodo = secondary.filter(it => it.status === 'todo');
      result.push(...pickRandomFromPool(secTodo, count - result.length, ex));
    }

    // 4) 若所有待使用都用熟清空了，从当前题型「已用熟」里抽 2 个温故防忘
    if (result.length < count) {
      const primMast = primary.filter(it => it.status === 'mastered');
      result.push(...pickRandomFromPool(primMast, count - result.length, ex));
    }

    return result.slice(0, count);
  }

  function ensureTargetChunksOnHolder(holderObj, taskType) {
    if (!holderObj) return [];
    const allMap = new Map(getAllCorpusItems().map(it => [it.id, it]));
    let ids = Array.isArray(holderObj.targetChunkIds)
      ? holderObj.targetChunkIds.filter(id => allMap.has(id))
      : [];

    if (ids.length > 2) ids = ids.slice(0, 2);
    if (ids.length < 2) {
      const added = pickTargetChunkIdsForTask(taskType, 2 - ids.length, ids);
      ids = [...ids, ...added];
      holderObj.targetChunkIds = ids;
    }
    return ids.map(id => allMap.get(id)).filter(Boolean);
  }

  function cleanInsertableChunkSnippet(term) {
    return String(term || '')
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\+\s*[\u4e00-\u9fa5A-Za-z]+/g, '')
      .replace(/[…]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function renderTodayMenuWidget(opts) {
    const {
      holderObj,
      taskType,
      textContent,
      pillsElId,
      peekElId,
      peekStateKey,
      scopePrefix,
      allowQuickMaster,
      allowInsertToDraft,
      fromTyping
    } = opts;

    const pillsBox = $(pillsElId);
    const peekBox = $(peekElId);
    if (!pillsBox || !holderObj) return;

    const chunks = ensureTargetChunksOnHolder(holderObj, taskType);
    if (!chunks.length) {
      pillsBox.innerHTML = `<span class="muted-hint">暂无匹配语块</span>`;
      if (peekBox) peekBox.classList.add('hidden');
      return;
    }

    const matcher = (window.StudioCorpus && typeof window.StudioCorpus.doesTextMatchChunk === 'function')
      ? window.StudioCorpus.doesTextMatchChunk
      : ((txt, ck) => String(txt || '').toLowerCase().includes(String(ck.term || '').toLowerCase()));

    const activePeekId = ui[peekStateKey] || '';

    pillsBox.innerHTML = chunks.map((ck, slotIdx) => {
      const isHit = matcher(textContent, ck);
      const hitKey = `${holderObj.id || scopePrefix}::${ck.id}`;
      if (fromTyping && isHit && !ui.menuHitNotifiedKey[hitKey]) {
        ui.menuHitNotifiedKey[hitKey] = true;
        pulseDoodleBump();
        showToast(`✅ 已检测到目标语块「${ck.term}」！`);
      } else if (!isHit && ui.menuHitNotifiedKey[hitKey]) {
        delete ui.menuHitNotifiedKey[hitKey];
      }

      const isPeeking = activePeekId === ck.id;
      const mastTag = ck.status === 'mastered' ? ` <span style="opacity:0.78; font-weight:500;">(已用熟)</span>` : '';
      const quickMasterBtn = (allowQuickMaster && isHit && ck.status !== 'mastered')
        ? `<button type="button" class="menu-chip-master-btn" data-menu-master-id="${esc(ck.id)}" data-menu-scope="${esc(scopePrefix)}" title="本篇课堂练习已正确用掉，点击核销为「已用熟」">✓ 核销</button>`
        : '';

      return `
        <div class="menu-chunk-chip ${isHit ? 'is-hit' : ''} ${isPeeking ? 'is-peeking' : ''}">
          <button type="button" class="menu-chip-main" data-menu-peek-id="${esc(ck.id)}" data-menu-scope="${esc(scopePrefix)}" title="点击看 1 秒原例句与用法提醒">
            <span class="menu-chip-status">${isHit ? '✅' : '⭕'}</span>
            <span class="menu-chip-term">${esc(ck.term)}${mastTag}</span>
          </button>
          ${quickMasterBtn}
          <button type="button" class="menu-chip-swap" data-menu-swap-slot="${slotIdx}" data-menu-scope="${esc(scopePrefix)}" title="换一个待使用语块">↻</button>
        </div>
      `;
    }).join('');

    if (peekBox) {
      const peekChunk = chunks.find(c => c.id === activePeekId);
      if (!peekChunk) {
        peekBox.classList.add('hidden');
        peekBox.innerHTML = '';
      } else {
        peekBox.classList.remove('hidden');
        const insSnippet = cleanInsertableChunkSnippet(peekChunk.term);
        peekBox.innerHTML = `
          <div class="today-peek-main">
            <div class="today-peek-ex">📖 原例句：${esc(peekChunk.example || '暂无原例句')}</div>
            ${peekChunk.zh ? `<div class="today-peek-zh">💡 ${esc(peekChunk.zh)}${peekChunk.origin ? ` · 出处：${esc(peekChunk.origin)}` : ''}</div>` : ''}
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
            ${allowInsertToDraft && insSnippet ? `<button type="button" class="btn xs outline" data-menu-insert-snippet="${esc(insSnippet)}">↙ 插入词干</button>` : ''}
            <button type="button" class="btn xs ghost" data-menu-close-peek="${esc(scopePrefix)}">收起 ✕</button>
          </div>
        `;
      }
    }
  }

  function renderWritingTodayMenu(fromTyping) {
    const d = getActiveDraft();
    if (!d) return;
    renderTodayMenuWidget({
      holderObj: d,
      taskType: d.taskType || 't2',
      textContent: d.draft || '',
      pillsElId: 'todayMenuPills',
      peekElId: 'todayMenuPeek',
      peekStateKey: 'writingMenuPeekId',
      scopePrefix: 'writing',
      allowQuickMaster: false,
      allowInsertToDraft: true,
      fromTyping: Boolean(fromTyping)
    });
  }

  function renderNotebookTodayMenu(fromTyping) {
    if (!$('nbTodayMenuPills')) return;
    const ch = getActiveNotebookChapter();
    const page = getActiveNotebookPage();
    if (!ch || !page) return;
    normalizeNotebookPageSections(page);
    const kind = ch.kind === 't2' ? 't2' : 't1';
    renderTodayMenuWidget({
      holderObj: page,
      taskType: kind,
      textContent: page.content || '',
      pillsElId: 'nbTodayMenuPills',
      peekElId: 'nbTodayMenuPeek',
      peekStateKey: 'nbMenuPeekId',
      scopePrefix: 'notebook',
      allowQuickMaster: true,
      allowInsertToDraft: false,
      fromTyping: Boolean(fromTyping)
    });
  }

  function swapMenuChunkSlot(scopePrefix, slotIdx) {
    const isNb = scopePrefix === 'notebook';
    const holder = isNb ? getActiveNotebookPage() : getActiveDraft();
    const taskType = isNb ? (getActiveNotebookChapter().kind === 't2' ? 't2' : 't1') : (holder.taskType || 't2');
    ensureTargetChunksOnHolder(holder, taskType);
    const currentIds = Array.isArray(holder.targetChunkIds) ? holder.targetChunkIds.slice() : [];
    const replacement = pickTargetChunkIdsForTask(taskType, 1, currentIds);
    if (replacement.length) {
      const oldId = currentIds[slotIdx];
      currentIds[slotIdx] = replacement[0];
      holder.targetChunkIds = currentIds;
      holder.updatedAt = Date.now();
      const peekKey = isNb ? 'nbMenuPeekId' : 'writingMenuPeekId';
      if (ui[peekKey] === oldId) ui[peekKey] = '';
      saveStore();
      if (isNb) renderNotebookTodayMenu(false);
      else renderWritingTodayMenu(false);
    } else {
      showToast('当前题型没有其他可替换的语块啦');
    }
  }

  function refreshAllMenuChunks(scopePrefix) {
    const isNb = scopePrefix === 'notebook';
    const holder = isNb ? getActiveNotebookPage() : getActiveDraft();
    const taskType = isNb ? (getActiveNotebookChapter().kind === 't2' ? 't2' : 't1') : (holder.taskType || 't2');
    const prevIds = Array.isArray(holder.targetChunkIds) ? holder.targetChunkIds : [];
    holder.targetChunkIds = pickTargetChunkIdsForTask(taskType, 2, prevIds);
    holder.updatedAt = Date.now();
    ui[isNb ? 'nbMenuPeekId' : 'writingMenuPeekId'] = '';
    saveStore();
    if (isNb) renderNotebookTodayMenu(false);
    else renderWritingTodayMenu(false);
    showToast('🎯 已为你换了一组今日必用语块');
  }

  function markChunkMasteredWithTodayDate(chunkId) {
    const all = getAllCorpusItems();
    const target = all.find(x => x.id === chunkId);
    if (!target) return null;
    const prog = ensureCorpusProgress(chunkId, target.status, target.masteredDate);
    const dt = shortMonthDayStr();
    prog.status = 'mastered';
    prog.masteredDate = prog.masteredDate || dt;
    prog.usedInEssayCount = (prog.usedInEssayCount || 0) + 1;
    prog.updatedAt = Date.now();
    return { term: target.term, date: prog.masteredDate };
  }

  function applyReviewTargetChunksAutoMastery(draftObj, reviewData) {
    if (!reviewData || !Array.isArray(reviewData.target_chunks_check)) return [];
    const all = getAllCorpusItems();
    const upgradedNames = [];

    reviewData.target_chunks_check.forEach(entry => {
      if (!entry || !entry.used_correctly) return;
      const hit = all.find(x =>
        (entry.id && x.id === entry.id) ||
        (entry.term && x.term.toLowerCase() === String(entry.term).trim().toLowerCase())
      );
      if (!hit) return;
      const wasTodo = hit.status !== 'mastered';
      const res = markChunkMasteredWithTodayDate(hit.id);
      if (res) {
        entry._autoUpgradedDate = res.date;
        if (wasTodo) upgradedNames.push(res.term);
      }
    });

    updateCorpusBadges();
    renderWritingTodayMenu(false);
    return upgradedNames;
  }

  function getCorpusRegisterBadgeHtml(item) {
    if (item.register === 'speaking') {
      return `<span class="reg-tag reg-speaking">🗣️ 口语化</span>`;
    }
    if (item.alsoSpoken) {
      return `<span class="reg-tag reg-both">✒️ 写作（口语也能用）</span>`;
    }
    return `<span class="reg-tag reg-writing">✒️ 写作书面</span>`;
  }

  function updateCorpusBadges() {
    const all = getAllCorpusItems();
    const todoCount = all.filter(it => it.status === 'todo').length;
    const masteredCount = all.length - todoCount;

    const badge = $('corpusTodoBadge');
    if (badge) badge.textContent = String(todoCount);

    const summary = $('corpusProgressSummary');
    if (summary) summary.textContent = `已用熟 ${masteredCount} / ${all.length}（待使用 ${todoCount}）`;

    // Update counts on filter tabs
    const regTabs = $('corpusRegisterTabs');
    if (regTabs) {
      const nAll = all.length;
      const nWriting = all.filter(it => it.register === 'writing').length;
      const nBoth = all.filter(it => it.register === 'writing' && it.alsoSpoken).length;
      const nSpeaking = all.filter(it => it.register === 'speaking').length;
      const lblMap = {
        all: `全部 (${nAll})`,
        writing: `✒️ 写作 (${nWriting})`,
        both: `🔁 口语也能用 (${nBoth})`,
        speaking: `🗣️ 纯口语 (${nSpeaking})`
      };
      regTabs.querySelectorAll('[data-creg]').forEach(btn => {
        const k = btn.dataset.creg;
        if (lblMap[k]) btn.textContent = lblMap[k];
      });
    }
  }

  function getFilteredCorpusItems() {
    const q = (ui.corpusSearch || '').trim().toLowerCase();
    return getAllCorpusItems().filter(it => {
      if (ui.corpusRegFilter === 'writing' && it.register !== 'writing') return false;
      if (ui.corpusRegFilter === 'both' && !(it.register === 'writing' && it.alsoSpoken)) return false;
      if (ui.corpusRegFilter === 'speaking' && it.register !== 'speaking') return false;

      if (ui.corpusStatusFilter === 'todo' && it.status !== 'todo') return false;
      if (ui.corpusStatusFilter === 'mastered' && it.status !== 'mastered') return false;

      if (q) {
        const hay = `${it.term} ${it.zh} ${it.origin} ${it.example}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function syncIeltsSubView() {
    const sub = store.ieltsSubView || 'writing';
    const isWriting = sub === 'writing';
    const isCorpus = sub === 'corpus';
    const isErrLog = sub === 'errlog';
    const isNotebook = sub === 'notebook';
    const d = getActiveDraft();

    document.querySelectorAll('.task-btn').forEach(b => {
      if (isCorpus) {
        b.classList.toggle('active', b.dataset.task === 'corpus');
      } else if (isErrLog) {
        b.classList.toggle('active', b.dataset.task === 'errlog');
      } else if (isNotebook) {
        b.classList.toggle('active', b.dataset.task === 'notebook');
      } else {
        b.classList.toggle('active', b.dataset.task === d.taskType);
      }
    });

    if ($('ieltsBandSelectorWrap')) $('ieltsBandSelectorWrap').classList.toggle('hidden', isNotebook || isErrLog);

    if ($('ieltsWritingStudio')) $('ieltsWritingStudio').classList.toggle('hidden', !isWriting);
    if ($('ieltsDraftSubbarRight')) $('ieltsDraftSubbarRight').classList.toggle('hidden', !isWriting);
    if ($('untangleLoomCard')) $('untangleLoomCard').classList.toggle('hidden', !isWriting);

    if ($('ieltsCorpusStudio')) $('ieltsCorpusStudio').classList.toggle('hidden', !isCorpus);
    if ($('ieltsCorpusSubbarRight')) $('ieltsCorpusSubbarRight').classList.toggle('hidden', !isCorpus);

    if ($('ieltsErrLogStudio')) $('ieltsErrLogStudio').classList.toggle('hidden', !isErrLog);
    if ($('ieltsErrLogSubbarRight')) $('ieltsErrLogSubbarRight').classList.toggle('hidden', !isErrLog);

    if ($('ieltsNotebookStudio')) $('ieltsNotebookStudio').classList.toggle('hidden', !isNotebook);
    if ($('ieltsNotebookSubbarRight')) $('ieltsNotebookSubbarRight').classList.toggle('hidden', !isNotebook);

    updateCorpusBadges();
    updateErrorLogBadge();
    if (isCorpus) {
      renderCorpusStudio(false);
    } else if (isErrLog) {
      renderErrorLogStudio();
    } else if (isNotebook) {
      renderNotebookStudio();
    }
  }

  function renderCorpusStudio(preserveRightState) {
    updateCorpusBadges();
    const filtered = getFilteredCorpusItems();
    const all = getAllCorpusItems();

    if (!ui.activeCorpusId || !all.some(x => x.id === ui.activeCorpusId)) {
      const firstTodo = filtered.find(x => x.status === 'todo') || filtered[0] || all[0];
      if (firstTodo) {
        ui.activeCorpusId = firstTodo.id;
        preserveRightState = false;
      }
    }

    renderCorpusList(filtered);
    renderCorpusFocusPanel(preserveRightState);
  }

  function renderCorpusList(filtered) {
    const box = $('corpusItemsList');
    if (!box) return;
    box.classList.toggle('mask-en', Boolean(ui.corpusMaskTerm));

    if (!filtered.length) {
      box.innerHTML = `<div class="empty-state" style="padding:28px 14px;"><p>当前筛选条件下没有匹配的语块。</p></div>`;
      return;
    }

    box.innerHTML = filtered.map(it => {
      const activeCls = it.id === ui.activeCorpusId ? 'active' : '';
      const statusCls = it.status === 'mastered' ? 'is-mastered' : 'is-todo';
      const statusTxt = formatCorpusStatusText(it, true);
      const alsoSpokenText = (it.register === 'writing' && it.alsoSpoken)
        ? `<span style="font-size:12px; color:var(--amber-ink); font-weight:600;">（口语也能用）</span>`
        : '';
      const attemptInfo = it.attempts.length ? ` · 已练 ${it.attempts.length} 次` : '';

      return `
        <div class="corpus-item-row ${activeCls}" data-select-corpus="${esc(it.id)}" role="option" aria-selected="${it.id === ui.activeCorpusId}">
          <div class="corpus-item-main">
            <div class="corpus-item-term-line">
              <span class="corpus-item-term">${esc(it.term)}</span>
              ${alsoSpokenText}
            </div>
            ${it.zh ? `<div class="corpus-item-zh">${esc(it.zh)}</div>` : ''}
            <div class="corpus-item-meta">
              ${getCorpusRegisterBadgeHtml(it)}
              ${it.origin ? `<span>📌 ${esc(it.origin)}</span>` : ''}
              ${attemptInfo ? `<span>${esc(attemptInfo)}</span>` : ''}
            </div>
          </div>
          <button type="button" class="mini-status-pill ${statusCls}" data-toggle-corpus-status="${esc(it.id)}" title="点击切换「待使用 / 已用熟」">${esc(statusTxt)}</button>
        </div>
      `;
    }).join('');
  }

  function selectCorpusItem(id, autoFocusInput) {
    if (!id) return;
    const switched = ui.activeCorpusId !== id;
    ui.activeCorpusId = id;
    if (switched) {
      ui.hideCorpusExample = false;
      ui.showHints = false;
      ui.showHistory = false;
    }
    renderCorpusStudio(true);
    if (window.innerWidth <= 760 && $('corpusFocusHead')) {
      $('corpusFocusHead').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (autoFocusInput && $('corpusSentenceInput') && window.innerWidth > 760) {
      $('corpusSentenceInput').focus();
    }
  }

  function formatShellFrameRichHtml(frameStr) {
    return esc(frameStr || '').replace(/\[([^\]]+)\]/g, '<span class="shell-slot-tag">[$1]</span>');
  }

  function fillShellFrameIntoCorpusInput(item) {
    if (!item || !$('corpusSentenceInput')) return;
    const frame = (window.StudioCorpus && typeof window.StudioCorpus.getShellFrameForChunk === 'function')
      ? window.StudioCorpus.getShellFrameForChunk(item)
      : (item.shellFrame || item.example || '');
    if (!frame) return;

    const inp = $('corpusSentenceInput');
    inp.value = frame;
    const prog = ensureCorpusProgress(item.id, item.status, item.masteredDate);
    prog.draftSentence = frame;
    prog.updatedAt = Date.now();
    saveStore();

    inp.focus();
    // 自动高亮选中第一个 [ ... ] 槽位，直接敲键盘即可替换！
    const firstBracketMatch = frame.match(/\[[^\]]+\]/);
    if (firstBracketMatch && typeof firstBracketMatch.index === 'number') {
      inp.setSelectionRange(firstBracketMatch.index, firstBracketMatch.index + firstBracketMatch[0].length);
    }
  }

  function renderCorpusFocusPanel(preserveRightState) {
    const all = getAllCorpusItems();
    const item = all.find(x => x.id === ui.activeCorpusId);
    if (!item) return;

    if (!preserveRightState) {
      ui.hideCorpusExample = false;
      ui.showHints = false;
      ui.showHistory = false;
    }

    $('corpusFocusBadges').innerHTML = `
      ${getCorpusRegisterBadgeHtml(item)}
      ${item.origin ? `<span class="origin-pill">📖 出处：${esc(item.origin)}</span>` : ''}
    `;

    const stBtn = $('btnToggleCorpusStatus');
    const isMastered = item.status === 'mastered';
    stBtn.classList.toggle('is-mastered', isMastered);
    stBtn.textContent = formatCorpusStatusText(item, false);

    const delBtn = $('btnDeleteCustomCorpus');
    if (delBtn) delBtn.classList.toggle('hidden', !item.isCustom);

    const termEl = $('corpusFocusTerm');
    termEl.innerHTML = `${esc(item.term)}${(item.register === 'writing' && item.alsoSpoken) ? '<span class="also-spoken-inline">（口语也能用）</span>' : ''}`;
    $('corpusFocusZh').textContent = item.zh || '对照下方原例句与挖空句架，换 1–2 个你熟悉的词即可轻松掌握。';

    const exEl = $('corpusFocusExample');
    const peekBtn = $('btnPeekCorpusExample');
    if (item.example) {
      peekBtn.classList.remove('hidden');
      exEl.textContent = `📖 原例句：${item.example}`;
      exEl.classList.toggle('hidden', Boolean(ui.hideCorpusExample));
      peekBtn.textContent = ui.hideCorpusExample ? '👁️ 显示原例句' : '🙈 遮住例句盲测';
    } else {
      peekBtn.classList.add('hidden');
      exEl.classList.add('hidden');
    }

    // 🐚 换壳改写句架与熟悉替换词胶囊
    const shellFrameEl = $('corpusShellFrameText');
    const shellSwapsEl = $('corpusShellSwapsList');
    if (shellFrameEl) {
      const frameStr = (window.StudioCorpus && typeof window.StudioCorpus.getShellFrameForChunk === 'function')
        ? window.StudioCorpus.getShellFrameForChunk(item)
        : (item.shellFrame || item.example || '');
      shellFrameEl.innerHTML = formatShellFrameRichHtml(frameStr);
    }
    if (shellSwapsEl) {
      const swaps = (window.StudioCorpus && typeof window.StudioCorpus.getShellSwapsForChunk === 'function')
        ? window.StudioCorpus.getShellSwapsForChunk(item)
        : (item.shellSwaps || []);
      shellSwapsEl.innerHTML = swaps.map(sw =>
        `<button type="button" class="shell-swap-chip" data-pick-shell-swap="${esc(sw)}" title="点击填入句架并参考该熟悉词改写">${esc(sw)}</button>`
      ).join('');
    }

    // Hints
    const hintsBox = $('corpusHintsList');
    const toggleHintsBtn = $('btnToggleCorpusHints');
    hintsBox.classList.toggle('hidden', !ui.showHints);
    toggleHintsBtn.textContent = ui.showHints
      ? '🔼 收起话题情境提示'
      : '💡 展开更多写作/口语话题提示';

    if (item.allHints.length) {
      hintsBox.innerHTML = item.allHints.map(h => `<div class="corpus-hint-item">${esc(h)}</div>`).join('');
    } else {
      hintsBox.innerHTML = `<div class="corpus-hint-item">点击右上角「✨ 让 AI 换几个新话题」即可按雅思写作/口语高频考题生成造句思路提醒。</div>`;
    }

    // Input draft sentence
    const inp = $('corpusSentenceInput');
    if (inp && document.activeElement !== inp) {
      inp.value = item.draftSentence || '';
    }

    // Grade result for this chunk
    const latestGrade = ui.latestCorpusGradeById[item.id];
    renderCorpusGradeCard(item, latestGrade);

    // Past history
    const histTitle = $('corpusHistoryTitle');
    const histChevron = $('corpusHistoryChevron');
    const histList = $('corpusHistoryList');
    if (histTitle) histTitle.textContent = `📜 我之前造过的句子 (${item.attempts.length})`;
    if (histChevron) histChevron.textContent = ui.showHistory ? '收起 ▴' : '展开 ▾';
    if (histList) {
      histList.classList.toggle('hidden', !ui.showHistory);
      if (!item.attempts.length) {
        histList.innerHTML = `<div class="muted-hint" style="padding:4px 2px;">还没有历史判分记录，在上方造第一句试试吧。</div>`;
      } else {
        histList.innerHTML = item.attempts.map(att => {
          const tag = att.verdict === 'pass' ? '✅ 通过' : (att.verdict === 'minor_error' ? '⚠️ 有小语法错' : '❌ 语块需修正');
          const changed = att.corrected && att.corrected.trim() && att.corrected.trim() !== (att.sentence || '').trim();
          return `
            <div class="history-attempt-card">
              <div class="history-attempt-top">
                <strong>${tag}</strong>
                <span>${esc(att.date || '')}</span>
              </div>
              <div style="color:var(--ink); white-space:pre-line;"><strong>我写：</strong>${esc(att.sentence || '')}</div>
              ${changed ? `<div style="color:var(--upgrade-ink); margin-top:3px; white-space:pre-line;"><strong>改错：</strong>${esc(att.corrected)}</div>` : ''}
              ${att.feedback ? `<div style="color:var(--ink-secondary); margin-top:3px; white-space:pre-line;">${esc(att.feedback)}</div>` : ''}
              ${att.natural_note ? `<div class="natural-sidenote-box" style="margin-top:5px; white-space:pre-line;"><span class="ns-badge">💬 同水平地道旁注</span><span>${esc(att.natural_note)}</span></div>` : ''}
            </div>
          `;
        }).join('');
      }
    }
  }

  function renderCorpusGradeCard(item, grade) {
    const box = $('corpusGradeResult');
    if (!box) return;
    if (!grade) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    box.classList.remove('hidden');

    const verdict = grade.verdict || 'minor_error';
    const bannerCls = verdict === 'pass' ? 'v-pass' : (verdict === 'wrong_usage' ? 'v-wrong' : 'v-minor');
    const bannerIcon = verdict === 'pass' ? '✅' : (verdict === 'wrong_usage' ? '❌' : '⚠️');
    const bannerLabel = grade.score_label || (
      verdict === 'pass'
        ? '通过（可标为「已用熟」）'
        : (verdict === 'wrong_usage' ? '语块用法需修正' : '语块用对，但句中有小语法错')
    );

    const origTrim = (grade._userSentence || '').trim();
    const corrTrim = (grade.corrected || '').trim();
    const hasDiff = corrTrim && corrTrim !== origTrim;

    box.innerHTML = `
      <div class="verdict-banner ${bannerCls}">
        <span>${bannerIcon} ${esc(bannerLabel)}</span>
        ${item.status !== 'mastered' ? `<button type="button" class="btn xs teal" data-mark-mastered-next="${esc(item.id)}">✅ 标为「已用熟」并练下一个</button>` : `<button type="button" class="btn xs outline" data-jump-next-corpus="1">⏭️ 抽下一个</button>`}
      </div>

      ${grade.chunk_check ? `<div style="font-size:13px; font-weight:600; color:var(--ink);">🔎 语块核查：${esc(grade.chunk_check)}</div>` : ''}

      <div class="grade-sentence-compare">
        <div class="grade-orig-line"><strong>你的造句：</strong>${esc(origTrim)}</div>
        ${hasDiff
          ? `<div class="grade-corr-line"><strong>只改错后：</strong>${esc(corrTrim)}</div>`
          : `<div class="grade-corr-line">✨ 原句零语法与搭配硬伤，一字无需改动！</div>`}
      </div>

      ${(grade.natural_note && String(grade.natural_note).trim()) ? `
        <div class="natural-sidenote-box">
          <span class="ns-badge">💬 同水平更地道旁注（非错 · 顺口参考）</span>
          <span>${esc(String(grade.natural_note).trim())}</span>
        </div>
      ` : ''}

      ${grade.feedback ? `<div class="grade-feedback-text">${esc(grade.feedback)}</div>` : ''}

      ${grade.error_line_for_claude ? `
        <div class="grade-claude-line">
          <span>${esc(grade.error_line_for_claude)}</span>
          <button type="button" class="btn xs ghost" data-copy-corpus-claude="${esc(grade.error_line_for_claude)}">📋 复制错误条</button>
        </div>
      ` : ''}

      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding-top:4px; border-top:1px dashed var(--border);">
        ${grade._autoLogged
          ? `<span class="muted-hint">📒 已按今日日期自动记入「纠错复盘本」</span><button type="button" class="btn xs ghost" data-goto-errlog="1">查看复盘本 →</button>`
          : `<span class="muted-hint">这条无语法错，未自动记入错题</span><button type="button" class="btn xs ghost" data-save-pass-errlog="${esc(item.id)}">📒 也收进复盘本</button>`}
      </div>
    `;
  }

  function toggleCorpusItemStatus(id, forceStatus) {
    const all = getAllCorpusItems();
    const target = all.find(x => x.id === id);
    if (!target) return;
    const prog = ensureCorpusProgress(id, target.status, target.masteredDate);
    const next = forceStatus || (prog.status === 'mastered' ? 'todo' : 'mastered');
    prog.status = next;
    if (next === 'mastered') {
      prog.masteredDate = prog.masteredDate || shortMonthDayStr();
    } else {
      prog.masteredDate = '';
    }
    prog.updatedAt = Date.now();
    saveStore();
    renderCorpusStudio(true);
    renderWritingTodayMenu(false);
    renderNotebookTodayMenu(false);
    if (next === 'mastered') {
      pulseDoodleBump();
      showToast(`✅ 已标为「已用熟（${prog.masteredDate}）」：${target.term}`);
    } else {
      showToast(`⏳ 已改回「待使用」：${target.term}`);
    }
  }

  function pickNextCorpusItem(poolMode) {
    const all = getAllCorpusItems();
    if (!all.length) return;
    let pool = [];
    if (poolMode === 'mastered') {
      pool = all.filter(x => x.status === 'mastered' && x.id !== ui.activeCorpusId);
      if (!pool.length) pool = all.filter(x => x.status === 'mastered');
      if (!pool.length) {
        showToast('目前还没有标为「已用熟」的条目，先从「待使用」开始吧！');
        return;
      }
      // Reset status filter if it was hiding mastered
      if (ui.corpusStatusFilter === 'todo') {
        ui.corpusStatusFilter = 'all';
        $('corpusStatusTabs')?.querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b.dataset.cst === 'all'));
      }
    } else {
      const filteredTodos = getFilteredCorpusItems().filter(x => x.status === 'todo' && x.id !== ui.activeCorpusId);
      pool = filteredTodos.length ? filteredTodos : all.filter(x => x.status === 'todo' && x.id !== ui.activeCorpusId);
      if (!pool.length) pool = all.filter(x => x.status === 'todo');
      if (!pool.length) {
        showToast('🎉 太棒了！所有语块都已核销为「已用熟」，已随机抽一个供你防遗忘复查');
        pool = all.filter(x => x.id !== ui.activeCorpusId);
      }
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)] || all[0];
    selectCorpusItem(chosen.id, true);
    showToast(poolMode === 'mastered' ? `🔄 防忘抽查：试着换壳「${chosen.term}」` : `🎲 已抽取：${chosen.term}`);
  }

  function runCorpusSentenceGrade() {
    const all = getAllCorpusItems();
    const item = all.find(x => x.id === ui.activeCorpusId);
    if (!item) return;

    const sentence = ($('corpusSentenceInput').value || '').trim();
    if (!sentence) {
      showToast('请先写下你造的英文句子再提交判分');
      $('corpusSentenceInput').focus();
      return;
    }

    const d = getActiveDraft();
    const promptText = Prompts.buildCorpusCheckPrompt({
      term: item.term,
      register: item.register,
      alsoSpoken: item.alsoSpoken,
      zh: item.zh,
      example: item.example,
      origin: item.origin,
      sentence,
      targetBand: d.targetBand || '6.0-6.5'
    });

    runAiWorkflow({
      title: `语块造句判分 · ${item.term}`,
      promptText,
      imageDataUrl: '',
      loadingEl: $('corpusLoadingBox'),
      loadingTextEl: $('corpusLoadingText'),
      loadingMsg: '正在按只改错规则核查语块用法与语法...',
      onSuccess: parsed => {
        const hasError = parsed.verdict !== 'pass' ||
          (parsed.corrected && parsed.corrected.trim() && parsed.corrected.trim() !== sentence.trim());
        const gradeObj = Object.assign({}, parsed, { _userSentence: sentence, _autoLogged: hasError });
        ui.latestCorpusGradeById[item.id] = gradeObj;

        const prog = ensureCorpusProgress(item.id, item.status);
        prog.updatedAt = Date.now();
        prog.attempts = Array.isArray(prog.attempts) ? prog.attempts : [];
        prog.attempts.unshift({
          sentence,
          corrected: parsed.corrected || sentence,
          verdict: parsed.verdict || 'minor_error',
          score_label: parsed.score_label || '',
          feedback: parsed.feedback || '',
          natural_note: parsed.natural_note || '',
          date: todayStr() + ' ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        });
        if (prog.attempts.length > 20) prog.attempts.length = 20;

        if (hasError) {
          recordErrorLogUnit({
            date: todayStr(),
            kind: 'corpus',
            kindLabel: '语块造句',
            topic: item.term,
            context: item.origin || (item.register === 'speaking' ? '口语语块' : '写作语块'),
            original: sentence,
            corrected: parsed.corrected || sentence,
            reason: parsed.feedback || parsed.error_line_for_claude || parsed.chunk_check || '',
            naturalNote: parsed.natural_note || ''
          });
        }

        saveStore();
        updateErrorLogBadge();
        renderCorpusStudio(true);
        if (parsed.verdict === 'pass') {
          pulseDoodleBump();
          showToast('✅ 换壳改写无误！可点「标为已用熟」或等写作文实战自动核销');
        } else {
          showToast('📝 判分完成，请查看下方改错点');
        }
      }
    });
  }

  function runCorpusAiHints() {
    const all = getAllCorpusItems();
    const item = all.find(x => x.id === ui.activeCorpusId);
    if (!item) return;

    const promptText = Prompts.buildCorpusHintPrompt({
      term: item.term,
      register: item.register,
      alsoSpoken: item.alsoSpoken,
      zh: item.zh,
      example: item.example
    });

    runAiWorkflow({
      title: `雅思话题造句思路提醒 · ${item.term}`,
      promptText,
      imageDataUrl: '',
      loadingEl: $('corpusLoadingBox'),
      loadingTextEl: $('corpusLoadingText'),
      loadingMsg: '正在结合雅思写作与口语话题生成造句情境...',
      onSuccess: parsed => {
        const freshHints = Array.isArray(parsed.hints) ? parsed.hints.filter(Boolean) : [];
        if (!freshHints.length) {
          showToast('未解析到新的话题提醒');
          return;
        }
        const prog = ensureCorpusProgress(item.id, item.status);
        prog.updatedAt = Date.now();
        prog.aiHints = freshHints;
        ui.showHints = true;
        saveStore();
        renderCorpusFocusPanel(true);
        showToast('💡 已为你更新 3 个雅思话题造句情境！');
      }
    });
  }

  /* ================= 7C. Dated Error & Knowledge-Point Copy Log ================= */
  function extractErrorTopicFromReason(reasonStr, fallbackTopic) {
    const s = String(reasonStr || '').trim();
    // Match leading code + short name, e.g. "W7 时态与冠词：..." or "S5 时态：..."
    const m = s.match(/^([WS]\d+\s*[^：:|｜\n]{1,14})/i);
    if (m && m[1]) return m[1].trim();
    return fallbackTopic || '语法与表达纠错';
  }

  function recordErrorLogUnit(opts) {
    if (!Array.isArray(store.errorLog)) store.errorLog = [];
    const date = (opts.date || todayStr()).slice(0, 10);
    const kind = opts.kind || 'corpus';
    const kindLabel = opts.kindLabel || '语块造句';
    const topic = String(opts.topic || '').trim();
    if (!topic) return;
    const context = String(opts.context || '').trim();
    const original = String(opts.original || '').trim();
    const corrected = String(opts.corrected || '').trim();
    const reason = String(opts.reason || '').trim();
    const naturalNote = String(opts.naturalNote || '').trim();
    if (!original && !reason) return;

    const unitKey = `${date}::${kind}::${topic.toLowerCase()}`;
    let existing = store.errorLog.find(u => u.key === unitKey);
    const rec = { original, corrected, reason, naturalNote };

    if (existing) {
      existing.records = Array.isArray(existing.records) ? existing.records : [];
      const dupIdx = existing.records.findIndex(r => r.original === original && r.corrected === corrected);
      if (dupIdx !== -1) {
        existing.records[dupIdx] = rec;
      } else {
        existing.records.push(rec);
      }
      if (context && !existing.context) existing.context = context;
      existing.updatedAt = Date.now();
    } else {
      store.errorLog.unshift({
        id: uid('err'),
        key: unitKey,
        date,
        kind,
        kindLabel,
        topic,
        context,
        records: [rec],
        updatedAt: Date.now()
      });
    }
  }

  function recordReviewErrorsToLog(draftObj, reviewData) {
    if (!reviewData || !Array.isArray(reviewData.sentence_upgrades) || !reviewData.sentence_upgrades.length) return;
    const kind = draftObj.taskType || 't2';
    const kindLabelMap = { t1: 'Task 1 小作文', t2: 'Task 2 大作文', speaking: '口语练习' };
    const kindLabel = kindLabelMap[kind] || '写作练习';
    const qShort = String(draftObj.question || '').replace(/\s+/g, ' ').trim().slice(0, 26);

    reviewData.sentence_upgrades.forEach(u => {
      if (!u || (!u.original && !u.upgraded)) return;
      const topic = extractErrorTopicFromReason(u.reason, `${kindLabel}句子纠错`);
      recordErrorLogUnit({
        date: todayStr(),
        kind,
        kindLabel,
        topic,
        context: qShort,
        original: u.original || '',
        corrected: u.upgraded || '',
        reason: u.reason || '',
        naturalNote: u.natural_note || ''
      });
    });
  }

  function backfillExistingErrorsToLog() {
    if (!Array.isArray(store.errorLog)) store.errorLog = [];
    if (store._errLogBackfilled) return;
    store._errLogBackfilled = true;

    // Backfill any past corpus attempts with errors
    const allCorpus = getAllCorpusItems();
    allCorpus.forEach(item => {
      (item.attempts || []).forEach(att => {
        const orig = (att.sentence || '').trim();
        const corr = (att.corrected || '').trim();
        if (att.verdict !== 'pass' || (corr && corr !== orig)) {
          const dt = String(att.date || todayStr()).slice(0, 10);
          recordErrorLogUnit({
            date: dt,
            kind: 'corpus',
            kindLabel: '语块造句',
            topic: item.term,
            context: item.origin || '',
            original: orig,
            corrected: corr || orig,
            reason: att.feedback || '',
            naturalNote: att.natural_note || ''
          });
        }
      });
    });
    saveStore();
  }

  function formatErrorLogUnitText(unit) {
    const ctxPart = unit.context ? `（${unit.context}）` : '';
    const lines = [`【${unit.date} · ${unit.kindLabel || '纠错复盘'}】${unit.topic}${ctxPart}`];
    const recs = Array.isArray(unit.records) ? unit.records : [];
    recs.forEach((r, idx) => {
      const prefix = recs.length > 1 ? `(${idx + 1}) ` : '';
      if (r.original) lines.push(`${prefix}原句：${r.original}`);
      if (r.corrected && r.corrected !== r.original) {
        lines.push(`${prefix}改错：${r.corrected}`);
      }
      if (r.reason) lines.push(`${prefix}错因：${r.reason}`);
      if (r.naturalNote) lines.push(`${prefix}同级地道旁注：${r.naturalNote}`);
    });
    return lines.join('\n');
  }

  function updateErrorLogBadge() {
    const list = Array.isArray(store.errorLog) ? store.errorLog : [];
    const badge = $('errorLogCountBadge');
    if (badge) badge.textContent = String(list.length);
  }

  function getFilteredErrorLogUnits() {
    const list = Array.isArray(store.errorLog) ? store.errorLog : [];
    const q = (ui.errLogSearch || '').trim().toLowerCase();
    return list.filter(u => {
      if (ui.errLogDateFilter && ui.errLogDateFilter !== 'all' && u.date !== ui.errLogDateFilter) return false;
      if (ui.errLogKindFilter === 'corpus' && u.kind !== 'corpus') return false;
      if (ui.errLogKindFilter === 'writing' && u.kind === 'corpus') return false;
      if (q) {
        const text = formatErrorLogUnitText(u).toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  function renderErrorLogStudio() {
    updateErrorLogBadge();
    const all = Array.isArray(store.errorLog) ? store.errorLog : [];
    const dateSel = $('errLogDateSelect');
    if (dateSel) {
      const today = todayStr();
      const dates = Array.from(new Set(all.map(u => u.date).filter(Boolean))).sort().reverse();
      if (!dates.includes(today)) dates.unshift(today);
      const prev = ui.errLogDateFilter || 'all';
      dateSel.innerHTML = `<option value="all" ${prev === 'all' ? 'selected' : ''}>📅 全部日期 (${all.length})</option>` +
        dates.map(dt => {
          const cnt = all.filter(u => u.date === dt).length;
          const lbl = dt === today ? `📅 今天 · ${dt} (${cnt})` : `📅 ${dt} (${cnt})`;
          return `<option value="${esc(dt)}" ${prev === dt ? 'selected' : ''}>${esc(lbl)}</option>`;
        }).join('');
      if (prev !== 'all' && !dates.includes(prev)) {
        ui.errLogDateFilter = 'all';
        dateSel.value = 'all';
      }
    }

    const filtered = getFilteredErrorLogUnits();
    const box = $('errLogCardsList');
    if (!box) return;

    if (!filtered.length) {
      box.innerHTML = `
        <div class="empty-state" style="padding:34px 16px;">
          <div class="empty-emblem">📒</div>
          <h3>当前还没有纠错记录</h3>
          <p>在「🧩 语块库 &amp; 造句判分」或「考官四维精修」里练习出现的错句，都会自动带上日期按语块/知识点整理到这里，方便你随时一键复制去复盘打卡。</p>
        </div>
      `;
      return;
    }

    box.innerHTML = filtered.map(u => {
      const copyBlock = formatErrorLogUnitText(u);
      const isCorpus = u.kind === 'corpus';
      const kindBadge = isCorpus
        ? `<span class="reg-tag reg-both">🧩 ${esc(u.kindLabel || '语块造句')}</span>`
        : `<span class="reg-tag reg-writing">✒️ ${esc(u.kindLabel || '写作/口语')}</span>`;

      return `
        <div class="errlog-unit-card">
          <div class="errlog-unit-head">
            <div class="errlog-unit-meta">
              <span class="errlog-date-tag">${esc(u.date)}</span>
              ${kindBadge}
              <span class="errlog-topic-title">${esc(u.topic)}</span>
              ${u.context ? `<span class="muted-hint">· ${esc(u.context)}</span>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <button type="button" class="btn sm teal" data-copy-errunit="${esc(u.id)}">📋 一键复制这条</button>
              <button type="button" class="btn xs ghost danger-text" data-del-errunit="${esc(u.id)}" title="删除这条记录">✕</button>
            </div>
          </div>
          <pre class="errlog-copy-preview">${esc(copyBlock)}</pre>
        </div>
      `;
    }).join('');
  }

  /* ================= 7D. Classroom Exercise Notebook (W1-W7 课堂习题本) ================= */
  function getActiveNotebookChapter() {
    ensureNotebookData(store);
    const nb = store.notebook;
    let ch = nb.chapters.find(c => c.id === nb.activeChapterId);
    if (!ch) {
      ch = nb.chapters[0];
      nb.activeChapterId = ch.id;
    }
    return ch;
  }

  function getActiveNotebookPage() {
    const ch = getActiveNotebookChapter();
    const nb = store.notebook;
    const savedPid = nb.activePageByChapter[ch.id];
    let page = ch.pages.find(p => p.id === savedPid);
    if (!page) {
      page = ch.pages[0];
      nb.activePageByChapter[ch.id] = page.id;
    }
    return page;
  }

  function renderNotebookStudio() {
    ensureNotebookData(store);
    const nb = store.notebook;
    const activeCh = getActiveNotebookChapter();
    const activeKind = activeCh.kind === 't2' ? 't2' : 't1';
    nb.activeKind = activeKind;
    const schema = NOTEBOOK_SCHEMAS[activeKind];
    const activePage = getActiveNotebookPage();

    // 0. 小作文 / 大作文 顶部切换高亮
    document.querySelectorAll('#nbKindSwitch [data-nb-kind]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nbKind === activeKind);
    });

    // 1. 左侧过滤展示当前大类（小作文 W1-W7 或 大作文 T2-1~T2-5）下的章节
    const chBox = $('nbChaptersList');
    if (chBox) {
      const statusMap = {
        todo:  { label: '未开始', cls: '' },
        doing: { label: '学习中', cls: 'st-doing' },
        done:  { label: '已完成', cls: 'st-done' }
      };
      const visibleChapters = nb.chapters.filter(c => (c.kind || 't1') === activeKind);
      chBox.innerHTML = visibleChapters.map(ch => {
        const isActive = ch.id === activeCh.id;
        const st = statusMap[ch.status] || statusMap.todo;
        const isCustom = !DEFAULT_NOTEBOOK_CHAPTERS.some(d => d.id === ch.id);
        return `
          <div class="nb-chapter-item ${isActive ? 'active' : ''}" data-nb-chapter="${esc(ch.id)}" role="option" aria-selected="${isActive}">
            <div class="nb-ch-left">
              <span class="nb-ch-code">${esc(ch.code || '•')}</span>
              <span class="nb-ch-title" title="${esc(ch.title)}">${esc(ch.title)}</span>
            </div>
            <div class="nb-ch-right">
              <button type="button" class="nb-status-tag ${st.cls}" data-nb-cycle-status="${esc(ch.id)}" title="点击切换：未开始 → 学习中 → 已完成">${st.label}</button>
              ${isCustom ? `<button type="button" class="btn xs ghost danger-text" style="padding:1px 5px;" data-nb-del-chapter="${esc(ch.id)}" title="删除该自定义分类">✕</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    // 2. 右侧练习页签
    const tabsBox = $('nbPageTabs');
    if (tabsBox) {
      tabsBox.innerHTML = activeCh.pages.map((p, idx) => {
        const isAct = p.id === activePage.id;
        return `<button type="button" class="nb-page-pill ${isAct ? 'active' : ''}" data-nb-page="${esc(p.id)}">📄 练习 ${idx + 1}</button>`;
      }).join('') + `<button type="button" class="btn xs ghost" data-nb-new-page="1" title="在「${esc(activeCh.title)}」下再新建一页">+ 新一页</button>`;
    }

    const titleInp = $('nbPageTitleInput');
    if (titleInp && document.activeElement !== titleInp) {
      titleInp.value = activePage.title || '';
    }
    const dateLbl = $('nbPageDateLabel');
    if (dateLbl) dateLbl.textContent = activePage.date || todayStr();

    // 3. 题目与图表区 + Simon 4段式节奏速查表动态切换
    if ($('nbPromptHeaderLabel')) $('nbPromptHeaderLabel').textContent = schema.promptHeader;
    const noteInp = $('nbPromptNoteInput');
    if (noteInp) {
      noteInp.setAttribute('data-placeholder', schema.promptPlaceholder);
      if (document.activeElement !== noteInp) {
        noteInp.innerHTML = activePage.promptNoteHtml || plainTextToSafeRichHtml(activePage.promptNote || '');
      }
    }

    renderNotebookGallery(activePage, activeKind);

    if ($('nbRhythmSummaryTitle')) $('nbRhythmSummaryTitle').textContent = schema.rhythmSummary;
    if ($('nbRhythmTableWrap')) $('nbRhythmTableWrap').innerHTML = schema.rhythmTableHtml;

    // 4. 四段标题、Phases 标签、规则提示与输入框内容同步
    normalizeNotebookPageSections(activePage);
    const domSecIds = [
      { idx: 0, elId: 'nbSecIntro',    lblId: 'nbLabelSec1', phId: 'nbPhaseSec1', rlId: 'nbRuleSec1' },
      { idx: 1, elId: 'nbSecOverview', lblId: 'nbLabelSec2', phId: 'nbPhaseSec2', rlId: 'nbRuleSec2' },
      { idx: 2, elId: 'nbSecDetails3', lblId: 'nbLabelSec3', phId: 'nbPhaseSec3', rlId: 'nbRuleSec3' },
      { idx: 3, elId: 'nbSecDetails4', lblId: 'nbLabelSec4', phId: 'nbPhaseSec4', rlId: 'nbRuleSec4' }
    ];
    domSecIds.forEach(row => {
      const spec = schema.sections[row.idx];
      if ($(row.lblId)) $(row.lblId).textContent = spec.label;
      if ($(row.phId))  $(row.phId).textContent  = spec.phaseBadge;
      if ($(row.rlId))  $(row.rlId).textContent  = spec.ruleNote;
      const el = $(row.elId);
      if (el) {
        el.setAttribute('data-placeholder', spec.placeholder);
        // 大作文第 2 段 (Body P1) 高度同主体段展开，大作文第 4 段 (Conclusion) 仅 1 phase 紧凑展示
        const isLongBody = (activeKind === 't1' && (row.idx === 2 || row.idx === 3)) ||
                           (activeKind === 't2' && (row.idx === 1 || row.idx === 2));
        el.classList.toggle('nb-sec-body', isLongBody);
        if (document.activeElement !== el) {
          el.innerHTML = activePage.sectionsHtml[spec.key] || plainTextToSafeRichHtml(activePage.sections[spec.key] || '');
        }
      }
    });

    syncHighlighterToolbarUI();
    updateNotebookWordCount(false);
  }

  function renderNotebookGallery(page, activeKind) {
    const gal = $('nbImagesGallery');
    const ph = $('nbDropPlaceholder');
    if (!gal || !ph) return;
    const imgs = Array.isArray(page.images) ? page.images : [];
    const kind = activeKind || (getActiveNotebookChapter().kind || 't1');
    if (!imgs.length) {
      gal.classList.add('hidden');
      gal.innerHTML = '';
      // 小作文默认显示图表粘贴虚线框；大作文默认收起虚线框给题干留足空间（随时可点右上按钮或 Ctrl+V 贴图）
      ph.classList.toggle('hidden', kind === 't2');
      return;
    }
    ph.classList.add('hidden');
    gal.classList.remove('hidden');
    gal.innerHTML = imgs.map((src, idx) => `
      <div class="nb-img-card">
        <img src="${src}" alt="课堂题目图表 ${idx + 1}" data-nb-zoom-img="${idx}" title="点击放大查看高清原图" />
        <button type="button" class="nb-img-del-btn" data-nb-del-img="${idx}" title="移除这张截图">✕ 移除</button>
      </div>
    `).join('');
  }

  function updateNotebookWordCount(fromTyping) {
    const activeCh = getActiveNotebookChapter();
    const activeKind = activeCh.kind === 't2' ? 't2' : 't1';
    const schema = NOTEBOOK_SCHEMAS[activeKind];
    const page = getActiveNotebookPage();
    normalizeNotebookPageSections(page);
    const s = page.sections;

    const countElIds = ['nbCountIntro', 'nbCountOverview', 'nbCountDetails3', 'nbCountDetails4'];
    let totalWords = 0;
    let totalSentences = 0;
    const breakdownParts = [];

    schema.sections.forEach((spec, idx) => {
      const txt = s[spec.key] || '';
      const words = countEnglishWords(txt);
      const sents = countEnglishSentences(txt);
      totalWords += words;
      totalSentences += sents;
      breakdownParts.push(`${spec.label} ${words}`);

      const badge = $(countElIds[idx]);
      if (badge) {
        const phaseHit = sents >= spec.minPhases && sents <= spec.maxPhases;
        badge.textContent = activeKind === 't1'
          ? `${sents} 句 · ${words} / ~${spec.approxWords} 词`
          : `${sents} / ${spec.maxPhases} phases · ${words} 词`;
        badge.classList.toggle('phase-ok', phaseHit && words > 0);
      }
    });

    const reached = totalWords >= schema.targetTotalWords;

    const bd = $('nbBreakdownText');
    if (bd) {
      bd.textContent = `${breakdownParts.join(' · ')} ｜ 共 ${totalSentences} 句（目标 ${schema.totalPhasesHint}）`;
    }

    const btmPill = $('nbTotalBottomPill');
    if (btmPill) {
      btmPill.textContent = `Total: ${totalWords} 词（${schema.idealWordsHint}）`;
      btmPill.classList.toggle('reached', reached);
    }

    const topPill = $('nbWordCountPill');
    if (topPill) {
      topPill.textContent = `Total: ${totalWords} 词`;
      topPill.classList.toggle('reached', reached);
    }

    renderNotebookTodayMenu(Boolean(fromTyping));
  }

  /* ---- 🖍️ 课堂习题本三色荧光笔与取消高亮引擎 ---- */
  function syncHighlighterToolbarUI() {
    const mode = ui.activeHighlighterPen || '';
    const studio = $('ieltsNotebookStudio');
    if (studio) studio.setAttribute('data-pen-mode', mode);

    document.querySelectorAll('#nbHighlighterBar [data-hl-pen]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.hlPen === mode);
    });

    const hintEl = $('nbHighlighterHint');
    if (hintEl) {
      const nameMap = {
        green: '🟩 荧光绿',
        yellow: '🟨 荧光黄',
        pink: '🩷 荧光粉',
        clear: '🧽 取消高亮橡皮'
      };
      if (mode === 'clear') {
        hintEl.textContent = '正在使用【橡皮】：直接点击或拖选已高亮的词即可擦除（再点一次或按 Esc 放下）';
      } else if (nameMap[mode]) {
        hintEl.textContent = `已握住【${nameMap[mode]}】：鼠标拖选任意文字松手即上色（再点一次或按 Esc 放下）`;
      } else {
        hintEl.textContent = '选词后点颜色即可标记；也可先点亮某支笔连续划词';
      }
    }
  }

  function persistRichEditorToStore(editorEl) {
    if (!editorEl) return;
    // 若删空只剩浏览器残留空 <br>，彻底清空使占位提示重现
    if (!(editorEl.textContent || '').trim() && !editorEl.querySelector('mark')) {
      if (editorEl.innerHTML !== '') editorEl.innerHTML = '';
    }
    const cleanHtml = sanitizeNotebookRichHtml(editorEl.innerHTML);
    const plainTxt = extractPlainFromRichEl(editorEl);

    const ch = getActiveNotebookChapter();
    const page = getActiveNotebookPage();
    normalizeNotebookPageSections(page);

    const secKey = editorEl.dataset.nbSec;
    if (secKey) {
      page.sections[secKey] = plainTxt;
      page.sectionsHtml[secKey] = cleanHtml;
      normalizeNotebookPageSections(page);
      page.updatedAt = Date.now();
      if (ch.status === 'todo' && plainTxt.trim().length > 0) {
        ch.status = 'doing';
        ch.updatedAt = Date.now();
        renderNotebookStudio();
        renderNotebookTodayMenu(true);
      } else {
        updateNotebookWordCount(true);
      }
      saveStore();
    } else if (editorEl.dataset.nbRich === 'promptNote') {
      page.promptNote = plainTxt;
      page.promptNoteHtml = cleanHtml;
      page.updatedAt = Date.now();
      saveStore();
    }
  }

  function normalizeMarksInEditor(editorEl) {
    if (!editorEl) return;
    // 1) 移除空 mark 并拍平任何嵌套 mark
    editorEl.querySelectorAll('mark.hl-mark mark.hl-mark').forEach(nested => {
      const parent = nested.parentNode;
      while (nested.firstChild) parent.insertBefore(nested.firstChild, nested);
      nested.remove();
    });
    editorEl.querySelectorAll('mark.hl-mark').forEach(m => {
      if (!m.textContent && !m.querySelector('br')) m.remove();
    });
    editorEl.normalize();
    // 2) 合并相邻且同色的 mark
    const marks = Array.from(editorEl.querySelectorAll('mark.hl-mark'));
    marks.forEach(m => {
      if (!m.isConnected) return;
      let next = m.nextSibling;
      while (next && next.nodeType === 1 && next.tagName.toLowerCase() === 'mark' && next.getAttribute('data-hl') === m.getAttribute('data-hl')) {
        while (next.firstChild) m.appendChild(next.firstChild);
        const toRemove = next;
        next = next.nextSibling;
        toRemove.remove();
      }
    });
    editorEl.normalize();
  }

  function wrapFragmentTextWithMark(frag, color) {
    const out = document.createDocumentFragment();
    Array.from(frag.childNodes).forEach(node => {
      if (node.nodeType === 3) {
        if (node.nodeValue) {
          const m = document.createElement('mark');
          m.className = 'hl-mark';
          m.setAttribute('data-hl', color);
          m.textContent = node.nodeValue;
          out.appendChild(m);
        }
      } else if (node.nodeType === 1) {
        const tag = node.tagName.toLowerCase();
        if (tag === 'br') {
          out.appendChild(node.cloneNode(false));
        } else if (tag === 'mark') {
          // 剥除旧颜色再按新颜色包裹内部节点
          const innerFrag = document.createDocumentFragment();
          while (node.firstChild) innerFrag.appendChild(node.firstChild);
          out.appendChild(wrapFragmentTextWithMark(innerFrag, color));
        } else {
          const innerFrag = document.createDocumentFragment();
          while (node.firstChild) innerFrag.appendChild(node.firstChild);
          out.appendChild(wrapFragmentTextWithMark(innerFrag, color));
        }
      }
    });
    return out;
  }

  function unwrapMarksInFragment(frag) {
    const out = document.createDocumentFragment();
    Array.from(frag.childNodes).forEach(node => {
      if (node.nodeType === 1 && node.tagName.toLowerCase() === 'mark') {
        const sub = document.createDocumentFragment();
        while (node.firstChild) sub.appendChild(node.firstChild);
        out.appendChild(unwrapMarksInFragment(sub));
      } else {
        out.appendChild(node);
      }
    });
    return out;
  }

  function unwrapSingleMarkElement(markEl) {
    const editorEl = markEl?.closest('.nb-rich-editor');
    if (!markEl || !editorEl) return false;
    const parent = markEl.parentNode;
    while (markEl.firstChild) parent.insertBefore(markEl.firstChild, markEl);
    markEl.remove();
    normalizeMarksInEditor(editorEl);
    persistRichEditorToStore(editorEl);
    return true;
  }

  function applyHighlightOnCurrentSelection(color) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    const range = sel.getRangeAt(0);
    const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    const endEl = range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement;
    const editorEl = startEl?.closest('#ieltsNotebookStudio .nb-rich-editor');
    if (!editorEl || editorEl !== endEl?.closest('#ieltsNotebookStudio .nb-rich-editor')) {
      return false;
    }

    // 情况 1：没有拖选文字（光标仅点在某处），若点的是「取消高亮」且光标正好在某个高亮块里，直接整块取消高亮！
    if (range.collapsed) {
      if (color === 'clear') {
        const hitMark = startEl?.closest('mark.hl-mark');
        if (hitMark && editorEl.contains(hitMark)) {
          return unwrapSingleMarkElement(hitMark);
        }
      }
      return false;
    }

    // 情况 2：有拖选文字
    const ancEl = range.commonAncestorContainer.nodeType === 1
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;
    const enclosingMark = ancEl?.closest('mark.hl-mark');

    // 若选区完全落在同一个同色高亮块内且再次点了同一种颜色 -> 智能切换为取消该选区的高亮！
    let effectiveAction = color;
    if (color !== 'clear' && enclosingMark && editorEl.contains(enclosingMark) && enclosingMark.getAttribute('data-hl') === color) {
      effectiveAction = 'clear';
    }

    if (enclosingMark && editorEl.contains(enclosingMark)) {
      const origColor = enclosingMark.getAttribute('data-hl');
      const beforeRange = document.createRange();
      beforeRange.selectNodeContents(enclosingMark);
      beforeRange.setEnd(range.startContainer, range.startOffset);
      const beforeFrag = beforeRange.extractContents();

      const midFrag = range.extractContents();

      const afterRange = document.createRange();
      afterRange.selectNodeContents(enclosingMark);
      const afterFrag = afterRange.extractContents();

      const replacement = document.createDocumentFragment();
      if (beforeFrag.textContent || beforeFrag.querySelector?.('br')) {
        replacement.appendChild(wrapFragmentTextWithMark(beforeFrag, origColor));
      }
      if (effectiveAction === 'clear') {
        replacement.appendChild(unwrapMarksInFragment(midFrag));
      } else {
        replacement.appendChild(wrapFragmentTextWithMark(midFrag, effectiveAction));
      }
      if (afterFrag.textContent || afterFrag.querySelector?.('br')) {
        replacement.appendChild(wrapFragmentTextWithMark(afterFrag, origColor));
      }
      enclosingMark.replaceWith(replacement);
    } else {
      const extracted = range.extractContents();
      const processed = effectiveAction === 'clear'
        ? unwrapMarksInFragment(extracted)
        : wrapFragmentTextWithMark(extracted, effectiveAction);
      range.insertNode(processed);
    }

    sel.removeAllRanges();
    normalizeMarksInEditor(editorEl);
    persistRichEditorToStore(editorEl);
    return true;
  }

  function handleNotebookImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxDim = 1120;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);

        const ch = getActiveNotebookChapter();
        const page = getActiveNotebookPage();
        page.images = Array.isArray(page.images) ? page.images : [];
        page.images.push(compressed);
        page.updatedAt = Date.now();
        if (ch.status === 'todo') {
          ch.status = 'doing';
          ch.updatedAt = Date.now();
        }
        saveStore();
        renderNotebookStudio();
        showToast('📈 图表截图已贴入本页并自动保存！');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function addCardToVault(cardObj, silent) {
    const termNorm = String(cardObj.term || '').trim();
    if (!termNorm) return false;
    const existing = store.cards.find(c => c.term.toLowerCase() === termNorm.toLowerCase());
    if (existing) {
      if (!silent) showToast(`「${termNorm}」已在沉淀库中`);
      return false;
    }
    store.cards.unshift({
      id: uid('card'),
      source: cardObj.source || 'ielts-writing',
      tag: cardObj.tag || '',
      term: termNorm,
      zh: cardObj.zh || '',
      note: cardObj.note || '',
      example: cardObj.example || '',
      fr: cardObj.fr || '',
      mySentence: cardObj.mySentence || '',
      starred: Boolean(cardObj.starred),
      createdAt: todayStr()
    });
    saveStore();
    updateVaultBadge();
    pulseDoodleBump();
    if (!silent) showToast(`✅ 已收进沉淀自测库：${termNorm}`);
    return true;
  }

  function updateVaultBadge() {
    const badge = $('navVaultCount');
    if (badge) badge.textContent = String(store.cards.length);
  }

  /* ================= 8. Mode 2: Vault ================= */
  function getFilteredCards() {
    const q = ui.vaultSearch.trim().toLowerCase();
    return store.cards.filter(c => {
      if (ui.vaultSourceFilter !== 'all' && c.source !== ui.vaultSourceFilter) return false;
      if (ui.vaultStatusFilter === 'starred' && !c.starred) return false;
      if (ui.vaultStatusFilter === 'todo' && (c.mySentence && c.mySentence.trim())) return false;
      if (ui.vaultStatusFilter === 'mastered' && !(c.mySentence && c.mySentence.trim())) return false;
      if (q) {
        const hay = `${c.term} ${c.zh} ${c.note} ${c.example} ${c.fr} ${c.mySentence} ${c.tag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderVault() {
    updateVaultBadge();
    const list = getFilteredCards();
    const grid = $('vaultCardsGrid');

    if (!list.length) {
      grid.innerHTML = `<div class="card-block" style="grid-column:1/-1; text-align:center; padding:38px 20px; color:var(--ink-secondary);"><div style="font-size:28px; margin-bottom:8px;">🗂️</div><div style="font-weight:700; color:var(--ink);">当前筛选条件下还没有卡片</div><div style="font-size:12.5px; margin-top:4px;">在「雅思精修工坊」或「BCIT BMET 工程库」一键收藏，或点击右上角手动添加</div></div>`;
      return;
    }

    const srcLabels = { 'ielts-writing': '✍️ 写作词伙', 'ielts-speaking': '🗣️ 口语表达', 'bmet': '🔬 BMET 术语' };
    grid.innerHTML = list.map(c => {
      const isBmet = c.source === 'bmet';
      const hasSent = Boolean(c.mySentence && c.mySentence.trim());
      return `
        <article class="vcard ${c.starred ? 'starred-card' : ''} ${isBmet ? 'bmet-card' : ''}" data-card-id="${esc(c.id)}">
          <div>
            <div class="vcard-top">
              <div class="vcard-badges">
                <span class="src-badge ${esc(c.source)}">${srcLabels[c.source] || '词卡'}</span>
                ${c.tag ? `<span class="muted-hint">· ${esc(c.tag)}</span>` : ''}
                ${hasSent ? `<span class="priority-pill p-now">✓ 已造句</span>` : ''}
              </div>
              <button type="button" class="star-btn ${c.starred ? 'on' : ''}" data-star-id="${esc(c.id)}" title="标为重点星标卡片">⭐</button>
            </div>
            <div class="vcard-term ${ui.maskTerm ? 'masked-target' : ''}" data-peek="1">${esc(c.term)}</div>
            <div class="vcard-zh ${ui.maskMeaning ? 'masked-target' : ''}" data-peek="1">${esc(c.zh)}</div>
            ${c.note ? `<div class="vcard-note ${ui.maskMeaning ? 'masked-target' : ''}" data-peek="1">${esc(c.note)}</div>` : ''}
            ${c.example ? `<div class="vcard-example ${ui.maskTerm ? 'masked-target' : ''}" data-peek="1">${esc(c.example)}</div>` : ''}
            ${c.fr ? `<div class="vcard-fr-sub ${ui.maskMeaning ? 'masked-target' : ''}" data-peek="1"><strong>🇫🇷 FR 对照：</strong>${esc(c.fr)}</div>` : ''}
          </div>
          <div class="vcard-sentence-box">
            <textarea class="vcard-sent-input" data-sent-id="${esc(c.id)}" rows="2" placeholder="✍️ 用这个表达自己造一句（自动保存，写完即算真正内化）...">${esc(c.mySentence || '')}</textarea>
            <div class="vcard-foot">
              <span>${esc(c.createdAt || '')}</span>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn xs ghost" data-edit-card="${esc(c.id)}">编辑</button>
                <button type="button" class="btn xs ghost danger-text" data-del-card="${esc(c.id)}">删除</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function downloadTextFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 200);
  }

  function exportAnkiFile(cardsList, format) {
    if (!cardsList.length) { showToast('没有可导出的卡片'); return; }
    if (format === 'tsv') {
      const lines = cardsList.map(c => {
        const front = c.term.replace(/[\t\r\n]+/g, ' ');
        const backParts = [
          `<b>${c.zh}</b>`,
          c.note ? `💡 ${c.note}` : '',
          c.example ? `📌 ${c.example}` : '',
          c.fr ? `🇫🇷 FR: ${c.fr}` : '',
          c.mySentence ? `✍️ 我的造句: ${c.mySentence}` : ''
        ].filter(Boolean).join('<br>').replace(/[\t\r\n]+/g, ' ');
        const tag = (c.source + (c.starred ? ' Starred' : '')).replace(/\s+/g, '_');
        return `${front}\t${backParts}\t${tag}`;
      });
      downloadTextFile(`Anki_DualStudio_${todayStr()}.tsv`, lines.join('\n'), 'text/tab-separated-values;charset=utf-8');
      showToast(`📱 已导出 ${cardsList.length} 张 Anki 卡片 (.tsv)`);
    } else {
      const csvCell = s => `"${String(s || '').replace(/"/g, '""')}"`;
      const header = ['Front(英文/缩写)', 'Back(中文释义)', '解析或STE100原理', '例句或临床应用', '法语副项(FR)', '我的造句', '分类标签'].map(csvCell).join(',');
      const rows = cardsList.map(c => [c.term, c.zh, c.note, c.example, c.fr, c.mySentence, `${c.source} ${c.tag || ''}`.trim()].map(csvCell).join(','));
      downloadTextFile(`Cards_Filtered_${todayStr()}.csv`, '\uFEFF' + [header, ...rows].join('\r\n'), 'text/csv;charset=utf-8');
      showToast(`📄 已导出当前筛选的 ${cardsList.length} 张卡片 (.csv)`);
    }
  }

  function exportMarkdownNotes() {
    if (!store.cards.length) { showToast('沉淀库暂无卡片'); return; }
    const groups = [
      { key: 'ielts-writing', title: '## ✍️ 雅思写作地道词伙 (Academic Writing)' },
      { key: 'ielts-speaking', title: '## 🗣️ 雅思口语自然表达 (Natural Speaking)' },
      { key: 'bmet', title: '## 🔬 BCIT BMET 专业工程词汇库 (ASD-STE100 & EN/ZH/FR)' }
    ];
    let md = `# DualStudio 语言与专业沉淀笔记（导出于 ${todayStr()}）\n\n`;
    groups.forEach(g => {
      const items = store.cards.filter(c => c.source === g.key);
      if (!items.length) return;
      md += `${g.title}\n\n`;
      items.forEach(c => {
        md += `### ${c.starred ? '⭐ ' : ''}${c.term} — ${c.zh}\n`;
        if (c.tag) md += `- **分类**：${c.tag}\n`;
        if (c.note) md += `- **解析 / STE100**：${c.note}\n`;
        if (c.example) md += `- **例句 / 应用**：${c.example}\n`;
        if (c.fr) md += `- **法语对照 (FR)**：${c.fr}\n`;
        if (c.mySentence) md += `- **✍️ 我的造句**：${c.mySentence}\n`;
        md += '\n';
      });
    });
    downloadTextFile(`DualStudio_Notes_${todayStr()}.md`, md, 'text/markdown;charset=utf-8');
    showToast('📓 已导出结构化 Markdown 笔记');
  }

  /* ================= 9. Mode 3: BCIT BMET Engineering Studio ================= */
  function initBmetTracksSelector() {
    const sel = $('bmetDisciplineSelect');
    if (!sel) return;
    sel.innerHTML = Prompts.BCIT_TRACKS.map((t, idx) =>
      `<option value="${esc(t.label)}" data-track-idx="${idx}" ${idx === 3 ? 'selected' : ''}>${esc(t.label)}</option>`
    ).join('');
    syncBmetTrackChips();
  }

  function syncBmetTrackChips() {
    const sel = $('bmetDisciplineSelect');
    const idx = sel ? sel.selectedIndex : 0;
    const track = Prompts.BCIT_TRACKS[idx] || Prompts.BCIT_TRACKS[0];
    if ($('bmetStageDesc')) $('bmetStageDesc').textContent = track.desc;

    const chipsBox = $('bmetDynamicChips');
    if (chipsBox) {
      chipsBox.innerHTML = `<span class="muted-hint">本阶段破冰词：</span>` +
        track.chips.map(ch => `<button type="button" class="chip-btn" data-bmet-try="${esc(ch)}">${esc(ch)}</button>`).join('');
    }
  }

  function renderBmetResult(data) {
    ui.currentBmetResult = data;
    $('bmetEmptyState').classList.add('hidden');
    const box = $('bmetResultContainer');
    box.classList.remove('hidden');

    const alreadyInVault = store.cards.some(c => c.term.toLowerCase() === String(data.term_en || '').toLowerCase());

    box.innerHTML = `
      <div class="bmet-primary-block">
        <div class="bmet-term-head">
          <div>
            <span class="eyebrow-tag cobalt-tag">${esc(data.discipline || 'BCIT BMET')}</span>
            <div class="bmet-en-title" style="margin-top:6px;">${esc(data.term_en || '')}</div>
            <div class="bmet-zh-title">${esc(data.term_zh || '')}</div>
          </div>
          <button type="button" class="btn cobalt sm" id="btnCopyBmetSummary">
            📋 复制词条摘要
          </button>
        </div>

        ${data.etymology_or_breakdown ? `
          <div class="etymology-box">
            <strong>🧩 词根词缀 / 缩写拆解记忆锚点：</strong>${esc(data.etymology_or_breakdown)}
          </div>
        ` : ''}

        <div class="ste100-box">
          <div class="ste100-label">ASD-STE100 SIMPLIFIED TECHNICAL ENGLISH · 极简工程原理定义</div>
          <div class="ste100-en">${esc(data.ste100_en || '')}</div>
          <div class="ste100-zh">${esc(data.ste100_zh || '')}</div>
        </div>

        <div class="bmet-meta-grid">
          <div class="bmet-sub-panel">
            <div style="font-weight:700; margin-bottom:4px; color:var(--ink);">📐 核心公式 / 医用安规与技术指标</div>
            <div style="font-family:var(--font-mono); font-size:12.5px; color:var(--cobalt);">${esc(data.formula_or_spec || '—')}</div>
          </div>
          <div class="bmet-sub-panel">
            <div style="font-weight:700; margin-bottom:4px; color:var(--ink);">🏥 BCIT 实验台测量 &amp; 医院临床排障视角</div>
            <div style="color:var(--ink-secondary);">${esc(data.clinical_application || '')}</div>
          </div>
        </div>
      </div>

      <div class="bmet-secondary-fr-block">
        <div class="fr-block-title">🇫🇷 次级多语对照 · 法语标准工程/医学术语 (Français Technique)</div>
        <div style="font-weight:700; font-size:14px; color:var(--ink); margin-bottom:4px;">${esc(data.fr_term || '—')}</div>
        ${data.fr_usage ? `<div style="font-size:12.5px; color:var(--ink-secondary);">${esc(data.fr_usage)}</div>` : ''}
      </div>
    `;

    const copyBmetBtn = $('btnCopyBmetSummary');
    if (copyBmetBtn) {
      copyBmetBtn.addEventListener('click', async () => {
        const text = `${data.term_en} — ${data.term_zh}\n${data.ste100_en || ''}\n${data.ste100_zh || ''}`;
        try {
          await navigator.clipboard.writeText(text);
          showToast('📋 已复制词条摘要');
        } catch (_) {}
      });
    }
  }

  function renderCommResult(data) {
    $('commEmptyState').classList.add('hidden');
    const box = $('commResultContainer');
    box.classList.remove('hidden');

    let html = `
      <div class="bmet-primary-block">
        <div class="bmet-term-head">
          <div>
            <span class="eyebrow-tag cobalt-tag">COMM 1178 / CLINICAL ENGINEERING STANDARD</span>
            <div class="bmet-en-title" style="font-size:17px; margin-top:6px;">${esc(data.doc_type || '标准工程改写')}</div>
          </div>
          <button type="button" class="btn cobalt sm" id="btnCopyCommStandard">📋 复制标准英文成品</button>
        </div>

        <div class="ste100-box" style="white-space:pre-line;">
          <div class="ste100-label">STANDARDIZED BMET OUTPUT · 可直接用于实验报告或医院工单</div>
          <div class="ste100-en">${esc(data.standardized_en || '')}</div>
        </div>

        ${data.zh_summary ? `
          <div class="bmet-sub-panel" style="white-space:pre-line;">
            <div style="font-weight:700; margin-bottom:4px; color:var(--ink);">中文核对译文</div>
            <div style="color:var(--ink-secondary);">${esc(data.zh_summary)}</div>
          </div>
        ` : ''}
      </div>
    `;

    if (Array.isArray(data.ste100_fixes) && data.ste100_fixes.length) {
      html += `<div class="res-section"><div class="res-sec-title"><span>🔧 ASD-STE100 工程规范化要点对比</span></div>${data.ste100_fixes.map(fxItem => `<div class="diff-card"><div class="diff-orig"><strong>原表述：</strong>${esc(fxItem.before || '')}</div><div class="diff-upg"><strong>工程标准：</strong>${esc(fxItem.after || '')}</div><div class="diff-why"><span>💡 ${esc(fxItem.why || '')}</span></div></div>`).join('')}</div>`;
    }

    if (Array.isArray(data.extracted_chunks) && data.extracted_chunks.length) {
      html += renderChunkListHtml('🗂️ 工单/实验报告高频专业词伙', data.extracted_chunks, 'bmet', 'COMM 1178 · 工单');
    }

    box.innerHTML = html;

    const copyBtn = $('btnCopyCommStandard');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(data.standardized_en || '');
          showToast('📋 已复制标准工程英文文本');
        } catch (_) {}
      });
    }
  }

  function renderBmetHistory() {
    const countEl = $('bmetHistoryCount');
    const listEl = $('bmetHistoryList');
    const hist = store.bmetHistory || [];
    countEl.textContent = `${hist.length} 条历史`;

    if (!hist.length) {
      listEl.innerHTML = `<div class="muted-hint" style="padding:8px 2px;">解析过的专业缩写会自动留存在这里，随时点开回看。</div>`;
      return;
    }
    listEl.innerHTML = hist.map((item, idx) => `
      <div class="bmet-hist-item" data-bmet-hist="${idx}">
        <div>
          <div style="font-weight:700; color:var(--ink);">${esc(item.term_en)}</div>
          <div style="font-size:11.5px; color:var(--cobalt);">${esc(item.term_zh)}</div>
        </div>
        <span style="color:var(--ink-faint);">→</span>
      </div>
    `).join('');
  }

  /* ================= 10. Event Bindings ================= */
  function bindEvents() {
    // 🧊 绑定所有冰霜反应输入框：聚焦时绽放边角冰晶，打字时轻颤散落细微霜花！
    document.querySelectorAll('.frost-reactive-input').forEach(inp => {
      inp.addEventListener('focus', () => {
        if (fx.spawnInputFrostRime) fx.spawnInputFrostRime(inp, 5);
      });
      inp.addEventListener('input', () => {
        const now = Date.now();
        if (now - ui.lastFrostKeyTs > 190) {
          ui.lastFrostKeyTs = now;
          if (fx.spawnInputFrostRime) fx.spawnInputFrostRime(inp, 2);
        }
      });
    });

    $('btnToggleFrost').addEventListener('click', () => {
      atmos.frostOn = !(atmos.frostOn !== false);
      saveAtmos();
      applyFrostSetting();
      showToast(atmos.frostOn ? '🧊 已开启输入框冰霜结晶动感' : '◌ 已关闭输入框冰霜特效');
    });

    if ($('btnToggleSnowAccum')) {
      $('btnToggleSnowAccum').addEventListener('click', () => {
        atmos.snowAccumOn = !(atmos.snowAccumOn !== false);
        if (atmos.snowAccumOn && fx.activeScene !== 'snow-gentle' && fx.activeScene !== 'snow-cozy') {
          atmos.sceneMode = 'snow-cozy';
        }
        saveAtmos();
        applyFrostSetting();
        renderWeatherBadgesAndSyncScene();
        showToast(atmos.snowAccumOn ? '⛄ 已开启飘雪落檐与窗台积雪（鼠标滑过雪坡可拂起雪花！）' : '◌ 已关闭积雪堆积，现有积雪正在缓缓消融');
      });
    }

    // Brand Doodle Trigger
    const brandTrigger = $('kineticBrandTrigger');
    if (brandTrigger) {
      const triggerPlay = () => {
        ui.whisperIdx = (ui.whisperIdx + 1) % DOODLE_WHISPERS.length;
        const msg = DOODLE_WHISPERS[ui.whisperIdx];
        const rect = brandTrigger.getBoundingClientRect();
        if (fx.spawnCelebrationBurst) fx.spawnCelebrationBurst(rect.left + 26, rect.top + 22);
        setDoodleState('celebrate', msg);
        setTimeout(() => setDoodleState('bmet'), 550);
        setTimeout(() => setDoodleState(store.activeMode || 'ielts'), 1150);
      };
      brandTrigger.addEventListener('click', triggerPlay);
      brandTrigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerPlay(); }
      });
    }

    // Theme Switcher
    $('btnCycleTheme').addEventListener('click', () => {
      const idx = THEMES.findIndex(t => t.id === atmos.theme);
      const next = THEMES[(idx + 1) % THEMES.length];
      applyTheme(next.id);
      showToast(`${next.icon} 已切换护眼材质：${next.label}`);
    });

    // Weather & Holiday Popover
    $('btnOpenWeatherModal').addEventListener('click', () => {
      syncWeatherModalPills();
      openModal('weatherModal');
    });

    $('pzhSilentBadge').addEventListener('click', () => {
      refreshAllWeather(true);
    });

    document.querySelectorAll('.city-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.cityPreset;
        if (pid === 'geo') {
          if (!navigator.geolocation) { showToast('当前浏览器不支持定位'); return; }
          $('weatherSyncStatus').textContent = '正在获取当前位置...';
          navigator.geolocation.getCurrentPosition(
            pos => {
              atmos.cityId = 'geo';
              atmos.cityName = '当前位置';
              atmos.lat = Number(pos.coords.latitude.toFixed(4));
              atmos.lon = Number(pos.coords.longitude.toFixed(4));
              saveAtmos();
              refreshAllWeather(true);
              showToast('🧭 已同步当前定位天气');
            },
            () => { $('weatherSyncStatus').textContent = '未开启定位权限，可直接点击 Surrey / Burnaby 或搜索城市'; }
          );
          return;
        }
        const preset = CITY_PRESETS[pid];
        if (preset) {
          atmos.cityId = preset.id;
          atmos.cityName = preset.name;
          atmos.lat = preset.lat;
          atmos.lon = preset.lon;
          saveAtmos();
          refreshAllWeather(true);
          showToast(`📍 已切换同步地：${preset.name}`);
        }
      });
    });

    $('btnSearchCity').addEventListener('click', async () => {
      const q = $('customCityInput').value.trim();
      if (!q) return;
      $('weatherSyncStatus').textContent = `正在查找城市 "${q}"...`;
      try {
        const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=zh`);
        const data = await resp.json();
        const hit = data?.results?.[0];
        if (!hit) {
          $('weatherSyncStatus').textContent = '未找到该城市，请尝试英文拼写（如 Richmond, Victoria）';
          return;
        }
        atmos.cityId = 'custom';
        atmos.cityName = hit.name;
        atmos.lat = hit.latitude;
        atmos.lon = hit.longitude;
        saveAtmos();
        await refreshAllWeather(true);
        showToast(`📍 已切换同步城市：${hit.name}`);
      } catch (_) {
        $('weatherSyncStatus').textContent = '搜索城市需保持网络连接';
      }
    });

    $('sceneSelectorGrid').addEventListener('click', e => {
      const pill = e.target.closest('[data-scene]');
      if (!pill) return;
      atmos.sceneMode = pill.dataset.scene;
      saveAtmos();
      renderWeatherBadgesAndSyncScene();
    });

    $('holidaySelectorGrid').addEventListener('click', e => {
      const pill = e.target.closest('[data-hol]');
      if (!pill) return;
      atmos.holidayMode = pill.dataset.hol;
      saveAtmos();
      renderWeatherBadgesAndSyncScene();
      restoreModeDoodle();
      if (fx.activeHoliday !== 'none' && fx.spawnCelebrationBurst) {
        fx.spawnCelebrationBurst(54, 34);
      }
    });

    // Untangle Progress Loom Step Jumps
    $('untangleLoomCard').addEventListener('click', e => {
      const tag = e.target.closest('[data-jump-step]');
      if (!tag) return;
      const step = tag.dataset.jumpStep;
      if (step === 'ideas') { switchRightPanel('ideas'); $('btnRunIdeas').focus(); }
      else if (step === 'editor') { $('draftEditor').focus(); }
      else if (step === 'review') { switchRightPanel('review'); $('btnRunReview').focus(); }
    });

    // Mode Switcher
    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    // IELTS Task Switcher (Notebook / T2 / T1 / Speaking / Personal Corpus Studio / Error Log)
    document.querySelectorAll('.task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const newTask = btn.dataset.task;
        if (newTask === 'corpus' || newTask === 'errlog' || newTask === 'notebook') {
          store.ieltsSubView = newTask;
          saveStore();
          syncIeltsSubView();
          return;
        }

        store.ieltsSubView = 'writing';
        const d = getActiveDraft();
        if (!d.question.trim() && !d.draft.trim() && !d.imageDataUrl && !d.ideasResult && !d.reviewResult) {
          if (d.taskType !== newTask) {
            d.taskType = newTask;
            d.targetChunkIds = [];
            ui.writingMenuPeekId = '';
          }
          saveStore();
          renderActiveDraftToEditor();
          syncIeltsSubView();
        } else {
          let existingSameType = store.drafts.find(item => item.taskType === newTask);
          if (!existingSameType) {
            existingSameType = createBlankDraft(newTask);
            store.drafts.unshift(existingSameType);
          }
          store.activeDraftId = existingSameType.id;
          saveStore();
          renderActiveDraftToEditor();
          syncIeltsSubView();
        }
      });
    });

    document.querySelectorAll('.sp-part-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = getActiveDraft();
        d.speakingPart = btn.dataset.sp;
        saveStore();
        document.querySelectorAll('.sp-part-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    $('targetBandSelect').addEventListener('change', e => {
      const d = getActiveDraft();
      d.targetBand = e.target.value;
      saveStore();
    });

    $('draftHistorySelect').addEventListener('change', e => {
      store.activeDraftId = e.target.value;
      saveStore();
      renderActiveDraftToEditor();
    });

    $('btnNewDraft').addEventListener('click', () => {
      const curr = getActiveDraft();
      const fresh = createBlankDraft(curr.taskType);
      store.drafts.unshift(fresh);
      store.activeDraftId = fresh.id;
      saveStore();
      renderActiveDraftToEditor();
      showToast('📝 已新建空白练习篇目');
    });

    $('btnDeleteDraft').addEventListener('click', () => {
      if (store.drafts.length <= 1) {
        const d = getActiveDraft();
        d.question = ''; d.myPoints = ''; d.draft = ''; d.imageDataUrl = '';
        d.ideasResult = null; d.reviewResult = null;
        saveStore();
        renderActiveDraftToEditor();
        showToast('已清空当前草稿内容');
        return;
      }
      store.drafts = store.drafts.filter(d => d.id !== store.activeDraftId);
      store.activeDraftId = store.drafts[0].id;
      saveStore();
      renderActiveDraftToEditor();
      showToast('已删除该篇草稿');
    });

    $('questionInput').addEventListener('input', e => {
      const d = getActiveDraft();
      d.question = e.target.value;
      d.updatedAt = Date.now();
      saveStore();
      renderDraftSelector();
      updateUntangleLoom();
    });

    if ($('t1MyPointsInput')) {
      $('t1MyPointsInput').addEventListener('input', e => {
        const d = getActiveDraft();
        d.myPoints = e.target.value;
        d.updatedAt = Date.now();
        saveStore();
      });
    }

    const draftEd = $('draftEditor');
    draftEd.addEventListener('input', e => {
      const d = getActiveDraft();
      d.draft = e.target.value;
      d.updatedAt = Date.now();
      ui.lastCursorPos = draftEd.selectionStart;
      saveStore();
      updateWordAndParaStats(true);
    });

    ['click', 'keyup', 'select'].forEach(evName => {
      draftEd.addEventListener(evName, () => { ui.lastCursorPos = draftEd.selectionStart; });
    });

    $('btnInsertSkeleton').addEventListener('click', () => {
      const d = getActiveDraft();
      let skel = '';
      if (d.taskType === 't1') {
        skel = '[Introduction: 改写题目图表统计对象与时间]\n\n[Overview: 宏观总特征 1 + 宏观总特征 2（不写具体琐碎数字）]\n\n[Body 1: 核心组别 A 的起点、变化与极值对比]\n\n[Body 2: 另一组别 B 的对照、平稳段或交叉反超点]';
      } else if (d.taskType === 'speaking') {
        skel = '[Direct Answer / 一句话自然切题]\n\n[Context & Specific Story / 具体背景与细节展开]\n\n[Personal Feeling / 为什么印象深或个人真实感受]';
      } else {
        skel = '[Introduction: 背景改写 + 清晰个人立场]\n\n[Body Paragraph 1: 核心主论点 -> 因果逻辑解释 -> 具体现实举例]\n\n[Body Paragraph 2: 第二分论点或合理让步讨论 -> 逻辑推进 -> 举例]\n\n[Conclusion: 总结核心理由并重申立场]';
      }
      insertIntoDraftEditor(skel, true);
      showToast('已插入段落结构提示，可直接替换括号内容打字');
    });

    $('btnTimerToggle').addEventListener('click', () => {
      if (ui.timerInterval) {
        clearInterval(ui.timerInterval);
        ui.timerInterval = null;
        $('btnTimerToggle').textContent = '▶ 继续';
      } else {
        ui.timerInterval = setInterval(() => {
          ui.timerSeconds += 1;
          const m = String(Math.floor(ui.timerSeconds / 60)).padStart(2, '0');
          const s = String(ui.timerSeconds % 60).padStart(2, '0');
          $('timerDisplay').textContent = `${m}:${s}`;
        }, 1000);
        $('btnTimerToggle').textContent = '⏸ 暂停';
      }
    });

    $('btnTimerReset').addEventListener('click', () => {
      if (ui.timerInterval) { clearInterval(ui.timerInterval); ui.timerInterval = null; }
      ui.timerSeconds = 0;
      $('timerDisplay').textContent = '00:00';
      $('btnTimerToggle').textContent = '▶ 计时';
    });

    // Task 1 Image
    $('btnPickT1Image').addEventListener('click', e => { e.stopPropagation(); $('t1FileInput').click(); });
    $('t1DropEmpty').addEventListener('click', () => $('t1FileInput').click());
    $('t1FileInput').addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]);
      e.target.value = '';
    });

    const dropZone = $('t1ImageZone');
    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleImageFile(e.dataTransfer.files[0]);
    });

    document.addEventListener('paste', e => {
      if (store.activeMode !== 'ielts') return;
      const isNb = store.ieltsSubView === 'notebook';
      const d = getActiveDraft();
      const isT1 = store.ieltsSubView === 'writing' && d.taskType === 't1';
      if (!isNb && !isT1) return;

      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            if (isNb) handleNotebookImageFile(file);
            else handleImageFile(file);
            break;
          }
        }
      }
    });

    $('btnZoomT1Img').addEventListener('click', () => {
      const d = getActiveDraft();
      if (!d.imageDataUrl) return;
      $('lightboxImg').src = d.imageDataUrl;
      openModal('imgLightboxModal');
    });
    $('t1PreviewImg').addEventListener('click', () => $('btnZoomT1Img').click());
    $('btnRemoveT1Img').addEventListener('click', () => {
      const d = getActiveDraft();
      d.imageDataUrl = '';
      saveStore();
      renderT1ImagePreview('');
    });

    // Stuck Helper
    $('btnAskStuck').addEventListener('click', () => {
      const q = $('stuckInput').value.trim();
      if (!q) { showToast('请先输入你卡壳想表达的中文意思或半截英文'); $('stuckInput').focus(); return; }
      const d = getActiveDraft();
      const pos = typeof ui.lastCursorPos === 'number' ? ui.lastCursorPos : d.draft.length;
      const snippet = d.draft.slice(Math.max(0, pos - 140), pos).trim();

      const promptText = Prompts.buildStuckPrompt({
        taskType: d.taskType, speakingPart: d.speakingPart, targetBand: d.targetBand,
        question: d.question, draftSnippet: snippet, query: q
      });

      runAiWorkflow({
        title: '写中卡壳地道表达急救',
        promptText, imageDataUrl: '',
        loadingEl: $('ieltsLoadingBox'), loadingTextEl: $('ieltsLoadingText'),
        loadingMsg: '正在推敲地道表达选项...',
        onSuccess: res => {
          const box = $('stuckResultsBox');
          const opts = Array.isArray(res.options) ? res.options : [];
          if (!opts.length) { showToast('未解析到候选表达'); return; }
          box.classList.remove('hidden');
          box.innerHTML = opts.map(opt => {
            const payload = encodeURIComponent(JSON.stringify({ term: opt.chunk || opt.en, zh: opt.zh || q, note: opt.note || '', example: opt.en || '' }));
            return `
              <div class="stuck-option-card">
                <div>
                  <div class="stuck-exp-en">${esc(opt.en || '')}</div>
                  <div class="stuck-exp-note">${opt.chunk ? `<strong>核心搭配：</strong>${esc(opt.chunk)} · ` : ''}${esc(opt.note || '')}</div>
                </div>
                <div class="stuck-card-btns">
                  <button type="button" class="btn xs teal" data-insert-stuck="${esc(opt.en || '')}">↙ 插入光标处</button>
                </div>
              </div>
            `;
          }).join('');
        }
      });
    });

    $('stuckInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); $('btnAskStuck').click(); }
    });

    $('stuckResultsBox').addEventListener('click', e => {
      const insBtn = e.target.closest('[data-insert-stuck]');
      if (insBtn) { insertIntoDraftEditor(insBtn.dataset.insertStuck, false); showToast('已插入正文光标处'); return; }
      const saveBtn = e.target.closest('[data-save-stuck]');
      if (saveBtn) {
        const d = getActiveDraft();
        const ck = JSON.parse(decodeURIComponent(saveBtn.dataset.saveStuck));
        addCardToVault({
          source: d.taskType === 'speaking' ? 'ielts-speaking' : 'ielts-writing',
          tag: d.taskType === 't1' ? 'Task 1' : (d.taskType === 'speaking' ? d.speakingPart : 'Task 2'),
          term: ck.term, zh: ck.zh, note: ck.note, example: ck.example
        });
      }
    });

    // Right Pane: Ideas & Review
    document.querySelectorAll('.cv-tab').forEach(btn => {
      btn.addEventListener('click', () => switchRightPanel(btn.dataset.rview));
    });

    $('btnRunIdeas').addEventListener('click', () => {
      const d = getActiveDraft();
      if (!d.question.trim() && !(d.taskType === 't1' && d.imageDataUrl) && !(d.taskType === 't1' && (d.myPoints || '').trim())) {
        showToast('请先在左侧贴入题目（或上传 Task 1 图表）');
        $('questionInput').focus();
        return;
      }
      switchRightPanel('ideas');
      let combinedDraft = d.draft || '';
      if (d.taskType === 't1' && d.myPoints && d.myPoints.trim() && !combinedDraft.includes('我标的点：')) {
        combinedDraft = `我标的点：${d.myPoints.trim()}${combinedDraft.trim() ? '\n' + combinedDraft : ''}`;
      }
      const promptText = Prompts.buildIdeasPrompt({
        taskType: d.taskType, speakingPart: d.speakingPart, targetBand: d.targetBand,
        question: d.question, draft: combinedDraft, hasImage: Boolean(d.taskType === 't1' && d.imageDataUrl)
      });

      runAiWorkflow({
        title: '审题破题与分论点启发',
        promptText, imageDataUrl: d.taskType === 't1' ? d.imageDataUrl : '',
        loadingEl: $('ieltsLoadingBox'), loadingTextEl: $('ieltsLoadingText'),
        loadingMsg: '正在拆解题目与构建分论点脚手架...',
        onSuccess: parsed => {
          d.ideasResult = parsed;
          saveStore();
          renderIdeasOutput(parsed);
          updateUntangleLoom();
          showToast('💡 审题与思路脚手架已生成！');
        }
      });
    });

    $('btnRunReview').addEventListener('click', () => {
      const d = getActiveDraft();
      if (!d.draft.trim()) {
        showToast('请先在左侧打字区输入你的练习草稿（哪怕先写一段也可以测）');
        $('draftEditor').focus();
        return;
      }
      switchRightPanel('review');
      const targetChunks = ensureTargetChunksOnHolder(d, d.taskType || 't2').map(ck => ({
        id: ck.id,
        term: ck.term,
        zh: ck.zh,
        example: ck.example
      }));
      const promptText = Prompts.buildReviewPrompt({
        taskType: d.taskType, speakingPart: d.speakingPart, targetBand: d.targetBand,
        question: d.question, draft: d.draft, hasImage: Boolean(d.taskType === 't1' && d.imageDataUrl),
        targetChunks
      });

      runAiWorkflow({
        title: '考官四维诊断与今日点菜语块核销',
        promptText, imageDataUrl: d.taskType === 't1' ? d.imageDataUrl : '',
        loadingEl: $('ieltsLoadingBox'), loadingTextEl: $('ieltsLoadingText'),
        loadingMsg: '考官正在逐句改错并核验「今日点菜」语块...',
        onSuccess: parsed => {
          const newlyMastered = applyReviewTargetChunksAutoMastery(d, parsed);
          d.reviewResult = parsed;
          recordReviewErrorsToLog(d, parsed);
          saveStore();
          updateErrorLogBadge();
          renderReviewOutput(parsed);
          updateUntangleLoom();
          if (newlyMastered.length > 0) {
            if (fx.spawnCelebrationBurst) fx.spawnCelebrationBurst(54, 34);
            showToast(`🎉 今日点菜语块「${newlyMastered.join('、')}」用对了！已自动核销为「已用熟（${shortMonthDayStr()}）」`);
          } else {
            showToast('🎯 考官四维精修已生成，错句已自动归入「纠错复盘本」');
          }
        }
      });
    });

    $('btnLoadDemoIelts').addEventListener('click', () => {
      const d = getActiveDraft();
      d.taskType = 't2';
      d.question = Prompts.DEMO_DATA.question_t2;
      d.draft = Prompts.DEMO_DATA.draft_t2;
      d.ideasResult = Prompts.DEMO_DATA.ideas_t2;
      d.reviewResult = Prompts.DEMO_DATA.review_t2;
      saveStore();
      renderActiveDraftToEditor();
      switchRightPanel('review');
      pulseDoodleBump();
      showToast('👀 已载入演示（右上方三步流线仪已随之点亮！）');
    });

    [$('ideasResultContainer'), $('reviewResultContainer'), $('commResultContainer')].forEach(panel => {
      if (!panel) return;
      panel.addEventListener('click', e => {
        const insBtn = e.target.closest('[data-insert-text]');
        if (insBtn) { insertIntoDraftEditor(insBtn.dataset.insertText, false); showToast('已插入正文光标处'); return; }
        const blkBtn = e.target.closest('[data-insert-block]');
        if (blkBtn) { insertIntoDraftEditor(blkBtn.dataset.insertBlock, true); showToast('已将结构提纲贴入左侧编辑区'); return; }
        const repBtn = e.target.closest('[data-replace-idx]');
        if (repBtn) {
          const d = getActiveDraft();
          const idx = Number(repBtn.dataset.replaceIdx);
          const item = d.reviewResult?.sentence_upgrades?.[idx];
          if (item && item.original && d.draft.includes(item.original)) {
            d.draft = d.draft.replace(item.original, item.upgraded);
            $('draftEditor').value = d.draft;
            saveStore();
            updateWordAndParaStats(false);
            repBtn.textContent = '✓ 已替换';
            showToast('✅ 已将正文中的原句替换为升级句');
          } else {
            insertIntoDraftEditor(item?.upgraded || '', true);
            showToast('未精确匹配到原句，已为你追加在光标处');
          }
          return;
        }
        const copyClaudeBtn = e.target.closest('[data-copy-claude]');
        if (copyClaudeBtn) {
          const d = getActiveDraft();
          const mode = copyClaudeBtn.dataset.copyClaude;
          const errList = extractClaudeErrorList(d.reviewResult);
          const finalOut = mode === 'both'
            ? `【作文原文】\n${(d.draft || '').trim()}\n\n${errList}`
            : errList;
          navigator.clipboard.writeText(finalOut).then(() => {
            showToast(mode === 'both' ? '📋 已复制「原文 + 错误清单」，可直接发给 Claude！' : '📋 已复制错误清单！');
          }).catch(() => {
            showToast('复制失败，请手动选中复制');
          });
          return;
        }
        const copyChunkBtn = e.target.closest('[data-copy-chunk]');
        if (copyChunkBtn) {
          navigator.clipboard.writeText(copyChunkBtn.dataset.copyChunk || '').then(() => {
            showToast('📋 已复制语块');
          }).catch(() => {});
          return;
        }
      });
    });

    /* ---- Personal Corpus & Sentence Drill Events ---- */
    if ($('corpusRegisterTabs')) {
      $('corpusRegisterTabs').addEventListener('click', e => {
        const pill = e.target.closest('[data-creg]');
        if (!pill) return;
        ui.corpusRegFilter = pill.dataset.creg;
        $('corpusRegisterTabs').querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b === pill));
        renderCorpusStudio(true);
      });
    }

    if ($('corpusStatusTabs')) {
      $('corpusStatusTabs').addEventListener('click', e => {
        const pill = e.target.closest('[data-cst]');
        if (!pill) return;
        ui.corpusStatusFilter = pill.dataset.cst;
        $('corpusStatusTabs').querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b === pill));
        renderCorpusStudio(true);
      });
    }

    if ($('btnCorpusMaskTerm')) {
      $('btnCorpusMaskTerm').addEventListener('click', () => {
        ui.corpusMaskTerm = !ui.corpusMaskTerm;
        $('btnCorpusMaskTerm').classList.toggle('active', ui.corpusMaskTerm);
        renderCorpusList(getFilteredCorpusItems());
        showToast(ui.corpusMaskTerm ? '🙈 已遮住左侧英文语块：看着中文释义默想表达吧' : '👁️ 已取消英文遮罩');
      });
    }

    if ($('corpusSearchInput')) {
      $('corpusSearchInput').addEventListener('input', e => {
        ui.corpusSearch = e.target.value;
        renderCorpusStudio(true);
      });
    }

    if ($('corpusItemsList')) {
      $('corpusItemsList').addEventListener('click', e => {
        const stBtn = e.target.closest('[data-toggle-corpus-status]');
        if (stBtn) {
          e.stopPropagation();
          toggleCorpusItemStatus(stBtn.dataset.toggleCorpusStatus);
          return;
        }
        const row = e.target.closest('[data-select-corpus]');
        if (row) {
          selectCorpusItem(row.dataset.selectCorpus, false);
        }
      });
    }

    if ($('btnToggleCorpusStatus')) {
      $('btnToggleCorpusStatus').addEventListener('click', () => {
        if (ui.activeCorpusId) toggleCorpusItemStatus(ui.activeCorpusId);
      });
    }

    if ($('btnDeleteCustomCorpus')) {
      $('btnDeleteCustomCorpus').addEventListener('click', () => {
        if (!ui.activeCorpusId) return;
        store.customCorpus = (store.customCorpus || []).filter(x => x.id !== ui.activeCorpusId);
        ui.activeCorpusId = '';
        saveStore();
        renderCorpusStudio(false);
        showToast('已删除该条自定义语块');
      });
    }

    if ($('btnPeekCorpusExample')) {
      $('btnPeekCorpusExample').addEventListener('click', () => {
        ui.hideCorpusExample = !ui.hideCorpusExample;
        renderCorpusFocusPanel(true);
      });
    }

    if ($('btnFillShellFrame')) {
      $('btnFillShellFrame').addEventListener('click', () => {
        const item = getAllCorpusItems().find(x => x.id === ui.activeCorpusId);
        if (item) {
          fillShellFrameIntoCorpusInput(item);
          showToast('🐚 句架已填入，直接把高亮的 [ ] 改成你熟悉的词即可！');
        }
      });
    }

    if ($('corpusShellSwapsList')) {
      $('corpusShellSwapsList').addEventListener('click', e => {
        const chip = e.target.closest('[data-pick-shell-swap]');
        if (!chip) return;
        const item = getAllCorpusItems().find(x => x.id === ui.activeCorpusId);
        if (!item) return;
        const inp = $('corpusSentenceInput');
        if (inp && !inp.value.trim()) {
          fillShellFrameIntoCorpusInput(item);
        } else if (inp) {
          inp.focus();
        }
        const hintStr = chip.dataset.pickShellSwap || '';
        showToast(`💡 替换灵感：${hintStr}`);
      });
    }

    // 🎯 写作工作台 & 课堂习题本「今日点菜」交互委托（偷看原例句 / 单个换词 / 换一组 / 一键核销）
    [$('todayMenuBar'), $('nbTodayMenuBar')].forEach(bar => {
      if (!bar) return;
      bar.addEventListener('click', e => {
        const peekBtn = e.target.closest('[data-menu-peek-id]');
        if (peekBtn) {
          const scope = peekBtn.dataset.menuScope;
          const cid = peekBtn.dataset.menuPeekId;
          const key = scope === 'notebook' ? 'nbMenuPeekId' : 'writingMenuPeekId';
          ui[key] = (ui[key] === cid) ? '' : cid;
          if (scope === 'notebook') renderNotebookTodayMenu(false);
          else renderWritingTodayMenu(false);
          return;
        }
        const swapBtn = e.target.closest('[data-menu-swap-slot]');
        if (swapBtn) {
          swapMenuChunkSlot(swapBtn.dataset.menuScope, Number(swapBtn.dataset.menuSwapSlot));
          return;
        }
        const masterBtn = e.target.closest('[data-menu-master-id]');
        if (masterBtn) {
          const cid = masterBtn.dataset.menuMasterId;
          const res = markChunkMasteredWithTodayDate(cid);
          if (res) {
            saveStore();
            updateCorpusBadges();
            renderNotebookTodayMenu(false);
            renderWritingTodayMenu(false);
            pulseDoodleBump();
            showToast(`🎉 已核销为「已用熟（${res.date}）」：${res.term}`);
          }
          return;
        }
        const insBtn = e.target.closest('[data-menu-insert-snippet]');
        if (insBtn) {
          insertIntoDraftEditor(insBtn.dataset.menuInsertSnippet, false);
          showToast('已将语块核心词插入正文光标处');
          return;
        }
        const closePeekBtn = e.target.closest('[data-menu-close-peek]');
        if (closePeekBtn) {
          const scope = closePeekBtn.dataset.menuClosePeek;
          ui[scope === 'notebook' ? 'nbMenuPeekId' : 'writingMenuPeekId'] = '';
          if (scope === 'notebook') renderNotebookTodayMenu(false);
          else renderWritingTodayMenu(false);
        }
      });
    });

    if ($('btnRefreshAllMenuChunks')) {
      $('btnRefreshAllMenuChunks').addEventListener('click', () => refreshAllMenuChunks('writing'));
    }
    if ($('btnNbRefreshAllMenuChunks')) {
      $('btnNbRefreshAllMenuChunks').addEventListener('click', () => refreshAllMenuChunks('notebook'));
    }

    if ($('btnToggleCorpusHints')) {
      $('btnToggleCorpusHints').addEventListener('click', () => {
        ui.showHints = !ui.showHints;
        renderCorpusFocusPanel(true);
      });
    }

    if ($('btnAiMoreCorpusHints')) {
      $('btnAiMoreCorpusHints').addEventListener('click', runCorpusAiHints);
    }

    if ($('corpusSentenceInput')) {
      $('corpusSentenceInput').addEventListener('input', e => {
        if (!ui.activeCorpusId) return;
        const prog = ensureCorpusProgress(ui.activeCorpusId, 'todo');
        prog.draftSentence = e.target.value;
        prog.updatedAt = Date.now();
        saveStore();
      });
      $('corpusSentenceInput').addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          runCorpusSentenceGrade();
        }
      });
    }

    if ($('btnGradeCorpusSentence')) {
      $('btnGradeCorpusSentence').addEventListener('click', runCorpusSentenceGrade);
    }

    if ($('btnNextTodoCorpus')) {
      $('btnNextTodoCorpus').addEventListener('click', () => pickNextCorpusItem('todo'));
    }

    if ($('btnQuizTodoCorpus')) {
      $('btnQuizTodoCorpus').addEventListener('click', () => pickNextCorpusItem('todo'));
    }

    if ($('btnQuizMasteredCorpus')) {
      $('btnQuizMasteredCorpus').addEventListener('click', () => pickNextCorpusItem('mastered'));
    }

    if ($('corpusGradeResult')) {
      $('corpusGradeResult').addEventListener('click', e => {
        const masterNextBtn = e.target.closest('[data-mark-mastered-next]');
        if (masterNextBtn) {
          const cid = masterNextBtn.dataset.markMasteredNext;
          const prog = ensureCorpusProgress(cid, 'todo');
          prog.draftSentence = '';
          toggleCorpusItemStatus(cid, 'mastered');
          pickNextCorpusItem('todo');
          return;
        }
        const nextBtn = e.target.closest('[data-jump-next-corpus]');
        if (nextBtn) {
          pickNextCorpusItem('todo');
          return;
        }
        const copyErrBtn = e.target.closest('[data-copy-corpus-claude]');
        if (copyErrBtn) {
          navigator.clipboard.writeText(copyErrBtn.dataset.copyCorpusClaude || '').then(() => {
            showToast('📋 已复制该条错误记录');
          }).catch(() => {});
          return;
        }
        const gotoLogBtn = e.target.closest('[data-goto-errlog]');
        if (gotoLogBtn) {
          store.ieltsSubView = 'errlog';
          saveStore();
          syncIeltsSubView();
          return;
        }
        const savePassBtn = e.target.closest('[data-save-pass-errlog]');
        if (savePassBtn) {
          const cid = savePassBtn.dataset.savePassErrlog;
          const item = getAllCorpusItems().find(x => x.id === cid);
          const g = ui.latestCorpusGradeById[cid];
          if (item && g) {
            recordErrorLogUnit({
              date: todayStr(),
              kind: 'corpus',
              kindLabel: '语块造句',
              topic: item.term,
              context: item.origin || '',
              original: g._userSentence || '',
              corrected: g.corrected || g._userSentence || '',
              reason: g.feedback || g.chunk_check || '',
              naturalNote: g.natural_note || ''
            });
            g._autoLogged = true;
            saveStore();
            updateErrorLogBadge();
            renderCorpusFocusPanel(true);
            showToast('📒 已收进纠错复盘本！');
          }
        }
      });
    }

    if ($('btnToggleCorpusHistory')) {
      $('btnToggleCorpusHistory').addEventListener('click', () => {
        ui.showHistory = !ui.showHistory;
        renderCorpusFocusPanel(true);
      });
    }

    if ($('btnOpenAddCorpusModal')) {
      $('btnOpenAddCorpusModal').addEventListener('click', () => {
        $('newCorpusRegister').value = 'writing-both';
        $('newCorpusTerm').value = '';
        $('newCorpusZh').value = '';
        $('newCorpusExample').value = '';
        $('newCorpusOrigin').value = '';
        openModal('corpusAddModal');
      });
    }

    if ($('btnSaveNewCorpus')) {
      $('btnSaveNewCorpus').addEventListener('click', () => {
        const term = ($('newCorpusTerm').value || '').trim();
        if (!term) {
          showToast('请填写语块表达');
          $('newCorpusTerm').focus();
          return;
        }
        const regVal = $('newCorpusRegister').value;
        const register = regVal === 'speaking-only' ? 'speaking' : 'writing';
        const alsoSpoken = regVal === 'writing-both';
        const newItem = {
          id: uid('ck_usr'),
          isCustom: true,
          register,
          alsoSpoken,
          term,
          zh: ($('newCorpusZh').value || '').trim(),
          example: ($('newCorpusExample').value || '').trim(),
          origin: ($('newCorpusOrigin').value || '').trim() || '手动新增',
          defaultStatus: 'todo',
          topicHints: []
        };
        store.customCorpus = Array.isArray(store.customCorpus) ? store.customCorpus : [];
        store.customCorpus.unshift(newItem);
        ui.activeCorpusId = newItem.id;
        saveStore();
        closeModal('corpusAddModal');
        renderCorpusStudio(false);
        showToast(`✅ 已加入语块库：${term}`);
      });
    }

    if ($('btnMobileBackToCorpusList')) {
      $('btnMobileBackToCorpusList').addEventListener('click', () => {
        $('corpusItemsList')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    /* ---- Cloud Sync (Phone ⇄ PC) Events ---- */
    if ($('btnOpenSyncModal')) {
      $('btnOpenSyncModal').addEventListener('click', () => {
        $('syncGithubTokenInput').value = syncCfg.githubToken || '';
        $('syncGistIdInput').value = syncCfg.gistId || '';
        $('syncPagesUrlInput').value = syncCfg.pagesUrl || (window.location.protocol.startsWith('http') ? (window.location.origin + window.location.pathname) : '');
        const st = $('cloudSyncModalStatus');
        if (st) {
          st.style.color = 'var(--ink-secondary)';
          st.textContent = syncCfg.enabled && syncCfg.gistId
            ? `✅ 当前双向云同步开启中（云端库 ID：${syncCfg.gistId}）`
            : '粘贴 GitHub Token 后点「⚡ 连接并双向合并同步」即可自动建库同步。';
        }
        openModal('cloudSyncModal');
      });
    }

    if ($('btnEnableAndSyncNow')) {
      $('btnEnableAndSyncNow').addEventListener('click', async () => {
        const extracted = parseSyncInputOrMagicLink($('syncGithubTokenInput').value);
        const tok = extracted.token;
        const st = $('cloudSyncModalStatus');
        if (!tok) {
          showToast('请先粘贴 ghp_... 开头的 GitHub Token（或直接粘贴专属登录链接）');
          $('syncGithubTokenInput').focus();
          return;
        }
        $('syncGithubTokenInput').value = tok;
        syncCfg.githubToken = tok;
        syncCfg.gistId = extracted.gistId || ($('syncGistIdInput').value || '').trim();
        syncCfg.pagesUrl = ($('syncPagesUrlInput').value || '').trim();
        syncCfg.syncAiKey = false;
        syncCfg.enabled = true;
        saveSyncConfig();
        if (st) {
          st.style.color = 'var(--ink-secondary)';
          st.textContent = '正在连接 GitHub 私人加密云同步库...';
        }
        await ensureOrSyncGist('both');
        if (!syncCfg.pagesUrl) {
          try {
            const uResp = await fetch('https://api.github.com/user', {
              headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${tok}` }
            });
            if (uResp.ok) {
              const uData = await uResp.json();
              if (uData && uData.login) {
                syncCfg.pagesUrl = `https://${uData.login}.github.io/dual-studio/`;
                saveSyncConfig();
              }
            }
          } catch (_) {}
        }
        $('syncGistIdInput').value = syncCfg.gistId || '';
        $('syncPagesUrlInput').value = syncCfg.pagesUrl || '';
        if (syncCfg.gistId && st && !st.textContent.startsWith('❌')) {
          st.style.color = 'var(--teal)';
          st.textContent = `✅ 双向自动同步已打通！（Gist ID: ${syncCfg.gistId}）。现在直接点旁边「📱 复制手机免输密码专属登录链接」发到手机微信打开即可！`;
          showToast('☁️ 手机 ⇄ 电脑双向云同步已开启！');
        }
      });
    }

    if ($('btnCopyMobileMagicLink')) {
      $('btnCopyMobileMagicLink').addEventListener('click', () => {
        syncCfg.githubToken = ($('syncGithubTokenInput').value || '').trim() || syncCfg.githubToken;
        syncCfg.gistId = ($('syncGistIdInput').value || '').trim() || syncCfg.gistId;
        syncCfg.pagesUrl = ($('syncPagesUrlInput').value || '').trim() || syncCfg.pagesUrl;
        saveSyncConfig();
        if (!syncCfg.githubToken) {
          showToast('请先填写 GitHub Token 并连接一次同步');
          return;
        }
        if (!syncCfg.pagesUrl) {
          showToast('请先完成手机网页地址部署（填入 https://...github.io/... 地址）后再生成专属登录链接');
          $('syncPagesUrlInput').focus();
          return;
        }
        const link = generateMobileMagicLink();
        navigator.clipboard.writeText(link).then(() => {
          showToast('📱 已复制手机专属免密登录链接！发到自己微信点开即自动绑定同步');
        }).catch(() => {});
      });
    }

    if ($('btnForcePushCloud')) {
      $('btnForcePushCloud').addEventListener('click', async () => {
        const extracted = parseSyncInputOrMagicLink($('syncGithubTokenInput').value);
        const tok = extracted.token || syncCfg.githubToken;
        if (!tok) { showToast('请先填写 GitHub Token'); return; }
        syncCfg.githubToken = tok;
        if (extracted.gistId) syncCfg.gistId = extracted.gistId;
        else if (($('syncGistIdInput').value || '').trim()) syncCfg.gistId = $('syncGistIdInput').value.trim();
        syncCfg.syncAiKey = false;
        syncCfg.enabled = true;
        saveSyncConfig();

        const st = $('cloudSyncModalStatus');
        if (st) { st.style.color = 'var(--ink-secondary)'; st.textContent = '⬆️ 正在以当前页面数据 100% 覆盖上传到云端...'; }
        await ensureOrSyncGist('force-push');
        $('syncGistIdInput').value = syncCfg.gistId || '';
        if (st && !st.textContent.startsWith('❌')) {
          st.style.color = 'var(--teal)';
          st.textContent = '✅ 已把当前页面的数据设为唯一标准并覆盖云端！现在去另一台设备点「⬇️ 从云端拉取覆盖当前端」（或重新打开专属链接）就完全一致了。';
          showToast('⬆️ 已以当前端为准覆盖云端！');
        }
      });
    }

    if ($('btnForcePullCloud')) {
      $('btnForcePullCloud').addEventListener('click', async () => {
        const extracted = parseSyncInputOrMagicLink($('syncGithubTokenInput').value);
        const tok = extracted.token || syncCfg.githubToken;
        if (!tok) { showToast('请先填写 GitHub Token（或把专属登录链接直接粘到第一个框）'); return; }
        syncCfg.githubToken = tok;
        if (extracted.gistId) syncCfg.gistId = extracted.gistId;
        else if (($('syncGistIdInput').value || '').trim()) syncCfg.gistId = $('syncGistIdInput').value.trim();
        syncCfg.syncAiKey = false;
        syncCfg.enabled = true;
        saveSyncConfig();

        const st = $('cloudSyncModalStatus');
        if (st) { st.style.color = 'var(--ink-secondary)'; st.textContent = '⬇️ 正在从云端拉取标准数据并 100% 覆盖本机...'; }
        await ensureOrSyncGist('force-pull');
        $('syncGistIdInput').value = syncCfg.gistId || '';
        if (st && !st.textContent.startsWith('❌')) {
          st.style.color = 'var(--teal)';
          st.textContent = '✅ 已从云端 100% 同步覆盖到当前设备，两端数据现已完全一致！';
          showToast('⬇️ 已同步为最新标准数据！');
        }
      });
    }

    if ($('btnDisableCloudSync')) {
      $('btnDisableCloudSync').addEventListener('click', () => {
        syncCfg.enabled = false;
        saveSyncConfig();
        updateCloudSyncBadge();
        const st = $('cloudSyncModalStatus');
        if (st) {
          st.style.color = 'var(--ink-muted)';
          st.textContent = '已暂停本机自动云同步（本地练习数据完好保留）。';
        }
        showToast('已暂停本机云同步');
      });
    }

    // 当从手机切回电脑或解锁屏幕回到页面时，自动静默拉取另一端刚刚更新的进度！
    const autoPullOnResume = () => {
      if (document.hidden || !syncCfg.enabled || !syncCfg.githubToken) return;
      const now = Date.now();
      if (now - cloudState.lastPullCheckTs < 8000) return;
      cloudState.lastPullCheckTs = now;
      ensureOrSyncGist('pull');
    };
    document.addEventListener('visibilitychange', autoPullOnResume);
    window.addEventListener('focus', autoPullOnResume);

    /* ---- Classroom Exercise Notebook (Task 1 & Task 2) Events ---- */
    if ($('nbKindSwitch')) {
      $('nbKindSwitch').addEventListener('click', e => {
        const btn = e.target.closest('[data-nb-kind]');
        if (!btn) return;
        const targetKind = btn.dataset.nbKind === 't2' ? 't2' : 't1';
        ensureNotebookData(store);
        store.notebook.activeKind = targetKind;
        const curCh = getActiveNotebookChapter();
        if ((curCh.kind || 't1') !== targetKind) {
          const firstOfKind = store.notebook.chapters.find(c => (c.kind || 't1') === targetKind);
          if (firstOfKind) store.notebook.activeChapterId = firstOfKind.id;
        }
        saveStore();
        renderNotebookStudio();
      });
    }

    if ($('nbChaptersList')) {
      $('nbChaptersList').addEventListener('click', e => {
        const stBtn = e.target.closest('[data-nb-cycle-status]');
        if (stBtn) {
          e.stopPropagation();
          const ch = store.notebook.chapters.find(c => c.id === stBtn.dataset.nbCycleStatus);
          if (ch) {
            const order = ['todo', 'doing', 'done'];
            const next = order[(order.indexOf(ch.status || 'todo') + 1) % order.length];
            ch.status = next;
            ch.updatedAt = Date.now();
            saveStore();
            renderNotebookStudio();
          }
          return;
        }
        const delChBtn = e.target.closest('[data-nb-del-chapter]');
        if (delChBtn) {
          e.stopPropagation();
          const cid = delChBtn.dataset.nbDelChapter;
          const curKind = store.notebook.activeKind || 't1';
          store.notebook.chapters = store.notebook.chapters.filter(c => c.id !== cid);
          if (store.notebook.activeChapterId === cid) {
            const fallback = store.notebook.chapters.find(c => (c.kind || 't1') === curKind) || store.notebook.chapters[0];
            if (fallback) store.notebook.activeChapterId = fallback.id;
          }
          saveStore();
          renderNotebookStudio();
          showToast('已删除该分类章节');
          return;
        }
        const row = e.target.closest('[data-nb-chapter]');
        if (row) {
          store.notebook.activeChapterId = row.dataset.nbChapter;
          saveStore();
          renderNotebookStudio();
        }
      });
    }

    if ($('btnNbAddChapter')) {
      $('btnNbAddChapter').addEventListener('click', () => {
        const bar = $('nbAddChapterBar');
        if (!bar) return;
        const willShow = bar.classList.contains('hidden');
        bar.classList.toggle('hidden', !willShow);
        if (willShow) {
          const curKind = store.notebook?.activeKind === 't2' ? 't2' : 't1';
          const sameKindCount = (store.notebook?.chapters || []).filter(c => (c.kind || 't1') === curKind).length;
          $('nbNewChapterCode').value = curKind === 't2' ? `T2-${sameKindCount + 1}` : `W${sameKindCount + 1}`;
          $('nbNewChapterTitle').value = '';
          $('nbNewChapterTitle').placeholder = curKind === 't2' ? '例如：大作文 · 教育话题专项' : '例如：小作文 · 动态混合图';
          $('nbNewChapterTitle').focus();
        }
      });
    }

    if ($('btnNbConfirmAddChapter')) {
      $('btnNbConfirmAddChapter').addEventListener('click', () => {
        const curKind = store.notebook?.activeKind === 't2' ? 't2' : 't1';
        const code = ($('nbNewChapterCode').value || '').trim() || (curKind === 't2' ? 'T2' : 'W');
        const title = ($('nbNewChapterTitle').value || '').trim();
        if (!title) {
          showToast('请输入新分类名称');
          $('nbNewChapterTitle').focus();
          return;
        }
        const newCh = {
          id: uid('nb_ch'),
          kind: curKind,
          code,
          title,
          status: 'todo',
          updatedAt: Date.now(),
          pages: [createBlankNotebookPage(title, 1)]
        };
        store.notebook.chapters.push(newCh);
        store.notebook.activeChapterId = newCh.id;
        store.notebook.activePageByChapter[newCh.id] = newCh.pages[0].id;
        $('nbAddChapterBar')?.classList.add('hidden');
        saveStore();
        renderNotebookStudio();
        showToast(`📓 已新增${curKind === 't2' ? '大作文' : '小作文'}分类：${code} ${title}`);
      });
    }

    const addNewPageToActiveChapter = () => {
      const ch = getActiveNotebookChapter();
      const fresh = createBlankNotebookPage(ch.title, ch.pages.length + 1);
      ch.pages.push(fresh);
      store.notebook.activePageByChapter[ch.id] = fresh.id;
      saveStore();
      renderNotebookStudio();
      showToast(`📄 已在「${ch.title}」下新增第 ${ch.pages.length} 页练习`);
    };

    if ($('btnNbAddPage')) {
      $('btnNbAddPage').addEventListener('click', addNewPageToActiveChapter);
    }

    if ($('nbPageTabs')) {
      $('nbPageTabs').addEventListener('click', e => {
        const addBtn = e.target.closest('[data-nb-new-page]');
        if (addBtn) {
          addNewPageToActiveChapter();
          return;
        }
        const tab = e.target.closest('[data-nb-page]');
        if (tab) {
          const ch = getActiveNotebookChapter();
          store.notebook.activePageByChapter[ch.id] = tab.dataset.nbPage;
          saveStore();
          renderNotebookStudio();
        }
      });
    }

    if ($('btnNbDeletePage')) {
      $('btnNbDeletePage').addEventListener('click', () => {
        const ch = getActiveNotebookChapter();
        const page = getActiveNotebookPage();
        if (ch.pages.length <= 1) {
          page.promptNote = '';
          page.promptNoteHtml = '';
          page.images = [];
          page.sections = { intro: '', overview: '', details3: '', details4: '' };
          page.sectionsHtml = { intro: '', overview: '', details3: '', details4: '' };
          page.content = '';
          page.updatedAt = Date.now();
          saveStore();
          renderNotebookStudio();
          showToast('已清空本页内容');
          return;
        }
        ch.pages = ch.pages.filter(p => p.id !== page.id);
        store.notebook.activePageByChapter[ch.id] = ch.pages[0].id;
        saveStore();
        renderNotebookStudio();
        showToast('已删除该练习页');
      });
    }

    if ($('nbPageTitleInput')) {
      $('nbPageTitleInput').addEventListener('input', e => {
        const page = getActiveNotebookPage();
        page.title = e.target.value;
        page.updatedAt = Date.now();
        saveStore();
      });
    }

    // 笔记本富文本编辑器（支持四段书写 + 题目备注 + 纯文本干净粘贴 + 握笔即划高亮）
    document.querySelectorAll('#ieltsNotebookStudio .nb-rich-editor').forEach(richEl => {
      richEl.addEventListener('input', () => {
        persistRichEditorToStore(richEl);
      });

      richEl.addEventListener('paste', e => {
        const items = e.clipboardData && e.clipboardData.items;
        if (items) {
          for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
              // 图片粘贴交由全局图表贴入监听器处理
              return;
            }
          }
        }
        // 文字粘贴统一清洗为纯文本，防止带入外部网页杂乱背景色和字体
        e.preventDefault();
        const plain = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
        if (plain) {
          document.execCommand('insertText', false, plain);
        }
      });

      richEl.addEventListener('mouseup', e => {
        if (!ui.activeHighlighterPen) return;
        if (ui.activeHighlighterPen === 'clear') {
          const sel = window.getSelection();
          if (sel && !sel.isCollapsed) {
            applyHighlightOnCurrentSelection('clear');
            return;
          }
          const clickedMark = e.target.closest?.('mark.hl-mark');
          if (clickedMark && richEl.contains(clickedMark)) {
            unwrapSingleMarkElement(clickedMark);
          }
          return;
        }
        applyHighlightOnCurrentSelection(ui.activeHighlighterPen);
      });

      richEl.addEventListener('touchend', () => {
        if (!ui.activeHighlighterPen) return;
        setTimeout(() => {
          applyHighlightOnCurrentSelection(ui.activeHighlighterPen);
        }, 60);
      });
    });

    // 荧光笔工具栏点击（mousedown 阻止失焦以保留用户当前选中的文字！）
    if ($('nbHighlighterBar')) {
      $('nbHighlighterBar').addEventListener('mousedown', e => {
        if (e.target.closest('[data-hl-pen]')) {
          e.preventDefault();
        }
      });

      $('nbHighlighterBar').addEventListener('click', e => {
        const btn = e.target.closest('[data-hl-pen]');
        if (!btn) return;
        const pen = btn.dataset.hlPen;

        // 若当前在笔记本框内已有选中的文字（或点取消高亮且光标在高亮块内），优先直接对该选区执行上色/擦除！
        const appliedImmediately = applyHighlightOnCurrentSelection(pen);
        if (appliedImmediately) {
          return;
        }

        // 若没有选中文字，则切换「握笔连续划词 / 橡皮点擦」模式
        ui.activeHighlighterPen = (ui.activeHighlighterPen === pen) ? '' : pen;
        syncHighlighterToolbarUI();
      });
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && ui.activeHighlighterPen) {
        ui.activeHighlighterPen = '';
        syncHighlighterToolbarUI();
      }
    });

    if ($('btnNbUploadChart')) {
      $('btnNbUploadChart').addEventListener('click', () => $('nbChartFileInput')?.click());
    }
    if ($('nbDropPlaceholder')) {
      $('nbDropPlaceholder').addEventListener('click', () => $('nbChartFileInput')?.click());
    }
    if ($('nbChartFileInput')) {
      $('nbChartFileInput').addEventListener('change', e => {
        const files = e.target.files;
        if (files && files.length) {
          Array.from(files).forEach(f => handleNotebookImageFile(f));
        }
        e.target.value = '';
      });
    }

    const nbDrop = $('nbChartDropZone');
    if (nbDrop) {
      nbDrop.addEventListener('dragover', e => { e.preventDefault(); nbDrop.classList.add('dragover'); });
      nbDrop.addEventListener('dragleave', () => nbDrop.classList.remove('dragover'));
      nbDrop.addEventListener('drop', e => {
        e.preventDefault();
        nbDrop.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files.length) {
          Array.from(e.dataTransfer.files).forEach(f => handleNotebookImageFile(f));
        }
      });
    }

    if ($('nbImagesGallery')) {
      $('nbImagesGallery').addEventListener('click', e => {
        const delBtn = e.target.closest('[data-nb-del-img]');
        if (delBtn) {
          const idx = Number(delBtn.dataset.nbDelImg);
          const page = getActiveNotebookPage();
          if (Array.isArray(page.images)) {
            page.images.splice(idx, 1);
            page.updatedAt = Date.now();
            saveStore();
            renderNotebookGallery(page);
          }
          return;
        }
        const zoomImg = e.target.closest('[data-nb-zoom-img]');
        if (zoomImg) {
          const idx = Number(zoomImg.dataset.nbZoomImg);
          const page = getActiveNotebookPage();
          const src = page.images?.[idx];
          if (src) {
            $('lightboxImg').src = src;
            openModal('imgLightboxModal');
          }
        }
      });
    }

    if ($('btnNbCopyMyText')) {
      $('btnNbCopyMyText').addEventListener('click', () => {
        const page = getActiveNotebookPage();
        normalizeNotebookPageSections(page);
        const txt = (page.content || '').trim();
        if (!txt) {
          showToast('当前页还没有写内容哦');
          $('nbSecIntro')?.focus();
          return;
        }
        navigator.clipboard.writeText(txt).then(() => {
          showToast('📋 已将四段合成完整正文复制，可直接发给辅课 AI！');
        }).catch(() => {});
      });
    }

    /* ---- Dated Error & Review Log Events ---- */
    if ($('errLogDateSelect')) {
      $('errLogDateSelect').addEventListener('change', e => {
        ui.errLogDateFilter = e.target.value;
        renderErrorLogStudio();
      });
    }

    if ($('errLogKindTabs')) {
      $('errLogKindTabs').addEventListener('click', e => {
        const pill = e.target.closest('[data-ekind]');
        if (!pill) return;
        ui.errLogKindFilter = pill.dataset.ekind;
        $('errLogKindTabs').querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b === pill));
        renderErrorLogStudio();
      });
    }

    if ($('errLogSearchInput')) {
      $('errLogSearchInput').addEventListener('input', e => {
        ui.errLogSearch = e.target.value;
        renderErrorLogStudio();
      });
    }

    if ($('errLogCardsList')) {
      $('errLogCardsList').addEventListener('click', e => {
        const copyBtn = e.target.closest('[data-copy-errunit]');
        if (copyBtn) {
          const unit = (store.errorLog || []).find(u => u.id === copyBtn.dataset.copyErrunit);
          if (!unit) return;
          const txt = formatErrorLogUnitText(unit);
          navigator.clipboard.writeText(txt).then(() => {
            const origLabel = copyBtn.textContent;
            copyBtn.textContent = '✓ 已复制整块';
            setTimeout(() => { copyBtn.textContent = origLabel; }, 1400);
            showToast(`📋 已复制「${unit.topic}」复盘块，可直接去粘贴！`);
          }).catch(() => {
            showToast('复制失败，请手动选中文本框复制');
          });
          return;
        }
        const delBtn = e.target.closest('[data-del-errunit]');
        if (delBtn) {
          store.errorLog = (store.errorLog || []).filter(u => u.id !== delBtn.dataset.delErrunit);
          saveStore();
          renderErrorLogStudio();
          showToast('已移除该条纠错记录');
        }
      });
    }

    if ($('btnCopyTodayErrLog')) {
      $('btnCopyTodayErrLog').addEventListener('click', () => {
        const today = todayStr();
        const units = (store.errorLog || []).filter(u => u.date === today);
        if (!units.length) {
          showToast(`今天 (${today}) 还没有纠错记录可复制`);
          return;
        }
        const combined = units.map(formatErrorLogUnitText).join('\n\n---\n\n');
        navigator.clipboard.writeText(combined).then(() => {
          showToast(`📋 已一键复制今日全部 ${units.length} 个纠错块！`);
        }).catch(() => {});
      });
    }

    if ($('btnCopyFilteredErrLog')) {
      $('btnCopyFilteredErrLog').addEventListener('click', () => {
        const units = getFilteredErrorLogUnits();
        if (!units.length) {
          showToast('当前列表没有可复制的记录');
          return;
        }
        const combined = units.map(formatErrorLogUnitText).join('\n\n---\n\n');
        navigator.clipboard.writeText(combined).then(() => {
          showToast(`📋 已复制当前列表共 ${units.length} 个纠错块！`);
        }).catch(() => {});
      });
    }

    if ($('btnToggleManualErrForm')) {
      $('btnToggleManualErrForm').addEventListener('click', () => {
        const box = $('manualErrFormBox');
        if (!box) return;
        const willShow = box.classList.contains('hidden');
        box.classList.toggle('hidden', !willShow);
        if (willShow) {
          $('manualErrDate').value = todayStr();
          $('manualErrTopic').focus();
        }
      });
    }

    if ($('btnCancelManualErr')) {
      $('btnCancelManualErr').addEventListener('click', () => {
        $('manualErrFormBox')?.classList.add('hidden');
      });
    }

    if ($('btnSaveManualErr')) {
      $('btnSaveManualErr').addEventListener('click', () => {
        const topic = ($('manualErrTopic').value || '').trim();
        const orig = ($('manualErrOrig').value || '').trim();
        if (!topic || !orig) {
          showToast('请至少填写「知识点/语块名称」和「原句/错法」');
          return;
        }
        recordErrorLogUnit({
          date: ($('manualErrDate').value || '').trim() || todayStr(),
          kind: 'corpus',
          kindLabel: '手动纠错',
          topic,
          context: ($('manualErrContext').value || '').trim(),
          original: orig,
          corrected: ($('manualErrCorr').value || '').trim(),
          reason: ($('manualErrReason').value || '').trim(),
          naturalNote: ''
        });
        saveStore();
        $('manualErrTopic').value = '';
        $('manualErrOrig').value = '';
        $('manualErrCorr').value = '';
        $('manualErrReason').value = '';
        $('manualErrFormBox')?.classList.add('hidden');
        renderErrorLogStudio();
        showToast(`✅ 已记入纠错复盘本：${topic}`);
      });
    }

    /* ---- Vault Events ---- */
    $('btnToggleExportBar').addEventListener('click', () => {
      const drawer = $('exportDrawerBody');
      const isHidden = drawer.classList.toggle('hidden');
      $('exportChevron').textContent = isHidden ? '展开工具栏 ▾' : '收起工具栏 ▴';
    });

    $('vaultSourceTabs').addEventListener('click', e => {
      const btn = e.target.closest('[data-vsrc]');
      if (!btn) return;
      ui.vaultSourceFilter = btn.dataset.vsrc;
      $('vaultSourceTabs').querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b === btn));
      renderVault();
    });

    $('vaultStatusTabs').addEventListener('click', e => {
      const btn = e.target.closest('[data-vst]');
      if (!btn) return;
      ui.vaultStatusFilter = btn.dataset.vst;
      $('vaultStatusTabs').querySelectorAll('.f-pill').forEach(b => b.classList.toggle('active', b === btn));
      renderVault();
    });

    $('btnMaskTerm').addEventListener('click', () => {
      ui.maskTerm = !ui.maskTerm;
      $('btnMaskTerm').classList.toggle('active', ui.maskTerm);
      renderVault();
    });

    $('btnMaskMeaning').addEventListener('click', () => {
      ui.maskMeaning = !ui.maskMeaning;
      $('btnMaskMeaning').classList.toggle('active', ui.maskMeaning);
      renderVault();
    });

    $('btnShuffleVault').addEventListener('click', () => {
      for (let i = store.cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = store.cards[i]; store.cards[i] = store.cards[j]; store.cards[j] = tmp;
      }
      renderVault();
      pulseDoodleBump();
      showToast('🎲 已随机洗牌打乱卡片顺序');
    });

    $('vaultSearchInput').addEventListener('input', e => { ui.vaultSearch = e.target.value; renderVault(); });

    $('vaultCardsGrid').addEventListener('click', e => {
      const peekEl = e.target.closest('[data-peek]');
      if (peekEl && peekEl.classList.contains('masked-target')) { peekEl.classList.toggle('peeked'); return; }
      const starBtn = e.target.closest('[data-star-id]');
      if (starBtn) {
        const card = store.cards.find(c => c.id === starBtn.dataset.starId);
        if (card) { card.starred = !card.starred; saveStore(); renderVault(); }
        return;
      }
      const delBtn = e.target.closest('[data-del-card]');
      if (delBtn) {
        store.cards = store.cards.filter(c => c.id !== delBtn.dataset.delCard);
        saveStore(); renderVault(); showToast('已移除卡片');
        return;
      }
      const editBtn = e.target.closest('[data-edit-card]');
      if (editBtn) {
        const card = store.cards.find(c => c.id === editBtn.dataset.editCard);
        if (card) openCardModal(card);
      }
    });

    $('vaultCardsGrid').addEventListener('input', e => {
      const sentBox = e.target.closest('[data-sent-id]');
      if (!sentBox) return;
      const card = store.cards.find(c => c.id === sentBox.dataset.sentId);
      if (card) { card.mySentence = sentBox.value; saveStore(); }
    });

    $('btnOpenNewCardModal').addEventListener('click', () => openCardModal(null));
    $('btnSaveCardModal').addEventListener('click', () => {
      const term = $('editCardTerm').value.trim();
      const zh = $('editCardZh').value.trim();
      if (!term || !zh) { showToast('请至少填写核心英文词伙/缩写与中文释义'); return; }
      const editId = $('editCardId').value;
      if (editId) {
        const card = store.cards.find(c => c.id === editId);
        if (card) {
          card.source = $('editCardSource').value;
          card.tag = $('editCardTag').value.trim();
          card.term = term; card.zh = zh;
          card.note = $('editCardNote').value.trim();
          card.example = $('editCardExample').value.trim();
          card.fr = $('editCardFr').value.trim();
          card.mySentence = $('editCardMySentence').value.trim();
        }
      } else {
        store.cards.unshift({
          id: uid('card'),
          source: $('editCardSource').value,
          tag: $('editCardTag').value.trim(),
          term, zh,
          note: $('editCardNote').value.trim(),
          example: $('editCardExample').value.trim(),
          fr: $('editCardFr').value.trim(),
          mySentence: $('editCardMySentence').value.trim(),
          starred: false,
          createdAt: todayStr()
        });
      }
      saveStore();
      closeModal('cardEditModal');
      renderVault();
      showToast('✅ 卡片已保存');
    });

    $('btnExportAnkiAll').addEventListener('click', () => exportAnkiFile(store.cards, 'tsv'));
    $('btnExportAnkiFiltered').addEventListener('click', () => exportAnkiFile(getFilteredCards(), 'csv'));
    $('btnExportMarkdown').addEventListener('click', exportMarkdownNotes);

    $('btnBackupJson').addEventListener('click', () => {
      downloadTextFile(`DualStudio_Backup_${todayStr()}.json`, JSON.stringify(store, null, 2), 'application/json;charset=utf-8');
      showToast('💾 全量 JSON 备份已下载');
    });

    $('btnRestoreJson').addEventListener('click', () => $('restoreFileInput').click());
    $('restoreFileInput').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const imported = JSON.parse(ev.target.result);
          if (!imported || !Array.isArray(imported.cards) || !Array.isArray(imported.drafts)) throw new Error('备份文件结构不匹配');
          store = imported;
          if (!store.corpusProgress || typeof store.corpusProgress !== 'object') store.corpusProgress = {};
          if (!Array.isArray(store.customCorpus)) store.customCorpus = [];
          if (!Array.isArray(store.errorLog)) store.errorLog = [];
          ensureNotebookData(store);
          saveStore();
          renderActiveDraftToEditor();
          syncIeltsSubView();
          renderVault();
          renderBmetHistory();
          showToast('✅ 已成功恢复全站备份数据！');
        } catch (err) { showToast('❌ 恢复失败：' + err.message); }
      };
      reader.readAsText(f);
      e.target.value = '';
    });

    /* ---- BCIT BMET Dual Sub-Modes Events ---- */
    document.querySelectorAll('.bmet-sub-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = btn.dataset.bsub;
        ui.bmetSubMode = sub;
        document.querySelectorAll('.bmet-sub-btn').forEach(b => b.classList.toggle('active', b === btn));
        $('bmetSubLexicon').classList.toggle('active', sub === 'lexicon');
        $('bmetSubComm').classList.toggle('active', sub === 'comm');
      });
    });

    $('bmetDisciplineSelect').addEventListener('change', syncBmetTrackChips);

    $('bmetDynamicChips').addEventListener('click', e => {
      const chip = e.target.closest('[data-bmet-try]');
      if (!chip) return;
      $('bmetQueryInput').value = chip.dataset.bmetTry;
      $('bmetQueryInput').focus();
    });

    $('btnRunBmet').addEventListener('click', () => {
      const q = $('bmetQueryInput').value.trim();
      if (!q) { showToast('请输入要查询的专业缩写、医学词或教材原句'); $('bmetQueryInput').focus(); return; }
      const discipline = $('bmetDisciplineSelect').value;
      const promptText = Prompts.buildBmetPrompt({ discipline, query: q });

      runAiWorkflow({
        title: 'BCIT BMET 术语与词根精析',
        promptText, imageDataUrl: '',
        loadingEl: $('bmetLoadingBox'), loadingTextEl: null, loadingMsg: '',
        onSuccess: parsed => {
          store.bmetHistory = store.bmetHistory || [];
          store.bmetHistory = store.bmetHistory.filter(h => h.term_en !== parsed.term_en);
          store.bmetHistory.unshift(parsed);
          if (store.bmetHistory.length > 30) store.bmetHistory.length = 30;
          saveStore();
          renderBmetResult(parsed);
          renderBmetHistory();
          showToast('🔬 专业词条解析完成');
        }
      });
    });

    $('btnLoadDemoBmet').addEventListener('click', () => {
      $('bmetQueryInput').value = 'CMRR';
      renderBmetResult(Prompts.DEMO_DATA.bmet_cmrr);
      pulseDoodleBump();
      showToast('👀 已展示 BCIT 临床工程 CMRR 解析示例');
    });

    $('bmetHistoryList').addEventListener('click', e => {
      const item = e.target.closest('[data-bmet-hist]');
      if (!item) return;
      const rec = store.bmetHistory[Number(item.dataset.bmetHist)];
      if (rec) renderBmetResult(rec);
    });

    $('btnRunComm').addEventListener('click', () => {
      const raw = $('commRawInput').value.trim();
      if (!raw) { showToast('请先输入你的维修记录或实验报告草稿（支持中英混合）'); $('commRawInput').focus(); return; }
      const docType = $('commDocTypeSelect').value;
      const promptText = Prompts.buildCommPrompt({ docType, rawText: raw });

      runAiWorkflow({
        title: 'COMM 1178 实验报告 / 医院维修工单精修',
        promptText, imageDataUrl: '',
        loadingEl: $('commLoadingBox'), loadingTextEl: null, loadingMsg: '',
        onSuccess: parsed => {
          renderCommResult(parsed);
          showToast('🔧 已生成标准工程文本！');
        }
      });
    });

    $('btnLoadDemoComm').addEventListener('click', () => {
      $('commRawInput').value = Prompts.DEMO_DATA.comm_demo_raw;
      renderCommResult(Prompts.DEMO_DATA.comm_demo_res);
      pulseDoodleBump();
      showToast('👀 已载入温哥华医院 ICU 监护仪排障工单规范化示例');
    });

    /* ---- API Settings & No-Key Workbench ---- */
    function populateGeminiModelSelect(selectedModel) {
      const sel = $('geminiModelSelect');
      const customInp = $('geminiCustomModelInput');
      if (!sel) return;
      const cleanTarget = String(selectedModel || 'gemini-3.5-flash-lite').replace(/^models\//i, '').trim() || 'gemini-3.5-flash-lite';
      const hasOption = Array.from(sel.options).some(opt => opt.value === cleanTarget && opt.value !== 'custom');
      if (hasOption) {
        sel.value = cleanTarget;
        if (customInp) {
          customInp.classList.add('hidden');
          customInp.value = '';
        }
      } else {
        sel.value = 'custom';
        if (customInp) {
          customInp.classList.remove('hidden');
          customInp.value = cleanTarget;
        }
      }
    }

    $('btnOpenApiSettings').addEventListener('click', () => {
      document.querySelectorAll('input[name="aiChannelMode"]').forEach(r => { r.checked = r.value === aiCfg.channelMode; });
      $('apiProviderSelect').value = aiCfg.provider;
      $('geminiApiKeyInput').value = aiCfg.geminiKey;
      populateGeminiModelSelect(aiCfg.geminiModel || 'gemini-3.5-flash-lite');
      $('openaiBaseUrlInput').value = aiCfg.openaiBaseUrl;
      $('openaiApiKeyInput').value = aiCfg.openaiKey;
      $('openaiModelInput').value = aiCfg.openaiModel;
      $('apiTestStatus').textContent = '';
      syncApiFieldsVisibility();
      openModal('apiModal');
    });

    if ($('btnToggleShowGeminiKey')) {
      $('btnToggleShowGeminiKey').addEventListener('click', () => {
        const inp = $('geminiApiKeyInput');
        if (!inp) return;
        const willShow = inp.type === 'password';
        inp.type = willShow ? 'text' : 'password';
        $('btnToggleShowGeminiKey').textContent = willShow ? '🙈 隐藏明文' : '👁️ 查看明文';
      });
    }

    if ($('geminiModelSelect')) {
      $('geminiModelSelect').addEventListener('change', () => {
        const isCustom = $('geminiModelSelect').value === 'custom';
        if ($('geminiCustomModelInput')) {
          $('geminiCustomModelInput').classList.toggle('hidden', !isCustom);
          if (isCustom) $('geminiCustomModelInput').focus();
        }
      });
    }

    if ($('btnFetchGeminiModels')) {
      $('btnFetchGeminiModels').addEventListener('click', async () => {
        const key = ($('geminiApiKeyInput').value || '').trim();
        const statusEl = $('apiTestStatus');
        if (!key) {
          showToast('请先在上方粘贴你的 Gemini API Key');
          $('geminiApiKeyInput').focus();
          return;
        }
        statusEl.textContent = '正在向 Google 查询该 Key 可用的最新模型...';
        statusEl.style.color = 'var(--ink-secondary)';
        try {
          const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const data = await resp.json();
          const models = (data.models || [])
            .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
            .map(m => String(m.name || '').replace(/^models\//, ''))
            .filter(name => /^gemini-/i.test(name) && !RETIRED_GEMINI_MODELS.has(name));

          if (!models.length) throw new Error('未查询到支持 generateContent 的模型');
          // 优先把 flash-lite / flash 排在前面
          models.sort((a, b) => {
            const score = s => (s.includes('3.5-flash-lite') ? 0 : (s.includes('flash-lite') ? 1 : (s.includes('3.5-flash') ? 2 : (s.includes('flash') ? 3 : 4))));
            return score(a) - score(b);
          });

          const sel = $('geminiModelSelect');
          const prevVal = sel.value === 'custom' ? ($('geminiCustomModelInput')?.value || '').trim() : sel.value;
          sel.innerHTML = models.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('') +
            `<option value="custom">✍️ 自定义输入模型 ID...</option>`;
          const pick = models.includes(prevVal) ? prevVal : models[0];
          populateGeminiModelSelect(pick);
          statusEl.textContent = `✅ 已同步 ${models.length} 个可用模型，默认选中 ${pick}`;
          statusEl.style.color = 'var(--teal)';
        } catch (err) {
          statusEl.textContent = '❌ 拉取模型列表失败：' + err.message;
          statusEl.style.color = 'var(--danger)';
        }
      });
    }

    document.querySelectorAll('input[name="aiChannelMode"]').forEach(r => { r.addEventListener('change', syncApiFieldsVisibility); });
    $('apiProviderSelect').addEventListener('change', syncApiFieldsVisibility);

    $('btnTestApi').addEventListener('click', async () => {
      const statusEl = $('apiTestStatus');
      statusEl.textContent = '正在测试连接...';
      statusEl.style.color = 'var(--ink-secondary)';
      syncTempFormToConfig();
      try {
        const res = await callDirectApi('Return strictly valid JSON: {"ok": true, "msg": "connected"}', '');
        if (res) {
          saveConfig();
          updateChannelBadge();
          populateGeminiModelSelect(aiCfg.geminiModel);
          statusEl.textContent = `✅ 连接成功并已自动保存（当前模型：${aiCfg.geminiModel}）！`;
          statusEl.style.color = 'var(--teal)';
        }
      } catch (err) {
        statusEl.textContent = '❌ ' + err.message;
        statusEl.style.color = 'var(--danger)';
      }
    });

    if ($('btnJumpFixApiFromNoKey')) {
      $('btnJumpFixApiFromNoKey').addEventListener('click', () => {
        closeModal('noKeyModal');
        $('btnOpenApiSettings').click();
      });
    }

    $('btnSaveApiSettings').addEventListener('click', () => {
      syncTempFormToConfig();
      saveConfig();
      updateChannelBadge();
      closeModal('apiModal');
      showToast('⚙️ AI 通道设置已保存');
    });

    $('btnCopyPromptText').addEventListener('click', async () => {
      const text = $('noKeyPromptOutput').value;
      try {
        await navigator.clipboard.writeText(text);
        showToast('📋 指令已复制！现在去 Gemini 网页版粘贴提问即可');
      } catch (_) {
        $('noKeyPromptOutput').select();
        document.execCommand('copy');
        showToast('📋 指令已复制！');
      }
    });

    $('btnCopyT1ImgToClip').addEventListener('click', async () => {
      const d = getActiveDraft();
      if (!d.imageDataUrl) return;
      try {
        const img = new Image();
        img.src = d.imageDataUrl;
        await new Promise(res => { img.onload = res; });
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('📸 图表图片已复制到剪贴板，可直接粘贴到网页版 AI！');
      } catch (_) {
        showToast('当前浏览器限制剪贴板写图，可直接用截图键或拖拽原图上传到网页版 AI');
      }
    });

    $('btnParseNoKeyResponse').addEventListener('click', () => {
      const raw = $('noKeyResponseInput').value;
      const errBox = $('noKeyParseError');
      try {
        const parsed = Prompts.parseAiJson(raw);
        errBox.classList.add('hidden');
        closeModal('noKeyModal');
        if (typeof ui.pendingNoKeyCallback === 'function') ui.pendingNoKeyCallback(parsed);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.add('hidden'); });
    });
  }

  function syncApiFieldsVisibility() {
    const selectedMode = document.querySelector('input[name="aiChannelMode"]:checked')?.value || 'nokey';
    $('apiConfigFields').style.opacity = selectedMode === 'api' ? '1' : '0.55';
    const prov = $('apiProviderSelect').value;
    $('geminiFieldsGroup').classList.toggle('hidden', prov !== 'gemini');
    $('openaiFieldsGroup').classList.toggle('hidden', prov !== 'openai');
  }

  function syncTempFormToConfig() {
    aiCfg.channelMode = document.querySelector('input[name="aiChannelMode"]:checked')?.value || 'nokey';
    aiCfg.provider = $('apiProviderSelect').value;
    aiCfg.geminiKey = cleanApiKeyString($('geminiApiKeyInput').value);
    $('geminiApiKeyInput').value = aiCfg.geminiKey;
    const selVal = $('geminiModelSelect').value;
    const customVal = ($('geminiCustomModelInput')?.value || '').replace(/^models\//i, '').trim();
    aiCfg.geminiModel = (selVal === 'custom' ? customVal : selVal) || 'gemini-3.5-flash-lite';
    aiCfg.openaiBaseUrl = $('openaiBaseUrlInput').value.trim();
    aiCfg.openaiKey = $('openaiApiKeyInput').value.trim();
    aiCfg.openaiModel = $('openaiModelInput').value.trim();
  }

  function openCardModal(card) {
    if (card) {
      $('cardModalHeading').textContent = '✏️ 编辑沉淀卡片';
      $('editCardId').value = card.id;
      $('editCardSource').value = card.source || 'ielts-writing';
      $('editCardTag').value = card.tag || '';
      $('editCardTerm').value = card.term || '';
      $('editCardZh').value = card.zh || '';
      $('editCardNote').value = card.note || '';
      $('editCardExample').value = card.example || '';
      $('editCardFr').value = card.fr || '';
      $('editCardMySentence').value = card.mySentence || '';
    } else {
      $('cardModalHeading').textContent = '➕ 手动添加沉淀卡片';
      $('editCardId').value = '';
      $('editCardSource').value = store.activeMode === 'bmet' ? 'bmet' : 'ielts-writing';
      $('editCardTag').value = '';
      $('editCardTerm').value = '';
      $('editCardZh').value = '';
      $('editCardNote').value = '';
      $('editCardExample').value = '';
      $('editCardFr').value = '';
      $('editCardMySentence').value = '';
    }
    openModal('cardEditModal');
  }

  /* ================= 11. Bootstrap ================= */
  function init() {
    applyTheme(atmos.theme || 'obsidian');
    applyFrostSetting();
    initBmetTracksSelector();
    initAtmosCanvasEngine();
    renderWeatherBadgesAndSyncScene();
    refreshAllWeather(false);
    setInterval(() => refreshAllWeather(false), 30 * 60 * 1000);
    setInterval(updatePzhClockAndBadge, 15 * 1000);

    syncInitialCorpusMasteryFromVault();
    backfillExistingErrorsToLog();
    const bootstrappedFromHash = checkUrlHashSyncLogin();
    updateChannelBadge();
    updateCloudSyncBadge();
    updateVaultBadge();
    updateCorpusBadges();
    updateErrorLogBadge();
    bindEvents();
    renderActiveDraftToEditor();
    syncIeltsSubView();
    renderBmetHistory();

    if (!bootstrappedFromHash && syncCfg.enabled && syncCfg.githubToken) {
      cloudState.lastPullCheckTs = Date.now();
      ensureOrSyncGist('pull');
    }

    const targetMode = (store.activeMode && store.activeMode !== 'vault') ? store.activeMode : 'ielts';
    store.activeMode = targetMode;
    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === targetMode);
    });
    document.querySelectorAll('.workspace-view').forEach(v => {
      v.classList.toggle('active', v.id === 'view-' + targetMode);
    });
    if (targetMode === 'vault') renderVault();

    setDoodleState('entering', '❄️ 欢迎回来 · 正在展开研习台');
    setTimeout(() => { restoreModeDoodle(); }, 1350);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
