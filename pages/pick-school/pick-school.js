const SCHOOLS = [
  { id: 's1', name: '南宁市高新小学(南校区)', addr: '广西壮族自治区南宁市西乡塘区科园西二路5号' },
  { id: 's2', name: '南宁市锦华小学', addr: '广西壮族自治区南宁市西乡塘区锦华小学' },
  { id: 's3', name: '广西大学附属中学', addr: '广西壮族自治区南宁市西乡塘区广西大学附属中学' },
  { id: 's4', name: '陈村小学', addr: '广西壮族自治区南宁市西乡塘区陈村小学' },
  { id: 's5', name: '广西财经学院(相思湖校区)', addr: '广西壮族自治区南宁市西乡塘区大学西路189号' },
  { id: 's6', name: '福建特产批发部', addr: '广西壮族自治区南宁市西乡塘区安吉街道安园路苏卢小学斜对面' },
  { id: 's7', name: '五六点智慧托管', addr: '广西壮族自治区南宁市西乡塘区友爱南路30号小区内原车队饭堂' }
];

Page({
  data: { keyword: '', city: '南宁市西乡塘区', shown: SCHOOLS, selectedId: '' },
  onLoad(o) {
    this.q = {
      stage: decodeURIComponent(o.stage || ''),
      grade: decodeURIComponent(o.grade || ''),
      classes: decodeURIComponent(o.classes || '')
    };
  },
  onInput(e) {
    const kw = e.detail.value;
    const key = kw.trim();
    const shown = key
      ? SCHOOLS.filter(s => s.name.indexOf(key) >= 0 || s.addr.indexOf(key) >= 0)
      : SCHOOLS;
    this.setData({ keyword: kw, shown, selectedId: '' });
  },
  pick(e) {
    this.setData({ selectedId: e.currentTarget.dataset.id });
  },
  skip() {
    this.go('');
  },
  next() {
    if (!this.data.selectedId) return;
    const s = SCHOOLS.find(x => x.id === this.data.selectedId);
    this.go(s ? s.name : '');
  },
  go(school) {
    const q = this.q || {};
    wx.navigateTo({
      url: '/pages/create-class-form/create-class-form?stage=' + encodeURIComponent(q.stage) +
           '&grade=' + encodeURIComponent(q.grade) +
           '&classes=' + encodeURIComponent(q.classes) +
           '&school=' + encodeURIComponent(school)
    });
  }
});
