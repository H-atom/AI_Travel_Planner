<template>
  <div class="plan-map">
    <div v-if="!amapKey" class="map-placeholder">
      缺少高德地图 Key。请在环境变量配置 `VITE_AMAP_KEY` 后刷新页面。
    </div>
    <div v-else ref="mapContainer" class="map-container"></div>
  </div>
</template>

<script setup>
import { onMounted, watch, ref } from 'vue'

const props = defineProps({
  plan: { type: Object, required: true }
})

const mapContainer = ref(null)
const map = ref(null)
const infoWindow = ref(null)
const geocoder = ref(null)
const amapKey = import.meta.env.VITE_AMAP_KEY || import.meta.env.VITE_AMAP_API_KEY

// 规范化城市名称：支持“云南大理”等复合写法，统一为“某某市”
function normalizeCityName(raw) {
  const s = (raw || '').trim()
  if (!s) return ''
  const municipalities = ['北京','上海','天津','重庆']
  for (const m of municipalities) {
    if (s.includes(m)) return m + '市'
  }
  if (s.includes('云南') && s.includes('大理')) return '大理市'
  const m = s.match(/[\u4e00-\u9fa5]{2,}(?:市|县|州)?$/)
  let base = m ? m[0] : s
  base = base.replace(/(市|县|州)$/,'')
  if (!base.endsWith('市') && !base.endsWith('县')) base += '市'
  return base
}

// 存储已渲染的标记以便自适应视野
const markersRef = ref([])

// 加载高德地图脚本
const loadScript = (src) => new Promise((resolve, reject) => {
  const existing = document.querySelector(`script[src="${src}"]`)
  if (existing) {
    existing.addEventListener('load', () => resolve())
    existing.addEventListener('error', (e) => reject(e))
    if (window.AMap) resolve()
    return
  }
  const script = document.createElement('script')
  script.src = src
  script.async = true
  script.defer = true
  script.onload = () => resolve()
  script.onerror = (e) => reject(e)
  document.head.appendChild(script)
})

// 从行程计划中提取所有地点信息
function extractLocations(plan) {
  const items = []

  // days 兼容多种嵌套位置
  const days = Array.isArray(plan?.days)
    ? plan.days
    : Array.isArray(plan?.plan_data?.days)
      ? plan.plan_data.days
      : Array.isArray(plan?.itinerary?.days)
        ? plan.itinerary.days
        : []

  // 提取城市名称（用于地理编码优化）
  let cityName = ''
  const destRaw = plan?.destination || plan?.plan_data?.destination
  if (destRaw) {
    const destParts = String(destRaw).split(/[,，、]/)
    if (destParts.length > 0) {
      cityName = normalizeCityName(destParts[0])
    }
  }

  // 如果没有找到城市名称，尝试从第一天的地点中提取
  if (!cityName && days.length > 0) {
    const first = days[0]
    const firstDayLocation =
      first?.morning?.location || first?._morning?.location || first?.am?.location || first?.上午?.location ||
      first?.afternoon?.location || first?._afternoon?.location || first?.pm?.location || first?.下午?.location ||
      first?.evening?.location || first?._evening?.location || first?.night?.location || first?.晚上?.location
    if (firstDayLocation) {
      const locationParts = String(firstDayLocation).split(/[市县区]/)
      if (locationParts.length > 0) {
        cityName = locationParts[0] + '市'
      }
    }
  }

  // 辅助函数：获取时段对象，兼容不同命名
  const getSlotObj = (day, slot) => {
    if (!day) return null
    switch (slot) {
      case 'morning': return day.morning || day._morning || day.am || day['上午'] || null
      case 'afternoon': return day.afternoon || day._afternoon || day.pm || day['下午'] || null
      case 'evening': return day.evening || day._evening || day.night || day['晚上'] || null
      default: return null
    }
  }

  days.forEach((day, di) => {
    ;['morning','afternoon','evening'].forEach((slot) => {
      const s = getSlotObj(day, slot)
      if (!s) return

      const isLikelyPlace = (text) => {
        const s = String(text || '').trim()
        if (!s) return false
        // 简单启发式：不包含长句或明显用户描述词，长度适中
        if (s.length > 40) return false
        if (/[。！？；\n]/.test(s)) return false
        if (/我想|预算|喜欢|出发|旅行|安排|请|帮我|天数/.test(s)) return false
        // 至少包含2个中文字符或常见地点词
        const hasCn = /[\u4e00-\u9fa5]{2,}/.test(s)
        const hasPlaceHint = /(寺|湖|山|园|宫|馆|塔|路|桥|巷|城|古镇|广场|公园|博物院|景区|酒店|客栈)/.test(s)
        return hasCn || hasPlaceHint
      }

      const pushItem = (obj) => {
        if (!obj) return
        let loc = obj.location || ''
        if (!loc) {
          if (isLikelyPlace(obj.activity)) {
            loc = obj.activity
          } else if (isLikelyPlace(obj.name)) {
            loc = obj.name
          }
        }
        if (!loc) return
        items.push({
          title: day.title || `第${di + 1}天`,
          slot,
          time: obj.time || s.time,
          activity: obj.activity || obj.name || s.activity,
          location: loc,
          cost: obj.cost || s.cost,
          tips: obj.tips || s.tips,
          cityName,
          lng: obj.lng || obj.lon || obj.longitude || (obj.coords && obj.coords.lng) || (obj.geo && obj.geo.lng) ||
               s.lng || s.lon || s.longitude || (s.coords && s.coords.lng) || (s.geo && s.geo.lng),
          lat: obj.lat || obj.latitude || (obj.coords && obj.coords.lat) || (obj.geo && obj.geo.lat) ||
               s.lat || s.latitude || (s.coords && s.coords.lat) || (s.geo && s.geo.lat)
        })
      }

      // 支持时段对象为数组
      if (Array.isArray(s)) {
        s.forEach(entry => pushItem(entry))
        return
      }

      // 支持常见嵌套列表字段
      const listCandidates = [s.items, s.list, s.places, s.locations, s.attractions]
      const firstList = listCandidates.find(arr => Array.isArray(arr))
      if (firstList) {
        firstList.forEach(entry => pushItem(entry))
        return
      }

      // 常规单对象
      pushItem(s)
    })
    const acc = day?.accommodation || day?.hotel || day?.住宿
    const pushAcc = (obj) => {
      if (!obj) return
      const accLoc = obj.location || obj.name
      if (!accLoc) return
      items.push({
        title: day.title || `第${di + 1}天`,
        slot: 'accommodation',
        time: '',
        activity: obj.name || '住宿',
        location: accLoc,
        cost: obj.price,
        tips: obj.features,
        cityName,
        lng: obj.lng || obj.lon || obj.longitude || (obj.coords && obj.coords.lng) || (obj.geo && obj.geo.lng),
        lat: obj.lat || obj.latitude || (obj.coords && obj.coords.lat) || (obj.geo && obj.geo.lat)
      })
    }
    if (Array.isArray(acc)) {
      acc.forEach(h => pushAcc(h))
    } else if (acc && (acc.location || acc.name)) {
      pushAcc(acc)
    } else if (acc && (Array.isArray(acc.items) || Array.isArray(acc.list) || Array.isArray(acc.hotels) || Array.isArray(acc.accommodations))) {
      const list = acc.items || acc.list || acc.hotels || acc.accommodations
      list.forEach(h => pushAcc(h))
    }
  })

  console.log('[PlanMap] 提取到的行程地点:', items.length, '个, 目标城市:', cityName || '未知')
  return items
}

// 构建信息窗口内容
function buildInfoContent(item) {
  const slotMap = {
    morning: '🌅 上午',
    afternoon: '☀️ 下午',
    evening: '🌙 晚上',
    accommodation: '🏨 住宿'
  }
  return `
    <div style="font-size:13px; line-height:1.6; max-width:260px;">
      <div style="font-weight:600; color:#4c5bd5; margin-bottom:6px;">${slotMap[item.slot] || ''}｜${item.title}</div>
      ${item.time ? `<div><strong>时间：</strong>${item.time}</div>` : ''}
      ${item.activity ? `<div><strong>活动：</strong>${item.activity}</div>` : ''}
      ${item.location ? `<div><strong>地点：</strong>${item.location}</div>` : ''}
      ${item.cost ? `<div><strong>费用：</strong>${item.cost}</div>` : ''}
      ${item.tips ? `<div><strong>提示：</strong>${item.tips}</div>` : ''}
    </div>
  `
}

// 清除地图上的所有标记
function clearMap() {
  if (!map.value) return
  map.value.clearMap()
  markersRef.value = []
}

// 初始化地图
async function initMap() {
  if (!amapKey || !mapContainer.value) return
  
  console.log('开始初始化地图...')
  
  // 加载高德地图API和地理编码插件
  const src = `https://webapi.amap.com/maps?v=2.0&key=${amapKey}&plugin=AMap.Geocoder,AMap.CitySearch`
  try {
    await loadScript(src)
    if (!window.AMap) {
      console.error('高德地图API加载失败')
      return
    }
    
    // 创建地图实例，默认聚焦北京
    map.value = new AMap.Map(mapContainer.value, {
      viewMode: '2D',
      zoom: 11,
      center: [116.397428, 39.90923] // 北京天安门附近
    })
    
    // 尝试根据行程目的地设置地图中心
     if (props.plan?.destination) {
       // 使用地理编码服务定位目的地
       AMap.plugin('AMap.Geocoder', () => {
         const geocoder = new AMap.Geocoder({
           city: "全国", // 默认查询范围为全国
           radius: 1000 // 查询半径
         })
         
         // 对目的地进行地理编码
         const destination = props.plan.destination.split(/[,，、]/)[0].trim();
         const destForGeo = normalizeCityName(destination)
         geocoder.getLocation(destForGeo, (status, result) => {
           if (status === 'complete' && result.geocodes.length) {
             const lnglat = result.geocodes[0].location
             console.log('目的地坐标:', lnglat.lng, lnglat.lat)
             map.value.setZoomAndCenter(11, lnglat) // 设置缩放级别和中心点
           }
         })
       })
     }
    
    // 初始化地理编码服务
    AMap.plugin('AMap.Geocoder', () => {
      geocoder.value = new AMap.Geocoder({
        city: "全国", // 默认查询范围为全国
        radius: 1000 // 查询半径
      })
      
      // 地理编码服务初始化完成后，开始渲染地点
      console.log('地理编码服务初始化完成')
      renderLocations()
    })
    
    // 初始化信息窗口
    infoWindow.value = new AMap.InfoWindow({
      isCustom: false,
      offset: new AMap.Pixel(0, -30)
    })
    
    console.log('地图初始化完成')
  } catch (error) {
    console.error('地图初始化失败:', error)
  }
}

// 渲染所有地点标记
async function renderLocations() {
  if (!map.value || !geocoder.value || !props.plan) {
    console.error('地图或地理编码服务未初始化')
    return
  }
  
  // 如果计划提供了顶层坐标，优先使用之；否则回退地理编码目的地
  const topGeo = props.plan?.geo || props.plan?.plan_data?.geo
  if (topGeo?.lng && topGeo?.lat) {
    const lng = Number(topGeo.lng)
    const lat = Number(topGeo.lat)
    if (Number.isFinite(lng) && Number.isFinite(lat)) {
      console.log('使用计划顶层坐标居中:', lng, lat)
      map.value.setZoomAndCenter(11, [lng, lat])
    }
  } else if (props.plan?.destination || props.plan?.plan_data?.destination) {
    const rawDest = props.plan?.destination || props.plan?.plan_data?.destination
    const destination = String(rawDest).split(/[,，、]/)[0].trim()
    const destForGeo = normalizeCityName(destination)
    geocoder.value.getLocation(destForGeo, (status, result) => {
      if (status === 'complete' && result.geocodes.length) {
        const lnglat = result.geocodes[0].location
        console.log('根据新目的地居中:', lnglat.lng, lnglat.lat)
        map.value.setZoomAndCenter(11, lnglat)
      }
    })
  }

  // 清除现有标记
  clearMap()
  
  // 提取地点信息
  const items = extractLocations(props.plan)
  if (items.length === 0) {
    console.warn('没有找到可渲染的地点，使用目的地创建占位标记')
    // 若没有具体地点，尝试用顶层坐标或目的地中心打一个占位标记
    const topGeo = props.plan?.geo || props.plan?.plan_data?.geo
    if (topGeo?.lng && topGeo?.lat) {
      const lng = Number(topGeo.lng)
      const lat = Number(topGeo.lat)
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        const marker = new AMap.Marker({
          position: [lng, lat],
          title: props.plan?.destination || '目的地'
        })
        marker.setMap(map.value)
        markersRef.value.push(marker)
        map.value.setZoomAndCenter(11, [lng, lat])
        console.log('已使用顶层坐标添加占位标记并居中:', lng, lat)
      }
    } else if (props.plan?.destination || props.plan?.plan_data?.destination) {
      const rawDest = props.plan?.destination || props.plan?.plan_data?.destination
      const destination = String(rawDest).split(/[,，、]/)[0].trim()
      const destForGeo = normalizeCityName(destination)
      geocoder.value.getLocation(destForGeo, (status, result) => {
        if (status === 'complete' && result.geocodes.length) {
          const lnglat = result.geocodes[0].location
          const marker = new AMap.Marker({ position: lnglat, title: destForGeo })
          marker.setMap(map.value)
          markersRef.value.push(marker)
          map.value.setZoomAndCenter(11, lnglat)
          console.log('已使用目的地添加占位标记并居中:', lnglat.lng, lnglat.lat)
        } else {
          console.warn('目的地地理编码失败，未添加占位标记')
        }
      })
    } else {
      console.warn('无目的地信息，无法添加占位标记')
    }
    return
  }
  
  console.log('开始渲染地点，共', items.length, '个地点')
  
  // 跟踪标记和居中状态
  // 使用全局 ref 存储，便于缩放时更新
  let hasCentered = false
  let completedCount = 0
  
  // 处理每个地点
  for (let index = 0; index < items.length; index++) {
    const item = items[index]
    // 确定城市偏好，提高地理编码准确性
    const cityPreference = item.cityName || ''

    // 如果直接提供了经纬度，优先使用以避免地理编码不稳定
    if (item.lng && item.lat) {
      const lng = Number(item.lng)
      const lat = Number(item.lat)
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        const marker = new AMap.Marker({
          position: [lng, lat],
          title: item.activity || item.location
        })
      marker.setMap(map.value)
      markersRef.value.push(marker)
      if (!hasCentered) {
        map.value.setZoomAndCenter(13, [lng, lat])
        hasCentered = true
      }
      marker.on('mouseover', () => {
        infoWindow.value.setContent(buildInfoContent(item))
        infoWindow.value.open(map.value, marker.getPosition())
      })
      marker.on('mouseout', () => {
        infoWindow.value.close()
      })
      completedCount++
      // 若所有处理完成，触发自适应视野与更新图标尺寸
      if (completedCount === items.length) {
        setTimeout(() => {
          if (markersRef.value.length > 0) {
            map.value.setFitView(markersRef.value)
          }
        }, 100)
      }
      continue
      }
    }

    console.log(`[${index}] 开始地理编码:`, item.location, '城市偏好:', cityPreference)
    
    try {
      // 执行地理编码（使用局部地理编码器设置城市偏好）
      await new Promise(resolve => {
        const localGeocoder = new AMap.Geocoder({
          city: cityPreference || '全国',
          radius: 1000
        })
        // 为提高命中率，将城市偏好与地点名组合
        const queryText = cityPreference ? `${cityPreference} ${item.location}` : item.location
        localGeocoder.getLocation(queryText, (status, result) => {
          completedCount++
          
          console.log(`[${index}] 地理编码结果:`, status, 
                     '地点:', item.location, 
                     '结果数:', result?.geocodes?.length || 0)
          
          // 成功获取坐标
          if (status === 'complete' && result?.geocodes?.length) {
            // 使用第一个结果
            const lnglat = result.geocodes[0].location
            console.log(`[${index}] 获取到坐标:`, lnglat.lng, lnglat.lat, 
                       '地址:', result.geocodes[0].formattedAddress)
            
            // 创建默认样式标记
            const marker = new AMap.Marker({
              position: lnglat,
              title: item.activity || item.location
            })
            
            // 添加到地图
            marker.setMap(map.value)
            markersRef.value.push(marker)
            
            // 首个成功解析的点，立即居中到该位置
            if (!hasCentered) {
              console.log('首次居中到坐标:', lnglat.lng, lnglat.lat)
              map.value.setZoomAndCenter(13, lnglat)
              hasCentered = true
            }
            
            // 绑定鼠标事件
            marker.on('mouseover', () => {
              infoWindow.value.setContent(buildInfoContent(item))
              infoWindow.value.open(map.value, marker.getPosition())
            })
            
            marker.on('mouseout', () => {
              infoWindow.value.close()
            })
          }
          
          // 所有地点处理完成后，自适应视野
          if (completedCount === items.length) {
            console.log('所有地点处理完成，标记数量:', markersRef.value.length)
            
            // 延迟执行以确保所有标记都已添加到地图
            setTimeout(() => {
              if (markersRef.value.length > 0) {
                console.log('自适应视野到所有标记')
                map.value.setFitView(markersRef.value)
              }
            }, 100)
          }
          resolve()
        })
      })
    } catch (error) {
      console.error(`处理地点 "${item.location}" 时出错:`, error)
      completedCount++
    }
  }
}

// 组件挂载时初始化地图
onMounted(() => {
  initMap()
})

// 监听行程计划变化，重新渲染地点
watch(() => props.plan, () => {
  if (map.value && geocoder.value) {
    console.log('行程计划更新，重新渲染地点')
    renderLocations()
  }
}, { deep: true })
</script>

<style scoped>
.plan-map {
  width: 100%;
  height: 100%;
  position: relative;
}

.map-container {
  width: 100%;
  height: 100%;
}

.map-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f5f5;
  color: #666;
  font-size: 14px;
  text-align: center;
  padding: 20px;
}
</style>