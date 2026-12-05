class RetroSounds {
  private audioContext: AudioContext | null = null
  private enabled: boolean = false

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext()
    }
    return this.audioContext
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (typeof window !== 'undefined') {
      localStorage.setItem('200model8-sounds', enabled ? 'true' : 'false')
    }
  }

  isEnabled(): boolean {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('200model8-sounds')
      this.enabled = saved === 'true'
    }
    return this.enabled
  }

  playKeyClick() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext()
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()

      oscillator.connect(gain)
      gain.connect(ctx.destination)

      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(800, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.03)

      gain.gain.setValueAtTime(0.03, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.03)
    } catch {}
  }

  playSendBeep() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext()
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()

      oscillator.connect(gain)
      gain.connect(ctx.destination)

      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(600, ctx.currentTime)
      oscillator.frequency.setValueAtTime(800, ctx.currentTime + 0.05)
      oscillator.frequency.setValueAtTime(1000, ctx.currentTime + 0.1)

      gain.gain.setValueAtTime(0.05, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.15)
    } catch {}
  }

  playReceiveBlip() {
    if (!this.enabled) return
    try {
      const ctx = this.getContext()
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()

      oscillator.connect(gain)
      gain.connect(ctx.destination)

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(1200, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1)

      gain.gain.setValueAtTime(0.04, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.1)
    } catch {}
  }
}

export const retroSounds = new RetroSounds()
