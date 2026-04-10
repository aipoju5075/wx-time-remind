/**
 * 发送消息 API
 * 支持发送指定内容或根据时间自动匹配提醒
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
    // 获取接收者 openid 列表
    const openidEnv = process.env.WECHAT_OPENID || '';
    if (!openidEnv) {
      return res.status(500).json({ 
        error: '未配置 WECHAT_OPENID 环境变量',
        tip: '请在部署平台设置 WECHAT_OPENID 为你的微信 openid'
      });
    }
    
    const openids = openidEnv.split(',').map(id => id.trim()).filter(Boolean);
    
    // 确定要发送的内容
    let content = '';
    let reminderName = '';
    
    // POST 请求：发送指定内容
    if (req.method === 'POST' && req.body && req.body.content) {
      content = req.body.content;
      reminderName = '自定义消息';
    }
    // GET 请求：根据查询参数或当前时间匹配
    else {
      const { time, id } = req.query;
      
      if (id) {
        // 根据 ID 查找提醒
        const reminder = remindersConfig.reminders.find(r => r.id === id);
        if (reminder && reminder.enabled) {
          content = reminder.content;
          reminderName = reminder.name;
        }
      } else {
        // 根据时间查找提醒
        const now = new Date();
        // 使用北京时间 (UTC+8)
        const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
        const currentTime = time || beijingTime.toISOString().slice(11, 16); // HH:MM
        
        const reminder = remindersConfig.reminders.find(r => 
          r.time === currentTime && r.enabled
        );
        
        if (reminder) {
          content = reminder.content;
          reminderName = reminder.name;
        }
      }
    }
    
    // 如果没有匹配到提醒
    if (!content) {
      const now = new Date();
      const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
      const currentTime = beijingTime.toISOString().slice(11, 16);
      
      return res.json({
        success: false,
        message: '当前时间没有配置的提醒',
        currentTime: currentTime,
        availableReminders: remindersConfig.reminders
          .filter(r => r.enabled)
          .map(r => ({ id: r.id, time: r.time, name: r.name }))
      });
    }
    
    // 添加时间戳
    const now = new Date();
    const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    const timeStr = beijingTime.toISOString().slice(0, 19).replace('T', ' ');
    const fullContent = `⏰ ${timeStr}\n\n${content}`;
    
    // 发送消息
    console.log(`发送提醒 "${reminderName}" 给 ${openids.length} 个用户`);
    const results = await sendMessageToMultiple(openids, fullContent);
    
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;
    
    return res.json({
      success: true,
      reminder: reminderName,
      summary: {
        total: openids.length,
        success: successCount,
        failed: failCount
      },
      results: results
    });
    
  } catch (error) {
    console.error('发送消息错误:', error);
    return res.status(500).json({
      error: '发送消息失败',
      message: error.message
    });
  }
};
