# Sabrina the cat

<img src="assets/icon.png" alt="Sabrina, a black cat with yellow eyes" width="128" align="right">

Sabrina is a mischievous black cat who lives just above your Claude Code
prompt. She naps while you work, stretches when you step away, and gets up to
mischief when you have been gone a while. She is drawn as animated SVG in the
desktop app and VS Code, and as a one-line kaomoji in the terminal.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install sabrina-cat --marketplace CStickler/sabrina-cat
```

Answer `y` to add the marketplace, then pick a scope. From a shell:

```
claude plugin install sabrina-cat --marketplace CStickler/sabrina-cat
```

In the desktop app, click **+** next to the prompt box, then **Plugins**,
**Add marketplace** with `CStickler/sabrina-cat`, then **Add plugin**.

## What she does

- **Naps** while you type and while Claude works.
- **Stretches** after a couple of idle minutes.
- **Gets up to mischief** after a longer break: runs on her wheel, swats a
  toy on a string, and wanders the room, hopping on and off the couch, table
  and chair.
- **Pet her** with the 🐾 button. She purrs, or sometimes ignores you. Pet her
  too much and she flicks her tail, stalks off, and strolls back later.
- **Perches on Claude's work:** now and then, when you send a prompt, she
  hops onto the thinking line and sits there until the reply is done.
- **Bats at your typing:** once in a while she swats at your cursor.

Type `/sabrina` to open her in a bigger pane.

## Settings

Open `/config` and find Sabrina's rows:

| Setting | Default | What it does |
| --- | --- | --- |
| Mute Sabrina | off | Hides her from the prompt band and the thinking line. `/sabrina` still opens her pane. |
| Stretch after | 2 min | Idle time before she stretches. |
| Mischief after | 5 min | Idle time before the wheel, play and wandering. |
| Away after a huff | 2 min | How long she stays away after too much petting. |
| Perching on Claude's work | sometimes | `never`, `rarely`, `sometimes` or `often`. |
| Bat at your typing | on | Turns cursor batting on or off. |

## What she runs

Sabrina is pure local UI. She makes no network calls, installs no packages,
runs no shell commands and reads none of your files. Her art is text (SVG and
kaomoji) inside the code. The only code is the hooks module in
`hooks/register.tsx` and its drawings in `hooks/art.ts`, which Claude Code
runs itself.

## About

Sabrina is a real cat: mischievous, playful, and very fond of her wheel.

## License

MIT. See [LICENSE](LICENSE).
