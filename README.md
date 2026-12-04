# subspec

**Choose exactly which Claude model your subagents run on.**

## The problem

Claude Code can hand work to subagents, but it only lets you choose the model family: Opus, Sonnet, Haiku or Fable. That usually means the newest version of the family.

Ask for Opus 4.6 and you get the newest Opus instead. There's no way to ask for an older version or a specific one.

## The solution

subspec gives Claude a subagent for each model version. Ask for the one you want in plain English, and that exact model does the work.

## Install

Requires Claude Code 2.1.292 or newer (`claude --version`). To update, run `claude update`.

Inside Claude Code, run:

```
/plugin install subspec --marketplace achyyutam/subspec
```

Or from your terminal:

```sh
claude plugin install subspec --marketplace achyyutam/subspec --scope user
```

Then restart Claude Code, or run `/reload-plugins`.

<details>
<summary>Or add the marketplace first, then install</summary>

```
/plugin marketplace add achyyutam/subspec
/plugin install subspec@subspec
```
</details>

### Installing with an AI agent

Give your agent the repo link and ask it to install the plugin:

```
Install the Claude Code plugin from https://github.com/achyyutam/subspec
```

**For agents:** install by running this one command in the terminal. It needs no input from the user.

```sh
claude plugin install subspec --marketplace achyyutam/subspec --scope user
```

Then tell the user to restart Claude Code or run `/reload-plugins`. To check that it worked, run `claude plugin list`; `subspec` should appear in the list.

## Try it

```
spawn an opus 4.6 subagent to review my last commit
```
```
ask an opus 5.5 subagent to write tests for utils.ts
```
```
have a haiku 4.5 subagent list every TODO in this repo
```
```
use sonnet 5 to explain how the login flow works
```
```
send the same bug report to opus 4.8 and opus 5.5 and compare their fixes
```
```
spawn a fable 5.1 subagent at max effort to find the memory leak
```
```
ask a sonnet 4.6 subagent to do a quick low effort pass over the docs
```

## Features

### Pick any version
14 Claude models, ready to use:

| Family | Versions |
|---|---|
| Fable  | 5.2 · 5.1 · 5 |
| Opus   | 5.5 · 5 · 4.8 · 4.7 · 4.6 · 4.5 |
| Sonnet | 5.5 · 5 · 4.6 |
| Haiku  | 5.5 · 4.5 |

Even the newest versions are locked. If a newer model comes out, these agents stay on the exact version you picked.

### Pick the effort
Add "low effort", "high effort", "max effort" and so on to your request. More effort means the subagent thinks harder, and it costs more.

| Models | Effort levels |
|---|---|
| Most models | low · medium · high · xhigh · max |
| Opus 4.6, Sonnet 4.6 | low · medium · high · max |
| Opus 4.5, Haiku 4.5 | no effort setting |

### Add your own models
A new model came out? Add it yourself. Run `/plugin configure subspec@subspec` and add it under **Custom models**:

```
Opus 6=claude-opus-6
```

Then just ask:

```
spawn an opus 6 subagent to refactor the API client
```

You can add up to 5.

### Works on Bedrock and Vertex
Bedrock and Vertex use different model names. Map each one under **Model ID overrides**:

```
opus-4-8=us.anthropic.claude-opus-4-8-v1
```

## Good to know

- You can only use models your account has access to.
- Subagents don't copy your session's effort setting. They use their model's default unless you ask for a level.
- On Team and Enterprise plans, an admin may need to install subspec for **custom models** and **overrides** to work. Everything else works anyway.
- When Anthropic retires a model, its agent stops working until subspec removes it.

## Contributing

The model list is in `models.json`. To add a model:

```sh
node scripts/generate-agents.mjs   # rebuild agents/
claude plugin validate .           # check the plugin
claude plugin test .               # run the tests
```

Test locally without installing: `claude --plugin-dir .`

## License

MIT
