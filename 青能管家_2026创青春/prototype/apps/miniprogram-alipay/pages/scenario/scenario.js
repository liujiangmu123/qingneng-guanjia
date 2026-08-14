const store = require('../../utils/store');

Page({
  data: {
    list: []
  },
  onLoad() {
    store.init();
  },
  onShow() {
    this.setData({ list: store.getScenarioList() });
  },
  onPick(e) {
    const key = e.currentTarget.dataset.key;
    store.setScenario(key);
    this.setData({ list: store.getScenarioList() });
    let name = '';
    const list = this.data.list;
    for (let i = 0; i < list.length; i++) {
      if (list[i].key === key) {
        name = list[i].name;
      }
    }
    my.showToast({ content: '已切换到「' + name + '」', type: 'success', duration: 1200 });
  },
  goHome() {
    my.switchTab({ url: '/pages/home/home' });
  }
});
