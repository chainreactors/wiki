(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  const DICT = {
    zh: {
      htmlLang: "zh-CN",
      title: "此间江湖｜ChainReactors · AI 原生攻防安全招募",
      description: "ChainReactors 招募 Engineer、Hacker、Go to market。所有岗位均要求 AI Native。带上简历，围绕真实问题展开交流；实习与全职，杭州余杭，不设学历门槛。",
      skip: "跳转到正文",
      wordmarkAria: "ChainReactors 招募帖首页",
      brandCaption: "招 募 帖",
      navAria: "页面章节",
      langAria: "语言切换",
      langToggleAria: "语言：中文",
      nav: ["江湖", "内外功", "开源", "岗位", "明约"],
      headerApply: "参与招募",
      heroIndex: "招 / 001",
      heroEyebrow: "寻找同行",
      heroKicker: "AI 原生攻防安全 · 招募",
      heroTitleAria: "此间江湖",
      heroLines: ["此间", "江湖"],
      heroIntroHtml: "万千推演，<br/><strong>仍有未解。</strong>",
      heroCta: "参与招募",
      heroAsideHtml: "不设学历门槛<br/>实习 / 全职 · 杭州余杭",
      heroSourceHtml: '<span aria-hidden="true" class="tiny-chain">·—·—</span> 开源工具 <span aria-hidden="true" class="source-rule"></span> 方法也公开 <span aria-hidden="true">↘</span>',
      atlasAria: "剑与开源图谱，概念展示，不表示项目依赖",
      atlasStates: ["藏锋", "连锁", "见脉", "归鞘"],
      atlasVertical: "藏锋于鞘 · 蓄势于内",
      atlasSealHtml: "内外<br/>兼修",
      atlasProjectName: "小核心 · 可组合",
      atlasProjectLine: "连接模型、工具与反馈，让能力发生连锁。",
      atlasSourceAria: "查看开源生态（在新标签页打开）",
      atlasSourceHtml: '开源 <span aria-hidden="true">↗</span>',
      atlasNote: "能力图谱 · 概念表达，非依赖关系",
      heroCompanyHtml: "CHAINREACTORS<br/>AI 原生攻防安全公司",
      scrollCueAria: "向下阅读招募帖",
      worldIndex: "序",
      worldEyebrow: "江湖 / THE WORK",
      worldTitleHtml: '<span class="dim">让推演</span><br/>成为现实。',
      worldP1Html: "我们做 AI 原生攻防安全。<br/>从模型与人的推演，到可验证、可交付的能力。",
      worldP2: "用研究理解边界，用工程让新的可能进入真实工作。",
      worldAmbition: "目标：AI 原生攻防安全领域的第一名。",
      stripItems: ["小核心", "可组合", "可验证", "开放协作"],
      practiceEyebrow: "内外功 / THE PRACTICE",
      practiceTitleHtml: "根基在内，<br/>锋芒有据。",
      practiceAsideHtml: "知其如何成立，<br/>也知其何处失效。",
      internalMeta: "不可见之力",
      internalChar: "内功",
      internalTitleHtml: "理解系统。<small>THE ROOT</small>",
      internalDefHtml: "计算机的理论基础<br/>技术哲学 · 架构设计能力",
      internalMeridianAria: "内功结构概念图",
      internalHeader: "结构 / STRUCTURE",
      internalCaptionInit: "立其本",
      internalCaptionStart: "展卷",
      internalCaptionSteps: ["由原理出发", "明抽象与边界", "架系统之骨"],
      internalCaptionEnd: "百脉归一",
      internalPlaneLabels: ["01 / 原理", "02 / 抽象", "03 / 架构"],
      internalControlsAria: "结构层次",
      internalSteps: ["理论", "抽象", "架构"],
      internalList: [
        ["理论基础", "操作系统、网络协议、编译原理、数据结构、内存与并发。从现象追到机制。"],
        ["技术哲学", "理解抽象与边界，讲清技术假设、选择与代价。"],
        ["架构设计", "理清约束、接口与取舍，考虑失败方式，设计可靠、可演进的系统。"]
      ],
      duelSeal: "兼修",
      externalMeta: "可见之锋",
      externalChar: "外功",
      externalTitleHtml: "验证判断。<small>THE EDGE</small>",
      externalDefHtml: "黑客技术 · 安全技术<br/><span>审计、分析、验证与工具化</span>",
      externalMeridianAria: "外功研究轨迹概念图",
      externalHeader: "轨迹 / TRACE",
      externalCaptionInit: "见其真",
      externalCaptionStart: "审其境",
      externalCaptionSteps: ["从问题出发", "立可验的假设", "以实证校准", "留下证据"],
      externalCaptionEnd: "以实证归来",
      externalControlsAria: "研究阶段",
      externalSteps: ["问题", "假设", "验证", "证据"],
      externalList: [
        ["审计与分析", "代码审计、逆向与协议分析，找到决定结果的边界。"],
        ["攻防与验证", "在授权环境中验证与复现，讲清条件，让结论有据可验。"],
        ["工具与工程", "将研究沉淀为方法与工具，便于验证和复用。"]
      ],
      duelQuoteHtml: "由现象追到机制，<span>让判断留下证据。</span>",
      mindsetEyebrow: "工作方式 / AI NATIVE",
      mindsetTitleHtml: '与智能<span class="red">共事</span>。',
      mindsetBodyHtml: "用 AI 推进研究、开发与市场工作；用 Harness 组织模型、工具与反馈。<strong>充分借力，独立判断，也对结果负责。</strong>",
      loopAria: "AI 工作循环：观察、行动、验证，持续迭代",
      arsenalIndex: "谱",
      arsenalEyebrow: "开源 / BUILT IN THE OPEN",
      arsenalTitleHtml: "器有所长，<span>彼此相连。</span>",
      arsenalEcoLink: "开源生态",
      arsenalListAria: "能力组件一览",
      projectSourceText: "查看源码",
      projectSourceAria: name => `查看 ${name} 的开源实现（在新标签页打开）`,
      arsenalMetaPrefix: "能力一览",
      arsenalNextHtml: '一起做出<strong>下一件。</strong><span aria-hidden="true">↘</span>',
      rolesEyebrow: "岗位 / OPEN ROLES",
      rolesTitleHtml: "独当一面，<br/>并肩成事。",
      rolesAside: "角色是分工，不是边界。",
      roleCommonMono: "共同要求 / ALL ROLES",
      roleCommonTitleHtml: '<span class="red">AI Native</span>，不分岗位。',
      roleCommonCopy: "分工不同，工作方式相同：用 AI 拆解问题、推进工作、验证结果。",
      roles: {
        engineer: {
          alias: "工程",
          figLabel: "ASSEMBLE / 结构成形",
          phases: ["校准接口", "模块扣合", "形成系统"],
          h1: "你来造什么",
          p1: "将模型与工具组织成可靠的系统、引擎与产品。",
          h2: "我们看重什么",
          p2: "Golang / Rust；扎实的计算机基础、架构判断与交付能力。"
        },
        hacker: {
          alias: "研究",
          figLabel: "TRACE / 形成证据",
          phases: ["提出假设", "沿途验证", "留下证据"],
          h1: "你来研究什么",
          p1: "在授权环境中做审计、分析与验证，沉淀证据和工具。",
          h2: "我们看重什么",
          p2: "扎实的黑客与安全技术；能追到原理，让结果可复现。"
        },
        gtm: {
          alias: "市场",
          figLabel: "FEEDBACK / 反馈闭环",
          loopLabel: "需求 / 表达 / 反馈",
          phases: ["走向需求", "带回反馈", "修正连接"],
          h1: "你来推动什么",
          p1: "找到真实需求，讲清技术价值，让产品走向用户。",
          h2: "我们看重什么",
          p2: "理解技术、产品与市场，能把用户反馈转成行动。"
        }
      },
      roleFootnote: "全部岗位 · 实习 / 全职 · 杭州余杭 · 不设学历门槛",
      manifestoIndex: "择",
      manifestoEyebrow: "看重 / WHAT MATTERS",
      manifestoTitleHtml: "从你的经历，<br/>认识你的判断。",
      principles: [
        ["原理", "底层讲得明，取舍说得清。"],
        ["实证", "拿得出实证，讲得清边界。"],
        ["投入", "把值得的事做深、做久。"]
      ],
      pactEyebrow: "明约 / THE PACT",
      pactTitle: "同道有约",
      pacts: [
        ["无层级", "对问题负责，不向头衔汇报。"],
        ["无 KPI", "把力气花在真正有价值的事上。"],
        ['<span class="inf">∞</span> token', "无限 token，用于探索与验证。"],
        ["透明薪酬", "坦诚谈价值，明白谈回报。"],
        ["期权锁定", "期权按当期估值锁定。"],
        ["不设学历门槛", "实习 / 全职。以作品交流。"]
      ],
      applyEyebrow: "论道 / IN CONVERSATION",
      applyTitleHtml: '各有所见，<br/>共问<span class="red">其理</span>。',
      applyIntroHtml: "从一段真实经历开始，交换判断，也共同推演。<br/>你了解我们如何做事，我们也认识你的思考。",
      convAria: "两种视角围绕同一个问题展开交流的概念动画",
      convNodes: ["经历", "视角", "取舍", "推演", "问题"],
      convCaptionHtml: "答案未必相同，<br/>但可以把问题看得更深。",
      convPhases: ["从经历开始", "交换视角", "看见取舍", "一起推演"],
      discHeading: "交流的起点",
      discTopics: [
        ["经历", "当时面对什么，最终做成什么。"],
        ["取舍", "为什么这样选择，又如何验证。"],
        ["推演", "条件改变之后，判断是否仍然成立。"]
      ],
      discActionHtml: "带上简历，从一件熟悉的事开始。<br/><span>项目、研究、产品或一次复盘，都可以成为话题。</span>",
      discBtn: "准备交流材料",
      discNote: "补充材料不限形式；涉及保密内容，请先脱敏。",
      closingQuoteHtml: '十年之后，<br/><span class="indent">这一剑依然<span class="red">值得</span>。</span>',
      closingCopyHtml: "理想主义者从不孤单，只是还没聚到一起。<span>Welcome to the chain, the knights-errant.</span>",
      closingCta: "参与招募",
      footerCenter: "霓虹为月，代码为马。",
      motionText: ["已减少动态", "开启动效", "暂停动效"],
      motionAria: ["已遵循系统的减少动态效果设置", "恢复滚动章节动效", "暂停全部动效"],
      dialog: {
        title: "从这里开始交流。",
        closeAria: "关闭交流材料窗口",
        noteConfigured: "此处只在本地整理内容。生成后，你可自行选择打开邮箱或官方投递页面；本页不会自动发送。",
        noteFallback: "本页尚未配置真实投递渠道。目前可整理、复制或保存交流材料，不会发送任何信息。",
        nameLabelHtml: "如何称呼你 <small>选填</small>",
        namePlaceholder: "真名或常用 ID",
        contactLabelHtml: "如何联系你 <small>必填</small>",
        contactPlaceholder: "邮箱 / 微信 / 其他联系方式",
        roleLabelHtml: "意向岗位 <small>均要求 AI Native</small>",
        modeLabel: "应聘方式",
        modes: { fulltime: "全职", intern: "实习", open: "待沟通" },
        resumeLabelHtml: "简历链接 <small>或投递时另附文件</small>",
        resumeLater: "投递时另附简历",
        resumeHint: "本页不上传文件；选择另附后，请在实际投递渠道附上简历。",
        workLabelHtml: "补充材料链接 <small>选填，不限形式</small>",
        noteFieldLabelHtml: "想聊的经历或问题 <small>选填，也可以面试时展开</small>",
        notePlaceholder: "一段经历、一个判断，或一个还没想清楚的问题。",
        footerNoteHtml: "简历与话题。仅在本页整理，<br/>不会自动发送或持久保存。",
        submitBtn: "生成交流材料",
        resultTitle: "交流材料已整理。尚未发送。",
        resultNoteConfigured: "复制交流材料后，前往邮箱或投递页面完成发送。",
        resultNoteFallback: "可先复制或保存下方文本。发布方配置投递渠道后，才能继续投递。",
        resultNoteResumeSuffix: " 简历尚未附入，请在实际投递时手动添加文件。",
        resultNoteLong: "交流材料较长，请先复制全文，再打开邮箱粘贴；另附简历请手动添加。",
        resultTextLabel: "生成的交流材料文本",
        copyBtn: "复制全文",
        saveBtn: "保存为文本",
        mailBtn: "用邮箱投递 ↗",
        extBtn: "打开投递页面 ↗",
        backBtn: "← 返回修改",
        errContact: "请留下可以联系到你的方式。",
        errResume: "请填写有效的 http:// 或 https:// 简历链接，或选择投递时另附简历。",
        errWork: "请填写有效的 http:// 或 https:// 补充材料链接，或留空。",
        copiedOk: "已复制到剪贴板。尚未发送。",
        copiedFail: "浏览器未允许自动复制。文本已选中，请按 Ctrl/Cmd + C，或保存为文本。",
        savedOk: "已生成本地文本文件。尚未发送。",
        fileName: "ChainReactors-交流材料.txt",
        mailSubject: (role, name) => `ChainReactors 交流材料｜${role}｜${name || "一位同行者"}`,
        formatDoc: ({ name, contact, role, modeText, resume, resumeLater, work, note }) => [
          "ChainReactors · 交流材料", "",
          `称呼：${name || "未填写"}`,
          `联系方式：${contact}`,
          `意向岗位：${role}`,
          "岗位共同要求：AI Native",
          `应聘方式：${modeText}`,
          `简历：${resumeLater ? "投递时另附文件（待附）" : resume}`,
          ...(work ? [`补充材料：${work}`] : []),
          "", "想聊的经历或问题：", note || "面试时展开。",
          "", "期待进一步交流。"
        ].join("\n")
      }
    },
    en: {
      htmlLang: "en",
      title: "The Open Frontier | ChainReactors · AI-Native Security Recruiting",
      description: "ChainReactors is hiring Engineers, Hackers, and Go-to-Market builders. AI-Native across every role. Bring your resume and discuss real technical problems; intern & full-time, Hangzhou, no degree gatekeeping.",
      skip: "Skip to main content",
      wordmarkAria: "ChainReactors Recruiting Top",
      brandCaption: "CAREERS",
      navAria: "Page sections",
      langAria: "Language switcher",
      langToggleAria: "Language: English",
      nav: ["Mission", "Practice", "Open Source", "Roles", "Pact"],
      headerApply: "Apply",
      heroIndex: "REC / 001",
      heroEyebrow: "SEEKING PEERS",
      heroKicker: "AI-NATIVE OFFENSIVE & DEFENSIVE SECURITY · CAREERS",
      heroTitleAria: "The Open Frontier",
      heroLines: ["THE OPEN", "FRONTIER"],
      heroIntroHtml: "Across ten thousand deductions,<br/><strong>hard questions remain.</strong>",
      heroCta: "Start Conversation",
      heroAsideHtml: "No degree barrier<br/>Intern / Full-time · Hangzhou",
      heroSourceHtml: '<span aria-hidden="true" class="tiny-chain">·—·—</span> Open-source tools <span aria-hidden="true" class="source-rule"></span> Open methods <span aria-hidden="true">↘</span>',
      atlasAria: "Sword and open-source atlas, conceptual diagram rather than project dependencies",
      atlasStates: ["SHEATHED", "CHAINING", "TRACED", "POISED"],
      atlasVertical: "EDGE IN SHEATH · DEPTH WITHIN",
      atlasSealHtml: "ROOT<br/>&amp; EDGE",
      atlasProjectName: "SMALL CORE · COMPOSABLE",
      atlasProjectLine: "Connect models, tools, and feedback so capabilities chain together.",
      atlasSourceAria: "Explore open-source ecosystem (opens in new tab)",
      atlasSourceHtml: 'GitHub <span aria-hidden="true">↗</span>',
      atlasNote: "Capability atlas · Conceptual illustration, not a dependency graph",
      heroCompanyHtml: "CHAINREACTORS<br/>AI-Native Offensive &amp; Defensive Security",
      scrollCueAria: "Scroll to read recruiting post",
      worldIndex: "00",
      worldEyebrow: "MISSION / THE WORK",
      worldTitleHtml: '<span class="dim">Turn deduction</span><br/>into reality.',
      worldP1Html: "We build AI-native offensive and defensive security.<br/>From human-and-model reasoning to verifiable, deliverable capability.",
      worldP2: "Research maps the boundary; engineering brings new possibilities into real operations.",
      worldAmbition: "Goal: #1 in AI-native offensive & defensive security.",
      stripItems: ["Small Core", "Composable", "Verifiable", "Open Collaboration"],
      practiceEyebrow: "FOUNDATION & PROOF / THE PRACTICE",
      practiceTitleHtml: "Depth within,<br/>proof at the edge.",
      practiceAsideHtml: "Know why a system holds,<br/>and exactly where it breaks.",
      internalMeta: "UNSEEN DEPTH",
      internalChar: "ROOT",
      internalTitleHtml: "Understand systems.<small>THE ROOT</small>",
      internalDefHtml: "Computer science foundations<br/>Technical philosophy · Systems architecture",
      internalMeridianAria: "Conceptual diagram of internal systems structure",
      internalHeader: "LAYERS / STRUCTURE",
      internalCaptionInit: "Foundation",
      internalCaptionStart: "Unfolding",
      internalCaptionSteps: ["From first principles", "Clarify abstractions", "Frame the architecture"],
      internalCaptionEnd: "Unified system",
      internalPlaneLabels: ["01 / Principles", "02 / Abstraction", "03 / Architecture"],
      internalControlsAria: "Structural layers",
      internalSteps: ["Theory", "Abstraction", "Architecture"],
      internalList: [
        ["Foundations", "OS internals, network protocols, compilers, data structures, memory, and concurrency—tracing symptoms to mechanisms."],
        ["Philosophy", "Understand abstractions and boundaries; articulate assumptions, choices, and trade-offs."],
        ["Architecture", "Clarify constraints, interfaces, and failure modes to design reliable, evolvable systems."]
      ],
      duelSeal: "UNITY",
      externalMeta: "PROVEN EDGE",
      externalChar: "EDGE",
      externalTitleHtml: "Verify judgment.<small>THE EDGE</small>",
      externalDefHtml: "Hacking craft · Security engineering<br/><span>Auditing, analysis, verification &amp; tooling</span>",
      externalMeridianAria: "Conceptual diagram of security research trace",
      externalHeader: "EVIDENCE / TRACE",
      externalCaptionInit: "Empirical truth",
      externalCaptionStart: "Survey context",
      externalCaptionSteps: ["Start from question", "Testable hypothesis", "Calibrate by proof", "Leave evidence"],
      externalCaptionEnd: "Verified conclusion",
      externalControlsAria: "Research stages",
      externalSteps: ["Question", "Hypothesis", "Verify", "Evidence"],
      externalList: [
        ["Audit & Analysis", "Code auditing, reverse engineering, and protocol analysis to locate decisive boundaries."],
        ["Offense & Proof", "Validate and reproduce in authorized environments with clear conditions and verifiable proof."],
        ["Tooling & Craft", "Distill research into reusable methods and engineering tools."]
      ],
      duelQuoteHtml: "Trace phenomena down to mechanisms; <span>let every judgment leave evidence.</span>",
      mindsetEyebrow: "HOW WE WORK / AI NATIVE",
      mindsetTitleHtml: 'Work <span class="red">with</span> intelligence.',
      mindsetBodyHtml: "Use AI to drive research, engineering, and go-to-market; use Harness to orchestrate models, tools, and feedback. <strong>Leverage deeply, judge independently, and own the outcome.</strong>",
      loopAria: "AI work loop: Observe, Act, Verify, iterate continuously",
      arsenalIndex: "OS",
      arsenalEyebrow: "OPEN SOURCE / BUILT IN THE OPEN",
      arsenalTitleHtml: "Focused tools, <span>wired to chain.</span>",
      arsenalEcoLink: "Open Ecosystem",
      arsenalListAria: "Capability components",
      projectSourceText: "View Source",
      projectSourceAria: name => `View open-source repository for ${name} (opens in new tab)`,
      arsenalMetaPrefix: "CAPABILITIES",
      arsenalNextHtml: 'Build <strong>the next one</strong> together.<span aria-hidden="true">↘</span>',
      rolesEyebrow: "OPEN ROLES",
      rolesTitleHtml: "Stand on your own,<br/>build side by side.",
      rolesAside: "Roles are focus areas, not walls.",
      roleCommonMono: "SHARED STANDARD / ALL ROLES",
      roleCommonTitleHtml: '<span class="red">AI Native</span>, across every role.',
      roleCommonCopy: "Different crafts, one workflow: decompose problems, execute, and verify outcomes with AI.",
      roles: {
        engineer: {
          alias: "BUILD",
          figLabel: "ASSEMBLE / SYSTEM FORM",
          phases: ["Align interfaces", "Lock modules", "Form system"],
          h1: "What You Build",
          p1: "Turn models and tools into reliable systems, engines, and products.",
          h2: "What We Value",
          p2: "Golang / Rust; strong CS fundamentals, architectural judgment, and shipping rigor."
        },
        hacker: {
          alias: "PROBE",
          figLabel: "TRACE / FORM EVIDENCE",
          phases: ["Form hypothesis", "Verify path", "Leave evidence"],
          h1: "What You Research",
          p1: "Conduct auditing, analysis, and verification in authorized environments, distilling proof and tooling.",
          h2: "What We Value",
          p2: "Deep offensive and security craft; tracing down to root causes with reproducible results."
        },
        gtm: {
          alias: "GROW",
          figLabel: "FEEDBACK / CLOSED LOOP",
          loopLabel: "Demand / Narrative / Feedback",
          phases: ["Reach demand", "Bring feedback", "Refine fit"],
          h1: "What You Drive",
          p1: "Uncover real customer pain, articulate technical value, and bring products to users.",
          h2: "What We Value",
          p2: "Fluency across technology, product, and market—turning user feedback into concrete action."
        }
      },
      roleFootnote: "All roles · Intern / Full-time · Hangzhou · No degree requirement",
      manifestoIndex: "→",
      manifestoEyebrow: "CRITERIA / WHAT MATTERS",
      manifestoTitleHtml: "Through your experience,<br/>we learn how you judge.",
      principles: [
        ["First Principles", "Explain mechanisms clearly and reason through trade-offs."],
        ["Evidence", "Back claims with empirical proof and define exact boundaries."],
        ["Commitment", "Go deep and stay the course on work worth doing."]
      ],
      pactEyebrow: "OUR PACT / THE PACT",
      pactTitle: "Our Pact With Peers",
      pacts: [
        ["Flat Structure", "Answer to the problem, not to titles."],
        ["No Vanity KPIs", "Spend energy only on work that truly matters."],
        ['<span class="inf">∞</span> tokens', "Unlimited tokens for exploration and verification."],
        ["Transparent Pay", "Candid about value, clear about rewards."],
        ["Locked Valuation", "Equity options locked at current valuation."],
        ["No Degree Gate", "Intern / Full-time. Let real work speak."]
      ],
      applyEyebrow: "DIALOGUE / IN CONVERSATION",
      applyTitleHtml: 'Different lenses,<br/>one shared <span class="red">inquiry</span>.',
      applyIntroHtml: "Start from a real experience—exchange judgments and reason together.<br/>You see how we work; we learn how you think.",
      convAria: "Conceptual animation of two perspectives exploring a shared problem",
      convNodes: ["Context", "Lens", "Trade-offs", "Reasoning", "Problem"],
      convCaptionHtml: "Answers need not match,<br/>as long as the question goes deeper.",
      convPhases: ["Start from experience", "Exchange lenses", "Surface trade-offs", "Reason together"],
      discHeading: "Where we begin",
      discTopics: [
        ["Experience", "What problem you faced, and what you actually shipped or proved."],
        ["Trade-offs", "Why you chose that path, and how you verified it worked."],
        ["Deduction", "When constraints shift, whether the judgment still holds."]
      ],
      discActionHtml: "Bring your resume and start with work you know inside out.<br/><span>A project, research finding, product launch, or postmortem—any can be our topic.</span>",
      discBtn: "Prepare Application Note",
      discNote: "Supporting links can take any form; please redact confidential details first.",
      closingQuoteHtml: 'Ten years from now,<br/><span class="indent">this blade will still be <span class="red">worth it</span>.</span>',
      closingCopyHtml: "Idealists are never truly alone—just not yet gathered in one place.<span>Welcome to the chain, the knights-errant.</span>",
      closingCta: "Join the Chain",
      footerCenter: "Neon for our moon, code for our steed.",
      motionText: ["Reduced Motion", "Enable Motion", "Pause Motion"],
      motionAria: ["Following system reduced-motion setting", "Resume scroll chapter motion", "Pause all motion"],
      dialog: {
        title: "Start the conversation here.",
        closeAria: "Close application dialog",
        noteConfigured: "Everything here is formatted locally in your browser. Once generated, you can open your email client or official portal—nothing is sent automatically.",
        noteFallback: "No submission endpoint is configured yet. You can format, copy, or save your note locally; nothing is transmitted.",
        nameLabelHtml: "Your Name / Handle <small>Optional</small>",
        namePlaceholder: "Real name or handle",
        contactLabelHtml: "Contact Info <small>Required</small>",
        contactPlaceholder: "Email / WeChat / Telegram / etc.",
        roleLabelHtml: "Target Role <small>All AI-Native</small>",
        modeLabel: "Engagement",
        modes: { fulltime: "Full-time", intern: "Internship", open: "Open to discuss" },
        resumeLabelHtml: "Resume URL <small>Or attach file when sending</small>",
        resumeLater: "I will attach my resume file separately",
        resumeHint: "This page never uploads files; if checked, please attach your resume in your email or application channel.",
        workLabelHtml: "Supporting Work URL <small>Optional, any format</small>",
        noteFieldLabelHtml: "Experience or Question to Discuss <small>Optional, or unpack live</small>",
        notePlaceholder: "A project, a technical trade-off, or an open question you are still exploring.",
        footerNoteHtml: "Formatted locally in this tab only—<br/>never auto-sent or stored.",
        submitBtn: "Generate Note",
        resultTitle: "Application note formatted. Not sent yet.",
        resultNoteConfigured: "Copy your note below, then open your email client or submission portal to send.",
        resultNoteFallback: "Copy or save the text below. Submission requires an active channel configured by the publisher.",
        resultNoteResumeSuffix: " Remember to attach your resume file manually when sending.",
        resultNoteLong: "Your note exceeds mailto length limits—please copy the full text first and paste it into your email, attaching your resume if needed.",
        resultTextLabel: "Generated application note text",
        copyBtn: "Copy Full Text",
        saveBtn: "Save as .txt",
        mailBtn: "Send via Email ↗",
        extBtn: "Open Portal ↗",
        backBtn: "← Back to Edit",
        errContact: "Please share a way for us to reach you.",
        errResume: "Please enter a valid http:// or https:// resume URL, or check attach separately.",
        errWork: "Please enter a valid http:// or https:// URL for supporting work, or leave blank.",
        copiedOk: "Copied to clipboard. Not sent yet.",
        copiedFail: "Automatic copy was blocked. Text is selected—press Ctrl/Cmd + C or save as .txt.",
        savedOk: "Saved local text file. Not sent yet.",
        fileName: "ChainReactors-Application.txt",
        mailSubject: (role, name) => `ChainReactors Application | ${role} | ${name || "Candidate"}`,
        formatDoc: ({ name, contact, role, modeText, resume, resumeLater, work, note }) => [
          "ChainReactors · Application Note", "",
          `Name / Handle: ${name || "Not provided"}`,
          `Contact: ${contact}`,
          `Target Role: ${role}`,
          "Shared Requirement: AI Native",
          `Engagement: ${modeText}`,
          `Resume: ${resumeLater ? "Will attach file separately when sending" : resume}`,
          ...(work ? [`Supporting Work: ${work}`] : []),
          "", "Experience or Question to Discuss:", note || "Will unpack during conversation.",
          "", "Looking forward to speaking together."
        ].join("\n")
      }
    },
    ja: {
      htmlLang: "ja",
      title: "未踏の境地｜ChainReactors・AIネイティブ攻防セキュリティ採用",
      description: "ChainReactorsではEngineer、Hacker、Go to marketを募集しています。全職種でAI Nativeが必須。履歴書を携え、本質的な課題について語り合いましょう。インターン・正社員、学歴不問。",
      skip: "本文へスキップ",
      wordmarkAria: "ChainReactors 採用ページトップ",
      brandCaption: "採 用 情 報",
      navAria: "ページ内セクション",
      langAria: "言語切り替え",
      langToggleAria: "言語：日本語",
      nav: ["使命", "内功・外功", "オープンソース", "募集職種", "盟約"],
      headerApply: "応募する",
      heroIndex: "募 / 001",
      heroEyebrow: "同志を求む",
      heroKicker: "AIネイティブ攻防セキュリティ・採用",
      heroTitleAria: "未踏の境地",
      heroLines: ["未踏の", "境地"],
      heroIntroHtml: "幾千の推論を重ねても、<br/><strong>なお未解決の問いがある。</strong>",
      heroCta: "応募・対話を始める",
      heroAsideHtml: "学歴不問<br/>インターン / 正社員・杭州余杭",
      heroSourceHtml: '<span aria-hidden="true" class="tiny-chain">·—·—</span> オープンソース <span aria-hidden="true" class="source-rule"></span> 方法論も公開 <span aria-hidden="true">↘</span>',
      atlasAria: "剣とオープンソース図譜（概念図であり依存関係を示すものではありません）",
      atlasStates: ["蔵鋒", "連鎖", "脈絡", "納刀"],
      atlasVertical: "刃を鞘に蔵め・力を内に蓄える",
      atlasSealHtml: "内外<br/>兼修",
      atlasProjectName: "小さな核・高い合成性",
      atlasProjectLine: "モデル・ツール・フィードバックを繋ぎ、能力の連鎖反応を起こす。",
      atlasSourceAria: "オープンソースエコシステムを見る（新しいタブで開く）",
      atlasSourceHtml: 'OSS <span aria-hidden="true">↗</span>',
      atlasNote: "ケイパビリティ図譜・概念表現（依存関係ではありません）",
      heroCompanyHtml: "CHAINREACTORS<br/>AIネイティブ攻防セキュリティ企業",
      scrollCueAria: "スクロールして採用情報を読む",
      worldIndex: "序",
      worldEyebrow: "使命 / THE WORK",
      worldTitleHtml: '<span class="dim">推論を、</span><br/>現実の力へ。',
      worldP1Html: "私たちはAIネイティブな攻防セキュリティを構築しています。<br/>人とモデルの推論から、検証可能で実用的なケイパビリティへ。",
      worldP2: "研究によって境界を見極め、エンジニアリングによって新たな可能性を実戦へと届ける。",
      worldAmbition: "目標：AIネイティブ攻防セキュリティ領域のNo.1。",
      stripItems: ["小さなコア", "コンポーザブル", "検証可能", "オープン協業"],
      practiceEyebrow: "内功と外功 / THE PRACTICE",
      practiceTitleHtml: "根幹を内に据え、<br/>鋭鋒を実証で裏付ける。",
      practiceAsideHtml: "なぜ成り立つかを知り、<br/>どこで破綻するかを見抜く。",
      internalMeta: "見えざる基盤",
      internalChar: "内功",
      internalTitleHtml: "システムを識る。<small>THE ROOT</small>",
      internalDefHtml: "計算機科学の理論基盤<br/>技術哲学・アーキテクチャ設計力",
      internalMeridianAria: "内功の構造概念図",
      internalHeader: "構造 / STRUCTURE",
      internalCaptionInit: "根本を立てる",
      internalCaptionStart: "展開",
      internalCaptionSteps: ["第一原理から出発", "抽象と境界を明かす", "システムの骨格を築く"],
      internalCaptionEnd: "構造の統合",
      internalPlaneLabels: ["01 / 原理", "02 / 抽象", "03 / 設計"],
      internalControlsAria: "構造レイヤー",
      internalSteps: ["理論", "抽象", "設計"],
      internalList: [
        ["理論基盤", "OS、ネットワークプロトコル、コンパイラ、データ構造、メモリと並行処理。現象からメカニズムまで遡る。"],
        ["技術哲学", "抽象化と境界を理解し、技術的前提・選択・トレードオフを明快に言語化する。"],
        ["アーキテクチャ", "制約・インターフェース・故障モードを整理し、信頼性と進化性を備えたシステムを設計する。"]
      ],
      duelSeal: "兼修",
      externalMeta: "目に見える鋭鋒",
      externalChar: "外功",
      externalTitleHtml: "判断を実証する。<small>THE EDGE</small>",
      externalDefHtml: "ハッキング技術・セキュリティ技術<br/><span>監査・解析・実証・ツール化</span>",
      externalMeridianAria: "外功の研究軌跡概念図",
      externalHeader: "軌跡 / TRACE",
      externalCaptionInit: "真実を見極める",
      externalCaptionStart: "環境を審らかにする",
      externalCaptionSteps: ["問いから出発する", "検証可能な仮説を立てる", "実証で較正する", "証拠を残す"],
      externalCaptionEnd: "実証をもって帰結する",
      externalControlsAria: "研究フェーズ",
      externalSteps: ["問い", "仮説", "検証", "証拠"],
      externalList: [
        ["監査と解析", "コード監査、リバースエンジニアリング、プロトコル解析を通じて結果を左右する境界を特定する。"],
        ["攻防と実証", "許可された環境で検証・再現を行い、成立条件を明確にして結論を実証可能にする。"],
        ["ツールと実装", "研究知見を手法とツールへ昇華させ、検証と再利用を加速させる。"]
      ],
      duelQuoteHtml: "現象からメカニズムまで遡り、<span>判断に確かな証拠を残す。</span>",
      mindsetEyebrow: "働き方 / AI NATIVE",
      mindsetTitleHtml: '知能と<span class="red">共創</span>する。',
      mindsetBodyHtml: "AIで研究・開発・市場開拓を推し進め、Harnessでモデル・ツール・フィードバックを編成する。<strong>最大限に力を借り、自ら判断し、結果に責任を持つ。</strong>",
      loopAria: "AIワークループ：観察・行動・検証の継続的イテレーション",
      arsenalIndex: "譜",
      arsenalEyebrow: "オープンソース / BUILT IN THE OPEN",
      arsenalTitleHtml: "器は強みを持ち、<span>互いに連鎖する。</span>",
      arsenalEcoLink: "OSSエコシステム",
      arsenalListAria: "ケイパビリティ一覧",
      projectSourceText: "ソースを見る",
      projectSourceAria: name => `${name} のオープンソース実装を見る（新しいタブで開く）`,
      arsenalMetaPrefix: "ケイパビリティ",
      arsenalNextHtml: 'ともに<strong>次の一手</strong>を創る。<span aria-hidden="true">↘</span>',
      rolesEyebrow: "募集職種 / OPEN ROLES",
      rolesTitleHtml: "一騎当千の力で、<br/>肩を並べて成し遂げる。",
      rolesAside: "役割は分担であり、境界ではない。",
      roleCommonMono: "共通要件 / ALL ROLES",
      roleCommonTitleHtml: '全職種共通、<span class="red">AI Native</span>。',
      roleCommonCopy: "担う領域は違えど、働き方は同じ。AIで課題を分解し、推進し、結果を検証する。",
      roles: {
        engineer: {
          alias: "実装",
          figLabel: "ASSEMBLE / 構造の形成",
          phases: ["インターフェース較正", "モジュール結合", "システム形成"],
          h1: "担うミッション",
          p1: "モデルとツールを編成し、信頼性の高いシステム・エンジン・プロダクトを構築する。",
          h2: "重視すること",
          p2: "Golang / Rust、確かな計算機科学の基礎、アーキテクチャ判断力と実装完遂力。"
        },
        hacker: {
          alias: "研究",
          figLabel: "TRACE / 証拠の形成",
          phases: ["仮説を立てる", "経路を検証する", "証拠を残す"],
          h1: "担うミッション",
          p1: "許可された環境で監査・解析・実証を行い、証拠とツールとして体系化する。",
          h2: "重視すること",
          p2: "確かなハッキング・セキュリティ技術。原理まで掘り下げ、結果を再現可能にする力。"
        },
        gtm: {
          alias: "市場",
          figLabel: "FEEDBACK / フィードバック循環",
          loopLabel: "課題 / 伝達 / フィードバック",
          phases: ["現場の課題へ", "フィードバック収集", "価値接続の更新"],
          h1: "担うミッション",
          p1: "現場の真の課題を見出し、技術的価値を明快に伝え、プロダクトをユーザーへ届ける。",
          h2: "重視すること",
          p2: "技術・プロダクト・市場を深く理解し、ユーザーの声を具体的なアクションへ転換する力。"
        }
      },
      roleFootnote: "全職種共通・インターン / 正社員・杭州余杭・学歴不問",
      manifestoIndex: "択",
      manifestoEyebrow: "重視すること / WHAT MATTERS",
      manifestoTitleHtml: "あなたの歩みから、<br/>その判断力を識る。",
      principles: [
        ["原理", "低レイヤーの仕組みを解き明かし、トレードオフを明確に語れること。"],
        ["実証", "確かな実証を示し、成立条件と境界を正確に語れること。"],
        ["没頭", "価値ある課題に深く、粘り強く向き合い続けられること。"]
      ],
      pactEyebrow: "盟約 / THE PACT",
      pactTitle: "同志との盟約",
      pacts: [
        ["階層なし", "肩書きではなく、課題そのものに向き合う。"],
        ["形式的なKPIなし", "本当に価値ある仕事にすべての力を注ぐ。"],
        ['<span class="inf">∞</span> トークン', "探索と検証のための無制限トークン予算。"],
        ["透明な報酬", "価値を率直に語り、報いを明確にする。"],
        ["評価額ロックのSO", "参画時のバリュエーションでストックオプションを確定。"],
        ["学歴不問", "インターン / 正社員。実績と対話で向き合う。"]
      ],
      applyEyebrow: "対話 / IN CONVERSATION",
      applyTitleHtml: '異なる視座から、<br/>ともに<span class="red">真理</span>を問う。',
      applyIntroHtml: "実際の経験を出発点に、判断を交わし、ともに推論を深める。<br/>私たちの流儀を知ってもらい、あなたの思考を知る場にしたい。",
      convAria: "二つの視点が一つの問いを巡って対話する概念アニメーション",
      convNodes: ["経験", "視座", "取捨", "推論", "問い"],
      convCaptionHtml: "答えが同じでなくとも、<br/>問いをより深く見極められる。",
      convPhases: ["経験から始める", "視座を交わす", "トレードオフを見る", "ともに推論する"],
      discHeading: "対話の出発点",
      discTopics: [
        ["経験", "当時何に直面し、最終的に何を成し遂げたのか。"],
        ["取捨選択", "なぜその選択をし、どのように正しさを検証したのか。"],
        ["推論", "前提条件が変わったとき、その判断はなお成立するか。"]
      ],
      discActionHtml: "履歴書を携え、あなたが深く向き合った一つの仕事から始めましょう。<br/><span>開発プロジェクト、研究、プロダクト、あるいは振り返りでも構いません。</span>",
      discBtn: "応募・対話シートを作成",
      discNote: "補足資料の形式は自由です。機密情報が含まれる場合は事前にマスキングしてください。",
      closingQuoteHtml: '十年先も、<br/><span class="indent">この一振りに<span class="red">悔いはない</span>。</span>',
      closingCopyHtml: "理想を抱く者は決して孤独ではない。まだ出会っていないだけだ。<span>Welcome to the chain, the knights-errant.</span>",
      closingCta: "応募する",
      footerCenter: "ネオンを月に、コードを駿馬に。",
      motionText: ["視差効果オフ", "演出を再生", "演出を一時停止"],
      motionAria: ["OSの視差効果を減らす設定に従っています", "スクロール演出を再開", "すべての演出を一時停止"],
      dialog: {
        title: "ここから対話を始めましょう。",
        closeAria: "応募シートウィンドウを閉じる",
        noteConfigured: "入力内容はブラウザ内でのみ整形されます。生成後、メールクライアントまたは公式応募ページから送信できます（自動送信はされません）。",
        noteFallback: "現在送信先が設定されていません。テキストの整形・コピー・保存のみ行われ、外部へ送信されることはありません。",
        nameLabelHtml: "お名前・ハンドルネーム <small>任意</small>",
        namePlaceholder: "氏名または普段お使いのID",
        contactLabelHtml: "連絡先 <small>必須</small>",
        contactPlaceholder: "メールアドレス / WeChat / その他連絡先",
        roleLabelHtml: "希望職種 <small>全職種 AI Native 必須</small>",
        modeLabel: "雇用形態",
        modes: { fulltime: "正社員（フルタイム）", intern: "インターン", open: "相談して決定" },
        resumeLabelHtml: "履歴書・職務経歴書URL <small>または送信時に添付</small>",
        resumeLater: "メール送信時にファイルを別途添付する",
        resumeHint: "本ページではファイルをアップロードしません。チェックした場合は送信時に添付してください。",
        workLabelHtml: "補足資料・実績URL <small>任意・形式自由</small>",
        noteFieldLabelHtml: "話したい経験や問い <small>任意・面談時に深掘り可</small>",
        notePlaceholder: "取り組んだ経験、技術的な判断、あるいはまだ答えの出ていない問いなど。",
        footerNoteHtml: "この場でのみテキストを整形します。<br/>自動送信や永続保存は行いません。",
        submitBtn: "応募シートを生成",
        resultTitle: "応募シートを整形しました（まだ送信されていません）。",
        resultNoteConfigured: "全文をコピーした上で、メールクライアントまたは応募ページから送信してください。",
        resultNoteFallback: "以下のテキストをコピーまたは保存してください。送信には運営側の応募窓口設定が必要です。",
        resultNoteResumeSuffix: " 履歴書ファイルはまだ添付されていません。実際の送信時に手動で添付してください。",
        resultNoteLong: "文字数が多いため、先に全文をコピーしてからメール本文へ貼り付け、必要に応じて履歴書を添付してください。",
        resultTextLabel: "生成された応募シートテキスト",
        copyBtn: "全文をコピー",
        saveBtn: "テキスト保存",
        mailBtn: "メールで応募 ↗",
        extBtn: "応募ページを開く ↗",
        backBtn: "← 入力画面に戻る",
        errContact: "連絡先を入力してください。",
        errResume: "有効な http:// または https:// の履歴書URLを入力するか、「別途添付する」を選択してください。",
        errWork: "有効な http:// または https:// のURLを入力するか、空欄にしてください。",
        copiedOk: "クリップボードにコピーしました（未送信）。",
        copiedFail: "自動コピーが許可されませんでした。選択されたテキストを Ctrl/Cmd + C でコピーするか、ファイル保存してください。",
        savedOk: "ローカルにテキストファイルを保存しました（未送信）。",
        fileName: "ChainReactors-応募シート.txt",
        mailSubject: (role, name) => `ChainReactors 応募シート｜${role}｜${name || "応募者"}`,
        formatDoc: ({ name, contact, role, modeText, resume, resumeLater, work, note }) => [
          "ChainReactors · 応募・対話シート", "",
          `お名前：${name || "未記入"}`,
          `連絡先：${contact}`,
          `希望職種：${role}`,
          "全職種共通要件：AI Native",
          `雇用形態：${modeText}`,
          `履歴書：${resumeLater ? "送信時にファイルを別途添付（未添付）" : resume}`,
          ...(work ? [`補足資料：${work}`] : []),
          "", "話したい経験や問い：", note || "面談時にお話しします。",
          "", "対話の機会を楽しみにしております。"
        ].join("\n")
      }
    }
  };

  let catalog = [];
  if (Array.isArray(window.__RECRUITMENT_PROJECT_DATA__)) {
    catalog = window.__RECRUITMENT_PROJECT_DATA__;
  } else {
    try { catalog = JSON.parse($("#project-data").textContent); } catch (_) { catalog = []; }
  }
  const listeners = new Set();

  function getLang() {
    const l = document.documentElement.dataset.lang;
    return l === "en" || l === "ja" ? l : "zh";
  }
  function getCopy(lang = getLang()) {
    return DICT[lang] || DICT.zh;
  }
  function getProjectCopy(item, lang = getLang()) {
    if (!item) return { name: "", category: "", line: "", description: "" };
    return (item.i18n && item.i18n[lang]) || (item.i18n && item.i18n.zh) || item;
  }

  function setButtonWithArrow(btn, label, arrowChar) {
    if (!btn) return;
    btn.innerHTML = `${label} <span aria-hidden="true" class="arrow">${arrowChar}</span>`;
  }

  function updateDisciplineList(panel, items) {
    const rows = $$(".discipline-list > div", panel);
    rows.forEach((row, idx) => {
      if (!items[idx]) return;
      const num = String(idx + 1).padStart(2, "0");
      const dt = $("dt", row);
      const dd = $("dd", row);
      if (dt) dt.innerHTML = `<span>${num}</span>${items[idx][0]}`;
      if (dd) dd.textContent = items[idx][1];
    });
  }

  function updateHeroTitleLines(lines, ariaLabel) {
    const h1 = $("#hero-title");
    if (!h1) return;
    h1.setAttribute("aria-label", ariaLabel);
    const hasMasks = Boolean($(".hero-title-mask", h1));
    const lineEls = $$(".line", h1);
    lineEls.forEach((lineEl, idx) => {
      const text = lines[idx] || "";
      if (!hasMasks) {
        lineEl.textContent = text;
      } else {
        lineEl.textContent = "";
        for (const ch of text) {
          const mask = document.createElement("span");
          mask.className = "hero-title-mask" + ("，。".includes(ch) ? " punct" : "");
          const glyph = document.createElement("span");
          glyph.className = "hero-title-glyph";
          glyph.textContent = ch === " " ? " " : ch;
          glyph.style.transform = "translateY(0%)";
          glyph.style.opacity = "1";
          mask.append(glyph);
          lineEl.append(mask);
        }
      }
    });
  }

  function applyStaticDom(lang) {
    const t = getCopy(lang);
    const root = document.documentElement;
    root.dataset.lang = lang;
    root.lang = t.htmlLang;
    document.title = t.title;
    const metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", t.description);

    const LANG_SHORT = { zh: "中", en: "EN", ja: "JP" };
    const langCurrent = $(".lang-current");
    if (langCurrent) langCurrent.textContent = LANG_SHORT[lang] || "中";
    const langToggle = $(".lang-toggle");
    if (langToggle) langToggle.setAttribute("aria-label", t.langToggleAria || t.langAria);
    const langMenu = $("#rc-lang-menu");
    if (langMenu) langMenu.setAttribute("aria-label", t.langAria);
    $$("[data-rc-lang]").forEach(btn => {
      btn.setAttribute("aria-checked", String(btn.dataset.rcLang === lang));
    });

    const skip = $(".skip");
    if (skip) skip.textContent = t.skip;
    const wm = $(".wordmark");
    if (wm) wm.setAttribute("aria-label", t.wordmarkAria);
    const bc = $(".brand-caption");
    if (bc) bc.textContent = t.brandCaption;
    const nav = $(".main-nav");
    if (nav) {
      nav.setAttribute("aria-label", t.navAria);
      $$("a", nav).forEach((a, i) => { if (t.nav[i]) a.textContent = t.nav[i]; });
    }
    const headerApply = $('[data-rc-text="headerApply"]');
    if (headerApply) headerApply.textContent = t.headerApply;

    const hero = $(".cyber-hero");
    if (hero) {
      const idx = $(".hero-topline .eyebrow .index", hero);
      const cn = $(".hero-topline .eyebrow .cn", hero);
      if (idx) idx.textContent = t.heroIndex;
      if (cn) cn.textContent = t.heroEyebrow;
      const kicker = $(".hero-kicker", hero);
      if (kicker) kicker.textContent = t.heroKicker;
      updateHeroTitleLines(t.heroLines, t.heroTitleAria);
      const intro = $(".hero-intro", hero);
      if (intro) intro.innerHTML = t.heroIntroHtml;
      setButtonWithArrow($(".hero-actions .button", hero), t.heroCta, "↗");
      const aside = $(".hero-actions .aside", hero);
      if (aside) aside.innerHTML = t.heroAsideHtml;
      const src = $(".hero-source", hero);
      if (src) src.innerHTML = t.heroSourceHtml;
      const atlas = $("#hero-atlas");
      if (atlas) {
        atlas.setAttribute("aria-label", t.atlasAria);
        $$(".atlas-node", atlas).forEach(node => {
          const item = catalog.find(p => p.id === node.dataset.project);
          const pc = getProjectCopy(item, lang);
          const nm = $(".node-name", node);
          if (nm && pc.name) nm.textContent = pc.name;
        });
        const vert = $(".atlas-vertical", atlas);
        if (vert) vert.textContent = t.atlasVertical;
        const seal = $(".atlas-seal", atlas);
        if (seal) seal.innerHTML = t.atlasSealHtml;
        const pName = $("#atlas-project-name");
        if (pName) pName.textContent = t.atlasProjectName;
        const pLine = $("#atlas-project-line");
        if (pLine) pLine.textContent = t.atlasProjectLine;
        const aSrc = $("#atlas-source");
        if (aSrc) {
          aSrc.setAttribute("aria-label", t.atlasSourceAria);
          aSrc.innerHTML = t.atlasSourceHtml;
        }
        const aNote = $(".atlas-note", atlas);
        if (aNote) aNote.textContent = t.atlasNote;
      }
      const comp = $(".hero-bottom .company", hero);
      if (comp) comp.innerHTML = t.heroCompanyHtml;
      const cue = $(".hero-bottom .scroll-cue", hero);
      if (cue) cue.setAttribute("aria-label", t.scrollCueAria);
    }

    const world = $("#world");
    if (world) {
      const idx = $(".eyebrow .index", world);
      const cn = $(".eyebrow .cn", world);
      if (idx) idx.textContent = t.worldIndex;
      if (cn) cn.textContent = t.worldEyebrow;
      const wt = $("#world-title");
      if (wt) wt.innerHTML = t.worldTitleHtml;
      const ps = $$(".prologue-copy > p", world);
      if (ps[0]) ps[0].innerHTML = t.worldP1Html;
      if (ps[1]) ps[1].textContent = t.worldP2;
      const amb = $(".ambition span", world);
      if (amb) amb.textContent = t.worldAmbition;
    }

    const stripSpans = $$(".principle-strip-inner > div > span");
    stripSpans.forEach((sp, i) => { if (t.stripItems[i]) sp.textContent = t.stripItems[i]; });

    const practice = $("#practice");
    if (practice) {
      const cn = $(".section-head .eyebrow .cn", practice);
      if (cn) cn.textContent = t.practiceEyebrow;
      const pt = $("#practice-title");
      if (pt) pt.innerHTML = t.practiceTitleHtml;
      const aside = $(".section-head .section-aside", practice);
      if (aside) aside.innerHTML = t.practiceAsideHtml;

      const internal = $(".internal-panel", practice);
      if (internal) {
        const meta = $$(".skill-meta span", internal)[1];
        if (meta) meta.textContent = t.internalMeta;
        const ch = $("#internal-title");
        if (ch) ch.textContent = t.internalChar;
        const st = $(".skill-title", internal);
        if (st) st.innerHTML = t.internalTitleHtml;
        const sd = $(".skill-definition", internal);
        if (sd) sd.innerHTML = t.internalDefHtml;
        const mer = $(".meridian", internal);
        if (mer) {
          mer.setAttribute("aria-label", t.internalMeridianAria);
          const mh = $(".meridian-header span:first-child", mer);
          if (mh) mh.textContent = t.internalHeader;
          const mc = $(".meridian-controls", mer);
          if (mc) {
            mc.setAttribute("aria-label", t.internalControlsAria);
            $$(".meridian-step", mc).forEach((step, i) => {
              if (t.internalSteps[i]) step.innerHTML = `<span aria-hidden="true" class="step-marker"></span>${t.internalSteps[i]}`;
            });
          }
        }
        updateDisciplineList(internal, t.internalList);
      }

      const seal = $(".duel-seal", practice);
      if (seal) seal.textContent = t.duelSeal;

      const external = $(".external-panel", practice);
      if (external) {
        const meta = $$(".skill-meta span", external)[1];
        if (meta) meta.textContent = t.externalMeta;
        const ch = $("#external-title");
        if (ch) ch.textContent = t.externalChar;
        const st = $(".skill-title", external);
        if (st) st.innerHTML = t.externalTitleHtml;
        const sd = $(".skill-definition", external);
        if (sd) sd.innerHTML = t.externalDefHtml;
        const mer = $(".meridian", external);
        if (mer) {
          mer.setAttribute("aria-label", t.externalMeridianAria);
          const mh = $(".meridian-header span:first-child", mer);
          if (mh) mh.textContent = t.externalHeader;
          const mc = $(".meridian-controls", mer);
          if (mc) {
            mc.setAttribute("aria-label", t.externalControlsAria);
            $$(".meridian-step", mc).forEach((step, i) => {
              if (t.externalSteps[i]) step.innerHTML = `<span aria-hidden="true" class="step-marker"></span>${t.externalSteps[i]}`;
            });
          }
        }
        updateDisciplineList(external, t.externalList);
      }

      const dq = $(".duel-quote", practice);
      if (dq) dq.innerHTML = t.duelQuoteHtml;

      const mindset = $(".mindset", practice);
      if (mindset) {
        const mcn = $(".mindset-heading .eyebrow .cn", mindset);
        if (mcn) mcn.textContent = t.mindsetEyebrow;
        const mh3 = $(".mindset-heading h3", mindset);
        if (mh3) mh3.innerHTML = t.mindsetTitleHtml;
        const mp = $(".mindset-body p", mindset);
        if (mp) mp.innerHTML = t.mindsetBodyHtml;
        const loop = $(".loop", mindset);
        if (loop) loop.setAttribute("aria-label", t.loopAria);
      }
    }

    const arsenal = $("#arsenal");
    if (arsenal) {
      const idx = $(".arsenal-heading .eyebrow .index", arsenal);
      const cn = $(".arsenal-heading .eyebrow .cn", arsenal);
      if (idx) idx.textContent = t.arsenalIndex;
      if (cn) cn.textContent = t.arsenalEyebrow;
      const at = $("#arsenal-title");
      if (at) at.innerHTML = t.arsenalTitleHtml;
      setButtonWithArrow($(".arsenal-heading > .text-link", arsenal), t.arsenalEcoLink, "↗");
      const list = $(".arsenal-projects", arsenal);
      if (list) list.setAttribute("aria-label", t.arsenalListAria);
      $$(".arsenal-project", arsenal).forEach(card => {
        const item = catalog.find(p => p.id === card.dataset.project);
        if (!item) return;
        const pc = getProjectCopy(item, lang);
        const link = $(".capability-source", card);
        if (link) {
          link.textContent = pc.name;
          link.setAttribute("aria-label", t.projectSourceAria(pc.name));
        }
        const cat = $(".project-text small", card);
        if (cat) cat.textContent = pc.category;
        const line = $(".project-static-line", card);
        if (line) line.textContent = pc.line;
      });
      const srcBtn = $("#project-source");
      if (srcBtn) setButtonWithArrow(srcBtn, t.projectSourceText, "↗");
      const counter = $("#arsenal-counter");
      const counterVal = counter ? counter.textContent : "01 / 08";
      const meta = $(".arsenal-auto-meta", arsenal);
      if (meta) meta.innerHTML = `${t.arsenalMetaPrefix} <span id="arsenal-counter">${counterVal}</span>`;
      const nextA = $(".arsenal-bottom > a", arsenal);
      if (nextA) nextA.innerHTML = t.arsenalNextHtml;
    }

    const roles = $("#roles");
    if (roles) {
      const cn = $(".section-head .eyebrow .cn", roles);
      if (cn) cn.textContent = t.rolesEyebrow;
      const rt = $("#roles-title");
      if (rt) rt.innerHTML = t.rolesTitleHtml;
      const aside = $(".section-head .section-aside", roles);
      if (aside) aside.textContent = t.rolesAside;
      const cMono = $(".role-common-heading .mono", roles);
      if (cMono) cMono.textContent = t.roleCommonMono;
      const cTitle = $("#role-common-title");
      if (cTitle) cTitle.innerHTML = t.roleCommonTitleHtml;
      const cCopy = $(".role-common-copy", roles);
      if (cCopy) cCopy.textContent = t.roleCommonCopy;

      [["engineer", 0], ["hacker", 1], ["gtm", 2]].forEach(([key, idx]) => {
        const rc = t.roles[key];
        const card = $$(".role", roles)[idx];
        if (!card || !rc) return;
        const alias = $(".role-alias", card);
        if (alias) alias.textContent = rc.alias;
        const figSpan = $("figcaption > span:first-child", card);
        if (figSpan) figSpan.textContent = rc.figLabel;
        const cols = $$(".role-detail > div", card);
        if (cols[0]) {
          const h4 = $("h4", cols[0]), p = $("p", cols[0]);
          if (h4) h4.textContent = rc.h1;
          if (p) p.textContent = rc.p1;
        }
        if (cols[1]) {
          const h4 = $("h4", cols[1]), p = $("p", cols[1]);
          if (h4) h4.textContent = rc.h2;
          if (p) p.textContent = rc.p2;
        }
      });

      const fn = $(".role-footnote > span:first-child", roles);
      if (fn) fn.textContent = t.roleFootnote;
    }

    const manifesto = $(".manifesto");
    if (manifesto) {
      const idx = $(".eyebrow .index", manifesto);
      const cn = $(".eyebrow .cn", manifesto);
      if (idx) idx.textContent = t.manifestoIndex;
      if (cn) cn.textContent = t.manifestoEyebrow;
      const mt = $("#manifesto-title");
      if (mt) mt.innerHTML = t.manifestoTitleHtml;
      $$(".principle", manifesto).forEach((row, i) => {
        if (!t.principles[i]) return;
        const st = $("strong", row), p = $("p", row);
        if (st) st.textContent = t.principles[i][0];
        if (p) p.textContent = t.principles[i][1];
      });
    }

    const pact = $("#pact");
    if (pact) {
      const cn = $(".eyebrow .cn", pact);
      if (cn) cn.textContent = t.pactEyebrow;
      const pt = $("#pact-title");
      if (pt) pt.textContent = t.pactTitle;
      $$(".pact-item", pact).forEach((item, i) => {
        if (!t.pacts[i]) return;
        const h3 = $("h3", item), p = $("p", item);
        if (h3) h3.innerHTML = t.pacts[i][0];
        if (p) p.textContent = t.pacts[i][1];
      });
    }

    const apply = $("#apply");
    if (apply) {
      const cn = $(".apply-copy .eyebrow .cn", apply);
      if (cn) cn.textContent = t.applyEyebrow;
      const at = $("#apply-title");
      if (at) at.innerHTML = t.applyTitleHtml;
      const ap = $(".apply-copy > p:not(.eyebrow)", apply);
      if (ap) ap.innerHTML = t.applyIntroHtml;
      const fig = $("#open-position");
      if (fig) {
        fig.setAttribute("aria-label", t.convAria);
        const fc = $("figcaption > span:first-child", fig);
        if (fc) fc.innerHTML = t.convCaptionHtml;
      }
      const dh = $$(".discussion-heading > span", apply)[1];
      if (dh) dh.textContent = t.discHeading;
      $$(".discussion-item", apply).forEach((item, i) => {
        if (!t.discTopics[i]) return;
        const h3 = $("h3", item), p = $("p", item);
        if (h3) h3.textContent = t.discTopics[i][0];
        if (p) p.textContent = t.discTopics[i][1];
      });
      const daP = $(".discussion-action > p:first-child", apply);
      if (daP) daP.innerHTML = t.discActionHtml;
      setButtonWithArrow($(".discussion-action .open-application", apply), t.discBtn, "↗");
      const dn = $(".discussion-note", apply);
      if (dn) dn.textContent = t.discNote;
    }

    const closing = $(".closing");
    if (closing) {
      const cq = $("#closing-title");
      if (cq) cq.innerHTML = t.closingQuoteHtml;
      const cp = $(".closing-bottom p", closing);
      if (cp) cp.innerHTML = t.closingCopyHtml;
      setButtonWithArrow($(".closing-cta", closing), t.closingCta, "↗");
    }

    const fc = $(".site-footer .footer-center");
    if (fc) fc.textContent = t.footerCenter;

    // Dialog
    const d = t.dialog;
    const dt = $("#application-title");
    if (dt) dt.textContent = d.title;
    const dc = $("#close-dialog");
    if (dc) dc.setAttribute("aria-label", d.closeAria);
    const lName = $('label[for="app-name"]');
    if (lName) lName.innerHTML = d.nameLabelHtml;
    const iName = $("#app-name");
    if (iName) iName.setAttribute("placeholder", d.namePlaceholder);
    const lContact = $('label[for="app-contact"]');
    if (lContact) lContact.innerHTML = d.contactLabelHtml;
    const iContact = $("#app-contact");
    if (iContact) iContact.setAttribute("placeholder", d.contactPlaceholder);
    const lRole = $('label[for="app-role"]');
    if (lRole) lRole.innerHTML = d.roleLabelHtml;
    const lMode = $('label[for="app-mode"]');
    if (lMode) lMode.textContent = d.modeLabel;
    const sMode = $("#app-mode");
    if (sMode) {
      $$("option", sMode).forEach(opt => {
        if (d.modes[opt.value]) opt.textContent = d.modes[opt.value];
      });
    }
    const lResume = $('label[for="app-resume"]');
    if (lResume) lResume.innerHTML = d.resumeLabelHtml;
    const lResumeLater = $(".resume-choice span");
    if (lResumeLater) lResumeLater.textContent = d.resumeLater;
    const rHint = $("#resume-hint");
    if (rHint) rHint.textContent = d.resumeHint;
    const lWork = $('label[for="app-work"]');
    if (lWork) lWork.innerHTML = d.workLabelHtml;
    const lNote = $('label[for="app-note"]');
    if (lNote) lNote.innerHTML = d.noteFieldLabelHtml;
    const iNote = $("#app-note");
    if (iNote) iNote.setAttribute("placeholder", d.notePlaceholder);
    const fNote = $(".form-footer p");
    if (fNote) fNote.innerHTML = d.footerNoteHtml;
    setButtonWithArrow($('.form-footer button[type="submit"]'), d.submitBtn, "→");
    const rTitle = $("#result-title");
    if (rTitle) rTitle.textContent = d.resultTitle;
    const rLabel = $('label[for="result-text"]');
    if (rLabel) rLabel.textContent = d.resultTextLabel;
    setButtonWithArrow($("#copy-application"), d.copyBtn, "↗");
    const saveBtn = $("#save-application");
    if (saveBtn) saveBtn.textContent = d.saveBtn;
    const mailBtn = $("#mail-application");
    if (mailBtn) mailBtn.textContent = d.mailBtn;
    const extBtn = $("#external-application");
    if (extBtn) extBtn.textContent = d.extBtn;
    const backBtn = $("#edit-application");
    if (backBtn) backBtn.textContent = d.backBtn;
  }

  function setLang(next, persist = true) {
    const lang = next === "en" || next === "ja" ? next : "zh";
    if (persist) {
      try {
        localStorage.setItem("cr-lang", lang);
        localStorage.setItem("cr-sustain-lang", lang);
      } catch (_) {}
    }
    applyStaticDom(lang);
    listeners.forEach(fn => { try { fn(lang, getCopy(lang)); } catch (_) {} });
  }

  const langSwitchEl = $(".lang-switch");
  const langToggleBtn = $(".lang-toggle");
  const langMenuEl = $("#rc-lang-menu");
  const langOptionBtns = $$("[data-rc-lang]");
  function setLangMenu(open, returnFocus = false) {
    if (!langToggleBtn || !langMenuEl) return;
    langToggleBtn.setAttribute("aria-expanded", String(open));
    langMenuEl.hidden = !open;
    if (returnFocus) langToggleBtn.focus();
  }
  if (langToggleBtn && langMenuEl) {
    langToggleBtn.addEventListener("click", () => setLangMenu(langMenuEl.hidden));
    langToggleBtn.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setLangMenu(true);
        langOptionBtns[e.key === "ArrowDown" ? 0 : langOptionBtns.length - 1]?.focus();
      }
    });
    langMenuEl.addEventListener("keydown", e => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      if (e.key === "Home") { langOptionBtns[0]?.focus(); return; }
      if (e.key === "End") { langOptionBtns[langOptionBtns.length - 1]?.focus(); return; }
      const idx = langOptionBtns.indexOf(document.activeElement);
      langOptionBtns[(idx + (e.key === "ArrowDown" ? 1 : -1) + langOptionBtns.length) % langOptionBtns.length]?.focus();
    });
    langSwitchEl?.addEventListener("focusout", () => requestAnimationFrame(() => {
      if (!langSwitchEl.contains(document.activeElement)) setLangMenu(false);
    }));
    document.addEventListener("click", e => {
      if (!langMenuEl.hidden && langSwitchEl && !langSwitchEl.contains(e.target)) setLangMenu(false);
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !langMenuEl.hidden) {
        e.preventDefault();
        setLangMenu(false, true);
      }
    });
  }
  langOptionBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      setLang(btn.dataset.rcLang, true);
      setLangMenu(false, true);
    });
  });

  window.__RC_I18N__ = {
    getLang,
    getCopy,
    getProjectCopy,
    setLang,
    onChange(fn) { listeners.add(fn); }
  };

  applyStaticDom(getLang());
})();
