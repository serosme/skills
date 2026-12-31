---
name: wsl-advanced-troubleshooting
description: Diagnosing WSL failures — install/start error codes, virtualization, no network with VPN/firewall/DNS, read-only VHD, missing \\wsl$ access, wslc and plugin errors, log collection.
---

# Troubleshooting

Start with the three facts: `wsl --version` (WSL package + kernel), `wsl -l -v` (distro state/version), and `wsl --status` (defaults). Non-English display languages can truncate error text — a bare `WSL 2` usually means "kernel update required".

## Error codes

| Error | Cause / fix |
|---|---|
| `0x1bc` on `--set-default-version 2` | Kernel component missing (often non-English locale). Install the WSL2 kernel MSI, or `wsl --update` |
| `0x80370102` "required feature is not installed" | Enable **Virtual Machine Platform**, enable CPU virtualization (BIOS), reboot. `bcdedit /enum \| findstr hypervisorlaunchtype` must not be `Off` (`bcdedit /set hypervisorlaunchtype Auto`). In a VM: nested virtualization (`Set-VMProcessor -ExposeVirtualizationExtensions $true`). Azure: disable Trusted Launch. If VMware/VirtualBox are installed, update them (VMware 15.5.5+, VirtualBox 6+) or disable them; some features are limited while WSL 2 is enabled (see [features-distros](features-distros.md)) |
| `0x80040306` on install | Legacy console. Uncheck "Use legacy console" in cmd.exe properties |
| `0x80040154` after Windows update | WSL optional feature got disabled — re-enable it |
| `0x8000FFFF` unexpected failure | "Catastrophic" install/start failure. Re-run as admin, `wsl --update`, `wsl --install -d <Distro>`, `wsl --shutdown`, then `SFC /SCANNOW` and `DISM /Online /Cleanup-Image /RestoreHealth` if files may be corrupt |
| WSL2 kernel update message | Install the kernel MSI / `wsl --update` |
| `Read-only file system` | VHD marked read-only after unclean shutdown — repair with `e2fsck` (see [features-disks-devices](features-disks-devices.md)) |
| Install stuck at `0.0%` | `wsl --install --web-download -d <Distro>` |
| `ERROR_SHARING_VIOLATION` on `wsl sudo e2fsck` | Close Docker Desktop / other distros, `wsl --shutdown` first |

## Networking

| Symptom | Fix |
|---|---|
| No network at all on a work machine | Firewall "Rule Merging" = `No` in the Public profile blocks WSL; admin must add rules |
| No network even without VPN, or `Failed to start virtual networking` | Virtual Machine Platform feature missing — run `wsl.exe --install --no-distribution` as admin and restart; full Hyper-V alone is not enough (see [features-networking](features-networking.md)) |
| Broke after VPN connect | Prefer `networkingMode=mirrored` + `dnsTunneling=true` + `autoProxy=true`. NAT workaround: copy VPN DNS into `/etc/resolv.conf` and set `[network] generateResolvConf=false` — revert when the VPN disconnects. If there is no network even with the VPN disconnected, check Virtual Machine Platform first |
| Global Secure Access client | `dnsTunneling=false` or `networkingMode=nat` |
| Cisco AnyConnect (NAT) | AnyConnect rewrites routes and breaks NAT; apply Cisco's WSL workaround or use mirrored mode |
| No connectivity after disabling IPv6 | Don't use `DisabledComponents`; disable the binding: `Disable-NetAdapterBinding -Name "<adapter>" -ComponentID ms_tcpip6` |
| `.local` names don't resolve | Mirrored mode + `libnss-mdns` + `mdns_minimal` in `nsswitch.conf`; not supported with NAT + DNS tunneling |
| Docker `-p` fails in mirrored mode | `--network host` or add ports to `[experimental] ignoredPorts` |
| Phantom/ghost network adapters | Device Manager → Show hidden devices → uninstall ghosted adapters (seen on WSL in VMs) |
| WSL 2 fails when ICS is disabled | Keep the SharedAccess (ICS) service at its default Manual (Trigger Start); policies that disable ICS break WSL 2 networking |
| Third-party firewall (Kaspersky/AVG/Avast/Symantec) blocks traffic | Allow WSL or temporarily disable to confirm; Defender: uncheck "Blocks all incoming connections" |

Remember: DNS/server changes in `wsl.conf`/`.wslconfig` only apply after `wsl --shutdown`.

## Files & paths

- `\\wsl$` / `\\wsl.localhost` unreachable → 9p server failed: `dmesg | grep 9p` should show `9pnet: Installing 9P2000 support`.
- `command not found` for `foo.exe` → Windows paths missing from `$PATH` (distro profile overwrote `PATH`, or `appendWindowsPath=false`).
- `Permission denied` on `ping` → only an issue on very old builds (1607); run elevated or update.
- Never browse/edit `%LOCALAPPDATA%\Packages\...\LocalState\ext4.vhdx` with Windows tools — corruption. Use `wsl --export` / `\\wsl.localhost\<distro>`.

## Inside the distro

- `apt-get upgrade` fails on `udev`/service start → create `/usr/sbin/policy-rc.d` containing `#!/bin/sh` + `exit 101`, `chmod +x`, then divert initctl (`dpkg-divert --local --rename --add /sbin/initctl`, `ln -s /bin/true /sbin/initctl`).
- OpenSSH server: verify `sudo service ssh status`, host keys/permissions (`chmod 600 /etc/ssh/*_key`, `700 ~/.ssh`), and that the port is reachable from Windows.
- Interop broken (`cannot run Windows commands`) → check `[interop] enabled`, `/proc/sys/fs/binfmt_misc/WSLInterop`.
- Distro never boots because of systemd → `[boot] initTimeout=10000` may be too low; test with `systemd=false`.
- Bash hangs/deadlocks → collect a memory dump per the WSL repo CONTRIBUTING "detailed logs" guide and file an issue.

## Containers (`wslc`)

| Symptom | Cause |
|---|---|
| `wslc` missing / unknown command | WSL < 2.9.3 — `wsl --update`, ignore `--pre-release` unless needed |
| Pull from private registry fails | Run `wslc login`, check `credentialStore`, check enterprise registry allowlist |
| Port not reachable from Windows | App bound to `127.0.0.1` inside container, or `defaultBindingAddress` not `127.0.0.1`/`0.0.0.0` as intended |
| Settings ignored | Session already running — `wslc system session terminate` |
| Container/Session gone after idle | `session.idleTimeout` (default 30s) shut the VM down; data in containers is not persisted |
| Disk filling up | `wslc image prune`, `wslc container prune`, raise `maxStorageSize`; old `storagePath` VHDXs are not migrated |

## Plugin errors

`.../Plugin/ERROR_MOD_NOT_FOUND` = bad DLL path; `TRUST_E_NOSIGNATURE` = unsigned/untrusted; `CreateInstance/CreateVm/Plugin/*` = failure in entrypoint or `OnVmStarted`; `CreateInstance/Plugin/*` = `OnDistributionStarted`. See [advanced-plugins](advanced-plugins.md).

## Collecting logs

Enable `[wsl2] debugConsole=true` (dmesg console) or `debugConsoleLogFile=<path>`; use `wsl --debug-shell` to inspect the system distro; capture `wsl --version`, `wsl --status`, `wsl -l -v`, and Event Viewer → `Microsoft-Windows-Subsystem-Linux` when filing issues.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/troubleshooting
- https://learn.microsoft.com/windows/wsl/networking
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/troubleshooting.md
-->
