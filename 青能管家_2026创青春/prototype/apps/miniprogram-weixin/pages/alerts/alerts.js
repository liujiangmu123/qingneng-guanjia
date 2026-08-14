const store = require('../../utils/store');

Page({
  data: {
    view: null,
    expandedId: 'today',
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const s = store.getState();
    const pending = s.alerts.filter(function (item) {
      return item.needsReview && !item.status;
    }).length;
    this.setData({
      view: {
        alerts: s.alerts,
        pendingCount: pending,
        summaryTitle:
          pending > 0 ? '有 ' + pending + ' 条线索值得检查' : '当前没有待处理的线索',
        notice: s.notice,
      },
    });
  },

  toggleExpand(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ expandedId: this.data.expandedId === id ? '' : id });
  },

  markAck(e) {
    store.setAlertStatus(e.currentTarget.dataset.id, 'ack');
    this.refresh();
    wx.showToast({ title: '已标记为已知悉', icon: 'none' });
  },

  markReview(e) {
    store.setAlertStatus(e.currentTarget.dataset.id, 'review');
    this.refresh();
    wx.showToast({ title: '已申请人工复核（演示）', icon: 'none' });
  },
});
