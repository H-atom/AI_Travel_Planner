<template>
  <div class="trips-container">
    <div class="trips-header">
      <h1>我的旅行计划</h1>
      <p>管理您所有的旅行行程</p>
    </div>

    <div class="trips-content">
      <!-- 创建新行程按钮 -->
      <div class="create-section">
        <el-button 
          type="primary" 
          size="large" 
          @click="goToPlanner"
          class="create-button"
        >
          <el-icon><Plus /></el-icon>
          创建新行程
        </el-button>
      </div>

      <!-- 行程列表 -->
      <div class="trips-list" v-if="trips.length > 0">
        <el-row :gutter="20">
          <el-col 
            v-for="trip in trips" 
            :key="trip.id"
            :xs="24" :sm="12" :md="8"
            class="trip-col"
          >
            <el-card class="trip-card" shadow="hover">
              <template #header>
                <div class="card-header">
                  <h3>{{ trip.title }}</h3>
                  <div class="card-actions">
                    <el-dropdown trigger="click">
                      <el-button size="small" text>
                        <el-icon><More /></el-icon>
                      </el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item @click="viewTrip(trip)">
                            <el-icon><View /></el-icon>
                            查看详情
                          </el-dropdown-item>
                          <el-dropdown-item @click="editTrip(trip)">
                            <el-icon><Edit /></el-icon>
                            编辑
                          </el-dropdown-item>
                          <el-dropdown-item 
                            @click="deleteTrip(trip)"
                            class="danger-item"
                          >
                            <el-icon><Delete /></el-icon>
                            删除
                          </el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </div>
              </template>

              <div class="trip-info">
                <div class="info-item">
                  <el-icon><Location /></el-icon>
                  <span>{{ trip.destination || '未知目的地' }}</span>
                </div>
                
                <div class="info-item">
                  <el-icon><Calendar /></el-icon>
                  <span>{{ trip.duration || '未知天数' }}</span>
                </div>
                
                <div class="info-item">
                  <el-icon><Money /></el-icon>
                  <span>{{ trip.budget || '预算待定' }}</span>
                </div>
                
                <div class="info-item">
                  <el-icon><Clock /></el-icon>
                  <span>{{ formatDate(trip.created_at) }}</span>
                </div>
              </div>

              <div class="trip-preview">
                <p class="preview-text">
                  {{ getPreviewText(trip.user_input) }}
                </p>
              </div>

              <template #footer>
                <div class="card-footer">
                  <el-button 
                    type="primary" 
                    size="small" 
                    @click="viewTrip(trip)"
                  >
                    查看详情
                  </el-button>
                  
                  <el-button 
                    size="small" 
                    @click="shareTrip(trip)"
                  >
                    <el-icon><Share /></el-icon>
                    分享
                  </el-button>
                </div>
              </template>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <!-- 空状态 -->
      <div class="empty-state" v-else>
        <el-empty description="暂无旅行计划">
          <template #image>
            <el-icon :size="100"><Collection /></el-icon>
          </template>
          
          <el-button type="primary" @click="goToPlanner">
            创建第一个行程
          </el-button>
        </el-empty>
      </div>

      <!-- 行程详情对话框 -->
      <el-dialog 
        v-model="detailDialogVisible" 
        :title="selectedTrip?.title"
        width="80%"
        fullscreen
      >
        <TripDetail 
          v-if="selectedTrip" 
          :trip="selectedTrip" 
          @close="detailDialogVisible = false"
        />
      </el-dialog>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Plus, View, Edit, Delete, More, Share,
  Location, Calendar, Money, Clock, Collection
} from '@element-plus/icons-vue'
import { useTravelStore } from '@/stores/travel'
import { useUserStore } from '@/stores/user'
import TripDetail from '@/components/TripDetail.vue'

const router = useRouter()
const travelStore = useTravelStore()
const userStore = useUserStore()

const trips = ref([])
const loading = ref(false)
const detailDialogVisible = ref(false)
const selectedTrip = ref(null)

const loadTrips = async () => {
  loading.value = true
  try {
    const data = await travelStore.getUserTrips()
    trips.value = Array.isArray(data) ? data : (data?.data || [])
  } catch (error) {
    ElMessage.error('加载行程时发生错误')
  } finally {
    loading.value = false
  }
}

const goToPlanner = () => {
  router.push('/planner')
}

const viewTrip = (trip) => {
  selectedTrip.value = trip
  detailDialogVisible.value = true
}

const editTrip = (trip) => {
  // 跳转到编辑页面或打开编辑对话框
  ElMessage.info('编辑功能开发中')
}

const deleteTrip = async (trip) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除行程"${trip.title}"吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )

    const result = await travelStore.deleteTrip(trip.id)
    
    if (result.success) {
      ElMessage.success('行程删除成功')
      loadTrips() // 重新加载列表
    } else {
      ElMessage.error('删除失败: ' + result.error)
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除取消')
    }
  }
}

const shareTrip = (trip) => {
  // 实现分享功能
  ElMessage.info('分享功能开发中')
}

const formatDate = (dateString) => {
  if (!dateString) return '未知日期'
  
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  } catch {
    return '未知日期'
  }
}

const getPreviewText = (userInput) => {
  if (!userInput) return '暂无描述信息'
  
  if (userInput.length > 100) {
    return userInput.substring(0, 100) + '...'
  }
  
  return userInput
}

onMounted(() => {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再查看我的行程')
    return
  }
  loadTrips()
})
</script>

<style scoped>
.trips-container {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
}

.trips-header {
  text-align: center;
  margin-bottom: 40px;
}

.trips-header h1 {
  font-size: 2.5rem;
  color: #2c3e50;
  margin-bottom: 10px;
}

.trips-header p {
  font-size: 1.2rem;
  color: #7f8c8d;
}

.trips-content {
  max-width: 1200px;
  margin: 0 auto;
}

.create-section {
  text-align: center;
  margin-bottom: 40px;
}

.create-button {
  height: 50px;
  font-size: 1.1rem;
  background: linear-gradient(45deg, #667eea, #764ba2);
  border: none;
}

.trips-list {
  margin-bottom: 40px;
}

.trip-col {
  margin-bottom: 20px;
}

.trip-card {
  height: 100%;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.trip-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.1rem;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-actions {
  flex-shrink: 0;
}

.trip-info {
  margin-bottom: 15px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.info-item .el-icon {
  color: #667eea;
}

.trip-preview {
  margin: 15px 0;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #667eea;
}

.preview-text {
  margin: 0;
  color: #6c757d;
  line-height: 1.5;
  font-size: 0.95rem;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.empty-state {
  text-align: center;
  padding: 60px 0;
}

.empty-state .el-icon {
  color: #adb5bd;
}

.danger-item {
  color: #f56c6c;
}

.danger-item:hover {
  color: #f56c6c;
  background-color: #fef0f0;
}

@media (max-width: 768px) {
  .trips-container {
    padding: 10px;
  }
  
  .trips-header h1 {
    font-size: 2rem;
  }
  
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .card-footer {
    flex-direction: column;
    gap: 10px;
  }
  
  .card-footer .el-button {
    width: 100%;
  }
}
</style>