---
name: wsl-core-rules
description: Cross-cutting WSL rules — WSL 2 default, Linux filesystem, VHD safety, restart after config, shell choice, and wslc vs Docker.
---

# Rules

1. **Use WSL 2** unless the project lives on the Windows filesystem and needs cross-OS file speed (WSL 1). Containers, systemd, GUI, GPU all require WSL 2.
2. **Store code in the Linux filesystem** (`/home/<user>/...`) when building with Linux tools. Cross-OS access through `/mnt/c/...` is much slower for `git clone` / `npm install`-style workloads.
3. **Never touch `ext4.vhdx` with Windows tools** while the distro is registered. Use `wsl --mount --vhd`, `wsl --export`, or `\\wsl.localhost\<distro>` instead.
4. **Config changes need a restart**: run `wsl --shutdown` (all distros) or `wsl --terminate <distro>`. `.wslconfig`/`wsl.conf` are read at VM/distro boot.
5. **Pick the right shell for the syntax**: from Windows call `wsl <cmd>`; from inside Linux call `wsl.exe <cmd>`. Otherwise `wsl` resolves to nothing.
6. **`wslc` ≠ Docker Desktop**: no daemon, no `docker` context, `.wslconfig` does not apply. Container settings live in `%LOCALAPPDATA%\wslc\settings.yaml`.
