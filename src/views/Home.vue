<template>
  <div class="home-container">
    <!-- 英雄区域 -->
    <div class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">
          智能AI旅行规划助手
        </h1>
        <p class="hero-subtitle">
          让AI为您定制完美的旅行体验，语音输入，一键生成个性化行程
        </p>
        
        <div class="hero-actions">
          <el-button 
            type="primary" 
            size="large" 
            @click="$router.push('/planner')"
            class="cta-button"
          >
            <el-icon><MagicStick /></el-icon>
            开始规划旅程
          </el-button>
          
          <el-button 
            size="large" 
            @click="$router.push('/trips')"
            class="secondary-button"
          >
            <el-icon><Document /></el-icon>
            查看我的行程
          </el-button>
        </div>
      </div>
      
      <div class="hero-image">
        <div class="floating-cards">
          <div class="card card-1">
            <el-icon><Location /></el-icon>
            <span>智能目的地推荐</span>
          </div>
          <div class="card card-2">
            <el-icon><Coin /></el-icon>
            <span>精准预算规划</span>
          </div>
          <div class="card card-3">
            <el-icon><Microphone /></el-icon>
            <span>语音输入支持</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 特性展示 -->
    <div class="features-section">
      <div class="container">
        <h2 class="section-title">为什么选择AI旅行规划？</h2>
        
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">
              <el-icon><Calendar /></el-icon>
            </div>
            <h3>智能行程规划</h3>
            <p>AI根据您的偏好自动生成详细行程，包括交通、住宿、景点安排</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">
              <el-icon><Wallet /></el-icon>
            </div>
            <h3>费用预算管理</h3>
            <p>精准估算旅行开销，实时记录费用，帮助您控制预算</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">
              <el-icon><Cloudy /></el-icon>
            </div>
            <h3>云端同步</h3>
            <p>多设备数据同步，随时随地查看和修改您的旅行计划</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">
              <el-icon><MapLocation /></el-icon>
            </div>
            <h3>地图集成</h3>
            <p>集成地图服务，直观展示行程路线和地理位置信息</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 用户评价 -->
    <div class="testimonials-section">
      <div class="container">
        <h2 class="section-title">用户评价</h2>
        
        <div class="testimonials-grid">
          <div class="testimonial-card">
            <div class="testimonial-text">
              "这个AI旅行规划器太神奇了！语音输入需求，几分钟就生成了完美的日本行程"
            </div>
            <div class="testimonial-author">
              — 张小姐，东京之旅
            </div>
          </div>

          <div class="testimonial-card">
            <div class="testimonial-text">
              "预算估算非常准确，帮我节省了20%的开销，强烈推荐！"
            </div>
            <div class="testimonial-author">
              — 李先生，欧洲环游
            </div>
          </div>

          <div class="testimonial-card">
            <div class="testimonial-text">
              "多设备同步功能太实用了，手机电脑随时查看行程，非常方便"
            </div>
            <div class="testimonial-author">
              — 王女士，东南亚度假
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  MagicStick,
  Document,
  Location,
  Coin,
  Microphone,
  Calendar,
  Wallet,
  Cloudy,
  MapLocation
} from '@element-plus/icons-vue'
</script>

<style scoped>
.home-container {
  min-height: 100vh;
}

.hero-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  min-height: 70vh;
  padding: 60px 5%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.hero-content {
  max-width: 500px;
}

.hero-title {
  font-size: 3.5rem;
  font-weight: 700;
  margin-bottom: 20px;
  line-height: 1.2;
}

.hero-subtitle {
  font-size: 1.3rem;
  margin-bottom: 40px;
  opacity: 0.9;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.cta-button {
  background: linear-gradient(45deg, #ff6b6b, #ee5a24);
  border: none;
  padding: 15px 30px;
  font-size: 1.1rem;
  font-weight: 600;
}

.secondary-button {
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid white;
  color: white;
  padding: 15px 30px;
  font-size: 1.1rem;
}

.hero-image {
  display: flex;
  justify-content: center;
  align-items: center;
}

.floating-cards {
  position: relative;
  height: 300px;
  width: 300px;
}

.card {
  position: absolute;
  background: rgba(255, 255, 255, 0.95);
  padding: 20px;
  border-radius: 20px;
  backdrop-filter: blur(10px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 10px;
  color: #333;
  font-weight: 600;
}

.card-1 {
  top: 0;
  left: 50%;
  transform: translateX(-50%) rotate(-5deg);
  animation: float1 3s ease-in-out infinite;
}

.card-2 {
  top: 100px;
  right: 0;
  transform: rotate(3deg);
  animation: float2 4s ease-in-out infinite;
}

.card-3 {
  bottom: 0;
  left: 20px;
  transform: rotate(-2deg);
  animation: float3 3.5s ease-in-out infinite;
}

@keyframes float1 {
  0%, 100% { transform: translateX(-50%) translateY(0px) rotate(-5deg); }
  50% { transform: translateX(-50%) translateY(-10px) rotate(-5deg); }
}

@keyframes float2 {
  0%, 100% { transform: translateY(0px) rotate(3deg); }
  50% { transform: translateY(-8px) rotate(3deg); }
}

@keyframes float3 {
  0%, 100% { transform: translateY(0px) rotate(-2deg); }
  50% { transform: translateY(-12px) rotate(-2deg); }
}

.features-section {
  padding: 80px 5%;
  background: #f8f9fa;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.section-title {
  text-align: center;
  font-size: 2.5rem;
  margin-bottom: 60px;
  color: #2c3e50;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 40px;
}

.feature-card {
  background: white;
  padding: 40px 30px;
  border-radius: 20px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease;
}

.feature-card:hover {
  transform: translateY(-5px);
}

.feature-icon {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 25px;
}

.feature-icon .el-icon {
  font-size: 2rem;
  color: white;
}

.feature-card h3 {
  font-size: 1.5rem;
  margin-bottom: 15px;
  color: #2c3e50;
}

.feature-card p {
  color: #7f8c8d;
  line-height: 1.6;
}

.testimonials-section {
  padding: 80px 5%;
  background: white;
}

.testimonials-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 30px;
}

.testimonial-card {
  background: linear-gradient(135deg, #f6f9fc 0%, #e3f2fd 100%);
  padding: 30px;
  border-radius: 15px;
  border-left: 4px solid #667eea;
}

.testimonial-text {
  font-size: 1.1rem;
  line-height: 1.6;
  color: #2c3e50;
  margin-bottom: 20px;
  font-style: italic;
}

.testimonial-author {
  font-weight: 600;
  color: #667eea;
}

@media (max-width: 768px) {
  .hero-section {
    grid-template-columns: 1fr;
    text-align: center;
    padding: 40px 5%;
  }
  
  .hero-title {
    font-size: 2.5rem;
  }
  
  .hero-subtitle {
    font-size: 1.1rem;
  }
  
  .hero-actions {
    justify-content: center;
  }
  
  .floating-cards {
    display: none;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
}
</style>