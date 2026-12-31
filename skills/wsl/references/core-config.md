---
name: wsl-core-config
description: WSL configuration — .wslconfig (global WSL 2 VM) and wsl.conf (per distro) with full key tables, defaults, restart semantics.
---

# Configuration: `.wslconfig` vs `wsl.conf`

| Aspect | `.wslconfig` | `wsl.conf` |
|:---|:---|:---|
| Scope | All WSL 2 distros (the utility VM) | One distro |
| Location | `%UserProfile%\.wslconfig` (Windows, outside any distro) | `/etc/wsl.conf` (inside the distro) |
| Covers | VM RAM/CPU/swap, kernel, networking, firewall, GPU, timeouts | automount, network, interop, user, boot/systemd, GPU, time |
| Missing/malformed | WSL starts normally with defaults | same |

**Restart semantics:** these files are only read when the VM/distro boots. After editing, run `wsl --shutdown` (all distros) or `wsl --terminate <Distro>`; closing a shell is not enough — the VM can linger ~8 seconds (the "8 second rule"). Confirm with `wsl -l --running`.

> WSL Settings (Start menu) is the recommended GUI for `.wslconfig`. WSL containers (`wslc`) ignore `.wslconfig` entirely — see [features-wslc-settings](features-wslc-settings.md).

## `.wslconfig`

```ini
[wsl2]
memory=8GB
processors=4
swap=4GB
networkingMode=mirrored
dnsTunneling=true
autoProxy=true

[experimental]
autoMemoryReclaim=gradual
sparseVhd=true
```

Values: `size` accepts `B/K/KB/M/MB/G/GB/T/TB` (binary units, bare number = bytes); `path` values are Windows paths with escaped backslashes (`C:\\Temp\\kernel`).

### `[wsl2]`

| Key | Value | Default | Notes |
|:----|:----|:----|:----|
| `kernel` | path | inbox Microsoft kernel | Custom Linux kernel image |
| `kernelModules` | path | — | Kernel modules VHD for the custom kernel |
| `memory` | size | 50% of Windows RAM | VM memory cap |
| `processors` | number | all logical CPUs | VM vCPU count |
| `swap` | size | 25% of RAM, rounded to GB | `0` disables swap |
| `swapFile` | path | `%Temp%\swap.vhdx` | |
| `localhostForwarding` | bool | `true` | NAT only; ignored with mirrored mode |
| `kernelCommandLine` | string | none | Extra kernel args, e.g. `vsyscall=emulate` |
| `safeMode` | bool | `false` | Recovery mode, disables features (Win11, 0.66.2+) |
| `guiApplications` | bool | `true` | WSLg toggle |
| `debugConsole` | bool | `false` | dmesg console window (Win11) |
| `debugConsoleLogFile` | path | none | Append kernel console output to file |
| `maxCrashDumpCount` | number | `10` | Retained crash dumps |
| `crashDumpFolder` | path | `%Temp%\wsl-crashes` | |
| `nestedVirtualization` | bool | `true` | Nested VMs inside WSL 2 (Win11) |
| `vmIdleTimeout` | ms | `60000` | VM shutdown delay; negative = never |
| `networkingMode` | string | `NAT` | `none`, `nat`, `mirrored`, `consomme` (`bridged` deprecated) |
| `firewall` | bool | `true` | Apply Windows Firewall/Hyper-V rules to WSL |
| `dnsProxy` | bool | `true` | NAT only; `false` mirrors Windows DNS servers |
| `dnsTunneling` | bool | `true` | Resolve DNS via virtualization instead of packets |
| `autoProxy` | bool | `true` | Mirror Windows HTTP proxy into Linux |
| `defaultVhdSize` | size | `1TB` | Max size of new distro VHDs |
| `virtiofs` | bool | `false` | Experimental Windows filesystem share backend |
| `kernelDebugPort` | number | `0` | `0` disables kernel debugging |
| `gpuSupport` | bool | `true` | GPU para-virtualization |
| `systemDistro` | path | bundled | Custom system distro image (`.img`/`.vhd`) |
| `telemetry` | bool | `true` (official builds) | Diagnostics |
| `kernelBootTimeout` | ms | `30000` | |
| `distributionStartTimeout` | ms | `60000` | |
| `mountDeviceTimeout` | ms | `5000` | |
| `loadDefaultKernelModules` | bool | `true` | Loads `tun`, `ip_tables`, `br_netfilter` |
| `loadKernelModules` | string | none | Comma-separated extra modules |
| `isolateDistroCgroup` | bool | `true` | Per-distro cgroup isolation (cgroup v2) |

### `[general]`

| Key | Value | Default | Notes |
|:----|:----|:----|:----|
| `instanceIdleTimeout` | ms | `15000` | Distro idle shutdown; `-1` disables |
| `distributionInstallPath` | path | `%LocalAppData%\wsl` | Default install dir for new distros |

### `[experimental]`

| Key | Value | Default | Notes |
|:----|:----|:----|:----|
| `autoMemoryReclaim` | string | `dropCache` | `disabled`, `gradual`, `dropCache` |
| `sparseVhd` | bool | `false` | New VHDs created sparse |
| `bestEffortDnsParsing` | bool | `false` | Needs `dnsTunneling=true` |
| `dnsTunnelingIpAddress` | string | `10.255.255.254` | Nameserver written to `resolv.conf` |
| `initialAutoProxyTimeout` | ms | `1000` | Needs `autoProxy=true` |
| `ignoredPorts` | string | none | Mirrored mode; ports Linux may bind even if used on Windows |
| `hostAddressLoopback` | bool | `false` | Mirrored mode; connect via host IPs, not just `127.0.0.1` |

`networkingMode`/`dnsTunneling`/`firewall`/`ignoredPorts`/`hostAddressLoopback` need Windows 11 22H2+; most `[wsl2]` toggles marked Win11 need Windows 11.

## `wsl.conf`

INI-style, read at distro boot. Sections: `[automount]`, `[network]`, `[interop]`, `[user]`, `[boot]`, `[gpu]`, `[time]`.

```ini
[automount]
enabled=true
root=/
options="metadata,uid=1003,gid=1003,umask=077,fmask=11,case=off"
mountFsTab=true
ldconfig=true
cgroups=v2

[network]
hostname=DemoHost
generateHosts=false
generateResolvConf=false

[interop]
enabled=true
appendWindowsPath=true

[user]
default=DemoUser

[boot]
systemd=true
command=service docker start
initTimeout=10000

[time]
useWindowsTimezone=true
```

| Section | Keys |
|:--------|:-----|
| `[automount]` | `enabled` (true), `mountFsTab` (true), `root` (`/mnt/`), `options` (DrvFs: `uid`, `gid`, `umask=000`, `fmask=000`, `dmask=000`, `metadata`, `case`), `ldconfig` (true), `cgroups` (`v2`) |
| `[network]` | `generateHosts` (true), `generateResolvConf` (true), `hostname` (Windows hostname) |
| `[interop]` | `enabled` (true, launching Windows processes), `appendWindowsPath` (true) |
| `[user]` | `default` — user to launch as (build 18980+) |
| `[boot]` | `command` (runs as root at start), `systemd` (false), `protectBinfmt` (true), `initTimeout` (10000 ms) — Windows 11 / Server 2022 |
| `[gpu]` | `enabled` (true), `appendLibPath` (true) |
| `[time]` | `useWindowsTimezone` (true) |

`options` only accepts DrvFs-specific options. Mount masks (`umask`, `fmask`, `dmask`) are OR-ed together and apply to existing and new files without WSL metadata, with or without `metadata`; they remove permissions calculated from Windows and do not change Windows permissions. With `metadata`, files carrying WSL metadata use the stored permissions, while files created from Linux follow the creating process's Linux umask (`022` by default), not the mount `umask`. See [features-filesystem](features-filesystem.md).

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/wsl-config
- https://learn.microsoft.com/windows/wsl/systemd
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl-config.md
-->
