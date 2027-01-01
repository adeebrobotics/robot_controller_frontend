let activeTab = $state<'world' | 'axis'>('axis');

export const jogTab = {
  get activeTab() {
    return activeTab;
  },
  setActiveTab(tab: 'world' | 'axis') {
    activeTab = tab;
  }
};
