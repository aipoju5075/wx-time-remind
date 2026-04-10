/**
 * 首页和状态检查
 */

const remindersConfig = require('../config/reminders.json');

module.exports = async (req, res) => {
  const path = req.url.split('?')[0];
  
  // API 健康检查
  if (path === '/api/health') {
    return res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  }
  
  // 获取提醒列表
  if (path === '/api/reminders') {
    return res.json({
      reminders: remindersConfig.reminders.filter(r => r.enabled).map(r => ({
        id: r.id,
        name: r.name,
        time: r.time,
        content: r.content
      }))
    });
  }
  
  // 首页 HTML
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>微信健康提醒服务</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      padding: 40px;
      max-width: 600px;
      width: 100%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 {
      color: #333;
      margin-bottom: 10px;
      font-size: 28px;
    }
    .status {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 30px;
    }
    .status.active {
      background: #d4edda;
      color: #155724;
    }
    .status.inactive {
      background: #f8d7da;
      color: #721c24;
    }
    .section {
      margin-bottom: 30px;
    }
    .section h2 {
      color: #555;
      font-size: 18px;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #eee;
    }
    .info-item {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .info-item:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #666;
      font-size: 14px;
    }
    .info-value {
      color: #333;
      font-weight: 500;
      font-size: 14px;
    }
    .reminder-list {
      list-style: none;
    }
    .reminder-item {
      display: flex;
      align-items: center;
      padding: 12px;
      margin-bottom: 8px;
      background: #f8f9fa;
      border-radius: 10px;
      transition: transform 0.2s;
    }
    .reminder-item:hover {
      transform: translateX(5px);
    }
    .reminder-time {
      background: #667eea;
      color: white;
      padding: 4px 12px;
      border-radius: 15px;
      font-size: 13px;
      font-weight: 600;
      margin-right: 12px;
      min-width: 50px;
      text-align: center;
    }
    .reminder-name {
      color: #333;
      font-size: 14px;
    }
    .footer {
      text-align: center;
      color: #999;
      font-size: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
    .btn {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 30px;
      border-radius: 25px;
      text-decoration: none;
      font-weight: 600;
      margin-top: 20px;
      transition: background 0.3s;
    }
    .btn:hover {
      background: #5a67d8;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🥤 微信健康提醒服务</h1>
    <span class="status ${process.env.WECHAT_APPID ? 'active' : 'inactive'}">
      ${process.env.WECHAT_APPID ? '运行中' : '待配置'}
    </span>
    
    <div class="section">
      <h2>📋 今日提醒列表</h2>
      <ul class="reminder-list">
        ${remindersConfig.reminders.filter(r => r.enabled).map(r => `
          <li class="reminder-item">
            <span class="reminder-time">${r.time}</span>
            <span class="reminder-name">${r.name}</span>
          </li>
        `).join('')}
      </ul>
    </div>
    
    <div class="section">
      <h2>🔗 快速操作</h2>
      <div class="info-item">
        <span class="info-label">发送测试消息</span>
        <a href="/api/send" class="info-value" style="color: #667eea;">点击测试 →</a>
      </div>
      <div class="info-item">
        <span class="info-label">查看提醒配置</span>
        <a href="/api/reminders" class="info-value" style="color: #667eea;">查看 JSON →</a>
      </div>
      <div class="info-item">
        <span class="info-label">健康检查</span>
        <a href="/api/health" class="info-value" style="color: #667eea;">检查状态 →</a>
      </div>
    </div>
    
    <div class="footer">
      <p>配置环境变量后即可开始接收提醒</p>
      <p>WECHAT_APPID · WECHAT_SECRET · WECHAT_OPENID</p>
    </div>
  </div>
</body>
</html>`);
};
