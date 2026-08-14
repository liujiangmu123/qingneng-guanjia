/**
 * 全局状态单例：场景选择、任务打卡、提醒处理状态、成长记录。
 * 使用 my.setStorageSync / my.getStorageSync 本地持久化，无任何网络请求。
 * 各页面在 onShow 中调用 getViewModel() 刷新，场景切换后全端同步。
 */
var scenarios = require('./scenarios');

var STORAGE_KEY = 'qingneng-alipay-state-v1';
var GRADE_TARGET = 1500;

var state = null;
var idSeq = 0;

function seedGrowth() {
  return [
    { id: 'seed3', time: '8月12日 22:41', text: '查看并知悉一条晚间用电提醒', points: 0 },
    { id: 'seed2', time: '8月11日 21:32', text: '完成任务「睡前断开待机插排」', points: 15 },
    { id: 'seed1', time: '8月10日 08:05', text: '完成每日低碳打卡', points: 8 }
  ];
}

function defaultState() {
  return {
    scenarioKey: 'normal',
    checkedInDate: '',
    taskDoneDate: {},
    alertStatus: {},
    earned: 0,
    growth: seedGrowth()
  };
}

function init() {
  if (state) {
    return;
  }
  var saved = null;
  try {
    var res = my.getStorageSync({ key: STORAGE_KEY });
    saved = res && res.data ? res.data : null;
  } catch (e) {
    saved = null;
  }
  if (saved && saved.scenarioKey) {
    var base = defaultState();
    state = {
      scenarioKey: saved.scenarioKey || base.scenarioKey,
      checkedInDate: saved.checkedInDate || '',
      taskDoneDate: saved.taskDoneDate || {},
      alertStatus: saved.alertStatus || {},
      earned: typeof saved.earned === 'number' ? saved.earned : 0,
      growth: saved.growth && saved.growth.length ? saved.growth : seedGrowth()
    };
  } else {
    state = defaultState();
  }
}

function save() {
  try {
    my.setStorageSync({ key: STORAGE_KEY, data: state });
  } catch (e) {
    // 本地存储不可用时静默降级，仅影响持久化，不影响当前会话
  }
}

function reset() {
  state = defaultState();
  save();
}

function todayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function nowLabel() {
  var d = new Date();
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function nextId() {
  idSeq += 1;
  return 'g' + Date.now() + '-' + idSeq;
}

function addGrowth(text, points) {
  state.growth.unshift({
    id: nextId(),
    time: nowLabel(),
    text: text,
    points: points || 0
  });
  if (state.growth.length > 30) {
    state.growth = state.growth.slice(0, 30);
  }
}

function setScenario(key) {
  init();
  if (state.scenarioKey !== key) {
    state.scenarioKey = key;
    save();
  }
}

function isCheckedIn() {
  init();
  return state.checkedInDate === todayStr();
}

function checkIn() {
  init();
  if (isCheckedIn()) {
    return false;
  }
  state.checkedInDate = todayStr();
  state.earned += scenarios.CHECK_IN_POINTS;
  addGrowth('完成每日低碳打卡', scenarios.CHECK_IN_POINTS);
  save();
  return true;
}

function isTaskDone(taskId) {
  init();
  return state.taskDoneDate[taskId] === todayStr();
}

function completeTask(taskId) {
  init();
  if (isTaskDone(taskId)) {
    return 0;
  }
  var task = null;
  for (var i = 0; i < scenarios.TASKS.length; i++) {
    if (scenarios.TASKS[i].id === taskId) {
      task = scenarios.TASKS[i];
    }
  }
  if (!task) {
    return 0;
  }
  state.taskDoneDate[taskId] = todayStr();
  state.earned += task.points;
  addGrowth('完成任务「' + task.title + '」', task.points);
  save();
  return task.points;
}

function alertKey(alertId) {
  return state.scenarioKey + ':' + alertId;
}

function setAlertStatus(alertId, status, alertTitle) {
  init();
  state.alertStatus[alertKey(alertId)] = status;
  if (status === 'review') {
    addGrowth('为提醒「' + alertTitle + '」申请人工复核', 0);
  } else {
    addGrowth('将提醒「' + alertTitle + '」标记为已知悉', 0);
  }
  save();
}

/* ---------- 视图模型计算 ---------- */

function maxOf(list) {
  var m = 0;
  for (var i = 0; i < list.length; i++) {
    if (list[i].value > m) {
      m = list[i].value;
    }
  }
  return m || 1;
}

function barH(value, max, cap) {
  var h = Math.round((value / max) * cap);
  return h < 10 ? 10 : h;
}

function signPct(v) {
  var r = Math.round(v * 10) / 10;
  return (r > 0 ? '+' : '') + r + '%';
}

function fix1(v) {
  return v.toFixed(1);
}

function buildViewModel() {
  init();
  var s = scenarios.getScenario(state.scenarioKey);

  var weekMax = maxOf(s.weekTrend);
  var weekBars = [];
  for (var i = 0; i < s.weekTrend.length; i++) {
    var wp = s.weekTrend[i];
    var isToday = i === s.weekTrend.length - 1;
    weekBars.push({
      label: wp.label,
      value: fix1(wp.value),
      h: barH(wp.value, weekMax, 170),
      cls: isToday ? (s.delta > 0 ? 'bar-warn' : 'bar-hot') : ''
    });
  }

  var trendMax = maxOf(s.trend);
  var trendBars = [];
  var homeBars = [];
  for (var j = 0; j < s.trend.length; j++) {
    var tp = s.trend[j];
    trendBars.push({
      label: tp.label,
      value: tp.value.toFixed(2),
      h: barH(tp.value, trendMax, 120)
    });
    homeBars.push({
      label: tp.label,
      h: barH(tp.value, trendMax, 96)
    });
  }

  var monthMax = maxOf(s.monthTrend);
  var monthRows = [];
  for (var k = 0; k < s.monthTrend.length; k++) {
    var mp = s.monthTrend[k];
    monthRows.push({
      label: mp.label,
      value: fix1(mp.value),
      w: Math.round((mp.value / monthMax) * 100),
      current: k === s.monthTrend.length - 1
    });
  }

  var weekTotal = s.monthTrend[s.monthTrend.length - 1].value;
  var prevWeek = s.monthTrend[s.monthTrend.length - 2].value;
  var momPct = ((weekTotal - prevWeek) / prevWeek) * 100;
  var yoyPct = ((weekTotal - s.lastYearWeek) / s.lastYearWeek) * 100;

  var cmpMax = Math.max(s.today, s.baseline);
  var alerts = [];
  var unhandled = 0;
  for (var a = 0; a < s.alerts.length; a++) {
    var al = s.alerts[a];
    var status = state.alertStatus[state.scenarioKey + ':' + al.id] || '';
    if (al.needsReview && !status) {
      unhandled += 1;
    }
    alerts.push({
      id: al.id,
      time: al.time,
      title: al.title,
      body: al.body,
      reason: al.reason,
      needsReview: al.needsReview,
      levelClass: al.level === 'warning' ? 'lv-warn' : (al.level === 'resolved' ? 'lv-done' : 'lv-info'),
      levelText: al.level === 'warning' ? '待复核线索' : (al.level === 'resolved' ? '已复核' : '状态提示'),
      status: status,
      statusText: status === 'review' ? '已申请人工复核（演示）' : (status === 'ack' ? '已标记已知悉' : '')
    });
  }

  var tasks = [];
  for (var t = 0; t < scenarios.TASKS.length; t++) {
    var task = scenarios.TASKS[t];
    tasks.push({
      id: task.id,
      title: task.title,
      description: task.description,
      points: task.points,
      glyph: task.glyph,
      done: isTaskDone(task.id)
    });
  }

  var checkedIn = isCheckedIn();
  var challengeDays = scenarios.CHALLENGE_BASE_DAYS + (checkedIn ? 1 : 0);

  var ledger = [];
  for (var g = 0; g < state.growth.length; g++) {
    var gr = state.growth[g];
    if (gr.points > 0) {
      ledger.push({ id: gr.id, time: gr.time, title: gr.text, delta: gr.points });
    }
  }
  for (var b = 0; b < s.ledger.length; b++) {
    ledger.push(s.ledger[b]);
  }
  if (ledger.length > 10) {
    ledger = ledger.slice(0, 10);
  }

  var board = [];
  for (var c = 0; c < s.board.length; c++) {
    var row = s.board[c];
    board.push({
      code: row.code,
      self: row.self,
      up: row.imp >= 0,
      impText: (row.imp > 0 ? '+' : '') + row.imp + '%'
    });
  }

  var totalPoints = s.points + state.earned;
  var gradeGap = GRADE_TARGET - totalPoints;

  return {
    scenarioKey: s.key,
    name: s.name,
    shortName: s.shortName,
    tagline: s.tagline,
    status: s.status,
    tone: s.tone,
    grade: s.grade,
    gradeCaption: s.gradeCaption,
    today: fix1(s.today),
    baseline: fix1(s.baseline),
    deltaUp: s.delta > 0,
    deltaText: (s.delta > 0 ? '+' : '') + s.delta + '%',
    carbon: s.carbon.toFixed(2),
    factor: '0.4471',
    factorScope: scenarios.CARBON_FACTOR_SCOPE,
    conclusion: s.conclusion,
    reason: s.reason,
    suggestion: s.suggestion,
    alertTime: s.alertTime,
    weekBars: weekBars,
    trendBars: trendBars,
    homeBars: homeBars,
    monthRows: monthRows,
    categories: s.categories,
    weekTotal: fix1(weekTotal),
    prevWeek: fix1(prevWeek),
    lastYearWeek: fix1(s.lastYearWeek),
    momText: signPct(momPct),
    momUp: momPct > 0,
    yoyText: signPct(yoyPct),
    yoyUp: yoyPct > 0,
    weekCarbon: (weekTotal * scenarios.CARBON_FACTOR_KG_PER_KWH).toFixed(2),
    todayPct: Math.round((s.today / cmpMax) * 100),
    basePct: Math.round((s.baseline / cmpMax) * 100),
    totalPoints: totalPoints,
    gradePct: Math.min(100, Math.round((totalPoints / GRADE_TARGET) * 100)),
    gradeGap: gradeGap > 0 ? gradeGap : 0,
    alerts: alerts,
    unhandled: unhandled,
    tasks: tasks,
    checkedIn: checkedIn,
    checkInPoints: scenarios.CHECK_IN_POINTS,
    challengeDays: challengeDays,
    challengeTotal: scenarios.CHALLENGE_TOTAL_DAYS,
    challengePct: Math.round((challengeDays / scenarios.CHALLENGE_TOTAL_DAYS) * 100),
    ledger: ledger,
    board: board,
    growth: state.growth,
    improveBonus: s.improveBonus,
    dorm: scenarios.DORM
  };
}

function getScenarioList() {
  init();
  var list = [];
  for (var i = 0; i < scenarios.SCENARIOS.length; i++) {
    var s = scenarios.SCENARIOS[i];
    list.push({
      key: s.key,
      name: s.name,
      message: s.message,
      tone: s.tone,
      selected: s.key === state.scenarioKey
    });
  }
  return list;
}

module.exports = {
  init: init,
  reset: reset,
  setScenario: setScenario,
  checkIn: checkIn,
  completeTask: completeTask,
  setAlertStatus: setAlertStatus,
  getViewModel: buildViewModel,
  getScenarioList: getScenarioList
};
