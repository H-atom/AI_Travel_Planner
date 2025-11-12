<template>
  <div class="trip-detail">
    <!-- 头部信息 -->
    <div class="detail-header">
      <div class="header-content">
        <h1>{{ trip.title }}</h1>
        <p class="trip-meta">
          <span class="meta-item">
            <el-icon><Location /></el-icon>
            {{ trip.destination || '未知目的地' }}
          </span>
          <span class="meta-item">
            <el-icon><Calendar /></el-icon>
            {{ trip.duration || '未知天数' }}
          </span>
          <span class="meta-item">
            <el-icon><Money /></el-icon>
            {{ trip.budget || '预算待定' }}
          </span>
          <span class="meta-item">
            <el-icon><Clock /></el-icon>
            {{ formatDate(trip.created_at) }}
          </span>
        </p>
      </div>
      
      <div class="header-actions">
        <el-button @click="$emit('close')" size="small">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
        
        <el-button type="primary" size="small" @click="printTrip">
          <el-icon><Printer /></el-icon>
          打印
        </el-button>
        
        <el-button type="success" size="small" @click="shareTrip">
          <el-icon><Share /></el-icon>
          分享
        </el-button>
      </div>
    </div>

    <!-- 内容区域 -->
    <div class="detail-content">
      <!-- 原始输入 -->
      <el-card class="section-card">
        <template #header>
          <div class="section-header">
            <h3>原始需求</h3>
          </div>
        </template>
        <div class="user-input">
          {{ trip.user_input || '暂无描述信息' }}
        </div>
      </el-card>

      <!-- 行程概览 -->
      <el-card class="section-card" v-if="hasOverview">
        <template #header>
          <div class="section-header">
            <h3>行程概览</h3>
          </div>
        </template>
        <div class="overview-content">
          <p>{{ trip.plan_data?.overview || trip.plan_data?.raw || '暂无概览信息' }}</p>
        </div>
      </el-card>

      <!-- 每日行程 -->
      <el-card 
        class="section-card" 
        v-if="hasDailyPlans"
      >
        <template #header>
          <div class="section-header">
            <h3>每日行程安排</h3>
          </div>
        </template>
        
        <el-collapse v-model="activeDays">
          <el-collapse-item 
            v-for="(day, index) in normalizedDays" 
            :key="index"
            :name="index"
            :title="`第${index + 1}天: ${day.title || '行程安排'}`"
          >
            <div class="day-detail">
              <div class="time-slot" v-if="day._morning">
                <h4>🌅 上午</h4>
                <p v-if="day._morning.time"><strong>时间：</strong>{{ day._morning.time }}</p>
                <p v-if="day._morning.activity"><strong>活动：</strong>{{ day._morning.activity }}</p>
                <p v-if="day._morning.location"><strong>地点：</strong>{{ day._morning.location }}</p>
                <p v-if="day._morning.cost"><strong>费用：</strong>{{ day._morning.cost }}</p>
                <p v-if="day._morning.tips"><strong>提示：</strong>{{ day._morning.tips }}</p>
              </div>
              
              <div class="time-slot" v-if="day._afternoon">
                <h4>☀️ 下午</h4>
                <p v-if="day._afternoon.time"><strong>时间：</strong>{{ day._afternoon.time }}</p>
                <p v-if="day._afternoon.activity"><strong>活动：</strong>{{ day._afternoon.activity }}</p>
                <p v-if="day._afternoon.location"><strong>地点：</strong>{{ day._afternoon.location }}</p>
                <p v-if="day._afternoon.cost"><strong>费用：</strong>{{ day._afternoon.cost }}</p>
                <p v-if="day._afternoon.tips"><strong>提示：</strong>{{ day._afternoon.tips }}</p>
              </div>
              
              <div class="time-slot" v-if="day._evening">
                <h4>🌙 晚上</h4>
                <p v-if="day._evening.time"><strong>时间：</strong>{{ day._evening.time }}</p>
                <p v-if="day._evening.activity"><strong>活动：</strong>{{ day._evening.activity }}</p>
                <p v-if="day._evening.location"><strong>地点：</strong>{{ day._evening.location }}</p>
                <p v-if="day._evening.cost"><strong>费用：</strong>{{ day._evening.cost }}</p>
                <p v-if="day._evening.tips"><strong>提示：</strong>{{ day._evening.tips }}</p>
              </div>
              
              <div class="time-slot" v-if="day._accommodation">
                <h4>🏨 住宿</h4>
                <p v-if="day._accommodation.name"><strong>名称：</strong>{{ day._accommodation.name }}</p>
                <p v-if="day._accommodation.type"><strong>类型：</strong>{{ day._accommodation.type }}</p>
                <p v-if="day._accommodation.location"><strong>位置：</strong>{{ day._accommodation.location }}</p>
                <p v-if="day._accommodation.price"><strong>价格：</strong>{{ day._accommodation.price }}</p>
                <p v-if="day._accommodation.features"><strong>特色：</strong>{{ day._accommodation.features }}</p>
              </div>
              
              <div class="time-slot" v-if="day.transportation">
                <h4>🚗 交通</h4>
                <p>{{ day.transportation }}</p>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
      </el-card>

      <!-- 预算详情 -->
      <el-card 
        class="section-card" 
        v-if="hasBudget"
      >
        <template #header>
          <div class="section-header">
            <h3>费用预算</h3>
          </div>
        </template>
        
        <div class="budget-content">
          <div class="budget-item" v-if="normalizedBudget?.transportation?.flight">
            <span class="budget-category">交通-机票：</span>
            <span class="budget-amount">{{ normalizedBudget.transportation.flight }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.transportation?.local">
            <span class="budget-category">交通-当地：</span>
            <span class="budget-amount">{{ normalizedBudget.transportation.local }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.transportation?.total">
            <span class="budget-category">交通-合计：</span>
            <span class="budget-amount">{{ normalizedBudget.transportation.total }}</span>
          </div>

          <div class="budget-item" v-if="normalizedBudget?.accommodation?.perNight">
            <span class="budget-category">住宿-每晚：</span>
            <span class="budget-amount">{{ normalizedBudget.accommodation.perNight }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.accommodation?.totalNights">
            <span class="budget-category">住宿-总晚数：</span>
            <span class="budget-amount">{{ normalizedBudget.accommodation.totalNights }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.accommodation?.total">
            <span class="budget-category">住宿-合计：</span>
            <span class="budget-amount">{{ normalizedBudget.accommodation.total }}</span>
          </div>

          <div class="budget-item" v-if="normalizedBudget?.meals?.perDay">
            <span class="budget-category">餐饮-每日：</span>
            <span class="budget-amount">{{ normalizedBudget.meals.perDay }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.meals?.total">
            <span class="budget-category">餐饮-合计：</span>
            <span class="budget-amount">{{ normalizedBudget.meals.total }}</span>
          </div>

          <div class="budget-item" v-if="normalizedBudget?.activities?.tickets">
            <span class="budget-category">活动-门票：</span>
            <span class="budget-amount">{{ normalizedBudget.activities.tickets }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.activities?.entertainment">
            <span class="budget-category">活动-娱乐：</span>
            <span class="budget-amount">{{ normalizedBudget.activities.entertainment }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.activities?.total">
            <span class="budget-category">活动-合计：</span>
            <span class="budget-amount">{{ normalizedBudget.activities.total }}</span>
          </div>

          <div class="budget-item" v-if="normalizedBudget?.shopping">
            <span class="budget-category">购物：</span>
            <span class="budget-amount">{{ normalizedBudget.shopping }}</span>
          </div>
          <div class="budget-item" v-if="normalizedBudget?.emergency">
            <span class="budget-category">应急备用金：</span>
            <span class="budget-amount">{{ normalizedBudget.emergency }}</span>
          </div>

          <el-divider v-if="normalizedBudget?.totalBudget" />
          
          <div class="total-budget" v-if="normalizedBudget?.totalBudget">
            <h4>总预算: {{ normalizedBudget.totalBudget }}</h4>
          </div>
        </div>
      </el-card>

      <!-- 实用贴士 -->
      <el-card 
        class="section-card" 
        v-if="hasTips"
      >
        <template #header>
          <div class="section-header">
            <h3>实用贴士</h3>
          </div>
        </template>
        
        <ul class="tips-list">
          <li 
            v-for="(tip, index) in trip.plan_data?.tips" 
            :key="index"
            class="tip-item"
          >
            {{ tip }}
          </li>
        </ul>
      </el-card>

      <!-- 费用记录 -->
      <el-card class="section-card">
        <template #header>
          <div class="section-header">
            <h3>费用记录</h3>
            <el-button size="small" @click="showExpenseDialog = true">
              <el-icon><Plus /></el-icon>
              添加记录
            </el-button>
          </div>
        </template>
        
        <div class="expense-section">
          <el-empty 
            v-if="!expenses.length" 
            description="暂无费用记录"
          >
            <template #image>
              <el-icon :size="60"><Money /></el-icon>
            </template>
          </el-empty>
          
          <div v-else class="expenses-list">
            <div 
              v-for="expense in expenses" 
              :key="expense.id"
              class="expense-item"
            >
              <div class="expense-info">
                <span class="expense-category">{{ expense.category }}</span>
                <span class="expense-amount">¥{{ expense.amount }}</span>
              </div>
              <div class="expense-details">
                <span class="expense-date">{{ formatDate(expense.date) }}</span>
                <span class="expense-description">{{ expense.description }}</span>
              </div>
            </div>
          </div>
          
          <div class="expense-summary" v-if="expenses.length">
            <el-divider />
            <div class="summary-item">
              <span>总支出:</span>
              <span class="total-amount">¥{{ totalExpenses }}</span>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 添加费用对话框 -->
    <el-dialog 
      v-model="showExpenseDialog" 
      title="添加费用记录"
      width="500px"
    >
      <el-form :model="expenseForm" label-width="80px">
        <el-form-item label="类别">
          <el-select v-model="expenseForm.category" placeholder="选择类别">
            <el-option 
              v-for="category in expenseCategories" 
              :key="category"
              :label="category" 
              :value="category"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="金额">
          <el-input-number 
            v-model="expenseForm.amount" 
            :min="0" 
            :precision="2"
            placeholder="请输入金额"
          />
        </el-form-item>
        
        <el-form-item label="日期">
          <el-date-picker 
            v-model="expenseForm.date" 
            type="date" 
            placeholder="选择日期"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        
        <el-form-item label="描述">
          <el-input 
            v-model="expenseForm.description" 
            type="textarea" 
            :rows="2"
            placeholder="费用描述（可选）"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="showExpenseDialog = false">取消</el-button>
        <el-button type="primary" @click="addExpense">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  Location, Calendar, Money, Clock, 
  Close, Printer, Share, Plus
} from '@element-plus/icons-vue'

const props = defineProps({
  trip: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close'])

const activeDays = ref([])
const showExpenseDialog = ref(false)
const expenses = ref([])

const expenseForm = reactive({
  category: '',
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  description: ''
})

const expenseCategories = [
  '交通', '住宿', '餐饮', '门票', '购物',
  '娱乐', '保险', '通讯', '其他'
]

// 计算属性
const hasOverview = computed(() => {
  return props.trip.plan_data?.overview || props.trip.plan_data?.raw
})

const hasDailyPlans = computed(() => {
  return props.trip.plan_data?.days?.length > 0
})

function parseJSONSafe(val) {
  try {
    if (typeof val === 'string' && val.trim().startsWith('{')) {
      return JSON.parse(val)
    }
  } catch {}
  return null
}

function normalizeSlot(slot) {
  if (!slot) return null
  if (typeof slot === 'object') return slot
  const maybe = parseJSONSafe(slot)
  if (maybe && typeof maybe === 'object') return maybe
  const text = String(slot)
  const take = (label) => {
    const m = text.match(new RegExp(label + '[：:]\s*([^\n；;]+)'))
    return m ? m[1].trim() : ''
  }
  return {
    time: take('时间'),
    activity: take('活动'),
    location: take('地点'),
    cost: take('费用'),
    tips: take('提示')
  }
}

function normalizeAccommodation(acc) {
  if (!acc) return null
  if (typeof acc === 'object') return acc
  const maybe = parseJSONSafe(acc)
  if (maybe && typeof maybe === 'object') return maybe
  const text = String(acc)
  const take = (label) => {
    const m = text.match(new RegExp(label + '[：:]\s*([^\n；;]+)'))
    return m ? m[1].trim() : ''
  }
  return {
    name: take('名称'),
    type: take('类型'),
    location: take('位置'),
    price: take('价格'),
    features: take('特色')
  }
}

const normalizedDays = computed(() => {
  const days = Array.isArray(props.trip.plan_data?.days) ? props.trip.plan_data.days : []
  return days.map(d => ({
    ...d,
    _morning: normalizeSlot(d?.morning),
    _afternoon: normalizeSlot(d?.afternoon),
    _evening: normalizeSlot(d?.evening),
    _accommodation: normalizeAccommodation(d?.accommodation)
  }))
})

function normalizeBudget(budget) {
  if (!budget) return null
  if (typeof budget === 'object') return budget
  const maybe = parseJSONSafe(budget)
  if (maybe && typeof maybe === 'object') return maybe
  const lines = String(budget).split(/\n+/)
  const out = {}
  lines.forEach(line => {
    const m = line.match(/^\s*([^\s:：]+)\s*[：:]\s*(.+)$/)
    if (m) out[m[1]] = m[2]
  })
  return out
}

const normalizedBudget = computed(() => normalizeBudget(props.trip.plan_data?.budget))

const hasBudget = computed(() => {
  return !!(normalizedBudget.value && Object.keys(normalizedBudget.value).length > 0)
})

const hasTips = computed(() => {
  return props.trip.plan_data?.tips?.length > 0
})

const totalExpenses = computed(() => {
  return expenses.value.reduce((sum, expense) => sum + expense.amount, 0)
})

// 方法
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

const printTrip = () => {
  ElMessage.info('打印功能开发中')
}

const shareTrip = () => {
  ElMessage.info('分享功能开发中')
}

const addExpense = () => {
  if (!expenseForm.category || expenseForm.amount <= 0) {
    ElMessage.warning('请填写完整的费用信息')
    return
  }

  const newExpense = {
    id: Date.now(),
    ...expenseForm,
    date: expenseForm.date || new Date().toISOString().split('T')[0]
  }

  expenses.value.push(newExpense)
  showExpenseDialog.value = false
  
  // 重置表单
  Object.assign(expenseForm, {
    category: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    description: ''
  })

  ElMessage.success('费用记录添加成功')
}

// 模拟加载费用数据
const loadExpenses = () => {
  // 这里可以连接后端API获取真实的费用数据
  expenses.value = []
}

// 初始化
loadExpenses()
</script>

<style scoped>
.trip-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  margin-bottom: 20px;
}

.header-content h1 {
  margin: 0 0 10px 0;
  font-size: 1.8rem;
}

.trip-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin: 0;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.detail-content {
  flex: 1;
  padding: 0 20px 20px;
  overflow-y: auto;
}

.section-card {
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.user-input {
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #667eea;
  line-height: 1.6;
  color: #6c757d;
}

.overview-content {
  line-height: 1.6;
  color: #6c757d;
}

.day-detail {
  padding: 10px;
}

.time-slot {
  margin-bottom: 15px;
}

.time-slot h4 {
  color: #667eea;
  margin-bottom: 5px;
  font-size: 1rem;
}

.time-slot p {
  margin: 0;
  color: #6c757d;
  line-height: 1.5;
}

.budget-content {
  padding: 10px 0;
}

.budget-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #eee;
}

.budget-category {
  font-weight: 500;
  color: #2c3e50;
}

.budget-amount {
  color: #27ae60;
  font-weight: 600;
}

.total-budget {
  text-align: center;
  padding: 15px 0;
}

.total-budget h4 {
  color: #e74c3c;
  font-size: 1.2rem;
  margin: 0;
}

.tips-list {
  padding-left: 20px;
}

.tip-item {
  margin-bottom: 8px;
  color: #7f8c8d;
  line-height: 1.5;
}

.expense-section {
  min-height: 200px;
}

.expenses-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.expense-item {
  padding: 12px;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  background: #f8f9fa;
}

.expense-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
}

.expense-category {
  font-weight: 500;
  color: #2c3e50;
}

.expense-amount {
  color: #e74c3c;
  font-weight: 600;
}

.expense-details {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: #6c757d;
}

.expense-summary {
  padding: 10px 0;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  font-size: 1.1rem;
}

.total-amount {
  color: #e74c3c;
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .trip-meta {
    justify-content: center;
  }
  
  .header-actions {
    justify-content: center;
  }
  
  .detail-content {
    padding: 0 10px 10px;
  }
}
</style>