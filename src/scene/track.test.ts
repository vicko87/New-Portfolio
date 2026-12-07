import { describe, expect, it } from 'vitest'
import { END_EXTENSION, END_RUN, stationU, trackLength } from './track'

describe('fin de línea', () => {
  const last = stationU[stationU.length - 1]

  it('el tren entra en la última estación y para antes del final de la vía', () => {
    expect(last).toBeLessThan(1)
  })

  it('entre el tren parado y la topera quedan END_EXTENSION − END_RUN unidades', () => {
    expect((1 - last) * trackLength).toBeCloseTo(END_EXTENSION - END_RUN, 0)
  })

  it('las estaciones siguen en orden a lo largo de la vía', () => {
    for (let i = 1; i < stationU.length; i++) expect(stationU[i]).toBeGreaterThan(stationU[i - 1])
  })
})
