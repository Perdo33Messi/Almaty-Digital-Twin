# 发布阿拉木图 3D 地图

这份源码包支持两种用法。只想在电脑上运行，可以直接看下方的本地预览。想把交互地图发到 X，可以将网页托管到自己的 GitHub Pages 上。

## 首次发布

解压 ZIP，在包含 README.md 的目录打开终端。需要 [Git](https://git-scm.com/downloads)、[GitHub CLI](https://cli.github.com/) 和 Python 3.10 或更高版本。

如果还没有登录 GitHub CLI，运行以下命令，通过浏览器登录。

```sh
gh auth login --hostname github.com --git-protocol https --web
```

先检查源码包。此命令不会发布任何内容。

```sh
python3 tools/publish.py
```

下方命令会在当前账号下新建**公开**仓库 Almaty-Digital-Twin，提交清单中的文件并启用 GitHub Pages。脚本会在 README 中填入在线体验链接，设置网页分享预览图，并显示预计的访问网址。

```sh
python3 tools/publish.py --public
```

使用组织账号时，在命令末尾加上 `--owner 组织的GitHub名称`。如果仓库已存在，请使用下方的手动部署方式。请勿将访问令牌写入文件。

首次构建可能需要几分钟。在仓库的 **Settings → Pages** 查看实际网址，确认可访问后再分享。如果源码已经推送成功，但自动启用 Pages 失败，只需在这里手动配置。

## 手动部署

适用于已经修改过的文件、已有 Git 仓库或不使用 GitHub CLI 的情况。

1. 在 GitHub 创建一个空仓库。
2. 将解压后的项目内容上传至仓库根目录，保持 `docs/` 目录层级。不要直接上传 ZIP。确认仓库根目录能看到 README.md 和 docs 文件夹。
3. 打开 **Settings → Pages**，选择 **Deploy from a branch**，分支设为 **main**，目录选 **/docs**，保存。
4. 如果是手动上传，请将在线网址补到 README 顶部，同时把 `docs/index.html` 中的 `og:image` 改为网站下 `images/almaty.jpg` 的完整网址。

## 本地预览与离线导出

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

打开[本地地图](http://127.0.0.1:8000/?lang=zh)。按 Ctrl+C 停止服务。如果希望双击一个文件就能运行，可在项目根目录另开终端，执行以下命令。

```sh
python3 tools/build.py
```

打开生成的 `dist/Almaty.html` 即可离线游览。

## 分享到 X

建议直接上传短视频，并附上已验证的 Pages 网址。在以斜杠结尾的网址后追加 `?lang=en#lake` 可直接进入英文版大阿拉木图湖视角。使用 `#peaks` 进入天山，使用 `#river` 进入叶森泰河。录屏时可按 V 隐藏界面，请在视频中保留地图数据署名。详见 [DATA.md](DATA.md)。
