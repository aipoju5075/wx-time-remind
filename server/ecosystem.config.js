/**
 * PM2 进程管理配置
 * 用于 Windows 服务器部署
 */
module.exports = {
  apps: [{
    name: 'wx-time-remind',
    script: './app.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    // 日志配置
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    // 重启策略
    min_uptime: '10s',
    max_restarts: 5,
    // 监听端口
    listen_timeout: 3000,
    kill_timeout: 5000
  }]
};
