<template>
  <div class="auth-container">
    <div class="auth-card">
      <div class="auth-header">
        <h2>注册账号</h2>
        <p>创建您的AI旅行规划助手账号</p>
      </div>

      <el-form 
        :model="form" 
        :rules="rules" 
        ref="registerForm"
        class="auth-form"
        @submit.prevent="handleRegister"
      >
        <el-form-item prop="name">
          <el-input
            v-model="form.name"
            placeholder="请输入姓名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>

        <el-form-item prop="email">
          <el-input
            v-model="form.email"
            placeholder="请输入邮箱"
            size="large"
            :prefix-icon="Message"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码（至少6位）"
            size="large"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="请确认密码"
            size="large"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          :loading="loading"
          native-type="submit"
          class="auth-button"
        >
          注册
        </el-button>
      </el-form>

      <div class="auth-footer">
        <p>已有账号？<el-link type="primary" @click="$router.push('/login')">立即登录</el-link></p>
        <el-link type="info" @click="$router.push('/')">返回首页</el-link>
      </div>
    </div>

    <div class="auth-background">
      <div class="background-content">
        <h3>加入智能旅行社区</h3>
        <p>享受AI驱动的个性化旅行规划体验</p>
        <div class="benefits">
          <div class="benefit">
            <el-icon><Star /></el-icon>
            <div>
              <h4>个性化推荐</h4>
              <p>根据您的偏好智能生成行程</p>
            </div>
          </div>
          <div class="benefit">
            <el-icon><Wallet /></el-icon>
            <div>
              <h4>预算管理</h4>
              <p>精准控制旅行开销</p>
            </div>
          </div>
          <div class="benefit">
            <el-icon><Cloudy /></el-icon>
            <div>
              <h4>云端同步</h4>
              <p>多设备无缝切换</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Message, Lock, Star, Wallet, Cloudy, User } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const registerForm = ref()
const loading = ref(false)

const form = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const validatePassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请确认密码'))
  } else if (value !== form.password) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 2, message: '姓名长度不能少于2位', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validatePassword, trigger: 'blur' }
  ]
}

const handleRegister = async () => {
  try {
    loading.value = true
    
    const valid = await registerForm.value.validate()
    if (!valid) return
    
    const result = await userStore.register(form.email, form.password, form.name)
    
    if (result.success) {
      if (result.needsConfirmation) {
        ElMessage.success(result.message || '注册成功，请前往邮箱确认后登录')
        router.push('/login')
      } else {
        ElMessage.success('注册并已登录，欢迎使用AI旅行规划助手')
        router.push('/planner')
      }
    } else {
      ElMessage.error(result.error || '注册失败')
    }
  } catch (error) {
    ElMessage.error('注册过程中发生错误')
  } finally {
    loading.value = false
  }
}

// 已移除邮箱确认相关逻辑
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.auth-card {
  background: white;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 60px;
}

.auth-header {
  text-align: center;
  margin-bottom: 40px;
}

.auth-header h2 {
  font-size: 2rem;
  color: #2c3e50;
  margin-bottom: 10px;
}

.auth-header p {
  color: #7f8c8d;
  font-size: 1.1rem;
}

.auth-form {
  margin-bottom: 30px;
}

.auth-button {
  width: 100%;
  height: 48px;
  font-size: 1.1rem;
  background: linear-gradient(45deg, #667eea, #764ba2);
  border: none;
}

.auth-footer {
  text-align: center;
}

.auth-footer p {
  margin-bottom: 15px;
  color: #7f8c8d;
}

.auth-background {
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  padding: 40px;
}

.background-content {
  max-width: 400px;
}

.background-content h3 {
  font-size: 2rem;
  margin-bottom: 20px;
}

.background-content p {
  font-size: 1.1rem;
  margin-bottom: 40px;
  opacity: 0.9;
}

.benefits {
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.benefit {
  display: flex;
  align-items: center;
  gap: 15px;
}

.benefit .el-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.benefit h4 {
  font-size: 1.2rem;
  margin-bottom: 5px;
  color: white;
}

.benefit p {
  font-size: 0.9rem;
  opacity: 0.8;
  margin: 0;
}

@media (max-width: 768px) {
  .auth-container {
    grid-template-columns: 1fr;
  }
  
  .auth-background {
    display: none;
  }
  
  .auth-card {
    padding: 40px 20px;
  }
}
</style>