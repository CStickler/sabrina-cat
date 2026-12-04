# Sabrina the cat

Sabrina is a mischievous black cat who lives in a pane beside your Claude Code
chat. She is drawn entirely in ASCII characters and works in the terminal, the
desktop app and VS Code.

## What she does

Right now Sabrina curls up and naps in her own pane when a session starts.
She is still a kitten: coming soon are naps while you type, stretches when you
step away, wandering and running on her wheel when you have been gone a while,
purring when you pet her, and a tail flick when you poke her too much.

Type `/sabrina` to open her pane if you closed it.

## What she runs

Sabrina is pure local UI. She makes no network calls, installs no packages,
runs no shell commands and reads none of your files. The only code is the
hooks module in `hooks/register.tsx`, which Claude Code runs itself.

## License

MIT. See [LICENSE](LICENSE).
