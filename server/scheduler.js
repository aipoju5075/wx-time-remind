/**
 * 定时任务调度器
 */
const schedule = require('node-schedule');
const database = require('./database');
const wechat = require('./wechat');

class Scheduler {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  /**
   * 启动定时任务
   */
  async start() {
    if (this.isRunning) {
      console.log('定时任务已在运行');
      return;
    }

    console.log('🚀 正在启动定时任务调度器...');
    
    // 确保数据库已准备好
    await database.ready();
    
    // 获取所有启用的提醒
    const reminders = await database.getAllReminders(true);
    
    // 为每个提醒创建定时任务
    for (const reminder of reminders) {
      this.scheduleReminder(reminder);
    }
    
    this.isRunning = true;
    console.log(`✅ 已加载 ${reminders.length} 个定时任务`);
    this.printSchedule();
  }

  /**
   * 为单个提醒创建定时任务
   */
  scheduleReminder(reminder) {
    const { id, time, name } = reminder;
    
    // 解析时间 HH:MM
    const [hour, minute] = time.split(':').map(Number);
    
    // 创建 cron 表达式（每天指定时间）
    const cronExpr = `${minute} ${hour} * * *`;
    
    // 创建任务
    const job = schedule.scheduleJob(cronExpr, async () => {
      console.log(`\n⏰ [${new Date().toLocaleString()}] 执行提醒: ${name}`);
      
      try {
        const result = await wechat.sendReminder(reminder);
        console.log(`✅ 发送完成: ${result.summary.success}/${result.summary.total}`);
      } catch (error) {
        console.error(`❌ 发送失败: ${error.message}`);
      }
    });
    
    // 保存任务引用
    this.jobs.set(id, job);
    
    // 计算下次执行时间
    const nextRun = job.nextInvocation();
    console.log(`📅 [${time}] ${name} - 下次执行: ${nextRun.toLocaleString()}`);
    
    return job;
  }

  /**
   * 取消指定提醒的定时任务
   */
  cancelReminder(id) {
    const job = this.jobs.get(id);
    if (job) {
      job.cancel();
      this.jobs.delete(id);
      console.log(`⏹️ 已取消任务: ${id}`);
      return true;
    }
    return false;
  }

  /**
   * 重新加载所有任务（用于配置更新后）
   */
  async reload() {
    console.log('\n🔄 正在重新加载定时任务...');
    
    // 取消所有现有任务
    this.jobs.forEach(job => job.cancel());
    this.jobs.clear();
    this.isRunning = false;
    
    // 重新加载
    await this.start();
  }

  /**
   * 添加新提醒的定时任务
   */
  async addReminder(reminder) {
    if (reminder.enabled) {
      this.scheduleReminder(reminder);
    }
  }

  /**
   * 更新提醒的定时任务
   */
  async updateReminder(reminder) {
    // 先取消旧任务
    this.cancelReminder(reminder.id);
    
    // 如果启用，重新创建
    if (reminder.enabled) {
      this.scheduleReminder(reminder);
    }
  }

  /**
   * 删除提醒的定时任务
   */
  removeReminder(id) {
    return this.cancelReminder(id);
  }

  /**
   * 停止所有任务
   */
  stop() {
    console.log('\n🛑 正在停止所有定时任务...');
    this.jobs.forEach(job => job.cancel());
    this.jobs.clear();
    this.isRunning = false;
    console.log('✅ 所有定时任务已停止');
  }

  /**
   * 打印任务列表
   */
  printSchedule() {
    console.log('\n📋 当前定时任务列表:');
    console.log('='.repeat(60));
    
    const jobs = Array.from(this.jobs.entries());
    if (jobs.length === 0) {
      console.log('  暂无任务');
    } else {
      jobs.forEach(([id, job]) => {
        const name = job.name || `任务-${id}`;
        const nextRun = job.nextInvocation();
        console.log(`  [${id}] ${name}`);
        console.log(`       下次执行: ${nextRun ? nextRun.toLocaleString() : '无'}`);
      });
    }
    
    console.log('='.repeat(60));
  }

  /**
   * 获取状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      jobCount: this.jobs.size,
      jobs: Array.from(this.jobs.entries()).map(([id, job]) => ({
        id,
        name: job.name,
        nextRun: job.nextInvocation()
      }))
    };
  }
}

module.exports = new Scheduler();
