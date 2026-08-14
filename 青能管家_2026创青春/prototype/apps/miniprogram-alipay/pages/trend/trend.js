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
  }
});
