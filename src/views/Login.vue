<template>
  <div class="auth-container">
    <div class="auth-card">
      <div class="auth-header">
        <h2>登录账号</h2>
        <p>欢迎回到AI旅行规划助手</p>
      </div>

      <el-form 
        :model="form" 
        :rules="rules" 
        ref="loginForm"
        class="auth-form"
        @submit.prevent="handleLogin"
      >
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
            placeholder="请输入密码"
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
          登录
        </el-button>
      </el-form>

      <div class="auth-footer">
        <p>还没有账号？<el-link type="primary" @click="$router.push('/register')">立即注册</el-link></p>
        <el-link type="info" @click="$router.push('/')">返回首页</el-link>
      </div>


    </div>

    <div class="auth-background">
      <div class="background-content">
        <h3>开启智能旅行体验</h3>
        <p>AI驱动的个性化行程规划，让每一次旅行都完美无缺</p>
        <div class="features">
          <div class="feature">
            <el-icon><Location /></el-icon>
            <span>智能目的地推荐</span>
          </div>
          <div class="feature">
            <el-icon><Coin /></el-icon>
            <span>精准预算管理</span>
          </div>
          <div class="feature">
            <el-icon><Cloudy /></el-icon>
            <span>多设备同步</span>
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
import { Message, Lock, Location, Coin, Cloudy } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const loginForm = ref()
const loading = ref(false)

const form = reactive({
  email: '',
  password: ''
})

const rules = {
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  try {
    loading.value = true
    
    const valid = await loginForm.value.validate()
    if (!valid) return
    
    const result = await userStore.login(form.email, form.password)
    
    if (result.success) {
      ElMessage.success('登录成功')
      router.push('/planner')
    } else {
      ElMessage.error(result.error || '登录失败')
    }
  } catch (error) {
    ElMessage.error('登录过程中发生错误')
  } finally {
    loading.value = false
  }
}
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

.features {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.feature {
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 1.1rem;
}

.feature .el-icon {
  font-size: 1.5rem;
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