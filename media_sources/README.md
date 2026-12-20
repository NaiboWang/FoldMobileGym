# FoldMobileGym 媒体资源

媒体包提供模拟应用使用的本地图片等素材。完整安装与启动步骤见[项目使用说明](../README.md)。

## 下载与安装

请先安装 Python 3.11 或更高版本，并预留至少 15 GB 可用空间。

从[媒体包下载页](https://github.com/NaiboWang/FoldMobileGym/releases/tag/media-v0.3.3)下载 [`foldagent-gui-media-full-v0.3.3.tar.gz`](https://github.com/NaiboWang/FoldMobileGym/releases/download/media-v0.3.3/foldagent-gui-media-full-v0.3.3.tar.gz)。如果下载页需要登录，请使用具有访问权限的账号。

在仓库根目录执行以下命令，将示例路径替换为实际下载位置。请等待安装完成，不要手动解压覆盖项目文件。

```powershell
python tools/media/install_media_package.py --archive "C:\Downloads\foldagent-gui-media-full-v0.3.3.tar.gz"
```

Linux / macOS 使用 `python3`，并替换为对应的文件路径。

媒体包下载大小为 2,069,979,082 字节，SHA-256 为：

```text
99ed203f585dd0e4e7491fe29e0488b1fec5254f921516df62b3b9470f025ede
```

安装程序会校验文件；如果已有文件的内容与媒体包不一致，安装会停止并保留原文件。

源码中的本说明、`foldmobilegym/NOTICE`、`foldmobilegym/LICENSE-DATA` 和 `foldmobilegym/DISCLAIMER.md` 可以独立于媒体包更新；安装时保留源码版本，且这些文档必须已存在。压缩包及其中全部素材和文档的哈希仍会校验，运行素材、媒体清单、数据快照和代码 LICENSE 仍须匹配固定版本。

## 检查安装

在仓库根目录执行：

```powershell
python tools/media/install_media_package.py --archive "C:\Downloads\foldagent-gui-media-full-v0.3.3.tar.gz" --check-only
```

如果安装失败，请确认下载完整、路径正确、磁盘空间充足，并参考[项目使用说明中的常见问题](../README.md#常见问题)。

## 使用范围与许可

部分外部图片仍需要网络，不能保证所有页面完全离线可用。

源代码许可不代表所有媒体素材均可用于商业用途。项目包含按 CC BY-NC 4.0 发布的数据，第三方图片、内容和品牌的相关权利属于各自权利人。使用或转载前请核实[数据许可](../foldmobilegym/LICENSE-DATA)、[第三方声明](../foldmobilegym/NOTICE)和[免责声明](../foldmobilegym/DISCLAIMER.md)。


## 已审核内容的媒体包清理

源码中的 `foldmobilegym/content-review.json` 记录已确认删除的内容指纹。新安装会排除已删图片，并使用当前受审核的图片索引，旧索引只能在字节完全匹配时更新；用户修改的文件不会被覆盖。重打包工具 `tools/media/repack_reviewed_media.py` 完整验证固定旧包后，保留合适资源并移除已登记图片、所有同内容别名、过时正文副本以及图片索引中的旧路径。它不下载素材，也不代表全部图片都已人工审核。

## 2026-12-20 媒体更新

v0.3.3 已发布，移除了已确认的问题图片和旧数据副本，去除了相册照片的定位元数据，修复了 48 个失效图片路径。请使用最新 main 分支的安装器和校验记录，不要直接解压覆盖项目。已有用户更新源码后，可用新版包重新运行安装命令；安装器只迁移精确匹配的旧文件，不覆盖用户自行修改的内容。详见[内容与媒体审核记录](content-audit-20261219.md)。本次审核不代表全部图片、外部链接、视频或 Git 历史已经人工核验。
