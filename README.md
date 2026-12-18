<p align="center"><img src="docs/cover.svg" alt="Voice and Clarity Editor project banner" width="1080"></p>

<p align="center">
 <a href="#quick-start">Quick start</a> · <a href="docs/example-report.md">Example report</a> · <a href="#tests">Tests</a> · <a href="LICENSE">MIT license</a>
</p>

# Voice and Clarity Editor

**Cut stock wording without losing your point.** Highlight stock phrasing and long sentences before revision. The suggested edits preserve source facts and leave decisions with the writer.

> **At a glance:** Writing workflow · Node.js 22+ · zero npm dependencies · local browser UI, JSON API and CLI.

## Quick start

Use **Code → Download ZIP** and extract the project, or clone it:

```bash
git clone https://github.com/Madi007234/voice-and-clarity-editor.git
cd voice-and-clarity-editor
npm start
```

Open **http://127.0.0.1:3093**, choose **Load sample**, and select **Run workflow**. On Windows, you can also double-click `START-WINDOWS.cmd`. No `npm install` is required.

Paste a draft or load TXT/Markdown; optionally paste a sample of your voice.

```bash
npm run cli -- examples/input.json
```

## What the output looks like

The example cuts two stock phrases and preserves the deployment facts. Open the [report walkthrough](docs/example-report.md) or compare the [sample input](examples/input.json) and [raw output](examples/report.json). From the browser, **Export JSON** saves the current result.

## Optional local AI explanation

The base report is deterministic and does not use a model. For a separate explanation, run Ollama locally, set `ATLAS_OLLAMA_MODEL` to a model you already installed, and restart the app. Then select **Explain with local Ollama** after running a report. The explanation is separate from the findings; verify suggestions before relying on them.

## Boundaries and data

This is heuristic feedback rather than a predictive AI-writing detector. Review all revisions for meaning, tone, and terminology. The Node server listens only on loopback. Reports are not automatically uploaded; labeled optional connectors are the exception and use only the inputs noted in the interface.

## Tests

```bash
npm test
npm run test:coverage
```

Tests cover the bundled report, invalid input, the CLI, browser assets, and the local API. Integration tests for optional providers use mocked responses; no credentials or outbound provider action are required. GitHub Actions runs on Windows and Linux with Node.js 22 and 24.

| Path | Purpose |
|:--|:--|
| `src/agents/editor.js` | Deterministic analysis engine |
| `src/server.js`, `static/` | Loopback-only web workbench |
| `src/cli.js` | Scriptable JSON report |
| `examples/` | Reproducible input and output |
| `tests/` | Workflow tests and integration checks |

[MIT license](LICENSE)
