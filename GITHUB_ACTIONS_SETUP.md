# GitHub Actions 定时任务设置（推荐免费方案）

Vercel Hobby 免费账户每天只能执行 1 次 Cron，我们改用 **GitHub Actions** 实现每小时提醒。

## 优势

- ✅ 完全免费
- ✅ 每小时准时执行（北京时间 8-22 点）
- ✅ 与 GitHub 仓库集成，配置简单
- ✅ 执行日志可查看

---

## 设置步骤

### 1. 获取 Vercel 部署地址

部署成功后，你的域名类似：
```
https://wx-time-remind-xxxx.vercel.app
```

### 2. 在 GitHub 设置 Secrets

1. 打开你的 GitHub 仓库：`https://github.com/aipoju5075/wx-time-remind`
2. 点击 **Settings** → **Secrets and variables** → **Actions**
3. 点击 **New repository secret**，添加以下两个：

| Name | Value | 说明 |
|------|-------|------|
| `VERCEL_URL` | `https://wx-time-remind-xxxx.vercel.app` | 你的 Vercel 域名 |
| `CRON_SECRET` | `任意随机字符串` | 安全密钥，与 Vercel 环境变量一致 |

> 提示：`CRON_SECRET` 可以随便设置，比如 `my-secret-123456`，只要两边一样就行。

### 3. 启用 GitHub Actions

1. 在 GitHub 仓库页面，点击顶部的 **Actions**
2. 会看到提示 "Workflows aren't being run on this forked repository"
3. 点击 **I understand my workflows, go ahead and enable them**

### 4. 完成！

GitHub Actions 会在以下时间自动执行（北京时间）：
- 08:00, 09:00, 10:00, 11:00, 12:00
- 13:00, 14:00, 15:00, 16:00, 17:00
- 18:00, 19:00, 20:00, 21:00, 22:00

---

## 查看执行记录

1. 进入 GitHub 仓库 → **Actions** 标签
2. 点击左侧的 **Health Reminder**
3. 可以看到每次执行的时间和结果
4. 点击任意一条记录可查看详细日志

---

## 手动测试

如果想立即测试，可以手动触发：

1. 进入 **Actions** → **Health Reminder**
2. 点击右侧的 **Run workflow**
3. 点击绿色 **Run workflow** 按钮
4. 等待执行完成，检查微信是否收到消息

---

## 故障排查

### 问题：Actions 没有运行

**检查**：
- Secrets 是否设置正确
- 仓库的 Actions 权限是否启用

### 问题：执行失败，提示 401

**检查**：
- `CRON_SECRET` 在 GitHub Secrets 和 Vercel 环境变量中是否一致

### 问题：执行成功但没收到微信消息

**检查**：
- Vercel 环境变量 `WECHAT_APPID`, `WECHAT_SECRET`, `WECHAT_OPENID` 是否正确
- 先给测试号发条消息激活接收权限
- 查看 Vercel 日志：Dashboard → Functions → 点击日志查看错误

---

## 备选方案：UptimeRobot（更简单的外部定时）

如果不想用 GitHub Actions，可以使用免费的 UptimeRobot：

1. 访问 https://uptimerobot.com/ 注册
2. 添加 New Monitor
3. 类型选择 **HTTP(s)**
4. URL 填写：`https://你的域名/api/cron`
5. 设置每 60 分钟检查一次
6. 保存即可

> 注意：UptimeRobot 会每 60 分钟请求一次，不是整点执行，时间会有偏差。

---

## 推荐方案对比

| 方案 | 精确度 | 稳定性 | 设置复杂度 | 推荐度 |
|------|--------|--------|-----------|--------|
| **GitHub Actions** | ⭐⭐⭐ 整点 | ⭐⭐⭐ 高 | ⭐⭐ 中等 | ⭐⭐⭐ **推荐** |
| UptimeRobot | ⭐⭐ 约60分钟 | ⭐⭐ 中 | ⭐ 简单 | ⭐⭐ 备选 |
| 腾讯云函数 | ⭐⭐⭐ 整点 | ⭐⭐⭐ 高 | ⭐⭐⭐ 复杂 | ⭐⭐⭐ 国内用户 |

---

有任何问题随时问我！
