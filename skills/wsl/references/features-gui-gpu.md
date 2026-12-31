---
name: wsl-features-gui-gpu
description: WSLg Linux GUI apps (X11/Wayland) and GPU compute in WSL — vGPU drivers, CUDA, TensorFlow/PyTorch DirectML, multi-GPU selection.
---

# GUI & GPU

Both require WSL 2 plus an up-to-date Store WSL (`wsl --update`).

## Linux GUI apps (WSLg)

Supported on Windows 10 build 19044+ / Windows 11. Linux X11 and Wayland apps render into normal Windows windows: Start-menu entries, taskbar pinning, alt-tab, copy/paste across OSes.

Prerequisite: a **vGPU-capable Windows driver** from Intel / AMD / NVIDIA / Qualcomm (Adreno for Snapdragon X Series; other Snapdragon devices via Windows Update or the manufacturer). This gives hardware-accelerated OpenGL. Install the Windows version of the driver on Windows, not a Linux display driver inside WSL. For NVIDIA GPUs, the CUDA Toolkit is not needed to run Linux GUI apps.

```bash
sudo apt update
sudo apt install -y gnome-text-editor gimp nautilus dbus-x11 vlc x11-apps
xeyes            # smoke test
```

- Launched apps appear in Start under the distro name (e.g. Ubuntu → GIMP).
- WSLg is not a desktop environment — it relies on the Windows desktop; install apps, not a full DE.
- Not available on WSL 1 (`wsl --set-version <Distro> 2`).
- "cannot open display" debugging: the WSLg wiki page on diagnosing those issues.

Toggle support with `.wslconfig` `[wsl2] guiApplications=false` (then `wsl --shutdown`).

## GPU compute

`.wslconfig` `[wsl2] gpuSupport=true` (default) para-virtualizes the GPU; `wsl.conf` `[gpu] enabled` and `appendLibPath` control library exposure. Drivers are installed **on Windows only** — do not install a Linux display driver inside WSL.

### NVIDIA CUDA

1. Install the latest NVIDIA Windows driver.
2. Inside the distro install the CUDA toolkit (`nvidia-smi` should already see the GPU via `/usr/lib/wsl/lib`).
3. For containers, register the NVIDIA runtime and run with `--gpus all`:

```bash
distribution=$(. /etc/os-release; echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-docker-keyring.gpg
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list \
  | sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-docker-keyring.gpg] https://#g' \
  | sudo tee /etc/apt/sources.list.d/nvidia-docker.list
sudo apt-get update && sudo apt-get install -y nvidia-docker2
docker run --gpus all -it --shm-size=1g --ulimit memlock=-1 --ulimit stack=67108864 \
  nvcr.io/nvidia/tensorflow:20.03-tf2-py3
```

### DirectML (AMD / Intel / NVIDIA)

```bash
wget https://repo.anaconda.com/miniconda/Miniconda3-latest-Linux-x86_64.sh && bash Miniconda3-latest-Linux-x86_64.sh
conda create --name directml python=3.7 -y && conda activate directml
pip install tensorflow-directml          # TensorFlow-DirectML
sudo apt install libblas3 libomp5 liblapack3 && pip install torch-directml
```

### Multiple GPUs

MESA can only target one adapter at a time; pick it by name as shown in Device Manager (string match, prefix works):

```bash
export MESA_D3D12_DEFAULT_ADAPTER_NAME="NVIDIA"
```

CUDA-only workloads expose all GPUs normally (`CUDA_VISIBLE_DEVICES`).

<!--
Source references:
- https://learn.microsoft.com/windows/wsl/tutorials/gui-apps
- https://learn.microsoft.com/windows/wsl/tutorials/gpu-compute
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/tutorials/gui-apps.md
- https://raw.githubusercontent.com/MicrosoftDocs/WSL/main/WSL/tutorials/gpu-compute.md
-->
