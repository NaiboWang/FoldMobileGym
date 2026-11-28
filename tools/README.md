# 开发与维护工具

以下路径和命令均从仓库根目录执行。前端依赖安装在 `foldmobilegym/` 子目录。

| 目录 | 用途 |
| --- | --- |
| `browser-automation/` | 定位 Chromium 浏览器、打开模拟应用并等待路由和界面就绪；供检查和媒体脚本导入。 |
| `browser-extension/` | 折叠与分屏控制扩展，安装方法见该目录的 README。 |
| `data/` | `prepare_data.py` 恢复并验证固定版本的数据包；`compare_release.py` 比较数据差异；`snapshot_data.mjs` 导出数据清单。 |
| `media/` | 媒体包构建、安装、验证与演示素材采集。 |
| `release/` | 源码与文档路径检查、源码快照导出、发布环境依赖清单，以及 Git 历史和图片元数据审计。 |
| `reviews/` | `review_*.mjs` 功能回归检查，以及图像健康检查、运行断言和网络证据采集辅助函数。 |

源码与文档路径检查：

```powershell
node tools/release/check_source.mjs
```

数据工具和发布审计的本地测试：

```powershell
python -m unittest discover -s tools/data -p 'test_*.py' -v
python -m unittest discover -s tools/release -p 'test_*.py' -v
```

图片元数据测试需要 Pillow；审计依赖的安装环境清单保存在 `release/requirements-*.txt`。

Node 工具测试只使用 Node 内置模块和仓库源码，不需要前端 `npm ci`、浏览器或媒体包；轻量 CI 会运行同一组 `tools/release` 与 `tools/reviews` 测试。
`test_lightweight_workflow.mjs` 校验当前的 `.github/workflows/lightweight-checks.yml`。
已移除 workflow 的旧 reconstruction 测试不再适用；这里的检查不代表完整媒体安装、生产构建或浏览器回归通过。

Node 工具测试（PowerShell）：

```powershell
$toolTests = @(Get-ChildItem tools/release, tools/reviews -Filter 'test_*.mjs' -File | ForEach-Object { $_.FullName })
node --test @toolTests
```

Node 工具测试（Bash，从仓库根目录）：

```bash
node --test tools/release/test_*.mjs tools/reviews/test_*.mjs
```

发布清单检查（不联网，不作隐私或版权授权结论）：

```powershell
python tools/media/publication_inventory.py --check
```

若 README、演示素材或媒体收据有变动，应先核对变更来源，再运行 `python tools/media/publication_inventory.py --write`，审查 `media_sources/publication-inventory.json` 的差异并随相关修改提交。
清单检查仅确认记录与输入一致；例如 `readme_links_have_matching_local_receipt: false` 仍表示视频链接没有匹配的本地验证收据，并不代表已验证视频内容或下载可用性。

浏览器回归脚本需要先启动本地模拟器，并安装前端依赖和 Edge、Chrome 或 Chromium。各脚本默认端口可能不同，建议显式设置本地地址：

```powershell
$env:FOLDAGENT_REVIEW_URL = 'http://127.0.0.1:3100/'
node tools/reviews/review_contacts_chinese_sections.mjs
```

必要时通过 `FOLDAGENT_BROWSER_PATH` 指定浏览器可执行文件路径。回归脚本的输出位于各脚本指定的 `artifacts/` 子目录。

维护者使用的快照和数据差异脚本会生成文件；执行前应检查脚本要求的源目录与目标目录。
