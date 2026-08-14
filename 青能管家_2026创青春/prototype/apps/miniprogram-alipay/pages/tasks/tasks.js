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
  onCheckIn() {
    if (store.checkIn()) {
      my.showToast({
        content: '打卡成功，+' + this.data.vm.checkInPoints + ' 低碳积分',
        type: 'success',
        duration: 1500
      });
      this.refresh();
    } else {
      my.showToast({ content: '今天已经打过卡了', type: 'none', duration: 1200 });
    }
  },
  onTask(e) {
    const id = e.currentTarget.dataset.id;
    const gained = store.completeTask(id);
    if (gained > 0) {
      my.showToast({
        content: '任务完成，+' + gained + ' 低碳积分',
        type: 'success',
        duration: 1500
      });
      this.refresh();
    } else {
      my.showToast({ content: '该任务今天已完成', type: 'none', duration: 1200 });
    }
  }
});
