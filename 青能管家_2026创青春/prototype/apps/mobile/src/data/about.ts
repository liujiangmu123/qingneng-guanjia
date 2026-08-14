export const APP_NAME = '青能管家';
export const APP_VERSION = '0.2.0';
export const APP_STAGE = '参赛演示原型';
export const APP_TAGLINE = '青春低碳 · 能源助手';
export const APP_ONE_LINER =
  '复用高校已有的宿舍分户用能数据，把后台计量转化为学生看得懂、愿参与、能改善的低碳生活服务。';

/** 全局诚实声明：任何页面都不得声称接入真实系统。 */
export const SIMULATION_NOTICE = '原型仿真数据 · 未连接真实宿舍电表';

/** 能力边界（与 project-facts.json 的 truthBoundaries 对齐的摘要）。 */
export const CAPABILITY_BOUNDARIES: string[] = [
  '全部数据为本地确定性仿真，未接入任何学校宿舍电表或能源管理平台。',
  '不具备计费、设备控制、安全告警、后台推送与短信能力。',
  '异常提示只提供人工复核线索，不替代漏电保护器、空气开关或学校既有安全制度。',
  '不声称已完成真实问卷、校园试点、签约客户或经实测证实的节能率。',
];

/** 隐私六原则摘要（正式产品的设计承诺，演示版同样遵循）。 */
export const PRIVACY_PRINCIPLES: { name: string; summary: string }[] = [
  { name: '最小必要', summary: '只处理实现用能反馈所需的宿舍、时间和电量数据。' },
  { name: '分级授权', summary: '学生只看本人或本宿舍；管理人员按职责和范围访问。' },
  { name: '目的限制', summary: '不从单一用电曲线推断人员在寝、身份、健康等敏感行为。' },
  { name: '默认匿名', summary: '排行榜默认使用匿名昵称或宿舍代号。' },
  { name: '可审计', summary: '管理端查看、导出和复核操作保留审计记录。' },
  { name: '有期限', summary: '试点前明确数据保存期限、删除机制和数据管理责任。' },
];

export type OnboardingSlide = {
  key: string;
  glyph: string;
  glyphColor: string;
  glyphBackground: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
};

/** 首次启动引导的 3 屏内容：这是什么 → 数据从哪来 → 如何参与。 */
export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'what',
    glyph: '青',
    glyphColor: '#FFFFFF',
    glyphBackground: '#167856',
    eyebrow: '认识青能管家',
    title: '把宿舍用电\n变成看得懂的行动',
    body: '青能管家复用高校已有的宿舍分户计量数据，把后台电表数字翻译成清晰的状态、原因和下一步建议。',
    points: ['今日用电与个人基线对比', '异常波动的可读解释', '低碳任务与校园挑战周'],
  },
  {
    key: 'data',
    glyph: '仿',
    glyphColor: '#123A2E',
    glyphBackground: '#C8E96B',
    eyebrow: '数据从哪来',
    title: '演示数据全部来自\n本地确定性仿真',
    body: '这是参赛演示原型：5 个仿真场景在本机生成，未连接任何真实宿舍电表或校园系统，也没有网络上传。',
    points: ['不申请位置、通讯录等敏感权限', '默认匿名，不推断个人行为', '演示进度只保存在这台设备上'],
  },
  {
    key: 'join',
    glyph: '行',
    glyphColor: '#FFFFFF',
    glyphBackground: '#3F729E',
    eyebrow: '如何参与',
    title: '三步开始\n你的低碳一周',
    body: '先读懂首页的今日状态，再完成一个低碳小任务，最后加入挑战周，看一周的改善轨迹。',
    points: ['首页：看懂今天的用电状态', '低碳：完成小任务攒积分', '挑战周：坚持 7 天点亮徽章'],
  },
];
