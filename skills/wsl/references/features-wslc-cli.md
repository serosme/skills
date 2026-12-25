---
name: wsl-features-wslc-cli
description: wslc.exe — build and run Linux containers on Windows without Docker Desktop. Covers requirements, run/build/exec/image/container commands, port publishing, sessions, and cleanup.
---

# WSL Container CLI (`wslc`)

`wslc.exe` (also aliased as `container.exe`) ships inside WSL and runs OCI images in a WSL-managed session VM — no Docker daemon, no Docker Desktop, no separate engine. The goals are Docker-CLI familiarity plus tight Windows integration.

> **Requirements:** WSL 2.9.3+ (`wsl --update`, then `wsl --version`). Feature is managed by enterprise policy (`Allow WSL container`, `Allow privileged WSL containers`, registry allowlist) — a blocked policy yields connection/permission errors, not a missing binary.

## Verify

```powershell
wslc version
wslc --help                 # authoritative surface for YOUR version
wslc <COMMAND> --help
wslc run --rm hello-world   # pulls the built-in sample image if needed
```

The CLI tracks Docker's shape but evolves fast (volumes, `--format json`, compose-style flags differ by release). Check `--help` instead of assuming a flag exists.

## Run containers

```powershell
# Throwaway interactive container
wslc run --rm -it ubuntu:latest bash -c "echo Hello from WSL container!"

# Background web server, host 8080 -> container 80
wslc run -d --rm -p 8080:80 --name web nginx
curl localhost:8080

# Command in a running container
wslc exec web cat /etc/os-release
wslc exec web uname        # "Linux" proves it runs on the WSL 2 kernel
```

Flags used in the official examples: `--rm` (delete on stop), `-it` (interactive TTY), `-d` (detached), `-p <host>:<container>`, `--name`. Image pulls happen implicitly.

## Build images

Write a `Containerfile` (Dockerfile syntax) at the project root and build from that directory:

```dockerfile
FROM python:3
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
```

```powershell
wslc build -t helloworld-django .
wslc image list
wslc run -d --rm -p 8000:8000 --name django helloworld-django
wslc container logs django
wslc container stop django
```

Bind your app to `0.0.0.0`, not `127.0.0.1`, or the published port won't reach it.

## Inspect, clean up, monitor

```powershell
wslc image list                 # or: wslc image ls
wslc image inspect <image>
wslc image prune                # unused images

wslc container list             # running; alias: wslc container ps
wslc container list --all       # include stopped
wslc container inspect <id>
wslc container logs <id>
wslc container stop <name>
wslc container prune            # all stopped containers

wslc stats                      # live resource usage
```

Storage is a VHDX per session: `%LOCALAPPDATA%\wslc\sessions\<session>\storage.vhdx` (or under `session.storagePath`). Image/container data counts against `session.maxStorageSize` (default 1 TB).

## Sessions

The first `wslc` command boots a session VM that holds images and containers. It shuts down after `session.idleTimeout` seconds idle (default 30). To apply changed session settings or free memory:

```powershell
wslc system session terminate
```

Next `wslc` invocation creates a fresh session with current settings. Images and containers live in that session's storage VHDX, not in your Windows working directory.

## Networking from a container

| Direction | Address |
|---|---|
| Windows → container | `localhost:<published-port>` (bound to `session.defaultBindingAddress`, default `127.0.0.1`) |
| Container → Windows host | `host.wslc.internal` (configurable; `none` disables) |

To expose a port to the LAN, set `session.defaultBindingAddress: 0.0.0.0` in `settings.yaml` and allow it through Windows Firewall.

## Registry auth

```powershell
wslc login <registry>      # stored per credentialStore: wincred (default) or DPAPI file
```

Private registries may also be constrained by the enterprise registry allowlist policy.

## Boundaries

- `.wslconfig` does **not** apply to `wslc` sessions — CPU/memory/storage come from `settings.yaml` or the API's `SessionSettings`.
- Containers are not Docker Desktop containers: `docker ps` won't see them, and Docker contexts/Compose files are not shared.
- `--privileged`/extra capabilities can be denied by policy.
- Windows apps can drive the same engine through the [container API](features-wslc-api.md).

## Smoke test

```powershell
wsl --update                # must be >= 2.9.3 for wslc
wslc run --rm hello-world
wslc run -d --rm -p 8080:80 --name web nginx
wslc container logs web
wslc container stop web
```

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/wsl-container
- https://learn.microsoft.com/windows/wsl/tutorials/wsl-containers
- https://learn.microsoft.com/windows/wsl/intune
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl-container.md
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/tutorials/wsl-containers.md
-->
