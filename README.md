# teleagent-dashboard

TeleAgent 云电脑的**实例保活 + 一键打开云电脑 + 每日积分 + 电源管理 + 机器状态**控制台，为异地部署（Docker/NAS/VPS 或任意可访问平台的机器）设计。

## 致谢与修改说明

> 🙏 **本项目的原始代码并非本人开发**，在此向原作者致以诚挚的感谢！

**原作者：**

- 项目最初由 **[TimerDev](https://github.com/TimerDev)** 开发（原名 `teleagent-dashboard`，本仓库绝大多数核心代码均来自 TimerDev 的提交）：https://github.com/TimerDev/teleagent-dashboard
- 本 fork 基于 **[ihpdc](https://github.com/ihpdc)** 的仓库 `xingchenbaohuo-pdc`：https://github.com/ihpdc/xingchenbaohuo-pdc

**衷心感谢 TimerDev 和 ihpdc**：是你们开发并维护了这个优秀的项目，让 TeleAgent 云电脑的保活、每日积分、电源管理变得如此简单易用。本仓库仅在原作基础上做了登录 bug 修复，所有设计与核心代码均源于原作者的辛勤劳动。使用中如遇到问题，请优先支持并关注原作者的原始仓库。

**本仓库的修改**（2026-12，修复内容取自上游 PR：https://github.com/ihpdc/xingchenbaohuo-pdc/pull/2 ，共 2 个提交）：

| 提交 | 说明 |
|---|---|
| `16ce04a` | **fix(login): 建立登录流并跨域携带 cookie，修复 operationToken 换不到** —— 平台 2026-11 改为「登录流（loginFlow）」授权后旧登录链路失效 |
| `b6513ad` | **fix(login): tighten cookie jar matching** —— 收紧 cookie jar 的域/路径匹配 |

具体改动内容：

- 新增**按域匹配的 cookie jar**，登录流 cookie 跨 `teleai.com.cn` / `www.teleai.com.cn` / `agent.teleai.com.cn` 三域正确回送与清除（旧代码用空 cookie jar，会话 cookie 根本没带过去）；
- 登录前先走 `authorize → /master-auth` **建立登录流**，拿到 `uc_login_flow` / `uc_browser_context` / `uc_route_seed`；
- 回跳地址改用新前端规范形式 `?appVersion=`（`source`/`state` 已废弃），并校验回跳/跳转链仅允许 https + 受信域；
- 空值 `Set-Cookie` 视为清除，不覆盖已有有效票据；
- 换票后回调一次 `service/status` **校验 operationToken 真正可用**；
- `data/.secret` 缺失/损坏时明确报错，不再静默重建（避免把「密钥丢了」伪装成「密码错误」）；
- Auth 提示文案由「手机号+密码」改为「账号+密码」（登录名是账号，手机号登录会报密码错）；
- 新增单测 `test/login-cookie-jar.test.js`（`npm test` 运行，4 个用例），`package.json` 增加 test 脚本。

## 功能

- 🔌 **实例保活（换票 + 官方心跳）**：每 5 分钟 `instance/connect` 换票，并同时发官方 `instance/refresh` / `heartbeat` 活跃信号（面板可见心跳轮数）；发现实例关机/排队时自动 `instance/start` **远程拉起**，排队中可一键 `instance/cancel` 取消
- 🚀 **一键打开云电脑**：页面按钮直达官方网页端（临时票据 URL，点击即用）
- 🎁 **每日积分**：自动/手动领取积分福利社 100 积分（平台 API，任意部署环境可用），状态实时展示
- ⚡ **电源管理**（均走平台接口，任意部署位置可用）：**重启云电脑**（`instance/restart`，与官方「恢复与重置」同一动作）、**重置云电脑服务**（`instance/rebuild`，页面二次确认+输入 RESET 后直调）、**平台服务状态**（`service/status`，10 分钟轮询）、**定时重启计划**（自动调 `instance/restart`）
- 🔑 **账号密码登录**：任意部署环境打开页面即可登录获取凭据（滑块验证码自动识别），登录态快过期时自动重登
- 🖥️ **机器状态**：CPU/内存/运行时长/凭据有效期
- 📢 **企微通知**：掉线/自动拉起/积分到账推送（webhook，带冷却去重）
- 📜 活动日志 + 领取时间/保活间隔设置

## 运行（任意平台）

```powershell
cd teleagent-dashboard
npm install          # 仅需 ws 一个依赖
node server.js       # 打开 http://127.0.0.1:8590 → 「🔑 账号登录」登录
```

登录后 JWT 落盘 `data/jwt.txt` 并自动接管凭据；重启后自动恢复（无需重复登录），登录态快过期时自动重登。

> 每日积分自动领取走平台 API（带 JWT 调 `checkTask`），任意部署环境可用；领取失败会通过企微通知提醒。

## Docker 部署（其他机器）

容器内无 Windows 客户端，**直接用页面登录即可**，无需任何 token 文件：

```powershell
# 1) 克隆仓库
git clone https://github.com/TimerDev/teleagent-dashboard.git
cd teleagent-dashboard
# 2) 启动
cp .env.example .env   # 首次部署必改：填 TA_PANEL_USER / TA_PANEL_PASSWORD（面板登录保护，公网/隧道暴露前必须）
docker compose up -d --build
# 3) 打开 http://<目标机IP>:8590 → 「🔑 账号登录」卡片 → 输入账号+密码登录
```

> 面板登录密码不写在 `docker-compose.yml` 里（避免 `git pull` 冲突），统一由同目录 `.env`
> 或部署平台（Portainer / NAS 面板等）的 Environment variables 注入；`.env` 已被 .gitignore 排除。
> 修改 `.env` 后重新 `docker compose up -d` 即生效（配置变了会自动重建容器）。

> 基础镜像默认走 `docker.m.daocloud.io/library/node:20-alpine`（DaoCloud 公共加速，国内直拉）。
> 若构建机可以直连 Docker Hub 或想换镜像源，加 build 参数即可：
> `docker compose build --build-arg NODE_IMAGE=node:20-alpine`（或替换为任何可达的 node:20-alpine 镜像地址）。
> npm 源也固定为 npmmirror，无需外网访问 Docker Hub / npm registry。

登录后 JWT 写入容器内 `data/jwt.txt`（挂载卷持久化），工具自动接管并按 `reloginDays` 自动重登续期，无需人工维护。

> 每日积分领取走平台 API（带 JWT 调 `checkTask`），Docker 下同样可用（无客户端依赖），“立即领取”随时可点。

## 安全说明

- JWT/密码只保存在本机 `data/` 目录（密码为 AES-256-GCM 密文，密钥在 `data/.secret`），`data/` 已被 .gitignore 排除；控制台默认只监听 127.0.0.1
- 密码明文仅在登录瞬间存在于内存，接口不回显、配置不可外部写入
- 重启/重置均走官方接口（`instance/restart` / `instance/rebuild`），重置需页面二次确认+输入 RESET
- **面板自带登录页（可选）**：未登录访问自动跳到内置登录页（深色风格，错误提示/摇动反馈）；验证通过后签发 HttpOnly 会话 Cookie（7 天，改密码即全部失效），期间免重复输入；Basic 照旧支持（curl/脚本带 `-u` 即可）；带节流（10 分钟内连续错 8 次锁定）
  - Docker：同目录 `.env` 填 `TA_PANEL_USER` / `TA_PANEL_PASSWORD`（或部署平台的 Environment variables），`docker compose up -d` 生效；勿改 `docker-compose.yml`，`git pull` 会冲突
  - 本机：同上环境变量，或 `data/config.json` 写 `{ "panel": { "pass_hash": "<sha256(\"user:密码\") 的 hex>" } }`
  - 登录页默认不显示用户名（需在登录页露出提示时设 `TA_PANEL_HINT=1`）；未认证时 API 一律 401，不会重定向泄露入口
  - 公网暴露建议三层叠加：边缘身份（如 Cloudflare Access）+ 面板密码 + origin 只绑回环（`127.0.0.1:8590:8590`）
- 未开启 Basic Auth 时，任何能访问面板的人可调用 `/api/desktop/open` 拿到进入云电脑的临时票据 URL，请勿裸露

## 配置（data/config.json）

| 键 | 说明 | 默认 |
|---|---|---|
| `auth.account / auth.passwordEnc` | 登录账号与密码密文（仅页面登录写入，不可外部配置） | 空 |
| `auth.autoRelogin / auth.reloginDays` | 登录态剩余不足 N 天时自动重登 | true / 7 |
| `keepalive.enabled` | 保活开关 | true |
| `keepalive.mode` | 保活模式（ticket=换票不占位；claim 暂未实现） | ticket |
| `keepalive.refreshSec` | 换票间隔秒数（最小 60） | 300 |
| `notify.enabled / notify.wecomWebhook` | 企微推送 | false / 空 |
| `panel.pass_hash` | 面板 Basic Auth（sha256("user:密码") 的 hex；不设则不启用，优先级：env `TA_PANEL_PASSWORD_HASH` > `TA_PANEL_PASSWORD` > 此处） | 空 |
| `points.claim_time` | 每日领取时间 | 08:05 |
| `points.catchup_on_start` | 启动时补领 | true |
| `power.restart_plan` | 定时重启计划：enabled / mode（daily,weekly）/ time / weekday(0=周日)；面板可配，自动调平台 `instance/restart` 重启云电脑；领取进行中自动跳过 | false / daily / 04:30 / 0 |

> ⚠️ **重启云电脑**：面板按钮与定时重启计划均调用平台接口 `POST /teleagent-manager/v1/instance/restart`（body `{"id":"<实例id>"}`，与官方设置页「重启云电脑」完全一致）——任意部署位置可用，不重装、不影响数据，服务随系统自动启动，约 1 分钟恢复。
> 重置云电脑服务走 `instance/rebuild`（需在面板二次确认并输入 RESET 才会执行），会清系统盘安装的软件与数据、历史任务/工作空间/个人设置保留，约 2 分钟。
>
> 🔐 **首次部署必配面板账号密码**：`.env` 里设 `TA_PANEL_USER` + `TA_PANEL_PASSWORD`（或 `TA_PANEL_PASSWORD_HASH`，即 sha256("user:密码") 的 hex，二选一）——这是打开面板时的登录凭据；公网/隧道暴露前必须设置，否则任何能访问面板的人可调用 `/api/desktop/open` 拿到进入云电脑的临时票据 URL。

## 另一种实现方式：teleagent-keepalive

本项目（`xingchenbaohuo-pdc`）的保活走的是**平台 API** 路线：每 5 分钟 `instance/connect` 换票 + 官方 `heartbeat` 心跳，同时附带每日积分、电源管理、机器状态、企微通知和 Web 控制面板。

如果你更希望**不依赖平台接口**、以更「仿真」的方式保活，可以试试我的另一个项目：

- 📦 **[xiongpf/teleagent-keepalive](https://github.com/xiongpf/teleagent-keepalive)** —— TeleAgent 星辰超级智能体保活脚本（Node.js 版）

它基于 [Playwright](https://playwright.dev/) 驱动本机 Microsoft Edge，**定时自动向 [teleagent](https://agent.teleai.com.cn/teleagent) 发送一个问题**，防止云主机因长时间闲置被自动关闭——模拟真实用户操作，无需逆向网站接口，网站改版也不易失效。功能包括：每 55 分钟随机提问、一次登录后全自动运行、无头静默、登录过期自动弹窗恢复、Windows 计划任务开机自启等，无需 Docker，可跑在云主机内或外部宿主机。

两个项目的对比：

| | 本项目（teleagent-dashboard） | teleagent-keepalive |
|---|---|---|
| 保活原理 | 平台 API：换票 + 官方心跳接口 | Playwright 驱动本机 Edge，定时发一个真实问题 |
| 附加能力 | 每日积分、电源管理、机器状态、企微通知、Web 面板 | 纯保活：随机问题库、无头静默、登录态自动恢复、计划任务 |
| 部署形态 | 任意环境（Docker / NAS / VPS / 本机），浏览器访问面板 | Windows 10/11 + 本机 Microsoft Edge（无需下载浏览器） |
| 接口依赖 | 依赖平台 API，接口改版需跟进代码 | 不逆向接口，模拟真人操作，网站改版不易失效 |

两者互补，可按需选用：想要**功能全面、集中管理**用本项目；想要**轻量、抗改版**的纯保活用 `teleagent-keepalive`。
