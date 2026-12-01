const storage = require('./storage');

const CLAIM_KEY = 'coupon_claim_v1';

const COUPONS = [
  { id: 'takeout_8', category: 'takeout', value: '8', unit: '元', title: '外卖通用红包', condition: '满30元可用', expiry: '今日有效', tag: '热门' },
  { id: 'takeout_5', category: 'takeout', value: '5', unit: '元', title: '奶茶咖啡专享', condition: '满20元可用', expiry: '今日有效', tag: '限量' },
  { id: 'takeout_15', category: 'takeout', value: '15', unit: '元', title: '午餐大额券', condition: '满60元可用', expiry: '今日有效', tag: '' },
  { id: 'taxi_12', category: 'taxi', value: '12', unit: '元', title: '打车立减券', condition: '满50元可用', expiry: '今日有效', tag: '推荐' },
  { id: 'taxi_20', category: 'taxi', value: '20', unit: '元', title: '通勤专享券', condition: '满80元可用', expiry: '今日有效', tag: '' },
  { id: 'taxi_6', category: 'taxi', value: '6', unit: '元', title: '短途出行券', condition: '满20元可用', expiry: '今日有效', tag: '' },
  { id: 'ticket_15', category: 'ticket', value: '15', unit: '元', title: '景点门票券', condition: '满100元可用', expiry: '今日有效', tag: '热门' },
  { id: 'ticket_8', category: 'ticket', value: '8', unit: '元', title: '电影票抵扣券', condition: '满40元可用', expiry: '今日有效', tag: '' },
  { id: 'ticket_30', category: 'ticket', value: '30', unit: '元', title: '周末出游券', condition: '满200元可用', expiry: '今日有效', tag: '限量' }
];

function todayKey() {
  const d = new Date();
  return (
    d.getFullYear() + '-' +
    (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1) + '-' +
    (d.getDate() < 10 ? '0' : '') + d.getDate()
  );
}

function getClaimState() {
  const state = storage.read(CLAIM_KEY, null);
  if (!state || state.date !== todayKey()) {
    return { date: todayKey(), ids: [] };
  }
  return state;
}

function writeClaimState(state) {
  storage.write(CLAIM_KEY, state);
}

function getClaimedMap() {
  const map = {};
  getClaimState().ids.forEach(id => { map[id] = true; });
  return map;
}

function getCoupons(category) {
  return COUPONS.filter(item => item.category === category);
}

function getMyCoupons() {
  const claimed = getClaimedMap();
  return COUPONS.filter(item => claimed[item.id]);
}

function claim(id) {
  const coupon = COUPONS.find(item => item.id === id);
  if (!coupon) return false;

  const state = getClaimState();
  if (state.ids.indexOf(id) >= 0) return false;
  state.ids.push(id);
  writeClaimState(state);
  return true;
}

function clearClaimed() {
  storage.remove(CLAIM_KEY);
}

module.exports = {
  getCoupons,
  getMyCoupons,
  getClaimedMap,
  claim,
  clearClaimed
};
