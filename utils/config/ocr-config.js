// utils/config/ocr-config.js
// =============================================================
//  OCR 配置
// =============================================================
//
//  【当前状态】已填入百度通用文字识别密钥（仅本地生效，不提交到仓库）
//  已验证：token 获取成功、通用文字识别接口返回正常
//
//  如需重新申请：
//   1. https://console.bce.baidu.com/ai-engine/ocr/overview/index
//   2. 文字识别 → 应用管理 → 创建应用 → 勾选「通用文字识别（标准版）」
//   3. 复制 API Key / Secret Key 填到下面
//   4. 小程序后台 → 开发管理 → 服务器域名 → request 合法域名
//      添加 https://aip.baidubce.com
//      （本地调试可在开发者工具勾「不校验合法域名」）
//
//  ⚠️ Secret Key 属于敏感信息：
//     - 本文件已被 git 标记为 skip-worktree，本地修改不会被提交
//     - 仓库里保留的是空白模板
//     - 正式上线请改成「后端代理调用」
// =============================================================

module.exports = {
  baidu: {
    apiKey: 'InWMFTOt7y00c8EvPiE0Pn6Z',
    secretKey: 'UPqVU9IzAN5n5rPZbg4ZTyja3MJIJ8gH'
  }
};
