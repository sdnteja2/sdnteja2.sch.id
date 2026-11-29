import { Box3, Vector3, type Mesh, type Object3D, type PerspectiveCamera } from 'three'

/** Ukuran tubuh pengunjung pada mode jalan (meter). */
const EYE_HEIGHT = 1.55
const BODY_HEIGHT = 1.7
const BODY_RADIUS = 0.29
/** Tinggi maksimum yang bisa dinaiki tanpa tangga (lantai teras 0,43 m dari halaman). */
const STEP_HEIGHT = 0.43
const WALK_SPEED = 2.2
const RUN_SPEED = 4.5
const TURN_SPEED = 2.2
const DOOR_OPEN_DISTANCE = 2.4
const DOOR_CLOSE_DISTANCE = 3.2
const DOOR_SPEED = 2.2
const MAX_PITCH = 1.3
/** Batas tanah model (Three.js: x = timur, z = selatan). */
const WORLD_BOUNDS = { minX: -44, maxX: 44, minZ: -49, maxZ: 59 }

/** Objek yang tidak menghalangi jalan: atap, plafon, daun pohon, teks papan nama. */
const IGNORED_NAME = /Roof|Ceiling|Canopy|SignText|Flag_/
/** Objek peneduh: bila salah satunya ada di atas kepala, pengunjung dianggap di dalam ruangan/di bawah atap. */
const COVER_NAME = /Roof|Ceiling|PorticoCanopy/

interface WalkDoor {
  hinge: Object3D
  angle: number
  room: string
  x: number
  z: number
  open: number
  target: number
}

export interface WalkInput {
  forward: number
  strafe: number
  turn: number
  run: boolean
}

export interface WalkSpawn {
  position: [number, number]
  yaw: number
}

/**
 * Logika mode jalan (sudut pandang orang) tanpa karakter.
 *
 * Penghalang diambil dari kotak pembatas (AABB) setiap mesh model. Semua gedung diputar kelipatan 90°,
 * jadi AABB dinding sudah pas. Perabot yang digabung per gedung membawa daftar kotak penghalangnya
 * sendiri lewat `userData.colliders` (diekspor dari Blender). Daun pintu tidak menghalangi karena
 * pintu terbuka otomatis saat didekati.
 */
export class KunjunganWalker {
  private boxes: Float32Array
  private boxCount: number
  private covers: Float32Array
  private doors: WalkDoor[] = []
  private zones: { room: string, box: [number, number, number, number, number, number] }[] = []
  private feet = new Vector3()
  private eyeY = EYE_HEIGHT
  yaw = 0
  pitch = 0
  /** Nama ruangan dari pintu terdekat (kosong bila tidak dekat pintu). */
  nearbyRoom = ''
  /** Sedang berada di bawah atap/plafon. */
  covered = false
  /** Jarak yang benar-benar ditempuh pada langkah simulasi terakhir (meter). */
  lastMoved = 0

  /** Posisi kaki di bidang tanah dan arah pandang, untuk peta mini. */
  get pose() {
    return { x: this.feet.x, z: this.feet.z, yaw: this.yaw }
  }

  constructor(model: Object3D) {
    model.updateMatrixWorld(true)
    const list: number[] = []
    const doorParts = new Set<Object3D>()
    const hingePos = new Vector3()

    // Zona ruangan (Empty kubus ±1 dari Blender): kotak dunia = sudut kubus x matrixWorld
    const zoneBox = new Box3()
    const zoneCorner = new Vector3()
    model.traverse((obj) => {
      if (!obj.userData?.room_zone) return
      zoneBox.makeEmpty()
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) zoneBox.expandByPoint(zoneCorner.set(sx, sy, sz).applyMatrix4(obj.matrixWorld))
        }
      }
      this.zones.push({ room: String(obj.userData.room || ''), box: [zoneBox.min.x, zoneBox.min.y, zoneBox.min.z, zoneBox.max.x, zoneBox.max.y, zoneBox.max.z] })
    })

    model.traverse((obj) => {
      if (!obj.userData?.door) return
      obj.getWorldPosition(hingePos)
      this.doors.push({
        hinge: obj,
        angle: Number(obj.userData.open_angle) || 0,
        room: String(obj.userData.room || ''),
        x: hingePos.x,
        z: hingePos.z,
        open: 0,
        target: 0
      })
      obj.traverse(child => doorParts.add(child))
    })

    const box = new Box3()
    const corner = new Vector3()
    const coverList: number[] = []
    model.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh || doorParts.has(mesh)) return
      const names = `${mesh.name} ${mesh.parent?.name ?? ''}`
      if (COVER_NAME.test(names)) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld)
        coverList.push(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z)
      }
      if (IGNORED_NAME.test(names)) return

      const colliders = mesh.userData?.colliders as number[] | undefined
      if (Array.isArray(colliders)) {
        // Perabot: kotak dalam koordinat lokal Blender (x, y, z) -> Three.js (x, z, -y)
        for (let i = 0; i + 5 < colliders.length; i += 6) {
          const [x0, y0, z0, x1, y1, z1] = colliders.slice(i, i + 6) as [number, number, number, number, number, number]
          box.makeEmpty()
          for (const bx of [x0, x1]) {
            for (const by of [y0, y1]) {
              for (const bz of [z0, z1]) {
                box.expandByPoint(corner.set(bx, bz, -by).applyMatrix4(mesh.matrixWorld))
              }
            }
          }
          list.push(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z)
        }
        return
      }

      // Mesh perabot gabungan lain (per material) sudah terwakili oleh daftar collider di atas
      if (/Perabot/.test(mesh.name)) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld)
      list.push(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z)
    })

    this.boxes = new Float32Array(list)
    this.boxCount = list.length / 6
    this.covers = new Float32Array(coverList)
  }

  private isCovered(x: number, z: number, headY: number): boolean {
    const c = this.covers
    for (let o = 0; o < c.length; o += 6) {
      if (c[o + 1]! > headY && x >= c[o]! && x <= c[o + 3]! && z >= c[o + 2]! && z <= c[o + 5]!) return true
    }
    return false
  }

  /** Pindahkan pengunjung ke titik awal tanpa animasi. */
  spawn(spawn: WalkSpawn, camera: PerspectiveCamera) {
    const [x, z] = spawn.position
    // Cari lantai dari tanah ke atas (naik anak tangga), jangan dari atas agar tidak mendarat di atap
    let y = 0
    for (let i = 0; i < 6; i++) y = this.floorAt(x, z, y)
    this.feet.set(x, y, z)
    this.covered = this.isCovered(x, z, y + BODY_HEIGHT)
    this.eyeY = this.feet.y + EYE_HEIGHT
    this.yaw = spawn.yaw
    this.pitch = -0.05
    this.applyCamera(camera)
  }

  /** Tinggi lantai tertinggi di bawah titik (x, z) yang masih bisa dipijak dari ketinggian kaki sekarang. */
  private floorAt(x: number, z: number, feetY: number): number {
    const b = this.boxes
    const limit = feetY + STEP_HEIGHT
    let best = -Infinity
    for (let i = 0; i < this.boxCount; i++) {
      const o = i * 6
      const top = b[o + 4]!
      if (top > limit || top <= best) continue
      if (x >= b[o]! && x <= b[o + 3]! && z >= b[o + 2]! && z <= b[o + 5]!) best = top
    }
    return best === -Infinity ? 0 : best
  }

  private blocked(x: number, z: number, feetY: number): boolean {
    if (x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || z < WORLD_BOUNDS.minZ || z > WORLD_BOUNDS.maxZ) return true
    const b = this.boxes
    const lo = feetY + STEP_HEIGHT
    const hi = feetY + BODY_HEIGHT
    const r = BODY_RADIUS
    for (let i = 0; i < this.boxCount; i++) {
      const o = i * 6
      if (b[o + 4]! <= lo || b[o + 1]! >= hi) continue
      if (x + r > b[o]! && x - r < b[o + 3]! && z + r > b[o + 2]! && z - r < b[o + 5]!) return true
    }
    return false
  }

  /** Tambah sudut pandang dari gerakan seret (piksel). */
  look(dx: number, dy: number) {
    this.yaw -= dx * 0.0035
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch - dy * 0.0035))
  }

  /**
   * Jalankan satu langkah simulasi. Mengembalikan true bila tampilan berubah dan perlu digambar ulang.
   */
  update(dt: number, input: WalkInput, camera: PerspectiveCamera): boolean {
    let changed = false
    if (input.turn !== 0) {
      this.yaw -= input.turn * TURN_SPEED * dt
      changed = true
    }

    const speed = input.run ? RUN_SPEED : WALK_SPEED
    let mx = 0
    let mz = 0
    if (input.forward !== 0 || input.strafe !== 0) {
      const sin = Math.sin(this.yaw)
      const cos = Math.cos(this.yaw)
      // Maju = arah pandang kamera (-sin, -cos); kanan = (cos, -sin)
      mx = (-sin * input.forward + cos * input.strafe) * speed * dt
      mz = (-cos * input.forward - sin * input.strafe) * speed * dt
    }

    this.lastMoved = 0
    if (mx !== 0 || mz !== 0) {
      const startX = this.feet.x
      const startZ = this.feet.z
      // Pecah langkah panjang agar tidak menembus dinding tipis
      const steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.1))
      for (let s = 0; s < steps; s++) {
        const nx = this.feet.x + mx / steps
        if (!this.blocked(nx, this.feet.z, this.feet.y)) this.feet.x = nx
        const nz = this.feet.z + mz / steps
        if (!this.blocked(this.feet.x, nz, this.feet.y)) this.feet.z = nz
        this.feet.y = this.floorAt(this.feet.x, this.feet.z, this.feet.y)
      }
      this.lastMoved = Math.hypot(this.feet.x - startX, this.feet.z - startZ)
      this.covered = this.isCovered(this.feet.x, this.feet.z, this.feet.y + BODY_HEIGHT)
      changed = true
    }

    // Tinggi mata mengikuti lantai dengan halus (naik tangga / turun teras)
    const targetEye = this.feet.y + EYE_HEIGHT
    if (Math.abs(targetEye - this.eyeY) > 0.002) {
      this.eyeY += (targetEye - this.eyeY) * Math.min(1, dt * 10)
      changed = true
    }

    if (this.updateDoors(dt)) changed = true
    this.applyCamera(camera)
    return changed
  }

  private updateDoors(dt: number): boolean {
    let changed = false
    let nearest = ''
    let nearestDist = DOOR_CLOSE_DISTANCE
    for (const door of this.doors) {
      const dist = Math.hypot(door.x - this.feet.x, door.z - this.feet.z)
      if (dist < DOOR_OPEN_DISTANCE) door.target = 1
      else if (dist > DOOR_CLOSE_DISTANCE) door.target = 0
      if (dist < nearestDist && door.room) {
        nearestDist = dist
        nearest = door.room
      }
      if (door.open !== door.target) {
        const delta = DOOR_SPEED * dt
        door.open = door.target > door.open ? Math.min(door.target, door.open + delta) : Math.max(door.target, door.open - delta)
        // Gerak melambat di ujung (ease in-out)
        const eased = door.open * door.open * (3 - 2 * door.open)
        door.hinge.rotation.y = door.angle * eased
        changed = true
      }
    }
    // Di dalam ruangan: pakai nama ruangan itu, bukan pintu terdekat (bisa saja pintu ruangan sebelah di balik dinding)
    const { x, y, z } = this.feet
    const inside = this.zones.find(({ box: b }) => x >= b[0] && x <= b[3] && z >= b[2] && z <= b[5] && y + 1 >= b[1] && y <= b[4])
    this.nearbyRoom = inside ? inside.room : nearest
    return changed
  }

  /** Tutup semua pintu seketika (dipakai saat kembali ke mode Lihat). */
  resetDoors() {
    for (const door of this.doors) {
      door.open = 0
      door.target = 0
      door.hinge.rotation.y = 0
    }
    this.nearbyRoom = ''
  }

  private applyCamera(camera: PerspectiveCamera) {
    camera.position.set(this.feet.x, this.eyeY, this.feet.z)
    camera.rotation.order = 'YXZ'
    camera.rotation.set(this.pitch, this.yaw, 0)
    camera.updateMatrixWorld()
  }
}
