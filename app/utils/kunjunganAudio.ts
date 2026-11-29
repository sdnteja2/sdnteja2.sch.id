/**
 * Suara langkah kaki untuk mode Jelajah, dibuat langsung dengan Web Audio (tanpa file audio).
 * Satu langkah = semburan derau pendek yang disaring; di dalam ruangan (lantai granit) nadanya lebih tinggi
 * dan tajam, di halaman paving lebih rendah.
 *
 * AudioContext baru dibuat pada langkah pertama, yang selalu terjadi setelah interaksi pengguna
 * (tombol keyboard atau joystick), jadi tidak terblokir aturan autoplay browser.
 */
export class KunjunganFootsteps {
  private ctx: AudioContext | null = null
  private noise: AudioBuffer | null = null
  private distance = 0

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return null
    if (!this.ctx) {
      this.ctx = new AudioContext()
      const length = Math.floor(this.ctx.sampleRate * 0.2)
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  /** Tambah jarak tempuh; bunyikan langkah setiap satu ayunan kaki. */
  advance(meters: number, indoor: boolean, running: boolean) {
    if (meters <= 0) return
    this.distance += meters
    const stride = running ? 1.0 : 0.7
    if (this.distance >= stride) {
      this.distance = 0
      this.play(indoor, running)
    }
  }

  private play(indoor: boolean, running: boolean) {
    const ctx = this.ensure()
    if (!ctx || !this.noise) return
    const t = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.playbackRate.value = 0.85 + Math.random() * 0.3

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = (indoor ? 1500 : 650) * (0.9 + Math.random() * 0.2)
    filter.Q.value = indoor ? 1.4 : 0.8

    const gain = ctx.createGain()
    const peak = running ? 0.32 : 0.22
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (indoor ? 0.09 : 0.14))

    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(t)
    source.stop(t + 0.16)
  }

  reset() {
    this.distance = 0
  }

  dispose() {
    void this.ctx?.close()
    this.ctx = null
    this.noise = null
  }
}
