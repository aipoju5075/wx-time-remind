/**
 * 提醒管理 API
 * 用于添加、删除、修改提醒
 */

const fs = require('fs');
const path = require('path');
const remindersConfig = require('../config/reminders.json');

// 配置文件路径
const CONFIG_PATH = path.join(__dirname, '..', 'config', 'reminders.json');

// 简单的管理员密钥验证
function verifyAuth(req) {
  const authHeader = req.headers.authorization;
  const adminKey = process.env.ADMIN_KEY;
  
  // 如果没有设置 ADMIN_KEY，则允许访问（仅用于开发环境）
  if (!adminKey) return true;
  
  return authHeader === `Bearer ${adminKey}`;
}

module.exports = async (req, res) => {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  // 验证权限
  if (!verifyAuth(req)) {
    return res.status(401).json({ error: '未授权，请检查 ADMIN_KEY' });
  }
  
  try {
    // GET: 获取所有提醒
    if (req.method === 'GET') {
      const { enabled } = req.query;
      let reminders = remindersConfig.reminders;
      
      if (enabled !== undefined) {
        const isEnabled = enabled === 'true';
        reminders = reminders.filter(r => r.enabled === isEnabled);
      }
      
      return res.json({
        count: reminders.length,
        reminders: reminders
      });
    }
    
    // POST: 添加新提醒
    if (req.method === 'POST') {
      const { name, time, content, type = 'daily' } = req.body || {};
      
      if (!name || !time || !content) {
        return res.status(400).json({
          error: '参数错误',
          message: 'name, time, content 为必填项'
        });
      }
      
      // 验证时间格式 HH:MM
      const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(time)) {
        return res.status(400).json({
          error: '时间格式错误',
          message: '请使用 HH:MM 格式，如 09:30'
        });
      }
      
      // 生成唯一 ID
      const id = `${type}_${time.replace(':', '')}_${Date.now()}`;
      
      const newReminder = {
        id,
        name,
        type,
        time,
        content,
        enabled: true
      };
      
      // 添加到配置
      remindersConfig.reminders.push(newReminder);
      
      // 保存到文件（注意：Vercel 等无服务器环境可能不支持文件写入）
      // 生产环境建议将配置存储在数据库中
      try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(remindersConfig, null, 2));
      } catch (e) {
        console.log('文件写入失败（无服务器环境正常），配置仅保存在内存中');
      }
      
      return res.json({
        success: true,
        message: '提醒添加成功',
        reminder: newReminder
      });
    }
    
    // PUT: 更新提醒
    if (req.method === 'PUT') {
      const { id } = req.query;
      const updates = req.body || {};
      
      if (!id) {
        return res.status(400).json({ error: '缺少 id 参数' });
      }
      
      const index = remindersConfig.reminders.findIndex(r => r.id === id);
      if (index === -1) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      // 更新字段
      const allowedFields = ['name', 'time', 'content', 'enabled'];
      allowedFields.forEach(field => {
        if (updates[field] !== undefined) {
          remindersConfig.reminders[index][field] = updates[field];
        }
      });
      
      try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(remindersConfig, null, 2));
      } catch (e) {
        console.log('文件写入失败');
      }
      
      return res.json({
        success: true,
        message: '提醒更新成功',
        reminder: remindersConfig.reminders[index]
      });
    }
    
    // DELETE: 删除提醒
    if (req.method === 'DELETE') {
      const { id } = req.query;
      
      if (!id) {
        return res.status(400).json({ error: '缺少 id 参数' });
      }
      
      const index = remindersConfig.reminders.findIndex(r => r.id === id);
      if (index === -1) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      const deleted = remindersConfig.reminders.splice(index, 1)[0];
      
      try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(remindersConfig, null, 2));
      } catch (e) {
        console.log('文件写入失败');
      }
      
      return res.json({
        success: true,
        message: '提醒删除成功',
        deleted: deleted
      });
    }
    
    return res.status(405).json({ error: '方法不允许' });
    
  } catch (error) {
    console.error('管理接口错误:', error);
    return res.status(500).json({
      error: '操作失败',
      message: error.message
    });
  }
};
