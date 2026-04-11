/**
 * SQLite 数据库操作模块
 */
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'reminders.db');

class Database {
  constructor() {
    this.db = null;
    this.readyPromise = null;
  }

  /**
   * 初始化数据库
   */
  async init() {
    // 确保数据目录存在
    const fs = require('fs');
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(DB_PATH, async (err) => {
        if (err) {
          console.error('❌ 数据库连接失败:', err.message);
          reject(err);
          return;
        }
        
        console.log('✅ 数据库连接成功');
        
        try {
          await this.createTables();
          await this.seedData();
          console.log('✅ 数据库初始化完成');
          resolve();
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  /**
   * 等待数据库就绪
   */
  ready() {
    if (!this.readyPromise) {
      this.readyPromise = this.init();
    }
    return this.readyPromise;
  }

  /**
   * 创建表结构
   */
  createTables() {
    return new Promise((resolve, reject) => {
      // 提醒表
      this.db.run(`
        CREATE TABLE IF NOT EXISTS reminders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT DEFAULT 'daily',
          time TEXT NOT NULL,
          content TEXT NOT NULL,
          enabled INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('❌ 创建 reminders 表失败:', err);
          reject(err);
          return;
        }
        
        // 配置表
        this.db.run(`
          CREATE TABLE IF NOT EXISTS config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `, (err) => {
          if (err) {
            console.error('❌ 创建 config 表失败:', err);
            reject(err);
            return;
          }
          
          // 发送日志表
          this.db.run(`
            CREATE TABLE IF NOT EXISTS send_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              reminder_id INTEGER,
              reminder_name TEXT,
              content TEXT,
              status TEXT,
              message TEXT,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (reminder_id) REFERENCES reminders(id)
            )
          `, (err) => {
            if (err) {
              console.error('❌ 创建 send_logs 表失败:', err);
              reject(err);
            } else {
              resolve();
            }
          });
        });
      });
    });
  }

  /**
   * 插入默认数据
   */
  seedData() {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT COUNT(*) as count FROM reminders', (err, row) => {
        if (err) {
          console.error('❌ 查询 reminders 失败:', err);
          reject(err);
          return;
        }
        
        if (row.count === 0) {
          const defaultReminders = [
            { name: '喝水提醒-8点', type: 'daily', time: '08:00', content: '🥤 早安！起床后第一杯水，唤醒身体代谢~' },
            { name: '喝水提醒-9点', type: 'daily', time: '09:00', content: '🥤 工作/学习1小时了，起来喝杯水活动一下吧！' },
            { name: '喝水提醒-10点', type: 'daily', time: '10:00', content: '🥤 补充水分时间到！记得小口慢饮~' },
            { name: '午餐提醒', type: 'daily', time: '11:00', content: '🍱 午餐时间到了！\n\n📋 午餐要点：\n• 蛋白质：鱼/肉/蛋/豆制品\n• 蔬菜：占餐盘1/2\n• 主食：米饭/面食适量\n• 细嚼慢咽，七分饱即可\n• 饭后散步15分钟' },
            { name: '喝水提醒-12点', type: 'daily', time: '12:00', content: '🥤 餐前半小时，喝一杯水帮助消化~' },
            { name: '喝水提醒-13点', type: 'daily', time: '13:00', content: '🥤 午休后补充水分，清醒大脑！' },
            { name: '喝水提醒-14点', type: 'daily', time: '14:00', content: '🥤 下午容易犯困？喝杯水提提神！' },
            { name: '喝水提醒-15点', type: 'daily', time: '15:00', content: '🥤 下午茶时间，先喝水再吃零食哦~' },
            { name: '喝水提醒-16点', type: 'daily', time: '16:00', content: '🥤 工作再忙也要喝水，保持身体水分平衡！' },
            { name: '喝水提醒-17点', type: 'daily', time: '17:00', content: '🥤 下班前喝杯水，准备结束一天的工作~' },
            { name: '晚餐提醒', type: 'daily', time: '18:00', content: '🍽️ 晚餐时间到！\n\n📋 晚餐要点：\n• 清淡为主，少油少盐\n• 蔬菜为主，适量蛋白\n• 主食减半，粗粮更好\n• 19:00前吃完最佳\n• 饭后不要立即躺下' },
            { name: '喝水提醒-19点', type: 'daily', time: '19:00', content: '🥤 晚餐后1小时，适量饮水帮助消化~' },
            { name: '喝水提醒-20点', type: 'daily', time: '20:00', content: '🥤 晚间补水，但别喝太多以免影响睡眠~' },
            { name: '喝水提醒-21点', type: 'daily', time: '21:00', content: '🥤 今天最后一杯水，小口慢饮，准备休息~' },
            { name: '喝水提醒-22点', type: 'daily', time: '22:00', content: '🌙 该准备睡觉了，今天喝够水了吗？晚安！' }
          ];

          const stmt = this.db.prepare(`
            INSERT INTO reminders (name, type, time, content, enabled) 
            VALUES (?, ?, ?, ?, 1)
          `);
          
          let count = 0;
          defaultReminders.forEach(r => {
            stmt.run(r.name, r.type, r.time, r.content, (err) => {
              if (err) {
                console.error('❌ 插入数据失败:', err);
              } else {
                count++;
              }
            });
          });
          
          stmt.finalize((err) => {
            if (err) {
              reject(err);
            } else {
              console.log(`✅ 已插入 ${defaultReminders.length} 条默认提醒`);
              resolve();
            }
          });
        } else {
          resolve();
        }
      });
    });
  }

  // ==================== 提醒 CRUD ====================
  
  async getAllReminders(enabledOnly = false) {
    await this.ready();
    return new Promise((resolve, reject) => {
      let sql = 'SELECT * FROM reminders';
      if (enabledOnly) {
        sql += ' WHERE enabled = 1';
      }
      sql += ' ORDER BY time';
      
      this.db.all(sql, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async getReminderById(id) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM reminders WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  async getReminderByTime(time) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM reminders WHERE time = ? AND enabled = 1', [time], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  async addReminder(reminder) {
    await this.ready();
    return new Promise((resolve, reject) => {
      const { name, type = 'daily', time, content } = reminder;
      this.db.run(
        'INSERT INTO reminders (name, type, time, content, enabled) VALUES (?, ?, ?, ?, 1)',
        [name, type, time, content],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...reminder, enabled: 1 });
        }
      );
    });
  }

  async updateReminder(id, updates) {
    await this.ready();
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];
      
      Object.keys(updates).forEach(key => {
        if (['name', 'type', 'time', 'content', 'enabled'].includes(key)) {
          fields.push(`${key} = ?`);
          values.push(updates[key]);
        }
      });
      
      if (fields.length === 0) {
        reject(new Error('没有要更新的字段'));
        return;
      }
      
      values.push(id);
      
      this.db.run(
        `UPDATE reminders SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        values,
        function(err) {
          if (err) reject(err);
          else resolve({ id, changes: this.changes });
        }
      );
    });
  }

  async deleteReminder(id) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM reminders WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ id, changes: this.changes });
      });
    });
  }

  // ==================== 配置管理 ====================

  async getConfig(key) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.get('SELECT value FROM config WHERE key = ?', [key], (err, row) => {
        if (err) reject(err);
        else resolve(row ? row.value : null);
      });
    });
  }

  async setConfig(key, value) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO config (key, value) VALUES (?, ?) 
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
        [key, value],
        function(err) {
          if (err) reject(err);
          else resolve({ key, value });
        }
      );
    });
  }

  async getAllConfig() {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM config', (err, rows) => {
        if (err) reject(err);
        else {
          const config = {};
          rows.forEach(row => {
            config[row.key] = row.value;
          });
          resolve(config);
        }
      });
    });
  }

  // ==================== 日志 ====================

  async addLog(log) {
    await this.ready();
    return new Promise((resolve, reject) => {
      const { reminder_id, reminder_name, content, status, message } = log;
      this.db.run(
        'INSERT INTO send_logs (reminder_id, reminder_name, content, status, message) VALUES (?, ?, ?, ?, ?)',
        [reminder_id, reminder_name, content, status, message],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  }

  async getLogs(limit = 50) {
    await this.ready();
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM send_logs ORDER BY created_at DESC LIMIT ?',
        [limit],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          console.error('关闭数据库失败:', err.message);
        } else {
          console.log('数据库连接已关闭');
        }
      });
    }
  }
}

module.exports = new Database();
