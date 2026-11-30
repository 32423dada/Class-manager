const GRADES = {
  '幼儿园': ['小班', '中班', '大班'],
  '教培机构': ['初级班', '中级班', '高级班'],
  '小学': ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'],
  '中学': ['初一', '初二', '初三', '高一', '高二', '高三'],
  '大中专院校': ['中专', '大一', '大二', '大三', '大四', '研一', '研二', '研三'],
  '企业组织': ['部门', '团队']
};
const STAGES = Object.keys(GRADES);

function buildClasses() {
  const arr = [];
  for (let i = 1; i <= 20; i++) arr.push({ name: i + '班', on: false });
  return arr;
}

Page({
  data: {
    stages: STAGES,
    stage: '大中专院校',
    grades: GRADES['大中专院校'],
    grade: '大四',
    classes: buildClasses(),
    count: 0
  },
  pickStage(e) {
    const stage = e.currentTarget.dataset.v;
    const grades = GRADES[stage] || [];
    this.setData({ stage, grades, grade: grades[0] || '' });
  },
  pickGrade(e) {
    this.setData({ grade: e.currentTarget.dataset.v });
  },
  toggleClass(e) {
    const idx = e.currentTarget.dataset.idx;
    const list = this.data.classes.slice();
    list[idx] = { name: list[idx].name, on: !list[idx].on };
    this.setData({ classes: list, count: list.filter(x => x.on).length });
  },
  next() {
    const chosen = this.data.classes.filter(x => x.on).map(x => x.name);
    if (!chosen.length) return wx.showToast({ title: '请选择班级', icon: 'none' });
    wx.navigateTo({
      url: '/pages/pick-school/pick-school?stage=' + encodeURIComponent(this.data.stage) +
           '&grade=' + encodeURIComponent(this.data.grade) +
           '&classes=' + encodeURIComponent(chosen.join(','))
    });
  }
});
