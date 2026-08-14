export const TASKS = [
  {
    id: 'light',
    title: '离开宿舍前完成三秒回望',
    description: '用一次明确行动减少无效照明',
    points: 12,
    glyph: '光',
  },
  {
    id: 'aircon',
    title: '按学校与季节建议设置空调',
    description: '关好门窗，兼顾舒适与节能',
    points: 20,
    glyph: '温',
  },
  {
    id: 'standby',
    title: '睡前断开待机插排',
    description: '完成后观察夜间曲线变化',
    points: 15,
    glyph: '断',
  },
] as const;

export const CHECK_IN_POINTS = 8;
export const CHALLENGE_BASE_DAYS = 4;
export const CHALLENGE_TOTAL_DAYS = 7;

/** 挑战周已坚持天数（演示口径：预置 4 天 + 今日打卡）。 */
export function challengeDays(checkedIn: boolean): number {
  return CHALLENGE_BASE_DAYS + (checkedIn ? 1 : 0);
}
