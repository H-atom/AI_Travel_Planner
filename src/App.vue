<template>
  <div id="app">
    <el-container class="app-container">
      <!-- 导航栏 -->
      <el-header class="app-header">
        <div class="header-content">
          <div class="logo">
            <el-icon size="28" color="#409EFF">
              <Location />
            </el-icon>
            <span class="logo-text">AI旅行规划助手</span>
          </div>
          
          <el-menu 
            mode="horizontal" 
            :default-active="$route.path" 
            class="nav-menu"
            router
          >
            <el-menu-item index="/">首页</el-menu-item>
            <el-menu-item index="/planner">行程规划</el-menu-item>
            <el-menu-item index="/trips">我的行程</el-menu-item>
          </el-menu>

          <div class="user-actions">
            <el-button v-if="!userStore.isLoggedIn" @click="$router.push('/login')" type="primary">
              登录
            </el-button>
            <el-dropdown v-else>
              <span class="user-name">
                {{ userStore.user?.email }}
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="userStore.logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </el-header>

      <!-- 主要内容 -->
      <el-main class="app-main">
        <router-view />
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { Location } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { onMounted } from 'vue'

const userStore = useUserStore()

onMounted(() => {
  // 组件挂载时检查认证状态
  userStore.checkAuth()
})
</script>

<style scoped>
.app-container {
  min-height: 100vh;
}

.app-header {
  background: #fff;
  border-bottom: 1px solid #e6e6e6;
  padding: 0;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 20px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: bold;
  font-size: 18px;
  color: #303133;
}

.logo-text {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-menu {
  border-bottom: none;
  flex: 1;
  justify-content: center;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  cursor: pointer;
  color: #606266;
  font-weight: 500;
}

.app-main {
  padding: 0;
  background: #f5f7fa;
}
</style>