/**
 * Windows 服务卸载脚本
 */

const Service = require('node-windows').Service;
const path = require('path');

const svc = new Service({
  name: '微信健康提醒服务',
  script: path.join(__dirname, 'app.js')
});

svc.on('uninstall', function() {
  console.log('✅ 服务已卸载');
});

svc.on('doesnotexist', function() {
  console.log('⚠️ 服务不存在');
});

console.log('🗑️ 正在卸载服务...');
svc.uninstall();
