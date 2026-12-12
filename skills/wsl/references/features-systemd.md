---
name: wsl-features-systemd
description: Enable and use systemd as PID 1 in a WSL distro, verify units, and understand service lifetime caveats.
---

# systemd

WSL supports systemd as the distro's init (PID 1). It requires WSL 2 and a recent Store WSL (`wsl --version` must work — `--version` failing means an inbox build that needs `wsl --update`).

## Enable

```bash
sudo nano /etc/wsl.conf
```

```ini
[boot]
systemd=true
```

Then restart the distro from Windows:

```powershell
wsl --shutdown
```

Verify:

```bash
systemctl status
systemctl list-unit-files --type=service
systemctl list-units --type=service
```

Debian/Ubuntu/Kali may also need the sysv shim:

```bash
sudo apt-get update -y && sudo apt-get install systemd systemd-sysv -y
```

Ubuntu's current default distro ships with systemd enabled; other distros need the flag above.

## Architectural implications

- systemd becomes PID 1 and the WSL init process becomes its child — keep `[boot] initTimeout` (default 10000 ms) in mind on slow starts.
- WSL's shutdown path is now driven by systemd, which is why a clean `wsl --terminate`/`--shutdown` matters.
- **Services do not keep the distro alive.** The instance lifetime rules are unchanged: when nothing is running interactively, the VM idles out (`[experimental] vmIdleTimeout`, default 60s at VM level; `[general] instanceIdleTimeout`, 15s per distro). Long-running daemons should be paired with a keep-alive (open terminal, scheduled task, or `vmIdleTimeout=-1`).
- `[boot] command=` still runs as root at start, in addition to (not instead of) systemd.

Typical things that now work: `snap install`, `microk8s`, `docker` engine inside the distro, `systemctl enable --now <unit>`, journald logs via `journalctl`.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/systemd
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/systemd.md
-->
