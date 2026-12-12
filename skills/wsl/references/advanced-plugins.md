---
name: wsl-advanced-plugins
description: WSL plugins for Windows app developers — DLL registration, lifecycle hooks, signing/test-signing, root namespace, error codes.
---

# WSL Plugins

A WSL plugin is a signed Win32 DLL that the WSL service loads. It lets a Windows application:

- get a callback when the WSL VM starts and when a distro starts
- create Linux processes inside WSL and talk to them over a virtualized socket

Microsoft uses this for the Defender for Endpoint integration; third-party tools (container/IDE/security) use the same mechanism.

## Build & register

Start from the sample: <https://github.com/microsoft/wsl-plugin-sample> (`dllmain.cpp`/`plugin.cpp` lists the exported hooks). Build the DLL in Visual Studio.

Install by pointing a registry value at the DLL (elevated):

```powershell
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Lxss\Plugins" `
  -Name "demo-plugin" -Value "C:\Path\to\plugin.dll" -Force

Stop-Service -Name "wslservice" -Force
wsl.exe echo "test"     # triggers VM start → plugin loads

# uninstall
Remove-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Lxss\Plugins" -Name "demo-plugin" -Force
```

## Signing

Plugins only load if digitally signed and trusted.

```powershell
Bcdedit.exe -set TESTSIGNING ON      # may require disabling Secure Boot / BitLocker
# reboot

$certname = "WSLPluginTestCert"
$cert = New-SelfSignedCertificate -Subject "CN=$certname" -CertStoreLocation "Cert:\CurrentUser\My" `
  -KeyExportPolicy Exportable -KeySpec Signature -KeyLength 2048 -KeyAlgorithm RSA -HashAlgorithm SHA256 -Type CodeSigningCert
Export-Certificate -Cert $cert -FilePath ".\$certname.cer"
Set-AuthenticodeSignature -FilePath "C:\dev\Path\To\Your\WSLPlugin.dll" -Certificate $cert
Import-Certificate -FilePath ".\$certname.cer" -CertStoreLocation Cert:\LocalMachine\Root
```

## Runtime model

- `ExecuteBinary()` processes run in the **VM's root namespace**, not in any distro. That namespace has a minimal Mariner root filesystem on a writable **tmpfs**: changes vanish when the VM shuts down. Inspect it with `wsl --debug-shell` while WSL is running.
- Hooks are **synchronous** — WSL blocks until they return.
- **Any** error returned by a plugin is fatal: the user's distro won't start.
- Plugin code runs in the WSL service's address space. A crash takes down the whole WSL service (potential data loss).

## Error codes

| Error | Meaning |
|---|---|
| `.../Plugin/ERROR_MOD_NOT_FOUND` | DLL couldn't be loaded — check the registry path |
| `.../Plugin/TRUST_E_NOSIGNATURE` | Unsigned or untrusted signature — enable test signing / install the cert |
| `Wsl/Service/CreateInstance/CreateVm/Plugin/*` | Failure in `WSLPLUGINAPI_ENTRYPOINTV1` or `OnVmStarted()` |
| `Wsl/Service/CreateInstance/Plugin/*` | Failure in `OnDistributionStarted()` |

Enterprise policy can disable plugin-adjacent features (debug shell, disk mount); a distro that refuses to start after a plugin install is usually the plugin, not the distro.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/wsl-plugins
- https://github.com/microsoft/wsl-plugin-sample
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl-plugins.md
-->
