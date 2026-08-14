const store = require('../../utils/store');

Page({
  data: {
    vm: null
  },
  onLoad() {
    store.init();
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    this.setData({ vm: store.getViewModel() });
  },
  findTitle(id) {
    const alerts = this.data.vm.alerts;
    for (let i = 0; i < alerts.length; i++) {
      if (alerts[i].id === id) {
        return alerts[i].title;
      }
    }
    return '';
  },
  onAck(e) {
    const id = e.currentTarget.dataset.id;
    store.setAlertStatus(id, 'ack', this.findTitle(id));
    this.refresh();
    my.showToast({ content: '已标记为已知悉', type: 'success', duration: 1200 });
  },
  onReview(e) {
    const id = e.currentTarget.dataset.id;
    store.setAlertStatus(id, 'review', this.findTitle(id));
    this.refresh();
    my.showToast({ content: '已提交人工复核申请（演示）', type: 'success', duration: 1500 });
  },
  goScenario() {
    my.navigateTo({ url: '/pages/scenario/scenario' });
  }
});
