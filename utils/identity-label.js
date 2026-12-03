// utils/identity-label.js —— 身份显示文案：姓名+老师 / 班级+班委 / 孩子名+关系
function label(user) {
  if (!user) return '';
  const role = user.role;
  const name = user.name || '';
  if (role === '教师') {
    if (!name) return '老师';
    return /老师$/.test(name) ? name : name + '老师';
  }
  if (role === '班委/家委') return (name || user.className || '') + '班委';
  if (role === '家长/学生') return name + (user.relation || '');
  if (role === '学校管理员') return name || '管理员';
  return name || role || '';
}
module.exports = { label };
