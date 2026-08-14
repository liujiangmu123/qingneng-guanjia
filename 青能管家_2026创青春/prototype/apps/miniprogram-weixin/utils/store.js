/**
 * 全局单例数据层：当前演示场景 + 任务打卡 / 积分 / 提醒处理状态。
 * 全部数据本地生成并用 wx.setStorageSync 持久化，无任何网络请求。
 */
const data = require('./scenarios');

const KEY_SCENARIO = 'qng_scenario_key_v1';
const KEY_PROGRESS = 'qng_progress_v1';

const DEFAULT_PROGRESS = {
  completedTasks: {},
  checkedIn: false,
  alertStatus: {},
  dynamicRecords: [],
};

const state = {
  scenarioKey: 'normal',
  progress: cloneProgress(DEFAULT_PROGRESS),
};

function cloneProgress(source) {
  return {
    completedTasks: Object.assign({}, source.completedTasks),
    checkedIn: Boolean(source.checkedIn),
    alertStatus: Object.assign({}, source.alertStatus),
    dynamicRecords: (source.dynamicRecords || []).slice(),
  };
}

function readStorage(key, fallback) {
  try {
    const value = wx.getStorageSync(key);
    return value === '' || value === null || value === undefined ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    wx.setStorageSync(key, value);
  } catch (error) {
    // 本地存储失败时仅影响持久化，不影响当前会话
  }
}

function init() {
  const savedKey = readStorage(KEY_SCENARIO, 'normal');
  const exists = data.SCENARIOS.some(function (item) {
    return item.key === savedKey;
  });
  state.scenarioKey = exists ? savedKey : 'normal';

  const savedProgress = readStorage(KEY_PROGRESS, null);
  if (savedProgress && typeof savedProgress === 'object') {
    state.progress = cloneProgress(Object.assign({}, DEFAULT_PROGRESS, savedProgress));
  } else {
    state.progress = cloneProgress(DEFAULT_PROGRESS);
  }
}

function persist() {
  writeStorage(KEY_SCENARIO, state.scenarioKey);
  writeStorage(KEY_PROGRESS, state.progress);
}

/* ---------- 数值格式化 ---------- */

function fmt1(value) {
  return (Math.round(value * 10) / 10).toFixed(1);
}

function fmt2(value) {
  return (Math.round(value * 100) / 100).toFixed(2);
}

function signedPct(value) {
  const rounded = Math.round(value * 10) / 10;
  return (rounded > 0 ? '+' : '') + rounded.toFixed(1) + '%';
}

function sum(list) {
  let total = 0;
  for (let i = 0; i < list.length; i += 1) {
    total += list[i].value;
  }
  return total;
}

/** 把序列转成柱状图视图模型：附加高度百分比（6—100）。 */
function toBars(list, digits) {
  let max = 0;
  list.forEach(function (item) {
    if (item.value > max) {
      max = item.value;
    }
  });
  return list.map(function (item) {
    const pct = max > 0 ? Math.round((item.value / max) * 100) : 0;
    return {
      label: item.label,
      value: digits === 2 ? fmt2(item.value) : fmt1(item.value),
      height: Math.max(pct, 6),
    };
  });
}

/* ---------- 场景 ---------- */

function getScenarioKey() {
  return state.scenarioKey;
}

function setScenario(key) {
  state.scenarioKey = key;
  persist();
}

function getScenario() {
  return data.getScenario(state.scenarioKey);
}

/* ---------- 任务与积分 ---------- */

function findTask(id) {
  for (let i = 0; i < data.TASKS.length; i += 1) {
    if (data.TASKS[i].id === id) {
      return data.TASKS[i];
    }
  }
  return null;
}

function removeRecord(id) {
  state.progress.dynamicRecords = state.progress.dynamicRecords.filter(function (item) {
    return item.id !== id;
  });
}

/**
 * 切换任务完成状态。
 * 返回 { done, points }：done 表示切换后的状态。
 */
function toggleTask(id) {
  const task = findTask(id);
  if (!task) {
    return { done: false, points: 0 };
  }
  const done = !state.progress.completedTasks[id];
  if (done) {
    state.progress.completedTasks[id] = true;
    state.progress.dynamicRecords.unshift({
      id: id,
      title: task.title,
      time: '刚刚',
      points: task.points,
    });
  } else {
    delete state.progress.completedTasks[id];
    removeRecord(id);
  }
  persist();
  return { done: done, points: task.points };
}

/** 挑战周打卡（每个演示周期一次）。返回是否打卡成功。 */
function checkIn() {
  if (state.progress.checkedIn) {
    return false;
  }
  state.progress.checkedIn = true;
  state.progress.dynamicRecords.unshift({
    id: 'checkin',
    title: '挑战周今日打卡',
    time: '刚刚',
    points: data.CHECK_IN_POINTS,
  });
  persist();
  return true;
}

function earnedPoints() {
  let total = 0;
  state.progress.dynamicRecords.forEach(function (item) {
    total += item.points;
  });
  return total;
}

/** 积分明细 = 本次会话动态记录 + 场景附加记录 + 固定历史记录。 */
function buildHistory(scenario) {
  return state.progress.dynamicRecords
    .concat(scenario.extraRecords)
    .concat(data.BASE_RECORDS);
}

/* ---------- 提醒 ---------- */

function alertStatusKey(scenarioKey, alertId) {
  return scenarioKey + ':' + alertId;
}

/**
 * 标记提醒处理状态。status: 'ack'（已知悉） | 'review'（申请人工复核）。
 */
function setAlertStatus(alertId, status) {
  state.progress.alertStatus[alertStatusKey(state.scenarioKey, alertId)] = status;
  persist();
}

function statusText(status) {
  if (status === 'ack') {
    return '已知悉';
  }
  if (status === 'review') {
    return '已申请人工复核 · 等待宿管确认（演示状态）';
  }
  return '';
}

/** 生成当前场景的提醒列表（含昨日结算、挑战周与固定提示）。 */
function buildAlerts(scenario) {
  const yesterday = scenario.weekTrend[5].value;
  const settleDelta = ((yesterday - scenario.baseline) / scenario.baseline) * 100;
  const settleDir = settleDelta <= 0 ? '低于' : '高于';
  const settleAbs = Math.abs(Math.round(settleDelta));

  const list = [
    {
      id: 'today',
      time: scenario.alertTime,
      title: scenario.alertTitle,
      body: scenario.alertBody,
      detail: scenario.reason,
      tone: scenario.tone,
      needsReview: scenario.tone === 'warning',
    },
    {
      id: 'settle',
      time: '昨天 22:00',
      title: '昨日结算已生成',
      body: '模拟用电 ' + fmt1(yesterday) + ' kWh，' + settleDir + '自身基线 ' + settleAbs + '%。',
      detail: '日结结果只用于展示趋势与积分流程，不是供电账单。',
      tone: settleDelta <= 0 ? 'positive' : 'calm',
      needsReview: false,
    },
    {
      id: 'challenge',
      time: '周一 08:30',
      title: '低碳挑战周开始了',
      body: '连续 7 天完成小行动，可点亮演示徽章。',
      detail: '挑战和徽章不会同步到学校系统，也不具备真实兑换价值。',
      tone: 'calm',
      needsReview: false,
    },
    {
      id: 'standby',
      time: '昨晚 23:40',
      title: '睡前待机检查',
      body: '睡前断开待机插排，深夜曲线会更平稳。',
      detail: '这是固定的演示提示，并非检测到实际待机设备。',
      tone: 'calm',
      needsReview: false,
    },
  ];

  return list.map(function (item) {
    const status = state.progress.alertStatus[alertStatusKey(state.scenarioKey, item.id)] || '';
    return Object.assign({}, item, {
      status: status,
      statusText: statusText(status),
    });
  });
}

/* ---------- 匿名排行榜 ---------- */

function buildLeaderboard(scenario) {
  const rows = data.LEADERBOARD_OTHERS.map(function (item) {
    return { name: item.name, delta: item.delta, self: false };
  });
  rows.push({
    name: data.SELF_DORM_CODE + '（本宿舍）',
    delta: scenario.selfDelta,
    self: true,
  });
  rows.sort(function (a, b) {
    return a.delta - b.delta;
  });
  return rows.map(function (item, index) {
    const improved = item.delta <= 0;
    return {
      rank: index + 1,
      top: index < 3,
      name: item.name,
      self: item.self,
      improved: improved,
      deltaText: improved
        ? '改善 ' + Math.abs(item.delta).toFixed(1) + '%'
        : '上升 ' + item.delta.toFixed(1) + '%',
    };
  });
}

/* ---------- 汇总视图 ---------- */

function getState() {
  const scenario = getScenario();
  const weekSum = sum(scenario.weekTrend);
  const monthSum = sum(scenario.monthTrend);
  const monthTrend = scenario.monthTrend;
  const prevWeek = monthTrend[monthTrend.length - 2].value;
  const thisWeek = monthTrend[monthTrend.length - 1].value;
  const wow = ((thisWeek - prevWeek) / prevWeek) * 100;

  return {
    scenarioKey: state.scenarioKey,
    scenario: scenario,
    scenarios: data.SCENARIOS,
    notice: data.SIMULATION_NOTICE,

    todayText: fmt1(scenario.today),
    baselineText: fmt1(scenario.baseline),
    deltaText: (scenario.delta > 0 ? '+' : '') + scenario.delta + '%',
    carbonTodayText: fmt2(scenario.carbon),
    weekSumText: fmt1(weekSum),
    monthSumText: fmt1(monthSum),
    carbonWeekText: fmt1(weekSum * data.CARBON_FACTOR_KG_PER_KWH),
    carbonMonthText: fmt1(monthSum * data.CARBON_FACTOR_KG_PER_KWH),
    wowText: signedPct(wow),
    yoyText: signedPct(scenario.yoy),
    carbonFactor: String(data.CARBON_FACTOR_KG_PER_KWH),
    carbonScope: data.CARBON_FACTOR_SCOPE,

    trendBars: toBars(scenario.trend, 2),
    weekBars: toBars(scenario.weekTrend, 1),
    monthBars: toBars(scenario.monthTrend, 1),
    categories: scenario.categories,

    tasks: data.TASKS,
    completedTasks: state.progress.completedTasks,
    checkedIn: state.progress.checkedIn,
    checkInPoints: data.CHECK_IN_POINTS,
    challengeDays: data.CHALLENGE_BASE_DAYS + (state.progress.checkedIn ? 1 : 0),
    challengeTotalDays: data.CHALLENGE_TOTAL_DAYS,
    totalPoints: scenario.points + earnedPoints(),

    alerts: buildAlerts(scenario),
    history: buildHistory(scenario),
    leaderboard: buildLeaderboard(scenario),
  };
}

/** 重置演示数据：任务、打卡、提醒状态与场景选择全部还原。 */
function reset() {
  state.scenarioKey = 'normal';
  state.progress = cloneProgress(DEFAULT_PROGRESS);
  persist();
}

module.exports = {
  init: init,
  getState: getState,
  getScenarioKey: getScenarioKey,
  setScenario: setScenario,
  toggleTask: toggleTask,
  checkIn: checkIn,
  setAlertStatus: setAlertStatus,
  reset: reset,
};
