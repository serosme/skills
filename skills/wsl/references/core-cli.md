---
name: wsl-core-cli
description: wsl.exe command reference — install, list, run commands, export/import, mount, manage, shutdown, and the flags that matter for scripting.
---

# WSL CLI (`wsl.exe`)

From Windows use `wsl`; from inside a Linux distro use `wsl.exe` (otherwise the shell won't find it). Run `wsl --help` for the authoritative list on the installed version.

## Command map

| Task | Command |
|------|---------|
| Install WSL + default Ubuntu | `wsl --install` |
| Install a specific distro | `wsl --install -d <Distro>` |
| List installable distros | `wsl --list --online` (`-l -o`) |
| List installed distros | `wsl --list --verbose` (`-l -v`) |
| List running only / names only | `wsl -l --running`, `wsl -l --quiet` |
| Set default distro | `wsl --set-default <Distro>` (`-s`) |
| Set default version for new distros | `wsl --set-default-version <1\|2>` |
| Convert a distro | `wsl --set-version <Distro> <1\|2>` |
| Update WSL itself | `wsl --update` (`--web-download`, `--pre-release`) |
| Status / version | `wsl --status`, `wsl --version` |
| Stop one distro / everything | `wsl --terminate <Distro>`, `wsl --shutdown` |
| Start in home dir | `wsl --cd "~"` (quote `~` in PowerShell 7.6+; `wsl ~` works in CMD/PS 5.1) |
| Run as another user | `wsl -d <Distro> -u <User>` |
| Change default user | `<Distro> config --default-user <User>` |
| Export / import | `wsl --export`, `wsl --import`, `wsl --import-in-place` |
| Attach disk / detach | `wsl --mount`, `wsl --unmount` |
| Resize distro VHD | `wsl --manage <Distro> --resize <size>` |
| Delete a distro | `wsl --unregister <Distro>` |
| Debug shell (system distro) | `wsl --debug-shell` |

Short flags exist for the common ones: `-d` distribution, `-u` user, `-l` list, `-v` verbose, `-o` online, `-s` set-default, `-e`/`--exec` exec, `--cd` working directory.

## Running Linux commands from Windows

`wsl <command>` forwards arguments verbatim to the default distro and behaves like a normal Linux process:

- inherits the current Windows working directory (use `--cd <dir>` to override, `~` for home)
- quote `~`: `wsl --cd "~"`; without quotes PowerShell 7.6+ expands it to the Windows home directory before running `wsl`
- runs as the distro's default user, with the same Windows admin rights as the calling process
- supports `sudo`, pipes and redirection: `wsl sudo apt-get update`, `wsl ls -la | findstr git`, `wsl ls -la > out.txt`
- paths must be in Linux form: `wsl ls "/mnt/c/Program Files"`, not `C:\Program Files`

```powershell
wsl -d Debian -u root --cd /etc -- cat wsl.conf
wsl -- bash -lc "which node && node -v"   # login shell for PATH set in /etc/profile
```

> Agent tip: for non-interactive work always pass an explicit command plus `-d`, otherwise `wsl` tries to open an interactive session and can hang. Interactive/TUI tools need a real terminal (`-it` equivalent) — pipe-based execution often fails.

## Install & update

```powershell
wsl --install                    # enable features, install Store WSL + Ubuntu, then reboot/launch
wsl --install -d Ubuntu-24.04 --no-launch --location D:\wsl\ubuntu
wsl --install --web-download -d <Distro>   # use when Store downloads hang at 0.0%
wsl --update                     # Store-serviced update; --web-download for GitHub, --pre-release for previews
```

When WSL is not installed at all, `wsl --install` also accepts `--inbox` (Windows component instead of Store), `--enable-wsl1`, `--no-distribution`. After the first launch a UNIX user + password is created; that account is the default user.

Check what you have:

```powershell
wsl -l -v      # NAME / STATE / VERSION
wsl --status   # default distro, default version, kernel
wsl --version  # WSL package + kernel + Windows build
```

## Export / import

```powershell
wsl --export Ubuntu D:\backup\ubuntu.tar          # tar snapshot (default)
wsl --export Ubuntu D:\backup\ubuntu.vhdx --vhd   # WSL 2 only
wsl --import Ubuntu D:\wsl\ubuntu D:\backup\ubuntu.tar --version 2
wsl --import-in-place Ubuntu D:\wsl\ubuntu\ext4.vhdx   # existing ext4 VHDX
```

- `--import` always starts the new distro as **root**. Set a normal user afterwards via `/etc/wsl.conf` `[user] default=...` (the `<Distro> config --default-user` launcher trick only works for Store distros, not imported ones), then `wsl --terminate <Distro>`.
- `wsl --unregister <Distro>` permanently deletes the distro's VHDX and all data.

## Mount / unmount disks

```powershell
wsl --mount <Disk>                          # whole disk, default ext4
wsl --mount <Disk> --bare                   # attach only, then lsblk + mount manually
wsl --mount <Disk> --partition 2 --type ext4
wsl --mount <Disk> --options "data=ordered" # filesystem-specific options only
wsl --mount <Disk> --name myDisk
wsl --mount --vhd <path.vhdx>               # Store WSL
wsl --unmount [<Disk>]                      # no arg = detach everything
```

Requires admin. Mounted disks appear under `automount.root` (default `/mnt/wsl`) and are visible from Windows at `\\wsl$\<Distro>\<mountpoint>`. See [features-disks-devices](features-disks-devices.md).

## JSON and scripting

`wsl -l -v` is meant for humans; when capturing in PowerShell it may come back UTF-16. Prefer names-only + explicit queries in scripts:

```powershell
wsl -l -q                              # one name per line
wsl -d <Distro> -- bash -c "echo $HOME"
(Get-ChildItem HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss |
  Where-Object { $_.GetValue('DistributionName') -eq '<Distro>' }).GetValue('BasePath')
```

If a 32-bit process must call `wsl.exe`, use `C:\Windows\Sysnative\wsl.exe`.

## Quick reference

```powershell
wsl --list --verbose                                   # distros + state + WSL version
wsl --distribution Ubuntu --user root --cd /srv ls -la # run as user, from a dir
wsl --shutdown                                         # stop all distros + VM
wsl --manage Ubuntu --resize 512GB                     # grow distro VHD
wsl --export Ubuntu D:\backup\ubuntu.tar               # snapshot
```

## Deprecated

`wslconfig.exe`, `bash.exe` and `lxrun /...` are legacy entry points; use `wsl.exe` subcommands instead.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/basic-commands
- https://learn.microsoft.com/windows/wsl/install
- https://learn.microsoft.com/windows/wsl/use-custom-distro
- https://learn.microsoft.com/windows/wsl/wsl2-mount-disk
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/basic-commands.md
-->
