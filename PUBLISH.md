# GitHub 逐版发布

此目录是独立 Git 仓库。原始资料、试算文档与站点发布包存放在仓库外。不要把上一级资料目录作为上传目录。

## 只通过网页上传

1. 创建一个仓库，例如 ProjEval。把发布包解压，上传里面的 index.html、README.md、CHANGELOG.md 和源码目录等，确保 index.html 处于仓库根目录。只发布页面也可单独上传根目录 index.html，页面已内嵌脚本与许可证。
2. 在仓库 Settings → Pages 选择 Deploy from a branch，分支 main，目录 / (root)。访问 GitHub Pages 提供的网址。
3. 每次发布都在同一个仓库更新，提交信息注明版本号。在 Releases 创建同名标签与发行版，附上该版本的 ZIP。网页上传不会自动转移本地 Git 历史。
4. 发布后用无痕窗口核对版本号，试算四年期简例并导出报告。保存网址、版本和验证记录。

## 使用本地 Git 历史

首次连接一个空仓库时，将下方示例地址替换为自己的仓库地址，在本目录执行。

```powershell
git remote add origin https://github.com/USERNAME/ProjEval.git
git push -u origin main --follow-tags
```

后续将版本号、更新记录和重新打包的 index.html 一起提交，使用带注释的版本标签。运行 git push --follow-tags 可同时推送当前分支和关联标签。旧版本可以从标签下载。发布包由 python release.py v0.3.0 从指定标签生成，输出到上一级的“ProjEval发布”目录。

[GitHub Pages 官方说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [管理发行版](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
