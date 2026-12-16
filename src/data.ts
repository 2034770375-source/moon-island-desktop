import type {
  CommunityPost,
  DailyTask,
  ExchangeItem,
  IslandLocation,
  JournalLayer,
  LibraryArticle,
  LibrarySection,
  MoodPost,
  RadioColumn,
  StoryItem,
} from './types';

const assetUrl = (path: string): string => `${import.meta.env.BASE_URL}assets/${path}`;

export const locations: IslandLocation[] = [
  {
    id: 'moon-house',
    number: '01',
    title: '月屋',
    subtitle: '照护与心情',
    description: '把“我知道”变成“我刚刚做到”。今天只需关注三件小事。',
    image: 'assets/photos/night-lamp.jpg',
    accent: '#f0c676',
    worldX: 532,
  },
  {
    id: 'star-plaza',
    number: '02',
    title: '星光广场',
    subtitle: '同伴与回应',
    description: '先听、再旁听、最后再开口。表达不必一步到位。',
    image: 'assets/cheer-sea.jpg',
    accent: '#8fdcc9',
    worldX: 1159,
  },
  {
    id: 'story-theater',
    number: '03',
    title: '潮声剧场',
    subtitle: '听见真实故事',
    description: '保留真实的生活经验，而不是只给短暂安慰的口号。',
    image: 'assets/story-cover-1.jpg',
    accent: '#dfb7a3',
    worldX: 1754,
  },
  {
    id: 'moon-academy',
    number: '04',
    title: '月读学院',
    subtitle: '看懂，再行动',
    description: '从生理防护到校园沟通，把模糊的不确定变成具体可用的方法。',
    image: 'assets/lessons/learn-entry-eye.jpg',
    accent: '#af94e0',
    worldX: 2343,
    },
  {
    id: 'journal-workshop',
    number: '05',
    title: '手札工坊',
    subtitle: '七日夜空',
    description: '记录、回看、创造。每一层表达都由你决定可见范围。',
    image: 'assets/ill-onboard-3.jpg',
    accent: '#ebba82',
    worldX: 2904,
  },
];

export const tasks: DailyTask[] = [
  {
    id: 'sunscreen',
    title: '涂好防晒霜',
    description: '暴露在外的皮肤也要照顾到。',
    action: '我涂好了',
    icon: '☼',
  },
  {
    id: 'eyewear',
    title: '戴上帽子和滤光镜',
    description: '为自己挡住直射光，不必等待别人理解。',
    action: '我戴好了',
    icon: '◐',
  },
  {
    id: 'journal',
    title: '睡前留一句话',
    description: '不必写得完整，只记录此刻的一点真实。',
    action: '我写下了',
    icon: '✎',
  },
];

export const radioColumns: RadioColumn[] = [
  { id: 'doctor', title: '医生来答疑', description: '用可靠信息替代模糊猜测，不替代医生诊断。', icon: '✚', tone: 'teal' },
  { id: 'tree', title: '成长树洞', description: '听见相似的经历，让“只有我这样”慢慢松动。', icon: '♧', tone: 'violet' },
  { id: 'model', title: '榜样说', description: '大学、工作与成家，看见具体可参考的未来。', icon: '✦', tone: 'gold' },
  { id: 'school', title: '校园生存手册', description: '把请假、换座位和解释变成可以练习的话术。', icon: '▤', tone: 'blue' },
  { id: 'parent', title: '家长频道', description: '支持照护者适度放手，让孩子获得自主感。', icon: '⌂', tone: 'rose' },
  { id: 'sleep', title: '睡前月光', description: '无说教的声音与故事，陪一天安静地收尾。', icon: '☾', tone: 'lavender' },
];

export const expressionSteps = [
  { level: 0, title: '对兔兔说', detail: '完全私密，不需要完成一句话。', privacy: '仅自己可见' },
  { level: 1, title: '匿名发声', detail: '隐藏身份，先说出一句真实感受。', privacy: '匿名可见' },
  { level: 2, title: '房间里旁听', detail: '只读不回，也可以选择和人群保持距离。', privacy: '自主选择' },
  { level: 3, title: '举手发言', detail: '由自己决定何时开口、说多少。', privacy: '受控暴露' },
  { level: 4, title: '我的分享', detail: '当准备好了，再把完整经验递给别人。', privacy: '公开可撤回' },
] as const;

export const communityPosts: CommunityPost[] = [
  {
    id: 'post-1',
    author: '小岛来信',
    avatar: '◐',
    time: '8 分钟前',
    text: '今天第一次戴着帽子去海边。风很大，沙子硌脚，但我在。',
    stars: 36,
    replies: 12,
  },
  {
    id: 'post-2',
    author: '一只橘子',
    avatar: '✦',
    time: '32 分钟前',
    text: '和老师说了换座位的原因。她没有追问病史，只问我坐在哪里最舒服。',
    stars: 58,
    replies: 19,
  },
  {
    id: 'post-3',
    author: '夜航星',
    avatar: '☾',
    time: '1 小时前',
    text: '今天路过操场时没有低头。只是一次，但我想记住。',
    stars: 71,
    replies: 24,
  },
];

export const moodPosts: MoodPost[] = [
  { id: 'mood-1', phase: 5, time: '2 分钟前', text: '今天不想被看见，但想说一句：真的好累。', replies: 2 },
  { id: 'mood-2', phase: 2, time: '18 分钟前', text: '有人愿意和我换座位吗，我怕窗边。', replies: 2 },
  { id: 'mood-3', phase: 4, time: '1 小时前', text: '今天没人问我眼睛为什么这样。就很开心。', replies: 3 },
  { id: 'mood-4', phase: 1, time: '3 小时前', text: '妈妈说我越来越会照顾自己了。', replies: 2 },
  { id: 'mood-5', phase: 3, time: '5 小时前', text: '明天有体育课，我把帽子和长袖都准备好了。', replies: 3 },
];

export const stories: StoryItem[] = [
  {
    id: 'story-school',
    title: '阳光从窗边照进来时',
    speaker: '岛外同学 · 小岚',
    duration: '06:42',
    image: 'assets/story-cover-1.jpg',
    summary: '第一次换成靠走廊的座位，也第一次不用为畏光道歉。',
    quote: '理解不是替我决定，而是知道我为什么这样选择。',
  },
  {
    id: 'story-sea',
    title: '把帽子带到海边',
    speaker: '岛上成员 · 阿禾',
    duration: '08:15',
    image: 'assets/story-cover-2.jpg',
    summary: '防护没有夺走夏天，它让我更安心地留在现场。',
    quote: '我不是躲在阴影里，我是在准备走进阳光。',
  },
  {
    id: 'story-night',
    title: '给还没准备好的你',
    speaker: '月亮电台 · 今晚来信',
    duration: '04:28',
    image: 'assets/story-cover-3.jpg',
    summary: '不用今天就对所有人说出自己，先把话语留给可信的人。',
    quote: '只亮一点点，也仍然是亮着。',
  },
];

export const librarySections: LibrarySection[] = [
  { id: 'life', title: '生活攻略', caption: '把“知道是什么”变成“知道怎么办”。', color: 'gold' },
  { id: 'rights', title: '权益手册', caption: '知道规则、权利与边界，才能更稳妥地回应。', color: 'teal' },
  { id: 'growth', title: '心理成长', caption: '先接纳自己，再练习与他人建立平等连接。', color: 'violet' },
  { id: 'light', title: '轻松一刻', caption: '用轻量内容调节阅读压力，不必每次都读得很沉。', color: 'rose' },
];

export const articles: LibraryArticle[] = [
  {
    id: 'what-is-albinism',
    section: 'life',
    title: '白化病是什么',
    subtitle: '成因、遗传与常见误解',
    image: 'assets/lessons/learn-entry-cause.jpg',
    readingTime: '4 分钟',
    tags: ['认识自己', '遗传'],
    paragraphs: [
      '白化病是一组与黑色素合成相关的遗传差异。它影响皮肤、毛发和眼睛的色素，也可能伴随畏光、眼球震颤或低视力。',
      '白化病不传染。一起吃饭、握手、共用教室都不会让任何人“得病”。把事实说清楚，是减少误解的第一步。',
      '遗传方式与具体类型有关。如果需要了解自己的遗传情况，应向遗传咨询或专科医生咨询，而不是只依赖网络上的单一说法。',
    ],
  },
  {
    id: 'eyes-and-vision',
    section: 'life',
    title: '眼睛与视力',
    subtitle: '畏光、眼球震颤与低视力',
    image: 'assets/lessons/learn-entry-eye.jpg',
    readingTime: '5 分钟',
    tags: ['畏光', '滤光镜'],
    paragraphs: [
      '畏光不是“矫情”。在强光下眯眼、流泪或看不清，都需要实际调整光线与座位，而不是要求自己硬撑。',
      '滤光镜、宽檐帽和合适照明可以提供帮助。选择镜片和康复辅具时，应结合个人需求咨询专业人员。',
      '课堂中可以提前和老师沟通座位、材料字号和电子版讲义。清楚说明需要，是为自己创造可参与的环境。',
    ],
  },
  {
    id: 'sun-protection',
    section: 'life',
    title: '日常防晒',
    subtitle: 'SPF、衣物与时间段',
    image: 'assets/lessons/learn-entry-sun.jpg',
    readingTime: '6 分钟',
    tags: ['防晒', '户外'],
    paragraphs: [
      '对白化病群体而言，防晒是长期日常照护。优先选择长袖衣物、帽檐、遮阳和避开强紫外线时段，再配合适合皮肤的防晒产品。',
      '涂抹时注意遗漏区域：耳后、颈侧、手背和脚背都很容易被忘记。可以建立一个固定的检查顺序。',
      '皮肤出现异常变化、疼痛或反复晒伤时，应尽快寻求皮肤科医生的建议。应用内容只提供日常提醒，不替代诊断。',
    ],
  },
  {
    id: 'how-to-talk',
    section: 'life',
    title: '怎么和别人说',
    subtitle: '给同学、老师与未来同事的短句',
    image: 'assets/lessons/learn-entry-talk.jpg',
    readingTime: '4 分钟',
    tags: ['校园', '表达'],
    paragraphs: [
      '不必一次性解释完整病史。可以从当前需要开始，例如：“我眼睛怕光，想坐在靠走廊的位置。”',
      '如果面对追问，可以设定边界：“这是我身体的一部分，谢谢关心。我现在更需要的是换到那边。”',
      '沟通不是证明自己值得被善待。对方是否有礼貌地停止追问，也是关系是否安全的重要信号。',
    ],
  },
  {
    id: 'campus-rights',
    section: 'rights',
    title: '校园里的合理支持',
    subtitle: '座位、体育课与材料字号',
    image: 'assets/photos/hat-side.jpg',
    readingTime: '5 分钟',
    tags: ['校园', '支持'],
    paragraphs: [
      '合理支持的目标是让你能参与，而不是把你从集体活动中移开。座位、遮光、放大材料和休息安排都可以具体讨论。',
      '遇到不合理的要求，可以先记录事实、保留书面沟通，并与信任的老师、家长或学校支持部门一起确认下一步。',
      '不同地区与学校的制度不同，涉及正式权利与申诉时，应核对当地政策或咨询专业机构。',
    ],
  },
  {
    id: 'looks-and-respect',
    section: 'rights',
    title: '被注视不等于被定义',
    subtitle: '减少异样目光的伤害',
    image: 'assets/cheer-curtain.jpg',
    readingTime: '3 分钟',
    tags: ['尊重', '边界'],
    paragraphs: [
      '好奇的目光会让人疲惫，但它说明的更多是旁观者的认知缺口，而不是你的价值。',
      '你有权不回答隐私问题，也有权只做简短回应。建立一致的短句和离场方案，能够减少临场压力。',
      '真正平等的支持，不是怜悯，而是给你自主决定是否讲述、是否参与和如何参与的空间。',
    ],
  },
  {
    id: 'family-care',
    section: 'growth',
    title: '给守护者的照护',
    subtitle: '保护不等于替孩子做完一切',
    image: 'assets/lessons/learn-entry-family.jpg',
    readingTime: '6 分钟',
    tags: ['家长', '自主'],
    paragraphs: [
      '稳定照护需要防护用品、复查与学校沟通，也需要逐步把动作交还给孩子。参与比完成得更快更重要。',
      '可以把任务拆小：先一起准备帽子，再让孩子自己检查包里的防晒，最后独立完成一次出门清单。',
      '当孩子想尝试、想表达或想承担一点责任时，成人可以从“我替你”改为“我在旁边，你需要我时我会在”。',
    ],
  },
  {
    id: 'self-acceptance',
    section: 'growth',
    title: '先接住自己的感受',
    subtitle: '从羞耻到自我认同',
    image: 'assets/ill-focus.jpg',
    readingTime: '5 分钟',
    tags: ['情绪', '接纳'],
    paragraphs: [
      '自我接纳不等于永远喜欢自己的全部。它可以从承认“今天这件事让我难受”开始。',
      '情绪需要出口，但不需要被立刻纠正。写下真实的一句话、听一段相似的经历，都是安全的起点。',
      '如果低落持续影响睡眠、饮食或日常活动，可以联系可信任的成年人或专业心理支持。',
    ],
  },
  {
    id: 'expression-ladder',
    section: 'growth',
    title: '表达的五级阶梯',
    subtitle: '不必从公开发言开始',
    image: 'assets/featured-mooncard.jpg',
    readingTime: '4 分钟',
    tags: ['表达', '隐私'],
    paragraphs: [
      '第一层甚至可以只是对虚拟角色说一句话。重要的是让感受有位置，而不是马上让所有人看见。',
      '当安全感增加，再尝试匿名、旁听、举手和完整分享。每一步都可以退回，也可以长期停在那里。',
      '发布前先确认可见范围。内容一旦公开就较难完全收回，所以“仅自己”“好友”“公开”必须在入口处明确。',
    ],
  },
  {
    id: 'myth-buster',
    section: 'light',
    title: '谣言粉碎机',
    subtitle: '六个常见误解，一次看清',
    image: 'assets/lessons/learn-entry-detail.jpg',
    readingTime: '3 分钟',
    tags: ['科普', '轻松读'],
    paragraphs: [
      '白化病不传染；不是“晒太阳就能变黑”；也不是所有白化病人都完全相同。',
      '白化病不是智力问题，但视觉差异可能需要座位、光线、字号或辅具支持。',
      '身体特征不等于性格、能力或人生上限。清楚的认识应同时包含支持和尊重。',
    ],
  },
  {
    id: 'small-facts',
    section: 'light',
    title: '月亮小知识',
    subtitle: '今天也可以只读一点点',
    image: 'assets/ill-energy.jpg',
    readingTime: '2 分钟',
    tags: ['轻阅读', '月光'],
    paragraphs: [
      '月相变化不是月亮突然不见了，而是我们从地球看到被太阳照亮部分的角度不同。',
      '你不需要每天都满格。月有阴晴圆缺，记录也可以允许空白。',
      '完成一次真实照护，比反复点击页面更值得被记住。',
    ],
  },
];

export const journalLayers: JournalLayer[] = [
  {
    id: 'diary',
    level: 1,
    title: '月亮日记',
    subtitle: '从一句话开始',
    prompt: '今天有什么值得被留下？可以只写半句。',
  },
  {
    id: 'jar',
    level: 2,
    title: '星星罐',
    subtitle: '每天捕捉一件小事',
    prompt: '今天你为照顾自己做了哪一件事？',
  },
  {
    id: 'mailbox',
    level: 3,
    title: '时光信箱',
    subtitle: '写给未来的自己',
    prompt: '如果三个月后的你读到这里，你希望看见什么？',
  },
  {
    id: 'create',
    level: 4,
    title: '创作岛',
    subtitle: '把情绪变成作品',
    prompt: '用一首诗、一幅画或一段故事，把今天重新命名。',
  },
];

export const exchanges: ExchangeItem[] = [
  { id: 'meet', title: '线下相聚', description: '把弱连接变成真正见面的同行。', cost: 18, icon: assetUrl('icons/exchange/meet.png') },
  { id: 'supplies', title: '实用物资', description: '防晒、滤光镜与帽具回到日常照护。', cost: 12, icon: assetUrl('icons/exchange/supplies.png') },
  { id: 'merch', title: '月亮周边', description: '把显眼特征变成愿意佩戴的身份标识。', cost: 8, icon: assetUrl('icons/exchange/merch.png') },
  { id: 'give', title: '把光送出去', description: '从被帮助者转成可以支持别人的人。', cost: 6, icon: assetUrl('icons/exchange/give.png') },
];

export const rewardArtwork = {
  gift: assetUrl('icons/exchange/gift.png'),
  jar: assetUrl('icons/exchange/star-jar.png'),
  chest: assetUrl('icons/exchange/chest.png'),
} as const;

