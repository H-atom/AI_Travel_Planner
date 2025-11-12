<template>
  <div class="email-confirmation-help">
    <el-alert
      title="邮箱确认说明"
      type="info"
      :closable="false"
      show-icon
    >
      <template #default>
        <div class="help-content">
          <p><strong>注册成功！</strong>为了保护您的账户安全，我们需要验证您的邮箱地址。</p>
          
          <div class="steps">
            <h4>请按以下步骤完成验证：</h4>
            <ol>
              <li>检查您的邮箱收件箱（包括垃圾邮件文件夹）</li>
              <li>查找来自 Supabase 的确认邮件</li>
              <li>点击邮件中的"确认邮箱"链接</li>
              <li>确认后返回此页面重新登录</li>
            </ol>
          </div>

          <div class="tips">
            <h4>常见问题：</h4>
            <ul>
              <li><strong>没收到邮件？</strong> 请检查垃圾邮件文件夹，或等待几分钟后重试</li>
              <li><strong>邮件链接失效？</strong> 请重新注册或联系管理员</li>
              <li><strong>确认后仍无法登录？</strong> 请刷新页面后重试</li>
            </ul>
          </div>

          <div class="actions">
            <el-button type="primary" @click="$emit('resend')" :loading="resending">
              重新发送确认邮件
            </el-button>
            <el-button @click="$emit('close')">
              我已确认，去登录
            </el-button>
          </div>
        </div>
      </template>
    </el-alert>
  </div>
</template>

<script setup>
defineProps({
  email: {
    type: String,
    default: ''
  },
  resending: {
    type: Boolean,
    default: false
  }
})

defineEmits(['resend', 'close'])
</script>

<style scoped>
.email-confirmation-help {
  margin: 20px 0;
}

.help-content {
  line-height: 1.6;
}

.steps, .tips {
  margin: 15px 0;
}

.steps h4, .tips h4 {
  color: #409EFF;
  margin-bottom: 10px;
}

.steps ol, .tips ul {
  margin: 10px 0;
  padding-left: 20px;
}

.steps li, .tips li {
  margin: 8px 0;
}

.actions {
  margin-top: 20px;
  display: flex;
  gap: 10px;
}

.actions .el-button {
  flex: 1;
}
</style>