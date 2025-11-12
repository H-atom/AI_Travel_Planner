<template>
  <div class="planner-container">
    <div class="planner-header">
      <h1>智能行程规划</h1>
      <p>告诉AI您的旅行需求，一键生成完美行程</p>
    </div>

    <div class="planner-content">
      <!-- 输入区域 -->
      <div class="input-section">
        <div class="input-card">
          <h3>描述您的旅行需求</h3>
          
          <!-- 语音输入 -->
          <div class="voice-input">
            <el-button 
              :type="isListening ? 'danger' : 'primary'" 
              @click="toggleVoiceInput"
              :loading="voiceLoading"
              class="voice-button"
            >
              <el-icon><Microphone /></el-icon>
              {{ isListening ? '停止录音' : '语音输入' }}
            </el-button>
            
            <div v-if="isListening" class="recording-indicator">
              <div class="pulse"></div>
              <span>正在聆听...</span>
            </div>
            
            <div v-if="voiceResult" class="voice-result">
              <el-tag type="success">识别结果: {{ voiceResult }}</el-tag>
            </div>
          </div>

          <!-- 文本输入 -->
          <el-input
            v-model="userInput"
            type="textarea"
            :rows="4"
            placeholder="例如：我想去日本东京，5天行程，预算1万元，喜欢美食和购物，夫妻两人出行"
            resize="none"
            class="text-input"
          />

          <!-- 快速选项 -->
          <div class="quick-options">
            <el-tag 
              v-for="(option, index) in quickOptions" 
              :key="index"
              @click="applyQuickOption(option)"
              class="quick-option"
              effect="plain"
            >
              {{ option }}
            </el-tag>
          </div>

          <el-button 
            type="primary" 
            size="large" 
            @click="generatePlan"
            :loading="generating"
            class="generate-button"
          >
            <el-icon><MagicStick /></el-icon>
            生成行程计划
          </el-button>
        </div>
      </div>

      <!-- 结果展示 -->
      <div class="result-section" v-if="planResult">
        <div class="result-card">
          <div class="card-header" style="margin-bottom: 16px;">
            <h3>AI生成的行程计划</h3>
            <el-button type="primary" @click="savePlan">保存行程</el-button>
          </div>
          
          <div class="split-layout">
            <div class="map-pane">
              <PlanMap :plan="planResult" />
            </div>
            <div class="details-pane">
              <div class="plan-details">
            <!-- 行程概览 -->
            <div class="plan-overview">
              <el-card>
                <template #header>
                  <span>行程概览</span>
                </template>
                
                <div v-if="planResult.overview">
                  <p>{{ planResult.overview }}</p>
                </div>
                
                
              </el-card>
            </div>

            <!-- 每日行程 -->
            <div class="daily-plans" v-if="planResult.days && planResult.days.length">
              <el-collapse>
                <el-collapse-item 
                  v-for="(day, index) in planResult.days" 
                  :key="index"
                  :title="`第${index + 1}天: ${day.title || '行程安排'}`"
                >
                  <div class="day-content">
                    <div v-if="day.morning" class="time-slot">
                      <h4>🌅 上午</h4>
                      <p v-if="day.morning.time"><strong>时间：</strong>{{ day.morning.time }}</p>
                      <p v-if="day.morning.activity"><strong>活动：</strong>{{ day.morning.activity }}</p>
                      <p v-if="day.morning.location"><strong>地点：</strong>{{ day.morning.location }}</p>
                      <p v-if="day.morning.cost"><strong>费用：</strong>{{ day.morning.cost }}</p>
                      <p v-if="day.morning.tips"><strong>提示：</strong>{{ day.morning.tips }}</p>
                    </div>
                    <div v-if="day.afternoon" class="time-slot">
                      <h4>☀️ 下午</h4>
                      <p v-if="day.afternoon.time"><strong>时间：</strong>{{ day.afternoon.time }}</p>
                      <p v-if="day.afternoon.activity"><strong>活动：</strong>{{ day.afternoon.activity }}</p>
                      <p v-if="day.afternoon.location"><strong>地点：</strong>{{ day.afternoon.location }}</p>
                      <p v-if="day.afternoon.cost"><strong>费用：</strong>{{ day.afternoon.cost }}</p>
                      <p v-if="day.afternoon.tips"><strong>提示：</strong>{{ day.afternoon.tips }}</p>
                    </div>
                    <div v-if="day.evening" class="time-slot">
                      <h4>🌙 晚上</h4>
                      <p v-if="day.evening.time"><strong>时间：</strong>{{ day.evening.time }}</p>
                      <p v-if="day.evening.activity"><strong>活动：</strong>{{ day.evening.activity }}</p>
                      <p v-if="day.evening.location"><strong>地点：</strong>{{ day.evening.location }}</p>
                      <p v-if="day.evening.cost"><strong>费用：</strong>{{ day.evening.cost }}</p>
                      <p v-if="day.evening.tips"><strong>提示：</strong>{{ day.evening.tips }}</p>
                    </div>
                    <div v-if="day.transport" class="time-slot">
                      <h4>🧭 当日交通</h4>
                      <p>{{ day.transport }}</p>
                    </div>
                    <div v-if="day.dailyBudget" class="time-slot">
                      <h4>💰 当日预算</h4>
                      <p>{{ day.dailyBudget }}</p>
                    </div>
                    <div v-if="day.accommodation" class="time-slot">
                      <h4>🏨 住宿</h4>
                      <p v-if="day.accommodation.name"><strong>名称：</strong>{{ day.accommodation.name }}</p>
                      <p v-if="day.accommodation.type"><strong>类型：</strong>{{ day.accommodation.type }}</p>
                      <p v-if="day.accommodation.location"><strong>位置：</strong>{{ day.accommodation.location }}</p>
                      <p v-if="day.accommodation.price"><strong>价格：</strong>{{ day.accommodation.price }}</p>
                      <p v-if="day.accommodation.features"><strong>特色：</strong>{{ day.accommodation.features }}</p>
                    </div>
                  </div>
                </el-collapse-item>
              </el-collapse>
            </div>

            <!-- 预算详情 -->
            <div class="budget-section" v-if="planResult.budget">
              <el-card>
                <template #header>
                  <span>费用预算</span>
                </template>
                
                <div class="budget-items">
                  <div class="budget-item">
                    <span class="budget-label">交通-机票：</span>
                    <span class="budget-value">{{ planResult.budget.transportation?.flight }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">交通-当地：</span>
                    <span class="budget-value">{{ planResult.budget.transportation?.local }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">交通-合计：</span>
                    <span class="budget-value">{{ planResult.budget.transportation?.total }}</span>
                  </div>

                  <div class="budget-item">
                    <span class="budget-label">住宿-每晚：</span>
                    <span class="budget-value">{{ planResult.budget.accommodation?.perNight }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">住宿-总晚数：</span>
                    <span class="budget-value">{{ planResult.budget.accommodation?.totalNights }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">住宿-合计：</span>
                    <span class="budget-value">{{ planResult.budget.accommodation?.total }}</span>
                  </div>

                  <div class="budget-item">
                    <span class="budget-label">餐饮-每日：</span>
                    <span class="budget-value">{{ planResult.budget.meals?.perDay }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">餐饮-合计：</span>
                    <span class="budget-value">{{ planResult.budget.meals?.total }}</span>
                  </div>

                  <div class="budget-item">
                    <span class="budget-label">活动-门票：</span>
                    <span class="budget-value">{{ planResult.budget.activities?.tickets }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">活动-娱乐：</span>
                    <span class="budget-value">{{ planResult.budget.activities?.entertainment }}</span>
                  </div>
                  <div class="budget-item">
                    <span class="budget-label">活动-合计：</span>
                    <span class="budget-value">{{ planResult.budget.activities?.total }}</span>
                  </div>

                  <div class="budget-item" v-if="planResult.budget.shopping">
                    <span class="budget-label">购物：</span>
                    <span class="budget-value">{{ planResult.budget.shopping }}</span>
                  </div>
                  <div class="budget-item" v-if="planResult.budget.emergency">
                    <span class="budget-label">应急备用金：</span>
                    <span class="budget-value">{{ planResult.budget.emergency }}</span>
                  </div>
                </div>
                
                <div 
                  v-if="planResult.budget.totalBudget" 
                  class="total-budget"
                >
                  <el-divider />
                  <h4>总预算: {{ planResult.budget.totalBudget }}</h4>
                </div>
              </el-card>
            </div>

            <!-- 附加信息：最佳时间 / 天气 / 文化 -->
            <div class="extra-section" v-if="planResult.bestTime || planResult.weather || planResult.culture">
              <el-card>
                <template #header>
                  <span>旅行信息</span>
                </template>
                <p v-if="planResult.bestTime"><strong>最佳时间：</strong>{{ planResult.bestTime }}</p>
                <p v-if="planResult.weather"><strong>天气：</strong>{{ planResult.weather }}</p>
                <p v-if="planResult.culture"><strong>文化注意事项：</strong>{{ planResult.culture }}</p>
              </el-card>
            </div>

            <!-- 紧急信息 -->
            <div class="emergency-section" v-if="planResult.emergency && (planResult.emergency.contacts || planResult.emergency.hospitals || planResult.emergency.embassy)">
              <el-card>
                <template #header>
                  <span>紧急信息</span>
                </template>
                <p v-if="planResult.emergency.contacts"><strong>联系方式：</strong>{{ planResult.emergency.contacts }}</p>
                <p v-if="planResult.emergency.hospitals"><strong>医院：</strong>{{ planResult.emergency.hospitals }}</p>
                <p v-if="planResult.emergency.embassy"><strong>领事馆：</strong>{{ planResult.emergency.embassy }}</p>
              </el-card>
            </div>

            <!-- 行李清单 -->
            <div class="packing-section" v-if="planResult.packing && planResult.packing.length">
              <el-card>
                <template #header>
                  <span>行李清单</span>
                </template>
                <ul>
                  <li v-for="(item, i) in planResult.packing" :key="i">{{ item }}</li>
                </ul>
              </el-card>
            </div>

            <!-- 实用贴士 -->
            <div class="tips-section" v-if="planResult.tips && planResult.tips.length">
              <el-card>
                <template #header>
                  <span>实用贴士</span>
                </template>
                
                <ul>
                  <li v-for="(tip, index) in planResult.tips" :key="index">
                    {{ tip }}
                  </li>
                </ul>
              </el-card>
            </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 加载状态 -->
      <div class="loading-section" v-if="generating">
        <el-result
          icon="loading"
          title="AI正在为您规划行程"
          sub-title="请稍等片刻..."
        >
          <template #extra>
            <el-progress 
              :percentage="progress" 
              :status="progressStatus"
              :indeterminate="true"
            />
          </template>
        </el-result>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Microphone, MagicStick } from '@element-plus/icons-vue'
import { aiService } from '@/lib/ai'
import { useTravelStore } from '@/stores/travel'
import { useUserStore } from '@/stores/user'
// 使用统一的AI服务，支持Qwen3-max模型
import PlanMap from '@/components/PlanMap.vue'
import { xfyunClient } from '@/lib/xfyun'
import { voiceRecognition } from '@/lib/voice'

const userInput = ref('')
const isListening = ref(false)
const voiceResult = ref('')
const voiceLoading = ref(false)
const generating = ref(false)
const planResult = ref(null)
const progress = ref(0)
const progressStatus = ref('')
const travelStore = useTravelStore()
const userStore = useUserStore()

const quickOptions = [
  '日本东京5日游',
  '泰国普吉岛7日度假',
  '北京文化3日游',
  '上海都市周末游',
  '云南丽江大理6日游'
]

const toggleVoiceInput = async () => {
  try {
    if (isListening.value) {
      // 停止监听（优先关闭讯飞，若未启动则关闭浏览器识别）
      try { await xfyunClient.stop() } catch {}
      try { voiceRecognition.stopListening() } catch {}
      isListening.value = false
      voiceLoading.value = false
      ElMessage.info('语音输入已停止')
      return
    }

    // 开始监听（优先使用讯飞IAT，后端未配置时回退到浏览器识别）
    isListening.value = true
    voiceLoading.value = true

    xfyunClient.onResult = (text) => {
      // 动态修正会多次回调，显示最新文本
      voiceResult.value = text
      userInput.value = text
    }
    xfyunClient.onError = (msg) => {
      console.warn('讯飞识别错误:', msg)
    }
    try {
      await xfyunClient.start()
      voiceLoading.value = false
      ElMessage.success('已开始语音识别（讯飞）')
    } catch (e) {
      // 后端未配置或连接失败时，回退到浏览器Web Speech API
      console.warn('讯飞未可用，回退到浏览器识别:', e?.message || e)
      if (voiceRecognition.isSupported()) {
        voiceRecognition.onResult = (text) => {
          voiceResult.value = text
          userInput.value = text
          isListening.value = false
          voiceLoading.value = false
          ElMessage.success('语音识别成功')
        }
        voiceRecognition.onError = (err) => {
          voiceLoading.value = false
          isListening.value = false
          ElMessage.error(`语音识别错误: ${err}`)
        }
        const started = voiceRecognition.startListening()
        if (!started) {
          throw new Error('浏览器不支持语音识别或未授予麦克风权限')
        }
        voiceLoading.value = false
        ElMessage.info('已开始语音识别（浏览器）')
      } else {
        voiceLoading.value = false
        isListening.value = false
        ElMessage.error('语音识别不可用，请检查讯飞配置或浏览器权限')
      }
    }
  } catch (error) {
    console.error('语音输入启动失败:', error)
    voiceLoading.value = false
    isListening.value = false
    ElMessage.error(error?.message || '语音输入启动失败')
  }
}

const applyQuickOption = (option) => {
  userInput.value = option
}

const generatePlan = async () => {
  if (!userInput.value.trim()) {
    ElMessage.warning('请输入旅行需求')
    return
  }

  generating.value = true
  planResult.value = null
  progress.value = 0
  progressStatus.value = ''
  
  // 进度更新（展示等待过程）
  const progressInterval = setInterval(() => {
    if (progress.value < 90) {
      progress.value += 10
    }
  }, 500)

  // 在 try/catch 外声明，便于异常回退时访问
  let options = {}

  try {
    // 使用AI服务生成旅行计划
    // 提取可能的目的地和天数信息
    const inputText = userInput.value;
    const destinationMatch = inputText.match(/(?:去|到|前往|游览|游玩|旅游|旅行)[^，。,\.]*?([\u4e00-\u9fa5]+市|[\u4e00-\u9fa5]+县|[\u4e00-\u9fa5]{2,})/);
    const durationMatch = inputText.match(/(\d+)[天日]/);
    
    if (destinationMatch && destinationMatch[1]) {
      options.destination = destinationMatch[1];
      console.log('检测到目的地:', options.destination);
    } else {
      // 尝试从文本中提取可能的城市名称（扩展支持云南大理等）
      const cityNames = ['北京','上海','广州','深圳','杭州','南京','成都','重庆','西安','三亚','厦门','苏州','武汉','长沙','青岛','昆明','丽江','大理','香格里拉'];
      for (const city of cityNames) {
        if (inputText.includes(city)) {
          options.destination = city;
          console.log('从文本中提取到目的地:', options.destination);
          break;
        }
      }
      // 进一步尝试匹配不带动词的地名（如“云南大理” → 大理）
      if (!options.destination) {
        const looseMatch = inputText.match(/([\u4e00-\u9fa5]{2,})(?:市|县|州)?/);
        if (looseMatch && looseMatch[1]) {
          // 对“云南大理”等复合地名，优先取末尾词
          const composite = looseMatch[0];
          if (composite.includes('云南') && composite.includes('大理')) {
            options.destination = '大理';
          } else {
            options.destination = looseMatch[1];
          }
          console.log('宽松匹配提取到目的地:', options.destination);
        }
      }
    }
    
    if (durationMatch && durationMatch[1]) {
      options.duration = parseInt(durationMatch[1]);
      console.log('检测到天数:', options.duration);
    } else if (inputText.includes('周末')) {
      options.duration = 2;
      console.log('检测到周末游，设置天数为:', options.duration);
    } else if (inputText.includes('一周') || inputText.includes('7天')) {
      options.duration = 7;
      console.log('检测到一周游，设置天数为:', options.duration);
    }
    
    console.log('调用AI服务生成行程计划，选项:', options);
    const result = await aiService.generateTravelPlan(userInput.value, options);

    // 输出返回结果结构，便于诊断
    console.group('AI生成计划结果')
    console.log('返回数据类型:', typeof result)
    console.log('是否包含结构化内容:', {
      overview: !!result?.overview,
      days: Array.isArray(result?.days) ? result.days.length : 0,
      budget: !!result?.budget,
      tips: Array.isArray(result?.tips) ? result.tips.length : 0
    })
    console.log('完整数据:')
    console.dir(result, { depth: null })
    console.groupEnd()

    const normalized = normalizePlanResult(result, options, userInput.value)
    planResult.value = normalized

    // 已移除本地缓存：不再写入 lastTravelPlan

    progress.value = 100
    progressStatus.value = 'success'
    ElMessage.success('行程生成成功！')
  } catch (error) {
    console.error('生成行程失败:', error)
    const isDev = window.location.hostname === 'localhost'
    const isTimeout = (error?.code === 'ECONNABORTED' || (typeof error?.message === 'string' && error.message.includes('超时')))
    // 本地开发环境：任意错误均回退到模拟行程，确保页面可用
    if (isDev && (isTimeout || true)) {
      const mock = aiService._getMockTravelPlan(options.destination || '南京', options.duration || 3)
      const normalized = normalizePlanResult(mock, options, userInput.value)
      planResult.value = normalized
      // 已移除本地缓存：不再写入 lastTravelPlan（即使使用本地模拟行程）
      progress.value = 100
      progressStatus.value = 'success'
      ElMessage.warning(isTimeout ? 'AI请求超时，已使用本地模拟行程' : 'AI服务不可用，已使用本地模拟行程')
    } else {
      progressStatus.value = 'exception'
      ElMessage.error(error?.message || '生成行程失败，请重试')
    }
  } finally {
    clearInterval(progressInterval)
    generating.value = false
  }
}

function normalizePlanResult(result, options = {}, inputText = '') {
  let src = result
  if (typeof src === 'string') {
    try { src = JSON.parse(src) } catch { src = { rawResponse: src } }
  }
  const destination = (src?.destination || options.destination || '').toString()
  const duration = Number(src?.duration) || (Array.isArray(src?.days) ? src.days.length : (Number(options.duration) || 3))
  const overview = (src?.overview || `${destination || '目的地'}行程概览`).toString()
  const geo = src?.geo && typeof src.geo === 'object' ? src.geo : null
  const ensureStr = (v) => (typeof v === 'string' ? v : (v == null ? '' : String(v)))
  const ensureArrStr = (arr) => Array.isArray(arr) ? arr.map(ensureStr) : []
  // 规避将整段用户输入误填充到地点/活动字段的情况
  const sanitizeField = (s) => {
    const text = ensureStr(s).trim()
    if (!text) return ''
    const input = ensureStr(inputText).trim()
    // 如果字段与用户输入完全一致或明显包含整段描述，则丢弃
    const looksLikeFullInput = input && (text === input || (input.length >= 12 && text.includes(input)))
    // 过长/包含多句的内容也视为不合格地点
    const tooLong = text.length > 80
    const hasSentencePunct = /[。！？；\n]/.test(text)
    return (looksLikeFullInput || tooLong || hasSentencePunct) ? '' : text
  }

  const buildEmptyDay = (idx) => ({
    day: idx + 1,
    title: `第${idx + 1}天`,
    date: '',
    morning: { time: '', activity: '', location: '', cost: '', tips: '' },
    afternoon: { time: '', activity: '', location: '', cost: '', tips: '' },
    evening: { time: '', activity: '', location: '', cost: '', tips: '' },
    accommodation: { name: '', type: '', location: '', price: '', features: '' },
    transport: '',
    dailyBudget: ''
  })

  const days = Array.isArray(src?.days) && src.days.length
    ? src.days.map((d, i) => ({
        day: Number(d?.day) || (i + 1),
        title: ensureStr(d?.title || `第${(Number(d?.day) || (i + 1))}天`),
        date: ensureStr(d?.date),
        morning: {
          time: ensureStr(d?.morning?.time),
          activity: sanitizeField(d?.morning?.activity),
          location: sanitizeField(d?.morning?.location),
          cost: ensureStr(d?.morning?.cost),
          tips: ensureStr(d?.morning?.tips),
          lng: Number(d?.morning?.lng ?? d?.morning?.lon ?? d?.morning?.longitude ?? d?.morning?.coords?.lng ?? d?.morning?.geo?.lng) || undefined,
          lat: Number(d?.morning?.lat ?? d?.morning?.latitude ?? d?.morning?.coords?.lat ?? d?.morning?.geo?.lat) || undefined
        },
        afternoon: {
          time: ensureStr(d?.afternoon?.time),
          activity: sanitizeField(d?.afternoon?.activity),
          location: sanitizeField(d?.afternoon?.location),
          cost: ensureStr(d?.afternoon?.cost),
          tips: ensureStr(d?.afternoon?.tips),
          lng: Number(d?.afternoon?.lng ?? d?.afternoon?.lon ?? d?.afternoon?.longitude ?? d?.afternoon?.coords?.lng ?? d?.afternoon?.geo?.lng) || undefined,
          lat: Number(d?.afternoon?.lat ?? d?.afternoon?.latitude ?? d?.afternoon?.coords?.lat ?? d?.afternoon?.geo?.lat) || undefined
        },
        evening: {
          time: ensureStr(d?.evening?.time),
          activity: sanitizeField(d?.evening?.activity),
          location: sanitizeField(d?.evening?.location),
          cost: ensureStr(d?.evening?.cost),
          tips: ensureStr(d?.evening?.tips),
          lng: Number(d?.evening?.lng ?? d?.evening?.lon ?? d?.evening?.longitude ?? d?.evening?.coords?.lng ?? d?.evening?.geo?.lng) || undefined,
          lat: Number(d?.evening?.lat ?? d?.evening?.latitude ?? d?.evening?.coords?.lat ?? d?.evening?.geo?.lat) || undefined
        },
        accommodation: {
          name: ensureStr(d?.accommodation?.name),
          type: ensureStr(d?.accommodation?.type),
          location: sanitizeField(d?.accommodation?.location),
          price: ensureStr(d?.accommodation?.price),
          features: ensureStr(d?.accommodation?.features),
          lng: Number(d?.accommodation?.lng ?? d?.accommodation?.lon ?? d?.accommodation?.longitude ?? d?.accommodation?.coords?.lng ?? d?.accommodation?.geo?.lng) || undefined,
          lat: Number(d?.accommodation?.lat ?? d?.accommodation?.latitude ?? d?.accommodation?.coords?.lat ?? d?.accommodation?.geo?.lat) || undefined
        },
        transport: ensureStr(d?.transport),
        dailyBudget: ensureStr(d?.dailyBudget)
      }))
    : Array.from({ length: duration }, (_, i) => buildEmptyDay(i))

  const budget = {
    transportation: {
      flight: ensureStr(src?.budget?.transportation?.flight),
      local: ensureStr(src?.budget?.transportation?.local),
      total: ensureStr(src?.budget?.transportation?.total)
    },
    accommodation: {
      perNight: ensureStr(src?.budget?.accommodation?.perNight),
      totalNights: ensureStr(src?.budget?.accommodation?.totalNights),
      total: ensureStr(src?.budget?.accommodation?.total)
    },
    meals: {
      perDay: ensureStr(src?.budget?.meals?.perDay),
      total: ensureStr(src?.budget?.meals?.total)
    },
    activities: {
      tickets: ensureStr(src?.budget?.activities?.tickets),
      entertainment: ensureStr(src?.budget?.activities?.entertainment),
      total: ensureStr(src?.budget?.activities?.total)
    },
    shopping: ensureStr(src?.budget?.shopping),
    emergency: ensureStr(src?.budget?.emergency),
    totalBudget: ensureStr(src?.budget?.totalBudget)
  }

  return {
    destination,
    geo,
    duration,
    overview,
    days,
    budget,
    tips: ensureArrStr(src?.tips),
    bestTime: ensureStr(src?.bestTime),
    weather: ensureStr(src?.weather),
    culture: ensureStr(src?.culture),
    emergency: {
      contacts: ensureStr(src?.emergency?.contacts),
      hospitals: ensureStr(src?.emergency?.hospitals),
      embassy: ensureStr(src?.emergency?.embassy)
    },
    packing: ensureArrStr(src?.packing),
    rawResponse: typeof src?.rawResponse === 'string' ? src.rawResponse : ''
  }
}

const savePlan = async () => {
  if (!planResult.value) {
    ElMessage.warning('没有可保存的行程')
    return
  }

  try {
    // 未登录时提醒登录
    if (!userStore.isLoggedIn) {
      ElMessage.warning('请先登录后再保存行程')
      return
    }

    // 保存到后端（Supabase）
    const titleBase = planResult.value?.overview?.split('\n')?.[0] || 'AI生成的行程'
    const tripData = {
      title: `${titleBase}`,
      destination: '',
      duration: planResult.value?.days?.length ? `${planResult.value.days.length}天` : '',
      budget: planResult.value?.budget?.totalBudget || '',
      user_input: userInput.value,
      plan_data: planResult.value
    }

    const result = await travelStore.createTrip(tripData)
    if (result?.success) {
      ElMessage.success('行程保存成功！')
      // 已移除本地缓存：保存成功后不再写入 localStorage
    } else {
      ElMessage.error('保存失败：' + (result?.error || '未知错误'))
    }
  } catch (error) {
    ElMessage.error('保存行程时发生错误')
  }
}

onMounted(() => {
  // 已移除本地缓存恢复：不再从 localStorage 读取 lastTravelPlan
})
</script>

<style scoped>
.planner-container {
  min-height: 100vh;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.planner-header {
  text-align: center;
  margin-bottom: 40px;
}

.planner-header h1 {
  font-size: 2.5rem;
  color: #2c3e50;
  margin-bottom: 10px;
}

.planner-header p {
  font-size: 1.2rem;
  color: #7f8c8d;
}

.planner-content {
  max-width: 1000px;
  margin: 0 auto;
}

.input-section {
  margin-bottom: 40px;
}

.input-card {
  background: white;
  padding: 30px;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.input-card h3 {
  margin-bottom: 20px;
  color: #2c3e50;
}

.voice-input {
  margin-bottom: 20px;
}

.voice-button {
  margin-bottom: 10px;
}

.recording-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #ff4757;
  font-weight: 500;
}

.pulse {
  width: 12px;
  height: 12px;
  background: #ff4757;
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { transform: scale(0.95); opacity: 0.7; }
  50% { transform: scale(1.1); opacity: 1; }
  100% { transform: scale(0.95); opacity: 0.7; }
}

.voice-result {
  margin-top: 10px;
}

.text-input {
  margin-bottom: 20px;
}

.quick-options {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 20px;
}

.quick-option {
  cursor: pointer;
  transition: all 0.3s ease;
}

.quick-option:hover {
  background: #667eea;
  color: white;
}

.generate-button {
  width: 100%;
  height: 50px;
  font-size: 1.1rem;
  background: linear-gradient(45deg, #667eea, #764ba2);
  border: none;
}

.result-section {
  margin-top: 40px;
}

.result-card {
  background: white;
  padding: 30px;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.split-layout {
  display: flex;
  gap: 20px;
}

.map-pane {
  flex: 2;
}

.details-pane {
  flex: 1;
  display: flex;
}

.plan-details {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.day-content {
  padding: 10px;
}

.time-slot {
  margin-bottom: 15px;
}

.time-slot h4 {
  color: #667eea;
  margin-bottom: 5px;
}

.budget-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.budget-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  border-bottom: 1px solid #eee;
}

.budget-label {
  font-weight: 500;
  color: #2c3e50;
}

.budget-value {
  color: #27ae60;
  font-weight: 600;
}

.total-budget {
  margin-top: 15px;
  text-align: center;
}

.total-budget h4 {
  color: #e74c3c;
  font-size: 1.2rem;
}

.tips-section ul {
  padding-left: 20px;
}

.tips-section li {
  margin-bottom: 8px;
  color: #7f8c8d;
}

.loading-section {
  text-align: center;
  padding: 60px 0;
}

@media (max-width: 768px) {
  .planner-container {
    padding: 10px;
  }
  
  .planner-header h1 {
    font-size: 2rem;
  }
  
  .input-card {
    padding: 20px;
  }
  
  .quick-options {
    justify-content: center;
  }

  .split-layout {
    flex-direction: column;
  }
}
</style>