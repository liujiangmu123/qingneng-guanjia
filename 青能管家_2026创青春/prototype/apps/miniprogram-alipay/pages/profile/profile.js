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
  onNav(e) {
    my.navigateTo({ url: e.currentTarget.dataset.url });
  },
  onReset() {
    const that = this;
    my.confirm({
      title: '重置演示数据',
      content: '将清除本地打卡、任务、提醒处理与成长记录，恢复到初始演示状态。',
      confirmButtonText: '重置',
      cancelButtonText: '取消',
      success(result) {
        if (result.confirm) {
          store.reset();
          that.refresh();
          my.showToast({ content: '已恢复初始演示状态', type: 'success', duration: 1500 });
        }
      }
    });
  }
});
