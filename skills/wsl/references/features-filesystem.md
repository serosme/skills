---
name: wsl-features-filesystem
description: Windows/Linux filesystem interop in WSL — path mapping, performance rules, WSLENV, running .exe from Linux, DrvFs permissions and metadata.
---

# Filesystem & Interop

## Where to put files

| You build/run with | Store files in |
|---|---|
| Linux tools (`bash`, node, gcc, git inside WSL) | Linux FS: `/home/<user>/proj` |
| Windows tools (PowerShell, VS, MSBuild) | Windows FS: `C:\Users\<user>\proj` |

Cross-OS access works but is slow: WSL 2 reaches `/mnt/*` through a 9p/virtio share, so file-heavy work there (installs, builds, tarball extraction) is dramatically slower than on the Linux filesystem. WSL 2 itself is up to ~20x faster than WSL 1 for tarball unpacking on the Linux FS and 2-5x faster for `git clone` / `npm install` / `cmake`. If a project *must* live on NTFS and is driven by Linux tools, WSL 1 crosses that boundary faster — otherwise stay on WSL 2.

## Path mapping

| Windows | Linux |
|---------|-------|
| `C:\Users\me\proj` | `/mnt/c/Users/me/proj` |
| `D:\` | `/mnt/d` |
| `\\wsl.localhost\Ubuntu\home\me` (legacy `\\wsl$\...`) | `/home/me` |
| `%UserProfile%\.wslconfig` | — (not visible from a distro by default) |

`%UserProfile%\.wslconfig` is the global VM config and lives outside any distro; `/etc/wsl.conf` is per-distro config inside the distro.

```bash
explorer.exe .            # open the current Linux dir in File Explorer
powershell.exe /c start . # same, via PowerShell
cd /mnt/c/Users/me        # cross into Windows
```

`/mnt/` is configurable (`[automount] root` in `wsl.conf`); changing it moves `C:\` to e.g. `/c`.

## Running commands across the boundary

```bash
# Linux → Windows (must include .exe extension)
ipconfig.exe | grep IPv4 | cut -d: -f2
notepad.exe "C:\\temp\\foo.txt"
cmd.exe /C dir

# Windows → Linux
wsl ls -la "/mnt/c/Program Files"
```

Windows `.exe` runs with the WSL process's rights, as the active Windows user, keeps the working directory, and supports pipes/redirection/backgrounding. Batch scripts and CMD built-ins need `cmd.exe /C`.

`command not found` for `.exe` means Windows paths are missing from `$PATH` — usually a distro profile script overwrote `PATH` instead of appending. `[interop] appendWindowsPath=false` in `wsl.conf` causes the same symptom by design.

Disable interop for one session (root):

```bash
echo 0 > /proc/sys/fs/binfmt_misc/WSLInterop   # 1 to re-enable; not persistent
```

## WSLENV

`WSLENV` is a shared list of variables to project across the boundary. Flags (combinable):

| Flag | Meaning |
|------|---------|
| `/p` | translate path between Win32 and Linux form |
| `/l` | value is a **list** of paths (translate each entry) |
| `/u` | include only when invoking **WSL from Win32** |
| `/w` | include only when invoking **Win32 from WSL** |

```powershell
$env:WSLENV = "GOPATH/l:MYVAR/p:WINONLY/u"
```

Names are case-sensitive. User-defined values take precedence over `autoProxy`-injected variables.

## Permissions on Windows files (DrvFs)

When a Linux process touches `/mnt/c/...`:

- **No metadata (default):** rwx bits are derived from the Windows user's effective access, mirrored to user/group/other. Mount masks (`umask`, `fmask`, `dmask`) are then applied to remove permissions from this result, for both existing and new files. `chmod` can only toggle the Windows "read only" attribute (clearing all write bits). Ownership is always your WSL uid/gid.
- **Metadata enabled:** Linux permissions come from NTFS extended attributes `$LXUID`, `$LXGID`, `$LXMOD`, `$LXDEV`, and `chmod` persists them. Files without metadata still get the Windows-derived permissions with mount masks applied. Files created from Linux get metadata and follow the creating process's Linux umask (`022` by default), not the mount `umask`. You still cannot exceed your real Windows access — `chmod 777` won't grant write access Windows denies.
- Non-regular files (symlinks, FIFOs, sockets, devices) also get an NTFS reparse point so `ls` type detection stays fast.

Enable with `[automount] options="metadata"` in `wsl.conf` (plus `uid`/`gid`/`umask`/`fmask`/`dmask` as needed), then `wsl --shutdown`. Masks work with or without `metadata`, are OR-ed (`umask` default `000`), and remove permissions rather than change Windows permissions; `umask` applies to all, `dmask` dirs, `fmask` files.

Accessing Linux files from Windows (`\\wsl$`) runs as the distro's **default user** with umask `022`; there is no per-Windows-user mapping.

## Case sensitivity

Windows FS is case-insensitive, Linux is case-sensitive. Per-directory case sensitivity matters when mounting NTFS disks or sharing repos between the two. See `case-sensitivity` docs; the mount option is `case=off|dir|force`, and Windows exposes `fsutil file setCaseSensitiveInfo`.

## Things that break

- Editing distro files through `%LOCALAPPDATA%\Packages\...\LocalState\ext4.vhdx` or moving/copying WSL-managed files → corruption. Use `wsl --export`/`--import`, or `\\wsl.localhost\<distro>`.
- 9p server failure makes `\\wsl$` unreachable — check `dmesg | grep 9p`.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/filesystems
- https://learn.microsoft.com/windows/wsl/file-permissions
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/filesystems.md
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/file-permissions.md
-->
