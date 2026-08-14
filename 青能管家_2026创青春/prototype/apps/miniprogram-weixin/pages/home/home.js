const store = require('../../utils/store');

const GRADE_TONE = {
  'A+': 'positive',
  A: 'positive',
  B: 'calm',
  C: 'warning',
};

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
        scenarioMessage: s.scenario.message,
        status: s.scenario.status,
        tone: s.scenario.tone,
        todayText: s.todayText,
        baselineText: s.baselineText,
        deltaText: s.deltaText,
        deltaDown: s.scenario.delta <= 0,
        carbonTodayText: s.carbonTodayText,
        trendBars: s.trendBars,
        conclusion: s.scenario.conclusion,
        suggestion: s.scenario.suggestion,
        weekBars: s.weekBars,
        weekSumText: s.weekSumText,
        wowText: s.wowText,
        grade: s.scenario.grade,
        gradeCaption: s.scenario.gradeCaption,
        gradeTone: GRADE_TONE[s.scenario.grade] || 'calm',
        totalPoints: s.totalPoints,
        loop: s.scenario.loop,
        notice: s.notice,
      },
    });
  },

  goScenario() {
    wx.navigateTo({ url: '/pages/scenario/scenario' });
  },

  goTasks() {
    wx.switchTab({ url: '/pages/tasks/tasks' });
  },

  goTrend() {
    wx.switchTab({ url: '/pages/trend/trend' });
  },
});
