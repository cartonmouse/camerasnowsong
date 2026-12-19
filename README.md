# camerasnowsong

一个个人摄影作品集网站，用相册和题材整理照片，保存一次次观看、行走和按下快门的记录。

在线访问：[https://camerasnowsong.vip/](https://camerasnowsong.vip/)

## 项目简介

`camerasnowsong` 是一个静态个人摄影网站。它不依赖传统后端，而是通过本地照片目录、相册配置文件、发布图生成脚本和 GitHub Pages 部署流程来管理作品。

「镜头手记」采用暖白底色和紧凑的横幅封面。顶部导航可进入作品图库、相册、关于和收藏。光圈标志见 [mark.svg](./public/mark.svg)。

## 功能特性

- 首页封面支持手动翻页，下方的精选作品沿用首页照片管理中的排序、隐藏和数量设置。
- 在图库可按题材和拍摄年份筛选，也可从导航进入相册。画廊可用宽度达到 900 像素时，默认每行展示 4 张。相册封面统一为 3∶2，单张作品按原始比例排列。
- 通过页头输入框搜索照片标题、相册、题材、地点或年份。按 `/` 聚焦搜索，多个关键词用空格分隔。清空搜索后展示精选作品。
- 点击爱心收藏照片。收藏仅将照片 ID 保存到当前浏览器的 `localStorage`，不上传，也不影响首页精选。
- 打开照片后，用方向键、左右滑动或翻页按钮切换。按信息键查看拍摄说明，按 Esc 关闭大图。
- 相册可以配置标题、描述、题材、封面和单张照片信息。
- 本地相册管理工具支持扫描相册、编辑信息、Star 首页照片和更新主站数据。
- 原图保存在 `public/photos/`，网站发布使用 `public/site-photos/` 中生成的轻量 WebP 图片。
- 数据同步脚本会生成 `src/data/photos.json`，供主站读取。
- GitHub Actions 自动构建并部署到 GitHub Pages。
- 支持自定义域名访问。

## 维护首页封面

在 [heroCaption.js](./src/lib/heroCaption.js) 的 `coverIds` 中按顺序填写照片 ID。封面只使用首页当前展示的精选照片。如果候选全部移出精选，封面会回退到精选的前五张。

同一文件的 `captions` 为部分照片提供展示标题、地点和替代文字。手填的照片标题和地点优先。需要调整宽屏或竖屏封面取景时，在 [Hero.jsx](./src/components/Hero.jsx) 的 `focus` 和 `coverWidth` 中设置对应照片的焦点和宽度。打开大图始终显示完整构图。

本地预览只需要仓库里的发布图。若本机没有原始照片，请勿运行照片同步、清理或重新发布脚本，以免覆盖现有清单和发布图。

## 技术栈

- React
- Vite
- Node.js 本地脚本
- Python + Pillow 图片处理
- GitHub Actions
- GitHub Pages

## 本地开发

安装依赖：

```bash
npm install
```

启动主站：

```bash
npm run dev
```

默认访问：

```text
http://127.0.0.1:5173/
```

启动本地相册管理工具：

```bash
npm run admin
```

默认访问：

```text
http://127.0.0.1:4000/admin
```

## 照片管理流程

照片源文件按相册放在：

```text
public/photos/
```

每个相册文件夹可以包含一个 `album.json`，用于记录相册标题、描述、题材和单张照片信息。

常用流程：

```bash
npm run admin
```

然后在管理页面中：

1. 点击“扫描”，识别 `public/photos/` 中的相册和照片。
2. 编辑相册信息、题材分类和单张照片信息。
3. 给需要展示在首页的照片设置 Star。
4. 在“首页照片管理”中调整展示顺序。
5. 点击“更新主站”，生成主站数据和发布用 WebP 图片。

也可以使用命令行同步：

```bash
npm run photos:sync
```

生成发布用 WebP 图片：

```bash
npm run photos:publish
```

## 构建与验证

运行数据和布局相关测试：

```bash
npm run test:data
```

运行管理工具测试：

```bash
npm run test:admin
```

构建生产版本：

```bash
npm run build
```

## 部署

本项目通过 GitHub Actions 部署到 GitHub Pages。推送到 `main` 分支后，工作流会自动执行构建并发布网站。

当前自定义域名：

```text
camerasnowsong.vip
```

GitHub Pages 原始地址：

```text
https://cartonmouse.github.io/camerasnowsong/
```

## 项目文档

更完整的维护说明见：

- [版权与复用说明](./NOTICE.md)

## 版权与许可

本仓库公开可见，但公开不等于授权复用。

所有照片、图片资产、相册描述、照片标题、照片说明、个人文字和网站文案均保留版权，未经许可不得复制、转载、改作、商用、用于训练数据集，或作为他人作品展示。

网站源代码目前未授予开源许可证。除非之后明确添加许可证，否则不得复制、修改、再发布或包装成自己的项目。

如需授权，请联系：

```text
paperboxmouse@163.com
```
