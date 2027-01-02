# 哔哩哔哩增强

## 参数说明

| 参数             | 可选值 / 格式               | 默认值      | 说明                                                                                                                                                         |
| ---------------- | --------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 动态最常访问     | `auto` / `show` / `hide`    | `auto`      | `auto`：仅当列表中存在直播状态时显示；`show`：显示；`hide`：隐藏                                                                                             |
| 屏蔽热搜         | 配置为 `#` 时关闭           | 开启        | 默认开启，配置为 `#` 时关闭                                                                                                                                  |
| 创作中心         | `0` / `1`                   | `0`         | `0`：隐藏；`1`：显示                                                                                                                                         |
| 过滤置顶评论广告 | `0` / `1`                   | `1`         | `0`：关闭；`1`：开启                                                                                                                                         |
| 优化评论区加载   | 配置为 `#` 时关闭           | 开启        | 默认开启，配置为 `#` 时关闭                                                                                                                                  |
| 空降助手         | 配置为 `#` 时关闭           | 开启        | 默认开启，配置为 `#` 时关闭；需开启脚本通知，安装[快捷指令](https://www.icloud.com/shortcuts/cc2ae6567d7c4f5b8ee86c4af1209a08)并启用自动化                   |
| 空降助手域名     | 域名                        | bsb.prts.cc | [服务器列表](https://github.com/BilibiliSponsorBlock/server_list/blob/main/data/servers.json) · [节点测速](https://nkbe.top/bilisponsorblock/speedtest.html) |
| 空降助手策略     | 策略名称                    | DIRECT      | 默认直连，建议配置为代理策略                                                                                                                                 |
| 优化CDN          | 配置为 `#` 时关闭           | 开启        | 默认开启，配置为 `#` 时关闭；海外用户请手动修改自定义CDN或者关闭优化CDN功能                                                                                  |
| 自定义CDN        | CDN域名                     | 腾讯云      | 见[CDN域名](#cdn域名)                                                                                                                                        |
| 屏蔽P2P          | `DEST-PORT` / `#`           | `DEST-PORT` | 默认开启，配置为 `#` 时关闭                                                                                                                                  |
| 日志等级         | `1` / `2` / `3` / `4` / `5` | `4`         | `1`：DEBUG；`2`：INFO；`3`：WARN；`4`：ERROR；`5`：OFF                                                                                                       |


## CDN域名

- `upos-sz-mirrorcos.bilivideo.com` (腾讯云)
- `upos-sz-mirrorcosb.bilivideo.com` (腾讯云)
- `upos-sz-mirrorcoso1.bilivideo.com` (腾讯云)
- `upos-sz-mirrorali.bilivideo.com` (阿里云)
- `upos-sz-mirroralib.bilivideo.com` (阿里云)
- `upos-sz-mirroralio1.bilivideo.com` (阿里云)
- `upos-sz-mirrorcosov.bilivideo.com` (腾讯云海外)
- `upos-sz-mirroraliov.bilivideo.com` (阿里云海外)

## 常见问题

- **不显示弹幕**

  MitM添加主机名 `-raw.githubusercontent.com` 后重试

- **是否支持Script Hub？**

  不支持

## 支持的APP

| Surge                                                                                                                  | Loon                                                                                                                                                                                   | Egern                                                                                                                                                                               | QuantumultX |
| ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| [模块地址](https://raw.githubusercontent.com/kokoryh/Sparkle/refs/heads/master/release/surge/module/bilibili.sgmodule) | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fkokoryh%2FSparkle%2Frefs%2Fheads%2Fmaster%2Frelease%2Floon%2Fplugin%2Fbilibili.lpx) | [一键安装](https://egernapp.com/modules/new?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkokoryh%2FSparkle%2Frefs%2Fheads%2Fmaster%2Frelease%2Fsurge%2Fmodule%2Fbilibili.sgmodule) | 不支持      |

## 特别鸣谢

- [@app2smile](https://github.com/app2smile/rules)
- [@BiliUniverse](https://github.com/BiliUniverse/Universe)
- [@Maasea](https://github.com/Maasea/sgmodule)

