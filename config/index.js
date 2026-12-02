// config/index.js —— 后端地址与开关
// 小程序后台要求 HTTPS 域名；本机联调时把 useRemote 打开，
// 并在微信开发者工具「详情 → 本地设置」勾选「不校验合法域名」。
const ENVS = {
  dev: {
    baseUrl: 'http://127.0.0.1/class-manager/index.php',
    useRemote: true
  },
  prod: {
    // 上线前改成备案域名
    baseUrl: 'https://your-domain.com/class-manager/index.php',
    useRemote: true
  }
};

const current = 'dev'; // 'dev' | 'prod'

module.exports = Object.assign({}, ENVS[current], {
  current,
  // 关掉后所有 service 回到本地存储，便于离线演示
  useRemote: ENVS[current].useRemote,
  timeout: 12000
});
