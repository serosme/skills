# Scoop

检查从软件源或通过 URL 安装的应用。更新前统一预下载，下载时无需退出应用。

## 检查更新

检查前可直接执行不带参数的 `scoop update` 更新 Scoop 自身并刷新软件源，无需单独确认。
随后用 `scoop list` 和 `scoop status --local` 检查安装来源、版本及锁定状态。
需要补充信息时使用 `scoop info <app> --verbose`。通过 URL 安装的软件保留原清单地址。

## 预下载

按原安装来源选择以下一条命令。`$arch` 使用已安装应用的架构。

```powershell
# 从软件源安装的应用
scoop download "$bucket/$app" --arch $arch --no-update-scoop
```

```powershell
# 通过 URL 安装的应用，传入原始 JSON 清单地址
scoop download $manifestUrl --arch $arch --no-update-scoop
```

由 Scoop 解析清单、下载文件并校验哈希。核对命令输出中的版本和校验结果。
需要查看缓存时使用 `scoop cache show <app>`。

## 更新与验证

已下载且本地清单仍匹配时，直接执行 `scoop update <app> --independent`。
退出应用后重试时不主动重复刷新软件源，由 Scoop 复用并校验缓存，不使用 `--no-cache`。
Scoop 自动同步软件源或读取 URL 清单时仍可能需要联网。
同时检查退出码、PowerShell 错误记录及以 `ERROR` 开头的消息。
用 `scoop list` 复核应用版本。
全局安装的应用在更新和清理时均加上 `--global`。

## 清理

将 `$app` 设为已验证的应用名，按安装范围仅执行对应的一条命令。
删除该应用的所有旧版本，保留当前版本和下载缓存。

```powershell
# 当前用户安装
scoop cleanup $app

# 全局安装
scoop cleanup $app --global
```

不使用 `*`、`--all` 或 `--cache`。按更新时的方式检查错误。
