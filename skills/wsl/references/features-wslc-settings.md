---
name: wsl-features-wslc-settings
description: wslc settings.yaml — per-user CPU, memory, storage, port binding, host loopback name, idle timeout and credential store configuration.
---

# WSL Container Settings

`wslc.exe` reads a per-user YAML file at `%LOCALAPPDATA%\wslc\settings.yaml`. It does not exist by default.

```powershell
wslc settings          # create (commented-out defaults) and open in the .yaml editor / Notepad
wslc settings reset    # overwrite with commented-out defaults
```

Every setting accepts the literal `default`; missing keys also use the built-in default.

```yaml
session:
  cpuCount: 4
  memorySize: 8GB
  maxStorageSize: 500GB
  storagePath: D:\data
  defaultBindingAddress: 127.0.0.1
  hostLoopback: host.wslc.internal
  idleTimeout: 60
credentialStore: wincred
```

## Keys

| Setting | Value | Default | Notes |
|---|---|---|---|
| `session.cpuCount` | number | all logical CPUs | Must be > 0 |
| `session.memorySize` | size | 50% of Windows RAM | e.g. `8GB` |
| `session.maxStorageSize` | size | `1TB` | Max VHDX size for images + containers |
| `session.storagePath` | path | `%LOCALAPPDATA%` | VHDX at `<storagePath>\wslc\sessions\<session>\storage.vhdx` |
| `session.defaultBindingAddress` | IPv4 | `127.0.0.1` | Bind address for `-p` without an address; `0.0.0.0` exposes to LAN |
| `session.hostLoopback` | string | `host.wslc.internal` | DNS name containers use to reach the Windows host; `none` disables |
| `session.idleTimeout` | seconds | `30` | How long the session VM survives idle; must be > 0 |
| `credentialStore` | `wincred` \| `file` | `wincred` | `file` = DPAPI-encrypted `%LOCALAPPDATA%\wslc\registry-credentials.json` |

**Size syntax:** integer + optional unit `B`, `K`/`KB`, `M`/`MB`, `G`/`GB`, `T`/`TB`, `P`/`PB` (case-insensitive). Units are binary (`1GB` = 1024 MB). No unit = bytes. Minimum 1 MB.

## When changes take effect

- `session.*` are read when the session starts. With a live session, run `wslc system session terminate` (or wait out `idleTimeout`) before the new values apply.
- `session.defaultBindingAddress` and `credentialStore` are read on every `wslc` invocation.
- Unknown keys, invalid values, or bad YAML → warning with file path and line number, and that setting falls back to its default.

## Gotchas

- Changing `storagePath` does **not** migrate existing images/containers; you get a new empty session and the old VHDX stays behind (reclaim it manually).
- These settings apply only to `wslc.exe`'s session. `.wslconfig` settings (memory, processors, swap, networking) are **not** inherited by WSL containers.
- Apps using the [container API](features-wslc-api.md) configure their own sessions in code via `SessionSettings` and ignore this file.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/wsl-container-settings
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl-container-settings.md
-->
