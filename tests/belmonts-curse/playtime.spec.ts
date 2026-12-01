import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { utf8Encode } from '../../src/sdk/session'
import { parse, serialize, validate } from '../../src/games/belmonts-curse/parse'
import { setPlayTimeSeconds } from '../../src/games/belmonts-curse/model/saveModel'

const fix = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/minimal-buildsave.json')
const load = () => parse([{ relativePath: 'BuildSave_0.sav', bytes: utf8Encode(readFileSync(fix, 'utf8')) }])

describe('belmonts-curse play time', () => {
  it('reads, edits and round-trips playTimeInSeconds', () => {
    const state = load()
    expect(state.player.playTimeInSeconds).toBe(100.5)
    setPlayTimeSeconds(state, 12 * 3600 + 34 * 60 + 56)
    expect(validate(state)).toEqual([])
    const out = serialize(state)
    const root = JSON.parse(new TextDecoder().decode(out[0]!.bytes)) as {
      playerSave: Record<string, unknown>
      extraRootKey: unknown
    }
    expect(root.playerSave.playTimeInSeconds).toBe(45296)
    expect(root.extraRootKey).toBe(42)
    expect(root.playerSave.unknownFutureField).toEqual({ keep: true })
    expect(parse(out).player.playTimeInSeconds).toBe(45296)
  })

  it('ignores negative / non-finite input', () => {
    const state = load()
    setPlayTimeSeconds(state, -5)
    setPlayTimeSeconds(state, Number.NaN)
    setPlayTimeSeconds(state, Number.POSITIVE_INFINITY)
    expect(state.player.playTimeInSeconds).toBe(100.5)
  })

  it('flags a corrupt play time in validate', () => {
    const state = load()
    state.player.playTimeInSeconds = -1
    expect(validate(state).some((i) => i.code === 'BC_SCALAR' && i.args?.[0] === 'playTimeInSeconds')).toBe(true)
  })
})
