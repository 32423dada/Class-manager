// utils/nav.js —— 自定义导航尺寸（状态栏 + 导航栏 + 右侧胶囊避让宽度）
function getNav() {
  let win = { statusBarHeight: 20, windowWidth: 375, windowHeight: 667 };
  try { win = wx.getWindowInfo(); } catch (e) { console.warn('[nav] 窗口信息获取失败', e); }
  const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
  const statusBarHeight = win.statusBarHeight || 20;
  const navHeight = menu ? (menu.top - statusBarHeight) * 2 + menu.height : 44;
  const capsuleWidth = menu ? (win.windowWidth - menu.left + 8) : 100; // 右侧胶囊避让
  return { statusBarHeight, navHeight, capsuleWidth };
}
module.exports = { getNav };
