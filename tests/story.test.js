import test from 'node:test'
import assert from 'node:assert/strict'
import { missions, start, current, tick } from '../src/story.js'

const frameFor = (step, choice = 0) => ({
  dt: 1 / 30, x: step.x, z: step.z, driving: step.type === 'drive',
  speed: step.minSpeed ?? 0, interact: ['talk','use'].includes(step.type),
  wanted: 0, dead: false, kills: step.count ?? 0,
  choice: step.type === 'choice' ? choice : null, hp: 100, carHp: 100
})

function finishMission(id, choices = {}, pick = 0) {
  let state = start(id, choices)
  for (let i = 0; i < missions[id].steps.length; i++) {
    // Resume from a saved checkpoint before every step, including branches.
    state = JSON.parse(JSON.stringify(state))
    assert.equal(state.index, i)
    const step = current(state)
    assert.equal(state.remaining, step.limit ?? null)
    const frame = frameFor(step, pick)
    const event = tick(state, frame)
    assert.ok(event.message?.trim(), 'Falta o retorno de ' + id + '/' + i)
    if (i < missions[id].steps.length - 1) {
      assert.equal(event.event, 'advance')
    } else {
      assert.equal(event.event, 'complete')
      assert.equal(state.status, 'complete')
      assert.equal(tick(state, frame), null, 'Nenhuma recompensa duplicada')
      return { state, ending: event.message }
    }
  }
}

test('36 contratos com marcadores alcançáveis, incluindo rotas alternativas', () => {
  assert.equal(missions.length, 1 + 15 + 20)
  assert.equal(new Set(missions.map(m => m.title)).size, missions.length)
  for (const mission of missions) {
    assert.ok(mission.contact && mission.intro.length && mission.reward > 0 && mission.ending)
    assert.ok(mission.steps.length >= 2)
    for (const step of mission.steps) {
      for (const s of [step, step.alternate].filter(Boolean)) {
        assert.ok(s.text)
        assert.ok(Math.abs(s.z) < 395 && Math.abs(s.x) < 395)
        const roadDistance = Math.min(...[s.x, s.z].map(v => Math.abs(Math.round(v / 90) * 90 - v)))
        assert.ok(roadDistance <= (s.type === 'drive' ? 5 : 12), s.text)
        if (['talk', 'choice', 'use'].includes(s.type)) assert.ok(roadDistance > 8, s.text)
        if (s.type === 'fight') assert.ok(s.count >= 1)
        if (s.type === 'escape') assert.ok(s.heat >= 1 && s.heat <= 6)
        if (s.type === 'choice') assert.equal(s.options.length, 2)
      }
    }
  }
})

test('do prólogo ao final, todas as 16 combinações de escolhas e retomadas', () => {
  const branches = [4, 8, 12, 15]
  const endings = new Set()
  for (let mask = 0; mask < 16; mask++) {
    let choices = {}
    for (let id = 0; id < 16; id++) {
      const pick = branches.includes(id) ? (mask >> branches.indexOf(id)) & 1 : 0
      const { state, ending } = finishMission(id, choices, pick)
      assert.equal(choices[id], undefined, 'A missão não deve editar um save anterior')
      choices = state.choices
      if (branches.includes(id)) assert.equal(choices[id], pick)
      if (id === 15) {
        assert.equal(Object.keys(choices).length, 4)
        assert.equal(ending, pick ? missions[id].alternateEnding : missions[id].ending)
        endings.add(ending)
      }
    }
  }
  assert.equal(endings.size, 2)
})

test('decisões anteriores mudam destinos e objetivos posteriores', () => {
  for (const [prior, id, index] of [[4, 5, 0], [8, 9, 0], [12, 13, 3]]) {
    const a = { ...start(id, { [prior]: 0 }), index }
    const b = { ...start(id, { [prior]: 1 }), index }
    assert.notEqual(current(a).text, current(b).text)
    assert.notDeepEqual([current(a).x, current(a).z], [current(b).x, current(b).z])
  }
})

test('20 atividades independentes e as duas ramificações paralelas', () => {
  for (let id = 16; id < 36; id++) {
    for (const pick of [0, 1]) {
      const { state, ending } = finishMission(id, { 15: 0 }, pick)
      assert.equal(state.choices[15], 0)
      if (missions[id].alternateEnding) {
        assert.equal(state.choices[id], pick)
        assert.equal(ending, pick ? missions[id].alternateEnding : missions[id].ending)
      }
    }
  }
})

test('distância, interação, veículo, marcas de velocidade, fuga, combate e escolha', () => {
  for (const [id, mission] of missions.entries()) {
    for (const [index, step] of mission.steps.entries()) {
      const state = { ...start(id), index }
      const ignore = overrides => {
        assert.equal(tick(state, { ...frameFor(step), ...overrides }), null, step.text)
        assert.equal(state.index, index)
      }
      if (step.radius && step.type !== 'fight') ignore({ x: step.x + step.radius + 0.1 })
      switch (step.type) {
        case 'drive':
          ignore({ driving: false })
          if (step.minSpeed) ignore({ speed: step.minSpeed - 0.1 })
          if (step.maxSpeed) ignore({ speed: step.maxSpeed + 0.1 })
          break
        case 'choice':
          ignore({ choice: 2 })
          ignore({ choice: null, interact: true })
          ignore({ choice: 0, driving: true })
          break
        case 'talk':
        case 'use':
          ignore({ interact: false })
          ignore({ driving: true })
          break
        case 'go':
          if (step.onFoot) ignore({ driving: true })
          break
        case 'fight':
          ignore({ kills: step.count - 1 })
          break
        case 'escape':
          ignore({ wanted: 1 })
          break
        default: assert.fail(step.type)
      }
    }
  }
})

test('morte, tempo esgotado e alerta policial interrompem a missão', () => {
  const state = start(0)
  const frame = frameFor(current(state))
  assert.equal(tick(state, { ...frame, dead: true }).event, 'fail')
  assert.equal(tick(state, frame), null)
  assert.equal(start(0).index, 0)

  const race = start(16)
  tick(race, frameFor(current(race)))
  const time = race.remaining
  assert.ok(time > 0)
  const idle = { ...frameFor(current(race)), speed: 0, dt: 1.5 }
  assert.equal(tick(race, idle), null)
  assert.equal(race.remaining, time - 1.5)
  const loaded = JSON.parse(JSON.stringify(race))
  assert.equal(tick(loaded, { ...idle, dt: loaded.remaining }).event, 'fail')
  assert.equal(loaded.remaining, 0)
  assert.equal(tick(loaded, frameFor(current(loaded))), null)

  const vip = start(21)
  tick(vip, frameFor(current(vip)))
  assert.equal(tick(vip, { ...frameFor(current(vip)), wanted: 1 }).event, 'fail')
})
