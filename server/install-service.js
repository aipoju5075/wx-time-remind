/**
 * Windows 服务安装脚本（使用 node-windows）
 * 备用方案：如果 PM2 服务方式不起作用，使用此脚本
 */

const Service = require('node-windows').Service;
const path = require('path');

const svc = new Service({
  name: '微信健康提醒服务',
  description: '微信健康提醒 - 定时发送喝水用餐提醒',
  script: path.join(__dirname, 'app.js'),
  env: [{
    name: 'NODE_ENV',
    value: 'production'
  }],
  // 服务启动配置
  wait: 2,
  grow: 0.5,
  // 重启策略
  maxRestarts: 5,
  // 日志路径
  logpath: path.join(__dirname, 'logs', 'service.log')
});

// 监听安装事件
svc.on('install', function() {
  console.log('✅ 服务安装成功');
  console.log('🚀 正在启动服务...');
  svc.start();
});

svc.on('alreadyinstalled', function() {
  console.log('⚠️ 服务已安装');
  console.log('🔄 正在重启服务...');
  svc.restart();
});

svc.on('start', function() {
  console.log('✅ 服务已启动');
  console.log('📱 管理界面: http://localhost:3000');
});

svc.on('error', function(err) {
  console.error('❌ 服务错误:', err);
});

// 执行安装
console.log('📦 正在安装 Windows 服务...');
svc.install();
