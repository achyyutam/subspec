import type { AgentSpawnInput, On, PromptComposeInput } from 'claude-code'
import { expect, test } from 'claude-code/testing'

const OPTIONS = {
  custom_models: ['Opus 6=claude-opus-6', 'claude-sonnet-6'],
  model_overrides: ['opus-4-8=us.anthropic.claude-opus-4-8-v1', 'subspec:haiku-4-5=haiku-on-vertex'],
}

// A full agent.spawn input, as the engine raises it for an Agent tool call.
function spawn(subagentType: string, extra: Partial<AgentSpawnInput> = {}): AgentSpawnInput {
  return {
    tool_use_id: 'toolu_test',
    prompt: 'x',
    description: 'test',
    subagentType,
    provider: { plugin: 'subspec', tier: 'user' },
    parentModel: 'claude-opus-5-5',
    background: false,
    fork: false,
    ...extra,
  }
}

// A full prompt.compose input offering the given tools.
function compose(tools: string[]): PromptComposeInput {
  return { model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: [], outputStyle: null, traits: [], tools }
}

// The test's own agent.spawn hook stands for the engine: it records the model
// subspec's hook passed down and starts nothing.
function captureSpawns(on: On) {
  const seen: (string | undefined)[] = []
  on('agent.spawn', (_, e) => {
    seen.push(e.model)
    return { model: e.model ?? 'parent-default', agentId: 'a1' }
  })
  return seen
}

// The test's own prompt.compose hook stands for the engine's base prompt.
function basePrompt(on: On) {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'base', scope: 'shared' as const }] }))
}

test('custom slots run on the configured model ids', { options: OPTIONS }, async ($, on) => {
  const seen = captureSpawns(on)
  await $.agent.spawn(spawn('subspec:custom-1'))
  await $.agent.spawn(spawn('subspec:custom-2'))
  expect(seen).toEqual(['claude-opus-6', 'claude-sonnet-6'])
})

test('an unconfigured slot is refused', { options: OPTIONS }, async ($, on) => {
  const seen = captureSpawns(on)
  const r = await $.agent.spawn(spawn('subspec:custom-3'))
  expect(r.deny).toContain('no model configured')
  expect(seen).toEqual([])
})

test('overrides remap shipped agents, with or without the prefix', { options: OPTIONS }, async ($, on) => {
  const seen = captureSpawns(on)
  await $.agent.spawn(spawn('subspec:opus-4-8'))
  await $.agent.spawn(spawn('subspec:haiku-4-5'))
  await $.agent.spawn(spawn('subspec:sonnet-5'))
  expect(seen).toEqual(['us.anthropic.claude-opus-4-8-v1', 'haiku-on-vertex', undefined])
})

test('other agents and forks are untouched', { options: OPTIONS }, async ($, on) => {
  const seen = captureSpawns(on)
  await $.agent.spawn(spawn('general-purpose', { model: 'haiku' }))
  await $.agent.spawn(spawn('fork', { fork: true }))
  expect(seen).toEqual(['haiku', undefined])
})

test('the system prompt lists configured slots only where Agent is offered', { options: OPTIONS }, async ($, on) => {
  basePrompt(on)
  const withAgent = await $.prompt.compose(compose(['Agent', 'Read']))
  const text = withAgent.sections.map(s => s.text).join('\n')
  expect(text).toContain('subspec:custom-1: Opus 6 (claude-opus-6)')
  expect(text).toContain('subspec:custom-2: claude-sonnet-6 (claude-sonnet-6)')
  expect(text).toContain('subspec:opus-4-8 → us.anthropic.claude-opus-4-8-v1')

  const without = await $.prompt.compose(compose(['Read']))
  expect(without.sections.map(s => s.id)).toEqual(['intro'])
})

test('with no options, nothing is added to the prompt and slots are refused', async ($, on) => {
  basePrompt(on)
  const r = await $.prompt.compose(compose(['Agent']))
  expect(r.sections.map(s => s.id)).toEqual(['intro'])
  const spawned = await $.agent.spawn(spawn('subspec:custom-1'))
  expect(spawned.deny).toBeDefined()
})
