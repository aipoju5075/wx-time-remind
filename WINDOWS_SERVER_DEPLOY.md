# Windows 服务器部署指南

在腾讯云 Windows 服务器上部署微信健康提醒服务。

---

## 📋 环境要求

- Windows Server 2012+ / Windows 10+
- 具备公网 IP（用于微信回调）
- 已安装远程桌面连接

---

## 第一步：安装 Node.js

1. **下载 Node.js LTS 版本**
   - 访问 https://nodejs.org/
   - 下载 Windows 安装包 (.msi)

2. **安装**
   - 双击下载的 `.msi` 文件
   - 一路点击 "Next" 默认安装
   - 确保勾选 "Add to PATH"

3. **验证安装**
   ```cmd
   node -v
   npm -v
   ```

---

## 第二步：部署项目

1. **上传项目到服务器**

   方式 A：使用 Git（推荐）
   ```cmd
   # 安装 Git
   # 访问 https://git-scm.com/download/win 下载安装
   
   # 克隆项目
   git clone https://github.com/aipoju5075/wx-time-remind.git
   cd wx-time-remind/server
   ```

   方式 B：直接上传
   - 使用远程桌面复制粘贴
   - 或使用 FTP 工具上传

2. **安装依赖**
   ```cmd
   cd server
   npm install
   ```

3. **测试运行**
   ```cmd
   npm start
   ```
   
   看到以下输出表示成功：
   ```
   ============================================================
   🚀 微信健康提醒服务已启动
   ============================================================
   📱 管理界面: http://localhost:3000
   🔧 API 地址: http://localhost:3000/api
   ============================================================
   ```

4. **浏览器测试**
   - 在服务器上打开浏览器访问 `http://localhost:3000`
   - 应该能看到管理界面

---

## 第三步：配置 Windows 服务（开机自启）

使用 **PM2** 管理 Node.js 进程，并创建 Windows 服务。

### 3.1 安装 PM2

```cmd
npm install -g pm2
```

### 3.2 启动服务

```cmd
cd server
pm2 start ecosystem.config.js
```

### 3.3 保存 PM2 配置

```cmd
pm2 save
```

### 3.4 创建 Windows 服务（开机自启）

```cmd
# 安装 pm2-windows-service
npm install -g pm2-windows-service

# 安装服务
pm2-service-install

# 根据提示操作：
# - 服务名：wx-time-remind
# - 账户：可以使用 Local System
```

**或手动创建服务（备用方案）**：

创建 `install-service.bat` 文件：
```bat
@echo off
sc create wx-time-remind binPath= "C:\Users\Administrator\AppData\Roaming\npm\pm2.cmd resurrect" start= auto
sc description wx-time-remind "微信健康提醒服务"
sc start wx-time-remind
echo 服务安装完成
pause
```

运行后，服务会随 Windows 自动启动。

### 3.5 管理命令

```cmd
# 查看状态
pm2 status

# 查看日志
pm2 logs wx-time-remind

# 重启
pm2 restart wx-time-remind

# 停止
pm2 stop wx-time-remind

# 删除
pm2 delete wx-time-remind
```

---

## 第四步：配置防火墙

### 4.1 打开 Windows 防火墙端口

以管理员身份运行 CMD：

```cmd
# 开放 3000 端口
netsh advfirewall firewall add rule name="WxTimeRemind" dir=in action=allow protocol=tcp localport=3000

# 如需使用 80 端口
netsh advfirewall firewall add rule name="WxTimeRemind-80" dir=in action=allow protocol=tcp localport=80
```

### 4.2 腾讯云安全组配置

1. 登录腾讯云控制台
2. 进入服务器详情 → 安全组
3. 添加规则：
   - 协议端口：TCP:3000
   - 来源：0.0.0.0/0（或指定你的 IP）

---

## 第五步：配置微信

1. **获取服务器公网 IP**
   - 在腾讯云控制台查看
   - 或使用 `ipconfig` 命令

2. **访问管理界面**
   ```
   http://你的服务器IP:3000
   ```

3. **配置微信公众号**
   - 切换到 "⚙️ 微信配置" 标签
   - 填入：
     - AppID
     - AppSecret
     - OpenID
   - 点击「保存配置」
   - 点击「测试配置」验证

4. **配置微信回调 URL**
   - 在微信公众号测试号后台
   - URL: `http://你的服务器IP:3000/api/wechat`
   - Token: `wechat_remind`

---

## 第六步：可选优化

### 6.1 使用 Nginx 反向代理（推荐）

如果你希望使用域名和 80 端口：

1. **下载安装 Nginx**
   - 访问 http://nginx.org/en/download.html
   - 下载 Windows 版本，解压到 `C:\nginx`

2. **修改配置** `C:\nginx\conf\nginx.conf`

   在 `http` 块内添加：
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;  # 或使用你的服务器IP

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. **启动 Nginx**
   ```cmd
   cd C:\nginx
   start nginx
   ```

4. **访问**
   ```
   http://你的服务器IP/
   ```

### 6.2 使用 80 端口（不使用 Nginx）

如需直接让 Node.js 使用 80 端口：

```cmd
# 以管理员身份运行
npm install -g http-proxy-cli

# 或使用 iisnode（更复杂，不推荐）
```

更简单的方案：在 `ecosystem.config.js` 中修改 PORT：
```javascript
env: {
  NODE_ENV: 'production',
  PORT: 80
}
```

**注意**：使用 80 端口需要管理员权限运行。

---

## 第七步：备份与维护

### 7.1 数据库备份

数据库文件位于：
```
server/data/reminders.db
```

定期复制此文件即可备份。

### 7.2 日志查看

```cmd
# PM2 日志
pm2 logs wx-time-remind

# 或查看日志文件
server/logs/combined.log
server/logs/err.log
```

### 7.3 更新代码

```cmd
cd wx-time-remind
git pull
npm install
pm2 restart wx-time-remind
```

---

## 🐛 常见问题

### Q: 端口被占用

```cmd
# 查看占用 3000 端口的进程
netstat -ano | findstr :3000

# 结束进程
taskkill /PID 进程ID /F
```

### Q: 无法通过公网访问

1. 检查 Windows 防火墙
2. 检查腾讯云安全组
3. 检查服务是否运行：`pm2 status`

### Q: 微信收不到消息

1. 先给测试号发条消息激活权限
2. 检查配置是否正确
3. 查看日志：`pm2 logs`

### Q: PM2 无法开机自启

尝试使用 `node-windows` 包：

```cmd
npm install -g node-windows
cd server
npm link node-windows
node install-service.js
```

创建 `install-service.js`：
```javascript
var Service = require('node-windows').Service;

var svc = new Service({
  name: 'WxTimeRemind',
  description: '微信健康提醒服务',
  script: 'C:\\path\\to\\wx-time-remind\\server\\app.js'
});

svc.on('install', function(){
  svc.start();
});

svc.install();
```

---

## 📞 技术支持

如有问题，请检查：
1. 日志文件 `logs/err.log`
2. PM2 状态 `pm2 status`
3. 端口是否开放

祝使用愉快！🎉
