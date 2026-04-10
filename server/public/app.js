/**
 * 前端应用逻辑
 */

// 当前编辑的提醒ID
let currentEditId = null;

// ==================== 初始化 ====================

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadReminders();
  loadConfig();
  loadLogs();
  loadStatus();
  
  // 定时刷新状态
  setInterval(loadStatus, 30000);
});

// ==================== Tab 切换 ====================

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.dataset.tab;
      
      // 切换 Tab 样式
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // 切换内容
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.getElementById(`tab-${targetTab}`).classList.add('active');
    });
  });
}

// ==================== 提醒管理 ====================

async function loadReminders() {
  try {
    const response = await fetch('/api/reminders');
    const result = await response.json();
    
    if (!result.success) {
      showToast('加载失败: ' + result.message, 'error');
      return;
    }
    
    renderReminders(result.data);
  } catch (error) {
    showToast('加载失败: ' + error.message, 'error');
  }
}

function renderReminders(reminders) {
  const tbody = document.getElementById('remindersTable');
  
  if (reminders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;">暂无提醒</td></tr>';
    return;
  }
  
  tbody.innerHTML = reminders.map(r => `
    <tr>
      <td><span class="time-badge">${r.time}</span></td>
      <td>${escapeHtml(r.name)}</td>
      <td><div class="content-preview">${escapeHtml(r.content)}</div></td>
      <td>
        <label class="toggle">
          <input type="checkbox" ${r.enabled ? 'checked' : ''} onchange="toggleReminder(${r.id}, this.checked)">
          <span class="slider"></span>
        </label>
      </td>
      <td>
        <button class="btn btn-success btn-sm" onclick="sendReminderNow(${r.id})">发送</button>
        <button class="btn btn-primary btn-sm" onclick="editReminder(${r.id})">编辑</button>
        <button class="btn btn-danger btn-sm" onclick="deleteReminder(${r.id})">删除</button>
      </td>
    </tr>
  `).join('');
}

function showAddModal() {
  currentEditId = null;
  document.getElementById('modalTitle').textContent = '添加提醒';
  document.getElementById('editId').value = '';
  document.getElementById('reminderName').value = '';
  document.getElementById('reminderTime').value = '';
  document.getElementById('reminderType').value = 'daily';
  document.getElementById('reminderContent').value = '';
  document.getElementById('reminderModal').classList.add('active');
}

function closeModal() {
  document.getElementById('reminderModal').classList.remove('active');
}

async function saveReminder() {
  const name = document.getElementById('reminderName').value.trim();
  const time = document.getElementById('reminderTime').value;
  const type = document.getElementById('reminderType').value;
  const content = document.getElementById('reminderContent').value.trim();
  
  if (!name || !time || !content) {
    showToast('请填写完整信息', 'error');
    return;
  }
  
  try {
    const url = currentEditId ? `/api/reminders/${currentEditId}` : '/api/reminders';
    const method = currentEditId ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, time, type, content })
    });
    
    const result = await response.json();
    
    if (result.success) {
      showToast(currentEditId ? '修改成功' : '添加成功', 'success');
      closeModal();
      loadReminders();
    } else {
      showToast('保存失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('保存失败: ' + error.message, 'error');
  }
}

async function editReminder(id) {
  try {
    const response = await fetch(`/api/reminders/${id}`);
    const result = await response.json();
    
    if (!result.success) {
      showToast('加载失败: ' + result.message, 'error');
      return;
    }
    
    const r = result.data;
    currentEditId = id;
    document.getElementById('modalTitle').textContent = '编辑提醒';
    document.getElementById('editId').value = id;
    document.getElementById('reminderName').value = r.name;
    document.getElementById('reminderTime').value = r.time;
    document.getElementById('reminderType').value = r.type;
    document.getElementById('reminderContent').value = r.content;
    document.getElementById('reminderModal').classList.add('active');
  } catch (error) {
    showToast('加载失败: ' + error.message, 'error');
  }
}

async function deleteReminder(id) {
  if (!confirm('确定要删除这个提醒吗？')) {
    return;
  }
  
  try {
    const response = await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      showToast('删除成功', 'success');
      loadReminders();
    } else {
      showToast('删除失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('删除失败: ' + error.message, 'error');
  }
}

async function toggleReminder(id, enabled) {
  try {
    const response = await fetch(`/api/reminders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: enabled ? 1 : 0 })
    });
    
    const result = await response.json();
    
    if (result.success) {
      showToast(enabled ? '已启用' : '已禁用', 'success');
    } else {
      showToast('操作失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('操作失败: ' + error.message, 'error');
  }
}

async function sendReminderNow(id) {
  try {
    showToast('正在发送...', 'info');
    
    const response = await fetch(`/api/reminders/${id}/send`, { method: 'POST' });
    const result = await response.json();
    
    if (result.success) {
      const { success, failed } = result.data.summary;
      showToast(`发送成功: ${success}/${success + failed}`, 'success');
      loadLogs();
    } else {
      showToast('发送失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('发送失败: ' + error.message, 'error');
  }
}

// ==================== 配置管理 ====================

async function loadConfig() {
  try {
    const response = await fetch('/api/config');
    const result = await response.json();
    
    if (result.success) {
      const config = result.data;
      document.getElementById('configAppId').value = config.WECHAT_APPID || '';
      document.getElementById('configSecret').value = '';
      document.getElementById('configOpenId').value = config.WECHAT_OPENID || '';
    }
  } catch (error) {
    console.error('加载配置失败:', error);
  }
}

async function saveConfig() {
  const appid = document.getElementById('configAppId').value.trim();
  const secret = document.getElementById('configSecret').value.trim();
  const openid = document.getElementById('configOpenId').value.trim();
  
  const updates = { WECHAT_APPID: appid, WECHAT_OPENID: openid };
  if (secret) {
    updates.WECHAT_SECRET = secret;
  }
  
  try {
    const response = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    
    const result = await response.json();
    
    if (result.success) {
      showToast('配置保存成功', 'success');
    } else {
      showToast('保存失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('保存失败: ' + error.message, 'error');
  }
}

async function testWechatConfig() {
  try {
    showToast('正在测试...', 'info');
    
    const response = await fetch('/api/config/test', { method: 'POST' });
    const result = await response.json();
    
    if (result.success && result.data.valid) {
      showToast(`配置正确！已配置 ${result.data.openids || 0} 个接收者`, 'success');
    } else {
      showToast('配置错误: ' + result.data.message, 'error');
    }
  } catch (error) {
    showToast('测试失败: ' + error.message, 'error');
  }
}

async function sendTestMessage() {
  const content = document.getElementById('testMessage').value.trim();
  
  if (!content) {
    showToast('请输入消息内容', 'error');
    return;
  }
  
  try {
    showToast('正在发送...', 'info');
    
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    
    const result = await response.json();
    
    if (result.success) {
      const { success, failed } = result.data.summary;
      showToast(`发送完成: 成功 ${success}, 失败 ${failed}`, 'success');
      document.getElementById('testMessage').value = '';
      loadLogs();
    } else {
      showToast('发送失败: ' + result.message, 'error');
    }
  } catch (error) {
    showToast('发送失败: ' + error.message, 'error');
  }
}

// ==================== 日志 ====================

async function loadLogs() {
  try {
    const response = await fetch('/api/logs?limit=20');
    const result = await response.json();
    
    if (!result.success) {
      return;
    }
    
    const container = document.getElementById('logsContainer');
    
    if (result.data.length === 0) {
      container.innerHTML = '<p style="text-align:center;color:#999;">暂无记录</p>';
      return;
    }
    
    container.innerHTML = result.data.map(log => {
      const time = new Date(log.created_at).toLocaleString();
      const statusClass = log.status === 'success' ? 'log-success' : 
                         log.status === 'partial' ? 'log-partial' : 'log-failed';
      const statusText = log.status === 'success' ? '成功' : 
                        log.status === 'partial' ? '部分成功' : '失败';
      
      return `
        <div class="log-item ${statusClass}">
          <div>
            <strong>${escapeHtml(log.reminder_name)}</strong>
            <span style="margin-left:10px;">${statusText}</span>
            <div style="font-size:12px;margin-top:4px;">${escapeHtml(log.message)}</div>
          </div>
          <div style="font-size:12px;color:#666;">${time}</div>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('加载日志失败:', error);
  }
}

// ==================== 状态 ====================

async function loadStatus() {
  try {
    const response = await fetch('/api/health');
    const result = await response.json();
    
    const statusEl = document.getElementById('systemStatus');
    
    if (result.scheduler && result.scheduler.isRunning) {
      statusEl.textContent = `运行中 (${result.scheduler.jobCount}个任务)`;
      statusEl.style.background = 'rgba(255,255,255,0.2)';
    } else {
      statusEl.textContent = '已停止';
      statusEl.style.background = 'rgba(239,68,68,0.5)';
    }
  } catch (error) {
    document.getElementById('systemStatus').textContent = '连接失败';
  }
}

// ==================== 工具函数 ====================

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
