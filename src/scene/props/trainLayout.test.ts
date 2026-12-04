import { describe, expect, it } from 'vitest'
import { Euler, Vector3 } from 'three'
import { armPose, CAR, LAYOUT, type CarKind } from './trainLayout'

/** Extremo de una caja larga en Y (±largo/2) tras aplicarle la pose, como haría three.js. */
const endOf = (pose: ReturnType<typeof armPose>, sign: 1 | -1) =>
  new Vector3(0, (sign * pose.length) / 2, 0).applyEuler(new Euler(pose.rotationX, 0, 0)).add(new Vector3(...pose.center))

describe('pose de los brazos del pantógrafo', () => {
  it('una caja a lo largo de Y, centrada y girada en X con armPose, une exactamente los dos puntos', () => {
    const from = { y: 2.16, z: -2.3 }
    const to = { y: 2.85, z: -1.4 }
    const pose = armPose(from, to)
    const a = endOf(pose, -1)
    const b = endOf(pose, 1)
    expect(a.y).toBeCloseTo(from.y, 6)
    expect(a.z).toBeCloseTo(from.z, 6)
    expect(b.y).toBeCloseTo(to.y, 6)
    expect(b.z).toBeCloseTo(to.z, 6)
  })
  it('también cuando el brazo se inclina hacia atrás (dz < 0)', () => {
    const from = { y: 2.85, z: -1.4 }
    const to = { y: 3.5, z: -2.0 }
    const pose = armPose(from, to)
    expect(endOf(pose, -1).z).toBeCloseTo(from.z, 6)
    expect(endOf(pose, 1).y).toBeCloseTo(to.y, 6)
    expect(endOf(pose, 1).z).toBeCloseTo(to.z, 6)
  })
})

describe('disposición del tren', () => {
  it('tres vagones: cabeza, coche, cola espejada', () => {
    expect(LAYOUT.map((c) => c.kind)).toEqual(['head', 'coach', 'tail'])
  })
  it('huecos de 0.3–0.45 entre vagones: ni se montan ni se separan', () => {
    const len = (k: CarKind) => (k === 'coach' ? CAR.coach.length : CAR.head.length)
    for (let i = 1; i < LAYOUT.length; i++) {
      const gap =
        LAYOUT[i].back - LAYOUT[i - 1].back - len(LAYOUT[i - 1].kind) / 2 - len(LAYOUT[i].kind) / 2
      expect(gap).toBeGreaterThanOrEqual(0.3)
      expect(gap).toBeLessThanOrEqual(0.45)
    }
  })
  it('la cabeza mide cuerpo + morro', () => {
    expect(CAR.head.body + CAR.head.nose).toBeCloseTo(CAR.head.length, 6)
  })
})
