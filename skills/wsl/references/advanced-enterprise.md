---
name: wsl-advanced-enterprise
description: Managing WSL at enterprise scale — Intune/ADMX policies, WSL container policies, Defender for Endpoint plugin, image distribution, and security boundaries.
---

# Enterprise & Policy

Minimum baseline for managed fleets: Windows 10/11 22H2+ and WSL 2.0.9+ (advanced networking features need Windows 11 22H2). Check with `wsl --version`.

## Intune / Group Policy

Path: **Devices → Configuration Profiles → Create → New Policy → Windows 10 and later → Settings catalog**, then search "Windows Subsystem for Linux".

Commonly recommended hardening:

| Setting | Recommended | Effect |
|---|---|---|
| Allow the Windows Subsystem For Linux | Enabled | Master switch for WSL |
| Allow the Inbox version of WSL | Disabled | Forces Store WSL only |
| Allow WSL1 | Disabled | WSL 2 distros only |
| Allow the debug shell | Disabled | Blocks `wsl --debug-shell` |
| Allow passthrough disk mount | Disabled | Blocks `wsl --mount` |
| Allow custom kernel configuration | Disabled | Blocks `.wslconfig` `kernel` |
| Allow kernel command line configuration | Disabled | Blocks `kernelCommandLine` |
| Allow custom system distribution configuration | Disabled | Blocks `systemDistro` |
| Allow custom networking configuration | Disabled | Blocks `networkingMode` |
| Allow user setting firewall configuration | Disabled | Blocks `firewall` |
| Allow nested virtualization | Disabled | Blocks `nestedVirtualization` |
| Allow kernel debugging | Disabled | Blocks `kernelDebugPort` |
| Configure default networking mode | NAT / Mirrored | Default for WSL 2 |
| Allow WSL container | Enabled | Off blocks `wslc` **and** apps using the container API — can break Windows apps that depend on Linux containers |
| Allow privileged WSL containers | Disabled | Refuses `--privileged` / extra capabilities for CLI and API |
| Allowlist for WSL container registries | Enabled + list | Restricts image pulls to listed registries (CLI + API) |

Policy groups map to: access (`AllowWSL`, `AllowInboxWSL`, `AllowWSL1`), commands (`AllowDebugShell`, `AllowDiskMount`), and `.wslconfig` keys (`*UserSettingConfigurable`).

On-prem: import the [WSL ADMX](https://github.com/microsoft/WSL/blob/master/intune/WSL.admx).

## Security integrations

- **Microsoft Defender for Endpoint** integrates as a WSL plugin and streams security events from running distros. See "MDE plug-in for WSL".
- **Firewall:** with Windows 11 22H2 + WSL 2.0.9+, Windows Firewall (including Hyper-V firewall) rules apply to WSL by default (`[wsl2] firewall=true`). Customize with Hyper-V firewall rules.
- Recommended `.wslconfig` for complex networks: `networkingMode=mirrored`, `dnsTunneling=true`, `autoProxy=true`.

## Distributing WSL images

1. Install WSL + the chosen distro on a reference machine.
2. Customize (packages, config, users).
3. `wsl --export <Distro> <file.tar>` — the image is just a tar.
4. Distribute and `wsl --import <Distro> <InstallLocation> <file.tar>` on target machines.
5. Patch user space with Linux configuration management (Puppet/Ansible/etc.); WSL itself updates via `wsl --update`.

Store-style appx distros use the WSL Distro Launcher instead — see [features-distros](features-distros.md).

## Security model

A Linux process touching Windows files does so with the **Windows user's** permissions: root inside WSL is not admin on Windows, and any file/exe access flows through the caller's Windows token. Running `bash` in WSL is equivalent to running `powershell` as that user.

Supported today: approved-image import/export, custom launcher distros, MDE monitoring, firewall sync, Intune/GP control of WSL and its settings.

Not supported: patching distro packages with Windows tools, updating distro contents via Windows Update, per-distro allowlisting of which distros users may run, controlling root access.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/enterprise
- https://learn.microsoft.com/windows/wsl/intune
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/enterprise.md
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/intune.md
-->
