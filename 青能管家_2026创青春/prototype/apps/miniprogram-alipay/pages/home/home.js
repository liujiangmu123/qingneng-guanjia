const store = require('../../utils/store');

Page({
  data: {
    vm: null
  },
  onLoad() {
    store.init();
  },
  onShow() {
    this.setData({ vm: store.getViewModel() });
  },
  goScenario() {
    my.navigateTo({ url: '/pages/scenario/scenario' });
  },
  goAlerts() {
    my.navigateTo({ url: '/pages/alerts/alerts' });
  },
  goTasks() {
    my.switchTab({ url: '/pages/tasks/tasks' });
  }
});
