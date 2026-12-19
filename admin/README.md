# 镜头手记 · 在线相册管理

管理入口为 [camerasnowsong.vip/admin/](https://camerasnowsong.vip/admin/)。游客浏览画廊无需登录。

## 首次登录

1. 用网站所有者的 GitHub 账号打开[细粒度令牌创建页](https://github.com/settings/personal-access-tokens/new?name=Snowsong%20Albums&target_name=cartonmouse&contents=write&expires_in=30)。
2. 在 Repository access 选择 Only select repositories，仅选择 camerasnowsong。把 Contents 设为 Read and write，选择合适的到期日。无需授权其他仓库、工作流管理或账号管理。
3. 生成后将令牌粘贴到后台登录框。请像保管密码一样保护令牌，不要分享到聊天或存进仓库。令牌只保存在当前页面内存，直接向 GitHub API 验证。退出或刷新后需重新登录。

GitHub 的[令牌说明](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)介绍了到期与撤销方法。令牌允许修改选中仓库的内容，切勿交给访客。

## 上传与发布

1. 点击「新建相册」填写名称和题材，或进入已有相册点击「上传照片」。电脑支持拖入多张照片，手机可从系统相册选择。支持 JPG、PNG、WebP，请先将 RAW 或 HEIC 导出为 JPG。
2. 浏览器会自动校正方向，读取可用的拍摄时间，逐张生成长边最多 720 和 2200 像素的 WebP。保留原比例，小图不放大。原图由你自行保管。WebP 不带原文件的 EXIF，拍摄时间会写进公开清单。
3. 点击照片可设置标题、年份、手填地点、介绍、相册封面和首页轮播首图。点「精选」默认排到第一位。在「首页精选」中使用前移、后移调整顺序，当前展示前 12 张。相册内的箭头独立控制作品顺序。
4. 点击「预览」核对画廊，点「返回编辑」回到草稿。草稿只在本页保留，刷新、离开或退出会丢失未提交的修改。
5. 点「发布更改」核对照片和删除数量后确认。后台把新增发布图和照片清单一起提交到 main，随后在 [GitHub Actions](https://github.com/cartonmouse/camerasnowsong/actions) 查看部署进度。部署成功后刷新网站检查。若发现其他设备已提交，请保留当前页面，另开后台核对差异。

## 可见性与恢复

- 「隐藏」仅撤下图库展示。图片直链、公开仓库、旧版本和缓存仍可能可见。不要上传私密内容。
- 「待删除」里的照片在确认发布前可以恢复。确认后从当前版本移除对应清单项及没有其他引用的发布图，历史记录仍保留。删掉最后一张照片时，对应相册会随之消失。
- 发布失败会保留本页草稿。网络中断时先查 GitHub 的提交记录，避免重复提交。凭据失效时可保留草稿重新登录。

## 维护

线上数据源是 `src/data/photos.json` 和 `public/site-photos/albums/`。新图使用独立编号，重命名相册不改图片地址。发布时先核对主分支版本，再基于已有树创建提交，禁止强制更新分支。构建会按需生成 1080 像素候选图，并为最多 12 张首页作品生成内嵌预览。

用 `npm run dev` 打开本机的 `/admin/` 可以选择「本机试用」，不写入 GitHub。`npm run build` 会先构建主站再追加后台。原先 `npm run admin` 启动的是旧版原片管理工具，线上图库请勿再使用全量扫描来覆盖清单。
