# WinGet

仅更新与本机安装实例匹配的软件。更新时下载。

## 检查更新

先执行 `winget source update` 刷新软件源，
再用 `winget upgrade --disable-interactivity` 获取候选项。
用 `winget list --id <id> --exact --details` 核对本机安装信息，
用 `winget show --id <id> --exact --source <source> --version <version>`
核对目标包。比较发行渠道、发布者、安装范围和安装程序类型。
已确认渠道不符或安装程序不适用的项目直接排除，不在清单中列为待核实。
仅凭名称、包 ID 或版本号不能确认匹配。不得自行添加版本锁定。

## 更新与验证

按确认的包 ID、来源、版本、架构和安装范围执行更新，由 WinGet 下载并校验安装包。

```powershell
winget upgrade --id $id --exact --source $source --version $version `
  --architecture $arch --scope $scope --disable-interactivity
```

完成后用 `winget list --id <id> --exact --details` 核对安装位置及版本。
旧版本由安装程序处理，无需额外清理。
