---
name: wsl-features-disks-devices
description: WSL disk management — checking and resizing the distro VHDX, repairing read-only mounts, attaching Linux disks with wsl --mount, and USB passthrough with usbipd-win.
---

# Disks & Devices

Each WSL 2 distro lives in an `ext4.vhdx`. It is thin-provisioned and reports its maximum size (default 1TB) to Linux, even when the physical disk is smaller.

## Check space

```powershell
wsl --system -d <Distro> df -h /mnt/wslg/distro
wsl df -h /                      # fallback on older WSL
```

`wsl --system` runs inside the system distro, where the distro VHD is not the root filesystem — that's why the path is `/mnt/wslg/distro`. Use the documented form with `-d <Distro>`.

## Resize (WSL 2.5+)

```powershell
wsl --shutdown
wsl --manage <Distro> --resize 512GB
```

Accepts `<n>B/K/KB/M/MB/G/GB/T/TB`; decimals (`2.5TB`) are not supported. It runs `e2fsck` + `resize2fs` for you.

### Manual resize (older WSL)

```powershell
wsl --shutdown
diskpart
DISKPART> Select vdisk file="<path-to-ext4.vhdx>"
DISKPART> detail vdisk
DISKPART> expand vdisk maximum=<sizeInMB>
DISKPART> exit
```

Then inside the distro:

```bash
sudo mount -t devtmpfs none /dev
mount | grep ext4            # find /dev/sdX
sudo resize2fs /dev/sdX <sizeInMB>M
```

Shrinking is much harder — size up deliberately.

## Locate the VHDX

```powershell
(Get-ChildItem -Path HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss |
  Where-Object { $_.GetValue("DistributionName") -eq '<Distro>' }
).GetValue("BasePath") + "\ext4.vhdx"
```

Typically `%LOCALAPPDATA%\Packages\<PackageFamily>\LocalState\ext4.vhdx` (Store) or the `--import` target. Do **not** modify or move these files while registered.

## Repair "mounted read-only as a fallback"

Caused by unclean shutdown. Writes fail with `Read-only file system`.

```powershell
wsl --shutdown
wsl --mount <path-to-ext4.vhdx> --vhd --bare
wsl lsblk                          # identify sdX
wsl sudo e2fsck -f /dev/sdX
wsl --unmount
```

Caveats: needs admin; if only one distro exists, `wsl lsblk` may report the file in use — install a second distro temporarily; close Docker Desktop to avoid `ERROR_SHARING_VIOLATION`. `sudo mount -o remount,rw /` only works in memory and loses changes on restart.

## Attaching Linux disks

Requires admin. `wsl --mount` always attaches the **whole disk**, even when you target one partition. It cannot mount the Windows boot disk, a disk in use, or USB sticks/SD readers (use USB passthrough instead).

```powershell
Get-CimInstance -Query "SELECT * from Win32_DiskDrive"   # find \\.\PHYSICALDRIVE*
wsl --mount \\.\PHYSICALDRIVE1
wsl --mount \\.\PHYSICALDRIVE1 --bare                    # attach, mount manually
wsl --mount \\.\PHYSICALDRIVE1 --partition 2 --type ext4
wsl --mount \\.\PHYSICALDRIVE1 --options "data=ordered"
wsl --mount \\.\PHYSICALDRIVE1 --name myDisk
wsl --unmount \\.\PHYSICALDRIVE1                         # omit path = detach all
```

With `--bare`, use `lsblk` and `blkid <device>` inside WSL, then `mount`. Default filesystem is `ext4`; `--options` accepts filesystem-specific options only (`ro`, `rw`, `noatime` are rejected). Only kernel-native filesystems work; FUSE drivers must be used after a `--bare` attach.

VHD: `wsl --mount --vhd <path.vhdx>` (Store WSL). The old path is `Mount-VHD` (admin) then mount `\\.\PhysicalDrive<N>`.

Mounted volumes land under `automount.root` (`/mnt/wsl` by default) and are reachable from Windows at `\\wsl$\<Distro>\<mountpoint>`.

## USB devices (usbipd-win)

WSL has no native USB passthrough; use the open-source [usbipd-win](https://github.com/dorssel/usbipd-win). Requirements: Windows 11 (or the Store WSL on Win10), x64/ARM64, WSL 2, kernel ≥ 5.10.60.1.

```powershell
winget install --interactive --exact dorssel.usbipd-win
usbipd list                     # admin: note the BUSID
usbipd bind --busid 4-4         # admin: share the device once
usbipd attach --wsl --busid 4-4 # keep a WSL shell open or the VM may idle out
usbipd detach --busid 4-4
```

```bash
lsusb                            # verify inside the distro; add udev rules for non-root access
```

While attached, Windows cannot use the device. Any WSL 2 distro can use it.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/disk-space
- https://learn.microsoft.com/windows/wsl/wsl2-mount-disk
- https://learn.microsoft.com/windows/wsl/connect-usb
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/disk-space.md
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl2-mount-disk.md
-->
