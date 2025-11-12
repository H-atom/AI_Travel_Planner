class VoiceRecognition {
  constructor() {
    this.recognition = null
    this.isListening = false
    this.onResult = null
    this.onError = null
    
    this.init()
  }

  init() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      this.recognition = new SpeechRecognition()
      
      this.recognition.continuous = false
      this.recognition.interimResults = false
      this.recognition.lang = 'zh-CN'
      
      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript
        if (this.onResult) {
          this.onResult(transcript)
        }
      }
      
      this.recognition.onerror = (event) => {
        if (this.onError) {
          this.onError(event.error)
        }
      }
      
      this.recognition.onend = () => {
        this.isListening = false
      }
    }
  }

  startListening() {
    if (this.recognition && !this.isListening) {
      try {
        this.recognition.start()
        this.isListening = true
        return true
      } catch (error) {
        console.error('语音识别启动失败:', error)
        return false
      }
    }
    return false
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop()
      this.isListening = false
    }
  }

  setLanguage(lang) {
    if (this.recognition) {
      this.recognition.lang = lang
    }
  }

  isSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  }
}

export const voiceRecognition = new VoiceRecognition()