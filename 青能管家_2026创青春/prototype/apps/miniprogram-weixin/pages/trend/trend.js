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
        status: s.scenario.status,
        tone: s.scenario.tone,
        todayText: s.todayText,
        baselineText: s.baselineText,
        deltaText: s.deltaText,
        deltaDown: s.scenario.delta <= 0,
        weekBars: s.weekBars,
        weekSumText: s.weekSumText,
        monthBars: s.monthBars,
        monthSumText: s.monthSumText,
        wowText: s.wowText,
        wowUp: s.wowText.indexOf('+') === 0,
        yoyText: s.yoyText,
        yoyUp: s.yoyText.indexOf('+') === 0,
        categories: s.categories,
        conclusion: s.scenario.conclusion,
        carbonTodayText: s.carbonTodayText,
        carbonWeekText: s.carbonWeekText,
        carbonMonthText: s.carbonMonthText,
        carbonFactor: s.carbonFactor,
        carbonScope: s.carbonScope,
        notice: s.notice,
      },
    });
  },
});
