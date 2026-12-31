---
name: wsl-features-networking
description: WSL networking — NAT vs mirrored mode, finding the distro/host IP, LAN access and portproxy, DNS tunneling, firewall and proxy behavior.
---

# Networking

Default mode is **NAT**: the WSL 2 VM has its own virtual NIC and IP, and Windows forwards `localhost` ports into it. On Windows 11 22H2+ prefer `networkingMode=mirrored`, which mirrors host interfaces into Linux.

Both modes rely on Windows services from the **Virtual Machine Platform** feature. Without it WSL may start with no network and warn `Failed to start virtual networking - please install the optional component Virtual Machine Platform by running: wsl.exe --install --no-distribution`. Run that command as admin and restart, or enable Virtual Machine Platform in Windows features. The full Hyper-V feature is not required, and enabling it without Virtual Machine Platform may not restore connectivity.

| Capability | NAT | Mirrored |
|---|---|---|
| Windows → Linux via `localhost` | yes (`localhostForwarding`) | yes (`127.0.0.1`, not `::1`) |
| Linux → Windows via `localhost` | no (need host IP) | yes |
| LAN → WSL | no (needs portproxy) | yes |
| IPv6 | limited | yes |
| Multicast / `.local` mDNS | no | yes |
| VPN compatibility | weaker | better |

## Find the IPs

```powershell
wsl -d <Distro> hostname -I        # distro IP as seen by Windows (uppercase -I)
```

```bash
ip route show | grep -i default | awk '{ print $3 }'   # Windows host IP as seen from WSL
```

Lowercase `hostname -i` is a diagnostic placeholder (`127.0.1.1`), not the routable address. Both tricks are unnecessary in mirrored mode.

## Reach WSL from the LAN (NAT)

WSL 2 acts like a VM with a changing private IP, so publish a port on the Windows host:

```powershell
wsl.exe hostname -I        # pick one IPv4 address from the output
netsh interface portproxy add v4tov4 listenport=4000 listenaddress=0.0.0.0 `
  connectport=4000 connectaddress=<yourWSLIPAddress>
```

Applications must bind `0.0.0.0`, not `127.0.0.1`, to accept non-loopback traffic. Remember `localhostForwarding` only covers loopback.

In mirrored mode, add a Hyper-V firewall rule instead:

```powershell
New-NetFirewallHyperVRule -Name "MyWebServer" -DisplayName "My Web Server" `
  -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts 80
```

## Settings that matter (`.wslconfig`)

| Setting | Effect |
|---|---|
| `networkingMode=mirrored` | New architecture; required for most modern features |
| `dnsTunneling=true` (default) | Resolves DNS via the VM boundary instead of packets — the fix for most VPN/DNS breakage |
| `dnsProxy=true` | NAT-only; Linux DNS points at the NAT gateway (`false` copies Windows DNS servers) |
| `autoProxy=true` (default) | Injects Windows HTTP/HTTPS/`NO_PROXY` into Linux (uppercase and lowercase); PAC is exposed as `WSL_PAC_URL` and is not natively supported by Linux |
| `firewall=true` | Windows Firewall + Hyper-V rules filter WSL traffic |
| `[experimental] ignoredPorts` | Mirrored mode: ports Linux may bind even if Windows uses them |
| `[experimental] hostAddressLoopback` | Mirrored mode: allow host↔container via non-loopback host IPs |

After changing any of these: `wsl --shutdown`.

## DNS details

- With tunneling on, Windows' DNS suffixes (global → supplemental → per-interface) and DoH/DoT are applied to Linux queries; the 3-server limit of `/etc/resolv.conf` disappears.
- `wsl.conf` `[network] generateResolvConf=false` **breaks** DNS tunneling. `generateHosts` is ignored while tunneling is on (the Windows hosts file is applied directly).
- `.local`/mDNS resolution requires mirrored mode plus `libnss-mdns` and `mdns_minimal` in `/etc/nsswitch.conf`; it does not work with NAT + DNS tunneling.

## Known interactions

- **VPN/security agents:** NAT + Cisco AnyConnect can break routing (see Cisco's WSL workaround); Global Secure Access needs `dnsTunneling=false` or `networkingMode=nat`; mirrored mode is confirmed broken with some Bitdefender/OpenVPN/McAfee versions.
- **Firewall policy:** if "Rule Merging" is `No` in the Public profile, WSL has no network until an admin adds rules.
- **Disabling IPv6 via `DisabledComponents`** breaks WSL networking; disable the binding per adapter instead (`Disable-NetAdapterBinding -ComponentID ms_tcpip6`).
- **Mirrored mode + Docker Desktop:** published ports (`-p`) can fail to create; use `--network host` or list the port in `ignoredPorts`. Docker containers running NetworkManager should disable it.
- Ports 68/135/1900/2869/5004/3702/5357/5358 received by the host are never steered into the VM in mirrored mode.
- WSL sets `accept_local`, `route_localnet`, `rp_filter`, IPv6 `accept_ra`/`autoconf`/`use_tempaddr` itself in mirrored mode — don't override them.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/networking
- https://learn.microsoft.com/windows/wsl/troubleshooting
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/networking.md
-->
