# Voice and Clarity Editor

Paste a draft to see which sentences are long, where a word repeats, and how a suggested edit changes the text. You can also supply a writing sample for comparison. The editor runs locally and does not try to identify who wrote the draft.

Requires Node.js 22 or newer. No npm packages to install.

## Quick start

1. Install **Node.js 22 or later**. In a new PowerShell window, check `node --version` and `npm --version`.
2. On GitHub, open **Code** and select **Download ZIP**. Extract it, then open the extracted folder that contains `package.json`.
3. Double-click **START-WINDOWS.cmd**, or open PowerShell in that folder and run `npm start`. No `npm install` is required.
4. Leave the terminal running and open **http://127.0.0.1:3093**. Click **Load sample**, then **Run workflow**. Use **Export JSON** to download the report.
5. Stop the server with `Ctrl+C` in the terminal when finished.

The **Before and after** panel compares word and sentence counts for your draft and the suggested revision. Adjust the long-sentence threshold (8-120 words) and try an immediate repetition such as “the the”. It is flagged for review, never deleted automatically.

### Run from Git or use the CLI

```bash
git clone https://github.com/Madi007234/voice-and-clarity-editor.git
cd voice-and-clarity-editor
npm start
```

In a separate terminal in the same folder, run a report or save it to disk. Edit a copy of `examples/input.json` to use your own data:

```powershell
npm run cli -- examples/input.json
node src/cli.js examples/input.json | Set-Content -Encoding utf8 report.json
npm test
```

### Troubleshooting

- **Node is not recognized**: install Node.js and reopen PowerShell, or check that `node` is on PATH.
- **PowerShell blocks npm.ps1**: use `npm.cmd start` or `node src/server.js`, do not change execution policy.
- **Port already in use**: stop the other process or in PowerShell run `$env:PORT='3190'; npm start` and visit **http://127.0.0.1:3190**.
- **Page will not open**: verify the server terminal is still running and open the HTTP loopback address, not the HTML file from Explorer.

**Коротко для Windows:** скачай и распакуй ZIP, открой папку проекта, запусти **START-WINDOWS.cmd**, открой **http://127.0.0.1:3093** и нажми **Load sample**, затем **Run workflow**.

## What the output looks like

The example cuts two stock phrases and preserves the deployment facts. Open the [report walkthrough](docs/example-report.md) or compare the [sample input](examples/input.json) and [raw output](examples/report.json). From the browser, **Export JSON** saves the current result.

## Optional local AI explanation

The base report is deterministic and does not use a model. For a separate explanation, run Ollama locally, set `ATLAS_OLLAMA_MODEL` to a model you already installed, and restart the app. Then select **Explain with local Ollama** after running a report. The explanation is separate from the findings, verify suggestions before relying on them.

## Boundaries and data

This is heuristic feedback rather than a predictive AI-writing detector. Review all revisions for meaning, tone, and terminology. The Node server listens only on loopback. Reports are not automatically uploaded, labeled optional connectors are the exception and use only the inputs noted in the interface.

## Tests

Regression tests also check sentence-length boundaries, Unicode repetitions, and custom CLI and API input.

```bash
npm test
npm run test:coverage
```

Tests cover the bundled report, invalid input, the CLI, browser assets, and the local API. Integration tests for optional providers use mocked responses, no credentials or outbound provider action are required. GitHub Actions runs on Windows and Linux with Node.js 22 and 24.

| Path | Purpose |
|:--|:--|
| `src/agents/editor.js` | Deterministic analysis engine |
| `src/server.js`, `static/` | Loopback-only web workbench |
| `src/cli.js` | Scriptable JSON report |
| `examples/` | Reproducible input and output |
| `tests/` | Workflow tests and integration checks |

[MIT license](LICENSE)
