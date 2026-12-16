<script setup lang="ts">
import { gsap } from 'gsap'
import type { Application } from 'pixi.js'
import { STORY_PAUSED } from '~/composables/useStoryPlayer'

const props = defineProps<{ times: number[]; myIndex: number }>()
const emit = defineEmits<{ landed: []; fallback: [] }>()

const host = ref<HTMLElement | null>(null)
const paused = inject(STORY_PAUSED, ref(false))

const CREAM = 0xf6f0e4
const ORANGE = 0xff5a1f
/** The field lands fastest-first over this many seconds. */
const RELEASE = 2.4
const FALL = 0.9
/** Below this average frame rate during the fall, swap to the static chart. */
const MIN_FPS = 28

let app: Application | null = null
let tl: gsap.core.Timeline | null = null
let disposed = false

onMounted(async () => {
  const el = host.value
  if (!el) return
  const { Application, Container, Graphics, Particle, ParticleContainer } = await import('pixi.js')

  const pixi = new Application()
  await pixi.init({
    resizeTo: el,
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
  })
  if (disposed) {
    pixi.destroy(true)
    return
  }
  app = pixi
  el.appendChild(pixi.canvas)
  pixi.canvas.setAttribute('aria-hidden', 'true')

  const W = el.clientWidth
  const H = el.clientHeight
  const layout = layoutField(props.times, W, H)
  const n = props.times.length

  const world = new Container()
  pixi.stage.addChild(world)

  const dotTexture = pixi.renderer.generateTexture(new Graphics().circle(0, 0, 16).fill(0xffffff))
  const scale = (layout.size * 0.92) / 32
  const field = new ParticleContainer({ dynamicProperties: { position: true } })
  const starts = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    // Everyone starts bunched in a corral above the frame, roughly in finish order.
    starts[i * 2] = W * (0.15 + 0.7 * Math.random())
    starts[i * 2 + 1] = -H * (0.1 + 0.9 * Math.random())
    field.addParticle(
      new Particle({
        texture: dotTexture,
        x: starts[i * 2]!,
        y: starts[i * 2 + 1]!,
        scaleX: scale,
        scaleY: scale,
        anchorX: 0.5,
        anchorY: 0.5,
        tint: CREAM,
      }),
    )
  }
  world.addChild(field)

  const mx = layout.xs[props.myIndex] ?? W / 2
  const my = layout.ys[props.myIndex] ?? H / 2
  const me = new Container({ x: mx, y: my, scale: 0 })
  const ring = new Graphics().circle(0, 0, layout.size * 3).stroke({ width: 1.5, color: ORANGE })
  me.addChild(ring, new Graphics().circle(0, 0, layout.size * 1.4).fill(ORANGE))
  world.addChild(me)

  // Fall: each dot's local progress runs on a shared clock, staggered by finish order.
  const clock = { t: 0 }
  const ease = gsap.parseEase('power3.out')
  const particles = field.particleChildren
  let falling = true
  let fpsFrames = 0
  let fpsTotal = 0

  pixi.ticker.add((ticker) => {
    if (!falling) return
    if (!paused.value && fpsFrames < 45) {
      fpsFrames++
      fpsTotal += ticker.FPS
      if (fpsFrames === 45 && fpsTotal / fpsFrames < MIN_FPS) emit('fallback')
    }
    for (let i = 0; i < n; i++) {
      const local = Math.min(1, Math.max(0, (clock.t - (i / n) * RELEASE) / FALL))
      const k = ease(local)
      const p = particles[i]!
      p.x = starts[i * 2]! + (layout.xs[i]! - starts[i * 2]!) * k
      p.y = starts[i * 2 + 1]! + (layout.ys[i]! - starts[i * 2 + 1]!) * k
    }
  })

  // Push in on the runner's dot, keeping it on screen.
  const zoom = 2.6
  const cam = { s: 1, x: 0, y: 0 }
  const targetX = W / 2 - mx * zoom
  const targetY = Math.min(0, Math.max(H - H * zoom, H * 0.55 - my * zoom))
  const applyCam = () => {
    world.scale.set(cam.s)
    world.position.set(cam.x, cam.y)
  }

  tl = gsap.timeline({ paused: paused.value })
  tl.to(clock, { t: RELEASE + FALL, duration: RELEASE + FALL, ease: 'none' })
    .add(() => {
      falling = false
      emit('landed')
    })
    .to(field, { alpha: 0.45, duration: 0.6 })
    .to(me.scale, { x: 1, y: 1, duration: 0.7, ease: 'back.out(3)' }, '<')
    .to(cam, { s: zoom, x: targetX, y: targetY, duration: 1.6, ease: 'expo.inOut', onUpdate: applyCam }, '+=0.2')
    .fromTo(ring.scale, { x: 0.4, y: 0.4 }, { x: 1.3, y: 1.3, duration: 1.2, repeat: -1, ease: 'sine.out' }, '<0.6')
    .fromTo(ring, { alpha: 1 }, { alpha: 0, duration: 1.2, repeat: -1, ease: 'sine.out' }, '<')
})

watch(paused, (p) => (p ? tl?.pause() : tl?.resume()))

onBeforeUnmount(() => {
  disposed = true
  tl?.kill()
  app?.destroy(true, { children: true, texture: true })
  app = null
})
</script>

<template>
  <div ref="host" class="field-canvas" />
</template>

<style scoped>
.field-canvas {
  position: absolute;
  inset: 0;
}
.field-canvas :deep(canvas) {
  display: block;
}
</style>
