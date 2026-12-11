---
description: "Select ChatGPT account for next OpenCode start. Usage: /account 1 or /account 2."
---
Select OpenAI account number `$ARGUMENTS` for the next OpenCode start.

1. Use `codex-switch-accounts` with `index` equal to the exact argument `$ARGUMENTS`.
2. Use `bash` to create only this pending-switch marker:

```bash
mkdir -p "$HOME/.config/opencode-v1/opencode/cache" && : > "$HOME/.config/opencode-v1/opencode/cache/codex-account-switch.pending"
```

Do not edit any other file. Do not send model requests after switching. The launcher clears sticky session affinity at next start, after all existing processes exit.

Report selected account email from tool result. State clearly: account activates only after user exits all OpenCode instances and starts `opencode` again. Existing processes keep old in-memory auth and must not be trusted for selected account display or new requests.

Do not perform other work.
