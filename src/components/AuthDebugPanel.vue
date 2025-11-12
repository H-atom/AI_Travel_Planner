<template>
  <div class="auth-debug">
    <el-divider>认证诊断</el-divider>
    <el-space wrap>
      <el-tag :type="supabaseConfigured ? 'success' : 'warning'">Supabase配置：{{ supabaseConfigured ? '已配置' : '未配置' }}</el-tag>
      <el-tag :type="backendOK ? 'success' : 'info'">后端健康：{{ backendOK ? '正常' : '未知' }}</el-tag>
      <el-tag :type="sessionOK ? 'success' : 'warning'">当前会话：{{ sessionOK ? '存在' : '不存在' }}</el-tag>
    </el-space>

    <el-descriptions title="环境信息" :column="1" size="small" border class="env-info">
      <el-descriptions-item label="VITE_SUPABASE_URL">{{ envUrl || '未配置' }}</el-descriptions-item>
      <el-descriptions-item label="管理员注册API">/api/auth/register</el-descriptions-item>
      <el-descriptions-item label="后端健康检查">/api/health</el-descriptions-item>
    </el-descriptions>

    <el-space>
      <el-button size="small" @click="checkSupabase">检查Supabase</el-button>
      <el-button size="small" @click="checkBackend">检查后端健康</el-button>
      <el-button size="small" @click="checkSession">检查当前会话</el-button>
      <el-button size="small" type="warning" @click="clearSession">清理会话并登出</el-button>
    </el-space>

    <el-alert v-if="message" :title="message.title" :type="message.type" show-icon class="mt-10"/>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const supabaseConfigured = ref(false)
const backendOK = ref(false)
const sessionOK = ref(false)
const envUrl = import.meta.env.VITE_SUPABASE_URL || ''
const message = ref(null)

onMounted(() => {
  supabaseConfigured.value = isSupabaseConfigured()
})

const checkSupabase = async () => {
  try {
    supabaseConfigured.value = isSupabaseConfigured()
    const client = getSupabaseClient()
    if (!client) {
      message.value = { title: 'Supabase未初始化或环境变量缺失', type: 'warning' }
      return
    }
    // 简单调用：获取当前会话
    const { data, error } = await client.auth.getSession()
    sessionOK.value = !!(data && data.session)
    message.value = { title: error ? `Supabase错误：${error.message}` : 'Supabase客户端正常', type: error ? 'error' : 'success' }
  } catch (e) {
    message.value = { title: '检查Supabase失败', type: 'error' }
  }
}

const checkBackend = async () => {
  try {
    const res = await fetch('/api/health')
    backendOK.value = res.ok
    const json = await res.json().catch(() => null)
    message.value = { title: backendOK.value ? `后端正常：${json?.status || res.status}` : `后端异常：${res.status}`, type: backendOK.value ? 'success' : 'error' }
  } catch (e) {
    backendOK.value = false
    message.value = { title: '无法连接后端（可能服务未启动）', type: 'error' }
  }
}

const checkSession = async () => {
  try {
    const client = getSupabaseClient()
    if (!client) {
      sessionOK.value = false
      message.value = { title: 'Supabase未初始化，无法检查会话', type: 'warning' }
      return
    }
    const { data } = await client.auth.getSession()
    sessionOK.value = !!(data && data.session)
    message.value = { title: sessionOK.value ? '会话存在' : '会话不存在', type: sessionOK.value ? 'success' : 'info' }
  } catch (e) {
    message.value = { title: '检查会话失败', type: 'error' }
  }
}

const clearSession = async () => {
  try {
    await userStore.logout()
    sessionOK.value = false
    ElMessage.success('已登出并清理本地会话')
  } catch (e) {
    ElMessage.error('清理会话失败')
  }
}
</script>

<style scoped>
.auth-debug {
  margin-top: 16px;
}
.env-info {
  margin: 12px 0;
}
.mt-10 {
  margin-top: 10px;
}
</style>