import type { Register } from 'claude-code'

// subspec's mod: user-configured models.
//
// - `model_overrides`: "<agent>=<model-id>" remaps a shipped agent, e.g.
//   "opus-4-8=us.anthropic.claude-opus-4-8-v1" on Bedrock.
// - `custom_models`: "<label>=<model-id>" (or just "<model-id>") fills the
//   slot agents subspec:custom-1 ... custom-N, in order.
//
// An agent.spawn hook swaps in the model id. A prompt.compose hook tells the
// session which model each slot holds, since agent descriptions are static.

export const SLOT_COUNT = 5
const PREFIX = 'subspec:'

type Entry = { label: string; id: string }

function parseEntry(raw: string): Entry | undefined {
  const s = raw.trim()
  if (!s) return undefined
  const eq = s.indexOf('=')
  if (eq === -1) return { label: s, id: s }
  const label = s.slice(0, eq).trim()
  const id = s.slice(eq + 1).trim()
  if (!id) return undefined
  return { label: label || id, id }
}

function asList(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string')
  if (typeof v === 'string') return v.split(/[,\n]/)
  return []
}

export const register: Register = (on, options) => {
  const customs = asList(options.custom_models)
    .map(parseEntry)
    .filter((e): e is Entry => e !== undefined)
    .slice(0, SLOT_COUNT)

  const overrides = new Map<string, string>()
  for (const raw of asList(options.model_overrides)) {
    const e = parseEntry(raw)
    // An override needs both sides: "<agent>=<model-id>".
    if (e && e.label !== e.id) overrides.set(e.label.replace(PREFIX, ''), e.id)
  }

  on('agent.spawn', async ($, e, next) => {
    // Forks always run on the parent's model; resumed runs keep theirs.
    if (e.fork || e.resume || !e.subagentType.startsWith(PREFIX)) return next(e)
    const agent = e.subagentType.slice(PREFIX.length)

    const slot = /^custom-(\d+)$/.exec(agent)
    if (slot) {
      const entry = customs[Number(slot[1]) - 1]
      if (!entry) {
        return {
          deny:
            `${e.subagentType} has no model configured. Add one to subspec's custom_models ` +
            `option (/plugin configure subspec), e.g. "My model=claude-opus-6".`,
        }
      }
      return next({ ...e, model: entry.id })
    }

    const override = overrides.get(agent)
    return override ? next({ ...e, model: override }) : next(e)
  }).catch(($, e, next) =>
    // If the hook failed before deciding, refuse a subspec spawn rather than
    // let it run silently on the wrong model; leave every other agent alone.
    next.called || !e.subagentType.startsWith(PREFIX)
      ? next(e)
      : { deny: `subspec could not resolve the model for ${e.subagentType}.` },
  )

  if (customs.length === 0 && overrides.size === 0) return

  const lines = ['# subspec: user-configured models']
  if (customs.length > 0) {
    lines.push(
      'These subagents run on models the user configured. Use one when the user asks for that model; the Agent tool\'s effort parameter passes through, but support depends on the model.',
      ...customs.map((c, i) => `- subspec:custom-${i + 1}: ${c.label} (${c.id})`),
    )
    if (customs.length < SLOT_COUNT) {
      lines.push(`subspec:custom-${customs.length + 1} through custom-${SLOT_COUNT} are not configured; don't use them.`)
    }
  }
  if (overrides.size > 0) {
    lines.push(
      'The user remapped these subspec agents; they run on the model shown, not the one in their description:',
      ...[...overrides].map(([agent, id]) => `- subspec:${agent} → ${id}`),
    )
  }
  const SECTION = { id: 'subspec:models', text: lines.join('\n'), scope: 'session' } as const

  on('prompt.compose', async ($, e, next) => {
    const result = await next(e)
    // Only prompts that can spawn subagents need it.
    if (!e.tools.includes('Agent')) return result
    return { sections: [...result.sections, SECTION] }
  })
}
