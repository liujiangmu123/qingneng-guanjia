const store = require('../../utils/store');

Page({
  data: {
    view: null,
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const s = store.getState();
    this.setData({
      view: {
        scenarioName: s.scenario.name,
        grade: s.scenario.grade,
        gradeCaption: s.scenario.gradeCaption,
        totalPoints: s.totalPoints,
        challengeDays: s.challengeDays,
        challengeTotalDays: s.challengeTotalDays,
        records: s.history.slice(0, 5),
        notice: s.notice,
      },
    });
  },

  goScenario() {
    wx.navigateTo({ url: '/pages/scenario/scenario' });
  },

  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  onReset() {
    const that = this;
    wx.showModal({
      title: '重置演示数据',
      content: '将清除任务打卡、提醒处理状态与场景选择，恢复到初始演示状态。',
      confirmText: '重置',
      cancelText: '取消',
      success(res) {
        if (res.confirm) {
          store.reset();
          that.refresh();
          wx.showToast({ title: '已重置', icon: 'success' });
        }
      },
    });
  },
});
