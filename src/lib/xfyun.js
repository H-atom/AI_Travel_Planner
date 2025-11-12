// 讯飞语音听写 WebAPI 客户端（浏览器端）
// 采集麦克风PCM 16k单声道并通过WebSocket推送到讯飞IAT服务

class XfyunIatClient {
  constructor() {
    this.ws = null
    this.mediaStream = null
    this.audioContext = null
    this.processor = null
    this.sourceNode = null
    this.bufferQueue = []
    this.sendingTimer = null
    this.onResult = null
    this.onError = null
    this.isListening = false
    this.appId = null
    this.authUrl = null
  }

  async initConfig() {
    const res = await fetch('/api/voice/config')
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data?.message || `语音配置错误(HTTP ${res.status})`)
    }
    const data = await res.json()
    if (!data?.supported || !data?.authUrl) {
      throw new Error('后端未启用讯飞语音识别')
    }
    this.appId = data.appId
    this.authUrl = data.authUrl
  }

  async start() {
    try {
      await this.initConfig()
    } catch (e) {
      // 后端未配置时，抛错供上层回退到浏览器语音识别
      throw e
    }

    // 麦克风采集
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 })
    this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream)
    // 使用 ScriptProcessor 采样原始PCM（浏览器新标准为 AudioWorklet，这里为兼容用旧API）
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1)
    this.sourceNode.connect(this.processor)
    this.processor.connect(this.audioContext.destination)

    this.processor.onaudioprocess = (e) => {
      const input = e.inputBuffer.getChannelData(0)
      const pcm16 = this._floatTo16BitPCM(input)
      this.bufferQueue.push(pcm16)
    }

    // 建立WebSocket连接
    await this._connectWs()
    this.isListening = true

    // 定时推送数据帧
    this.sendingTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
      if (this.bufferQueue.length === 0) return

      const chunk = this.bufferQueue.shift()
      const audioB64 = this._arrayBufferToBase64(chunk.buffer)
      const frame = {
        data: {
          status: 1,
          format: 'audio/L16;rate=16000',
          encoding: 'raw',
          audio: audioB64
        }
      }
      this.ws.send(JSON.stringify(frame))
    }, 200)

    return true
  }

  async stop() {
    try {
      if (this.sendingTimer) {
        clearInterval(this.sendingTimer)
        this.sendingTimer = null
      }
      // 发送结束帧
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const endFrame = {
          data: {
            status: 2,
            format: 'audio/L16;rate=16000',
            encoding: 'raw',
            audio: ''
          }
        }
        this.ws.send(JSON.stringify(endFrame))
      }
    } catch {}
    this.isListening = false
    this._cleanupAudio()
    this._closeWs()
  }

  async _connectWs() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.authUrl)

      this.ws.onopen = () => {
        // 首帧（启动参数）
        const startFrame = {
          common: { app_id: this.appId },
          business: {
            language: 'zh_cn',
            domain: 'iat',
            accent: 'mandarin',
            vad_eos: 500,
            dwa: 'wpgs' // 开启动态修正
          },
          data: {
            status: 0,
            format: 'audio/L16;rate=16000',
            encoding: 'raw',
            audio: ''
          }
        }
        this.ws.send(JSON.stringify(startFrame))
        resolve(true)
      }

      this.ws.onmessage = (evt) => {
        try {
          const res = JSON.parse(evt.data)
          // 处理结果输出
          if (res.data && res.data.result) {
            const text = this._decodeResult(res.data.result)
            if (text && this.onResult) this.onResult(text)
          }
        } catch (err) {
          if (this.onError) this.onError(err.message || '识别结果解析失败')
        }
      }

      this.ws.onerror = (err) => {
        if (this.onError) this.onError('WebSocket错误')
        reject(err)
      }

      this.ws.onclose = () => {}
    })
  }

  _closeWs() {
    try {
      if (this.ws) {
        this.ws.close()
        this.ws = null
      }
    } catch {}
  }

  _cleanupAudio() {
    try {
      if (this.processor) {
        this.processor.disconnect()
        this.processor.onaudioprocess = null
        this.processor = null
      }
      if (this.sourceNode) {
        this.sourceNode.disconnect()
        this.sourceNode = null
      }
      if (this.audioContext) {
        this.audioContext.close()
        this.audioContext = null
      }
      if (this.mediaStream) {
        for (const track of this.mediaStream.getTracks()) track.stop()
        this.mediaStream = null
      }
      this.bufferQueue = []
    } catch {}
  }

  _floatTo16BitPCM(float32Array) {
    const buffer = new ArrayBuffer(float32Array.length * 2)
    const view = new DataView(buffer)
    let offset = 0
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, float32Array[i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    }
    return new Uint8Array(buffer)
  }

  _arrayBufferToBase64(buffer) {
    let binary = ''
    const bytes = new Uint8Array(buffer)
    const len = bytes.byteLength
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    return btoa(binary)
  }

  _decodeResult(result) {
    // 基于讯飞 wpgs 动态修正结果结构，拼接部分; 简化处理：取所有 ws/cw 的 w 合并
    try {
      const ws = result?.ws || []
      const text = ws.map(wi => (wi.cw || []).map(ci => ci.w).join('')).join('')
      return text
    } catch {
      return ''
    }
  }
}

export const xfyunClient = new XfyunIatClient()
export default XfyunIatClient