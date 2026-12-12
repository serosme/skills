---
name: wsl
description: Windows Subsystem for Linux (WSL) — run Linux distros and Linux containers on Windows. Use when configuring .wslconfig/wsl.conf, installing or importing distros, crossing Windows/Linux filesystems and paths, networking/ports, disks and USB, systemd, or building/running containers with wslc.exe.
---

WSL runs a real Linux kernel in a lightweight, managed Hyper-V VM. Each distro is a container inside that VM with its own VHDX. `wsl.exe` drives distros; `wslc.exe` (WSL 2.9.3+) builds and runs OCI Linux containers with no Docker daemon.

> Based on the WSL docs at commit `526e577` (2026-11-06). `wslc` requires WSL 2.9.3+.

## Core

| Topic | Description | Reference |
|-------|-------------|-----------|
| Rules | Six cross-cutting rules: WSL 2 default, Linux filesystem, VHD safety, restart after config, shell choice, wslc vs Docker | [core-rules](references/core-rules.md) |
| CLI | `wsl --install/--list/--import/--export/--mount/--manage/--shutdown`, running commands, short flags | [core-cli](references/core-cli.md) |
| Configuration | `.wslconfig` (global VM) vs `wsl.conf` (per distro), full key tables, 8-second rule | [core-config](references/core-config.md) |
| Filesystem & Interop | Path mapping, `\\wsl.localhost`, WSLENV, permissions metadata, `explorer.exe`, running .exe | [features-filesystem](references/features-filesystem.md) |
| Networking | NAT vs mirrored, IP discovery, LAN/portproxy, DNS tunneling, firewall, proxy | [features-networking](references/features-networking.md) |
| Disks & Devices | Disk space, VHD resize/repair, `wsl --mount`, USB via usbipd-win | [features-disks-devices](references/features-disks-devices.md) |
| Distro Management | Install options, tar/VHD import-export, custom distros, default user, unregister | [features-distros](references/features-distros.md) |
| systemd | Enable `systemd=true`, verify units, lifetime caveat | [features-systemd](references/features-systemd.md) |
| GUI & GPU | WSLg, X11/Wayland apps, CUDA/DirectML, vGPU drivers | [features-gui-gpu](references/features-gui-gpu.md) |

## WSL Containers (`wslc`)

| Topic | Description | Reference |
|-------|-------------|-----------|
| CLI | `wslc run/build/exec/image/container/stats/prune`, Containerfile, port publishing | [features-wslc-cli](references/features-wslc-cli.md) |
| Settings | `settings.yaml`: CPU, memory, storage, binding address, idle timeout, credential store | [features-wslc-settings](references/features-wslc-settings.md) |
| Container API | `Microsoft.WSL.Containers` NuGet, `WslcService`/`Session`/`Container`/`Process`, C# & C++ | [features-wslc-api](references/features-wslc-api.md) |

## Advanced

| Topic | Description | Reference |
|-------|-------------|-----------|
| Plugins | WSL plugin DLLs, registry registration, test signing, error codes | [advanced-plugins](references/advanced-plugins.md) |
| Enterprise | Intune/ADMX policies, MDE plugin, image distribution, WSL container policies | [advanced-enterprise](references/advanced-enterprise.md) |
| Troubleshooting | Error codes, no network/VPN, read-only VHD, phantom adapters, plugin failures | [advanced-troubleshooting](references/advanced-troubleshooting.md) |
