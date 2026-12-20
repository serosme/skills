---
name: wsl-features-distros
description: WSL distro lifecycle — install options, tar/VHDX import and export, default user for imported distros, custom distro packaging, WSL 1 vs 2 choice.
---

# Distro Management

## Install

```powershell
wsl --install                                  # WSL + Ubuntu, requires Win10 2004+/Win11, admin
wsl --install -d Debian --no-launch
wsl --install -d Ubuntu-24.04 --location D:\wsl\ubuntu --web-download
wsl --list --online                            # valid -d values
```

`wsl --install` only works when WSL itself is absent — if it prints help, use `wsl --install -d <Distro>` or update first. Old builds: see the manual install path (enable `VirtualMachinePlatform` + install the kernel MSI). Store WSL 2 needs only the "Virtual Machine Platform" feature (a subset of Hyper-V); the "Windows Subsystem for Linux" optional component is only for WSL 1 (`--enable-wsl1`) or the inbox build.

Offline install: install the WSL MSI from GitHub releases, `dism /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart`, then import a `.wsl`/tar distribution.

## Import / export

```powershell
wsl --export <Distro> <file.tar> [--vhd]
wsl --import <Distro> <InstallLocation> <file.tar> [--version <1|2>] [--vhd]
wsl --import-in-place <Distro> <file.vhdx>     # existing ext4 VHDX, WSL 2
```

Sources for a tar: distro "mini root filesystem" downloads, `docker export <container> > distro.tar`, or `wsl --export` from another machine.

Imported distros start as **root** and have no launcher executable, so `<Distro> config --default-user` does not apply. Set the user in `/etc/wsl.conf`:

```bash
# inside the distro, as root
yum update -y && yum install passwd sudo -y
adduser -G wheel myuser
echo -e "[user]\ndefault=myuser" >> /etc/wsl.conf
passwd myuser
```

```powershell
wsl --terminate <Distro>    # config is read at boot
wsl -d <Distro>
```

`wsl --unregister <Distro>` deletes the distro and its VHDX permanently.

## WSL 1 or 2?

Use **WSL 2** (full kernel, full syscall compatibility, systemd, containers, faster Linux-side IO). Choose **WSL 1** only when:

- project files must stay on NTFS and are consumed by Linux tools (WSL 1 crosses filesystems faster)
- you need the same files built by both Windows and Linux toolchains
- strict memory constraints apply (WSL 2 returns cached pages to Windows automatically via `autoMemoryReclaim` in `.wslconfig`; see [core-config](core-config.md))

Serial/USB is no longer a WSL 1 reason — WSL 2 does USB via usbipd-win. WSL 2 also needs virtualization enabled and coexists with VMware 15.5.5+, but not older VirtualBox setups.

Switch at any time (back up first, conversions of large filesystems are slow and can fail):

```powershell
wsl --set-version <Distro> 2
wsl --set-default-version 2
```

## Custom distros

- **Import-based branding / redistribution:** install → customize → `wsl --export` → redistribute the tar and `wsl --import`.
- **Launcher-based (Store-style) distro:** package an appx with the WSL Distro Launcher (`microsoft/WSL-DistroLauncher`) so users get a Start-menu entry and first-run user creation. See `build-custom-distro` docs for the packaging, `DistributionInfo.json` metadata, and store submission steps.

## Multiple distros

Any mix of Store, imported, and custom distros can run side by side. `wsl -l -v` shows state and version; `wsl -s <Distro>` picks the default used by bare `wsl <cmd>`. Windows Terminal is the practical way to keep several open.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/install
- https://learn.microsoft.com/windows/wsl/use-custom-distro
- https://learn.microsoft.com/windows/wsl/build-custom-distro
- https://learn.microsoft.com/windows/wsl/compare-versions
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/use-custom-distro.md
-->
