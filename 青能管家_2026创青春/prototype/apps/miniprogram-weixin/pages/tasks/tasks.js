const store = require('../../utils/store');

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

Page({
  data: {
    view: null,
    tab: 'tasks',
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const s = store.getState();
    const tasks = s.tasks.map(function (task) {
      return Object.assign({}, task, {
        done: Boolean(s.completedTasks[task.id]),
      });
    });
    const doneCount = tasks.filter(function (task) {
      return task.done;
    }).length;
    const days = DAY_LABELS.map(function (label, index) {
      return { label: label, done: index < s.challengeDays };
    });

    this.setData({
      view: {
        totalPoints: s.totalPoints,
        tasks: tasks,
        doneCount: doneCount,
        taskCount: tasks.length,
        allDone: doneCount === tasks.length,
        checkedIn: s.checkedIn,
        checkInPoints: s.checkInPoints,
        days: days,
        challengeDays: s.challengeDays,
        challengeTotalDays: s.challengeTotalDays,
        history: s.history,
        leaderboard: s.leaderboard,
        notice: s.notice,
      },
    });
  },

  switchView(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  onToggleTask(e) {
    const result = store.toggleTask(e.currentTarget.dataset.id);
    this.refresh();
    wx.showToast({
      title: result.done ? '+' + result.points + ' 分已记入' : '已取消，积分已扣回',
      icon: 'none',
    });
  },

  onCheckIn() {
    if (store.checkIn()) {
      this.refresh();
      wx.showToast({ title: '打卡成功 +8 分', icon: 'success' });
    }
  },
});
