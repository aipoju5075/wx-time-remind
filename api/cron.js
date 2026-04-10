/**
 * 定时任务处理接口
 * 被 Vercel Cron 或外部定时器调用
 */

const { sendMessageToMultiple } = require('../lib/wechat');
const remindersConfig = require('../config/reminders.json');

module.exports = async (req, res) => {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
  res.setHeader('Content-Type', 'application/json');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  try {
    // 安全验证（可选，防止被恶意调用）
    const authHeader = req.headers.authorization;
    const expectedToken = process.env.CRON_SECRET || 'your-cron-secret';
    
    // 如果设置了 CRON_SECRET，则验证
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${expectedToken}`) {
      // 生产环境建议开启验证，测试时可注释掉
      // return res.status(401).json({ error: '未授权' });
    }
    
    // 获取接收者 openid 列表
    const openidEnv = process.env.WECHAT_OPENID || '';
    if (!openidEnv) {
      return res.status(500).json({ 
        error: '未配置 WECHAT_OPENID 环境变量'
      });
    }
    
    const openids = openidEnv.split(',').map(id => id.trim()).filter(Boolean);
    
    // 获取当前北京时间
    const now = new Date();
    const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    const currentTime = beijingTime.toISOString().slice(11, 16); // HH:MM
    const currentHour = beijingTime.getUTCHours();
    
    console.log(`[${timeStr}] 执行定时任务，当前时间: ${currentTime}`);
    
    // 查找当前时间的提醒
    const reminder = remindersConfig.reminders.find(r => 
      r.time === currentTime && r.enabled
    );
    
    // 如果没有匹配的提醒，直接返回
    if (!reminder) {
      return res.json({
        success: true,
        action: 'no_reminder',
        currentTime: currentTime,
        message: '当前时间没有需要发送的提醒'
      });
    }
    
    // 发送提醒
    const timeStr = beijingTime.toISOString().slice(0, 19).replace('T', ' ');
    const fullContent = `⏰ ${timeStr}\n\n${reminder.content}`;
    
    console.log(`发送提醒: ${reminder.name}`);
    const results = await sendMessageToMultiple(openids, fullContent);
    
    const successCount = results.filter(r => r.success).length;
    
    return res.json({
      success: true,
      action: 'sent',
      currentTime: currentTime,
      reminder: {
        id: reminder.id,
        name: reminder.name
      },
      summary: {
        total: openids.length,
        success: successCount,
        failed: openids.length - successCount
      }
    });
    
  } catch (error) {
    console.error('定时任务错误:', error);
    return res.status(500).json({
      error: '定时任务执行失败',
      message: error.message
    });
  }
};
