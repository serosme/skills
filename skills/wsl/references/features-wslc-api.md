---
name: wsl-features-wslc-api
description: WSL container API from Windows apps — Microsoft.WSL.Containers NuGet, WslcService/Session/Container/Process lifecycle in C# and C++/WinRT.
---

# WSL Container API

Windows apps can pull, run and drive Linux containers through the same engine as `wslc.exe`. Ships as the **`Microsoft.WSL.Containers`** NuGet package (C# projection + C++/WinRT headers).

```powershell
dotnet add package Microsoft.WSL.Containers
```

```csharp
using Microsoft.WSL.Containers;
```

```cpp
#include <winrt/Microsoft.WSL.Containers.h>
using namespace winrt::Microsoft::WSL::Containers;
```

> The C++/WinRT projection is in **preview** and may break. Full API surface: <https://wsl.dev/api-reference/>. Runnable samples (ports, volumes, GPU, stdin/stdout streaming): <https://aka.ms/wslc-samples>.

## Objects

| Object | Purpose |
|---|---|
| `WslcService` | Static entry point: check required components are installed, query service version, install missing dependencies |
| `Session` | WSL-backed host that runs containers; manages images (pull, import, load, push, tag, delete) and creates containers |
| `Container` | Created inside a session: start, stop, inspect, delete, run extra processes |
| `Process` | A Linux process in a container: read stdout/stderr, write stdin, send signals, observe exit codes via events |

Typical flow: `WslcService.GetMissingComponents()` → `new Session(SessionSettings)` → `Start()` → `PullImageAsync()` → `CreateContainer(ContainerSettings)` → `Start()` → interact with `Process` → `Stop`/`Delete` → `session.Terminate()`.

## C#

```csharp
ComponentFlags missing = WslcService.GetMissingComponents();
if (missing != ComponentFlags.None)
{
    Console.WriteLine($"WSL components are missing ({missing}). Run: wsl --install");
    return;
}

var sessionSettings = new SessionSettings("MyApp", @"C:\WslcData")
{
    CpuCount = 4,
    MemoryMB = 4096
};
var session = new Session(sessionSettings);
session.Start();

var pull = session.PullImageAsync(new PullImageOptions("docker.io/library/alpine:latest"));
pull.Progress = (op, progress) =>
    Console.WriteLine($"Pull: {progress.Status} {progress.CurrentBytes}/{progress.TotalBytes}");
await pull;

var initProcess = new ProcessSettings
{
    CmdLine = new[] { "/bin/echo", "Hello from WSL Container!" },
    OutputMode = ProcessOutputMode.Event
};
var containerSettings = new ContainerSettings("alpine:latest")
{
    Name = "hello-container",
    InitProcess = initProcess
};
var container = session.CreateContainer(containerSettings);

container.InitProcess.OutputReceived += data =>
    Console.Write(Encoding.UTF8.GetString(data));
container.Start();

// cleanup
container.Stop(Signal.SIGTERM, TimeSpan.FromSeconds(10));
container.Delete(DeleteContainerFlags.None);
session.Terminate();
```

## C++/WinRT

Async calls use `co_await`, so they must run inside a coroutine.

```cpp
auto missing = WslcService::GetMissingComponents();
if (missing != ComponentFlags::None)
{
    printf("WSL components are missing. Run: wsl --install\n");
    return;
}

SessionSettings sessionSettings{ L"MyApp", L"C:\\WslcData" };
sessionSettings.CpuCount(4);
sessionSettings.MemoryMB(4096);
Session session{ sessionSettings };
session.Start();

PullImageOptions pullOptions{ L"docker.io/library/alpine:latest" };
auto pull = session.PullImageAsync(pullOptions);
pull.Progress([](auto&&, ImageProgress const& progress)
{
    printf("Pull: %d %llu/%llu\n", static_cast<int>(progress.Status()),
        progress.CurrentBytes(), progress.TotalBytes());
});
co_await pull;

using namespace winrt::Windows::Foundation::Collections;
ProcessSettings initProcess;
initProcess.OutputMode(ProcessOutputMode::Event);
auto cmdLine = single_threaded_vector<hstring>();
cmdLine.Append(L"/bin/echo");
cmdLine.Append(L"Hello from WSL Container!");
initProcess.CmdLine(cmdLine);

ContainerSettings containerSettings{ L"alpine:latest" };
containerSettings.Name(L"hello-container");
containerSettings.InitProcess(initProcess);
auto container = session.CreateContainer(containerSettings);

container.InitProcess().OutputReceived([](auto const& data)
{
    std::string text(data.begin(), data.end());
    printf("%s", text.c_str());
});
container.Start();

container.Stop(Signal::SIGTERM, std::chrono::seconds(10));
container.Delete(DeleteContainerFlags::None);
session.Terminate();
```

## Key points

- `WslcService` is how you fail gracefully: report missing components instead of crashing.
- The API creates **its own** sessions with `SessionSettings` — `%LOCALAPPDATA%\wslc\settings.yaml` and `.wslconfig` do not apply.
- Choose `ProcessOutputMode.Event` for streaming; other modes return buffered output.
- Always `Stop` + `Delete` containers and `Terminate()` the session, otherwise the session VHDX/VM lingers.
- Enterprise policy can block containers, privileged containers, or non-allowlisted registries for API callers too.

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/wsl-container
- https://wsl.dev/api-reference/
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/wsl-container.md
-->
