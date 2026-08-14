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
    const scenarios = s.scenarios.map(function (item) {
      return {
        key: item.key,
        name: item.name,
        tagline: item.tagline,
        message: item.message,
        grade: item.grade,
        todayText: item.today.toFixed(1),
        baselineText: item.baseline.toFixed(1),
      };
    });
    this.setData({
      view: {
        currentKey: s.scenarioKey,
        scenarios: scenarios,
        notice: s.notice,
      },
    });
  },

  onSelect(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.view.currentKey) {
      wx.showToast({ title: '已是当前场景', icon: 'none' });
      return;
    }
    store.setScenario(key);
    this.refresh();
    wx.showToast({ title: '已切换场景', icon: 'success' });
    setTimeout(function () {
      if (getCurrentPages().length > 1) {
        wx.navigateBack();
      }
    }, 700);
  },
});
