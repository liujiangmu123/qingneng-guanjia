# 青能管家 安卓 APK 打包指南

> 本指南面向没有打过安卓包的同学。照着做，你可以从"一份源码 zip"得到"能装到安卓手机上的 APK"。
> 推荐顺序：赶时间演示用【路线C】，要独立安装包用【路线A】，想完全本地掌控用【路线B】。

## 0. 基本信息与源码包说明

| 项目 | 内容 |
| --- | --- |
| App 名称 | 青能管家（学生端演示 App，界面内含"原型仿真数据"标注） |
| 技术栈 | Expo SDK 57（expo ~57.0.12）+ React Native 0.86.2 + TypeScript |
| 应用包名 | `cn.qingneng.guardian.prototype` |
| 版本 | `version: 0.2.0`，`android.versionCode: 2`（两者都写在 `app.json` 里） |
| 源码包 | 本目录下 `青能管家_安卓App_项目源码包.zip`（约 606 KB） |
| 文档日期 | 2026-08-14 |

**源码包内部结构**：zip 打开后顶层只有一个 `mobile/` 文件夹，`package.json`、`app.json`、`eas.json`、`App.tsx`、`src/`、`assets/` 都在 `mobile/` 里面。已剔除 `node_modules`、`.expo`、`.git` 等临时目录，所以解压后第一步永远是先装依赖：

```powershell
# 假设解压到了 C:\qingneng\ 目录（推荐用纯英文路径，原因见路线B的警告）
cd C:\qingneng\mobile
npm install
```

**打包相关的两个配置文件**（源码包里已配好，不需要再改）：

- `app.json`：App 名称、图标、启动屏、包名、版本号（0.2.0 / versionCode 2）。以后每发一版，`version` 和 `versionCode` 都要往上加（versionCode 必须是递增整数，安卓靠它判断新旧版本）。
- `eas.json`：EAS 云打包配置。`preview` 档产出 **.apk**（直接装手机演示用）；`production` 档产出 **.aab**（只用于上架应用商店，手机不能直接安装）。`cli.appVersionSource` 设为 `local`，表示版本号一律以本地 `app.json` 为准。

## 1. 为什么不能用 Python 直接打出 APK

有同学会问："电脑上有 Python，能不能写个脚本直接把项目打成 APK？"——不能，原因如下：

1. APK 不是普通压缩包，它必须经过 **Android 官方构建工具链**：由 Gradle 调用 JDK 编译原生 Java/Kotlin 代码，用 Android SDK 里的工具处理资源、对齐（zipalign）并**签名**（apksigner），没有合法签名的 APK 手机根本不允许安装。
2. 本项目是 React Native/Expo 应用，构建时还需要 **Metro 打包器**（跑在 Node.js 上）把 TypeScript 源码编译成 JS Bundle 再塞进 APK，这一步也和 Python 无关。
3. Python 生态没有任何能替代"JDK + Android SDK + Gradle + Metro"这条链路的打包器（PyInstaller 之类是给 Python 程序用的，跟安卓无关）。本项目制作源码 zip 时用了 Python 的 zipfile 模块，那只是**归档源码**，和构建 APK 是两回事。
4. 当前这台电脑**没有安装 JDK 和 Android SDK**，无法本地构建，所以我们准备了下面三条路线。

## 2. 路线A：EAS 云打包（推荐，本机零环境）

**原理**：把源码上传到 Expo 官方的云构建服务（EAS Build），云端服务器替你完成 Metro 打包、Gradle 编译和签名，最后给你一个 APK 下载链接。本机只需要 Node.js 和网络，**不需要装 Java / Android SDK**。

### 2.1 步骤

**第 1 步：安装 EAS 命令行工具**（约 2 分钟，只需装一次）

```powershell
npm install -g eas-cli
eas --version   # 能打印版本号即成功；报"不是内部或外部命令"就重开一个 PowerShell 窗口
```

**第 2 步：注册 Expo 账号**（约 3 分钟，免费）

浏览器打开 https://expo.dev → Sign Up，用邮箱注册即可。记住用户名和密码。

**第 3 步：登录**

```powershell
eas login     # 按提示输入账号密码
eas whoami    # 显示你的用户名即登录成功
```

**第 4 步：进入项目目录**（路径含中文和空格，必须加双引号）

```powershell
cd "E:\Axinjihua\2027竞赛项目研究\项目申报\创青春比赛项目\青能管家_2026创青春\prototype\apps\mobile"
npm install   # 如果这台电脑还没装过依赖
```

（如果是拿源码包换了台电脑，就 cd 到解压出来的 `mobile` 目录，一样的。）

**第 5 步：发起云打包**

```powershell
eas build -p android --profile preview
```

首次运行会有两个交互提问，都按推荐选：

| 提问 | 怎么选 |
| --- | --- |
| Would you like to automatically create an EAS project…? | 选 **Yes**。EAS 会创建项目并把 `projectId` 自动写进 `app.json` 的 `extra.eas.projectId`，以后不再问。 |
| Generate a new Android Keystore? | 选 **Yes**。签名密钥由 EAS 云端托管，最省心，以后每次打包自动复用。 |

**第 6 步：等待构建完成**（约 10–30 分钟）

命令会先上传源码，然后排队、云端构建。终端会实时显示进度和一个构建详情网址；构建成功后终端直接给出 **APK 下载链接**，也可以随时到 expo.dev 网站 → 你的项目 → Builds 页面下载。

**第 7 步：装到手机**

把 .apk 文件通过数据线 / 微信 / QQ 传到安卓手机，点击安装。手机会提示"未知来源应用"，在弹出的设置里允许本次安装即可。装好后对照第 6 节验收清单逐项检查。

### 2.2 时间与免费额度

- 单次构建：上传几分钟 + 排队 + 云端构建，一般 **10–30 分钟**；免费队列高峰期可能等更久。
- 免费额度：Expo 免费计划每月提供一定次数的云构建额度（目前约 30 次/月，安卓一次构建消耗 1 次），对比赛演示完全够用。额度政策可能调整，以 https://expo.dev/pricing 为准。
- 上架版：需要 .aab 时运行 `eas build -p android --profile production`（.aab 不能直接装手机，只用于应用商店后台上传）。

### 2.3 常见报错

| 现象 | 原因与解决 |
| --- | --- |
| `'eas' 不是内部或外部命令` | eas-cli 没装成功或 PATH 没刷新。重开 PowerShell 再试；仍不行就重跑 `npm install -g eas-cli`。 |
| `Error: Not logged in` | 没登录。运行 `eas login`，用 `eas whoami` 确认。 |
| 提示缺少 EAS project / projectId | 项目还没在云端初始化。运行 `eas init` 按提示创建（或首次 build 时对"自动创建项目"选 Yes）。 |
| `fetch failed` / `ETIMEDOUT` 等网络错误 | 校园网或代理不稳。换手机热点重试；安装 eas-cli 慢可先切换 npm 镜像：`npm config set registry https://registry.npmmirror.com`（注意：eas build 上传本身必须能连通 expo.dev）。 |
| 云端构建失败（红色 Build failed） | 打开终端给出的构建详情网址看日志。多数是网络抖动导致依赖下载失败，点 Retry 或重跑命令即可；若日志指向配置错误，检查 `app.json` 是否被误改。 |

## 3. 路线B：本地 Gradle 打包（需要装环境）

**原理**：在自己电脑上装齐安卓构建环境，用 `expo prebuild` 生成原生 android 工程，再用 Gradle 编出 APK。适合需要离线、可重复打包的场景。**装环境约 1–3 小时（下载量数 GB），首次构建 30–60 分钟。**

### 3.1 安装环境（一次性）

1. **JDK 17（Temurin 发行版）**：到 https://adoptium.net 下载 Temurin 17 (LTS) Windows x64 的 .msi 安装包，安装时勾选 "Set JAVA_HOME variable"。
2. **Android Studio**：到 https://developer.android.com/studio 下载安装。首次启动后进 **SDK Manager**：
   - "SDK Platforms" 页勾选 **Android SDK Platform 36**（本项目 Expo SDK 57 对应的编译版本）；
   - "SDK Tools" 页勾选 **Android SDK Build-Tools**、**Android SDK Platform-Tools**、**Android SDK Command-line Tools**，Apply 等待下载完成。
3. **环境变量**（如安装器没自动设置，用管理员 PowerShell 执行后**重开终端**）：

```powershell
setx JAVA_HOME "C:\Program Files\Eclipse Adoptium\jdk-17.0.16.8-hotspot"   # 改成你实际安装的 jdk-17.x 目录
setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
```

再把 `%LOCALAPPDATA%\Android\Sdk\platform-tools` 加进系统 PATH（设置 → 系统 → 高级系统设置 → 环境变量），这样才能用 `adb`。验证：新开终端运行 `java -version`（显示 17.x）、`echo $env:ANDROID_HOME`。

### 3.2 ⚠️ 特别警告：先把项目挪到纯英文路径

本项目原始路径含**中文和空格**（`E:\Axinjihua\2027竞赛项目研究\...`），Gradle 和 Metro 对中文路径兼容性差，极易出现莫名其妙的构建失败。**打包前务必先把 mobile 项目复制到纯英文路径**，推荐 `C:\qingneng\mobile`。两种做法任选：

- 做法一（推荐）：直接把本目录的源码包 `青能管家_安卓App_项目源码包.zip` 解压到 `C:\qingneng\`，得到 `C:\qingneng\mobile`；
- 做法二：从原目录复制（自动排除临时目录）：

```powershell
robocopy "E:\Axinjihua\2027竞赛项目研究\项目申报\创青春比赛项目\青能管家_2026创青春\prototype\apps\mobile" "C:\qingneng\mobile" /E /XD node_modules .expo .expo-build-check .expo-build-check-ios .claude .git
```

（robocopy 结束时返回码 1 表示"复制成功"，不是报错，不用慌。）

### 3.3 构建步骤

```powershell
cd C:\qingneng\mobile
npm install                      # 安装依赖，约 5–15 分钟
npx expo prebuild -p android     # 生成原生 android 工程目录
cd android
.\gradlew.bat assembleRelease    # 首次会下载 Gradle 和大量依赖，30–60 分钟，需网络通畅
```

构建成功（`BUILD SUCCESSFUL`）后，APK 在：

```
C:\qingneng\mobile\android\app\build\outputs\apk\release\app-release.apk
```

传到手机安装即可（同样需要允许"未知来源应用"）。

### 3.4 签名说明

- **演示装机（默认即可）**：Expo 生成的 android 工程里，release 构建默认复用 **debug 签名**（`android/app/build.gradle` 中 release 的 `signingConfig` 指向 `signingConfigs.debug`），所以上面产出的 APK 可以直接装手机演示，**但不能用于应用商店上架**。
- **正式签名（仅上架需要）**：
  1. 生成 keystore（按提示设密码和信息；**keystore 文件和密码务必备份**，丢了就无法给已上架的 App 发更新）：

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -storetype JKS -keystore C:\qingneng\qingneng-release.keystore -alias qingneng-key -keyalg RSA -keysize 2048 -validity 10000
```

  2. 在 `android/gradle.properties` 末尾追加（密码换成你自己的）：

```
QINGNENG_STORE_FILE=C:/qingneng/qingneng-release.keystore
QINGNENG_KEY_ALIAS=qingneng-key
QINGNENG_STORE_PASSWORD=你的密码
QINGNENG_KEY_PASSWORD=你的密码
```

  3. 在 `android/app/build.gradle` 的 `signingConfigs` 里增加 release 配置，并让 `buildTypes.release` 使用它：

```groovy
signingConfigs {
    release {
        storeFile file(QINGNENG_STORE_FILE)
        keyAlias QINGNENG_KEY_ALIAS
        storePassword QINGNENG_STORE_PASSWORD
        keyPassword QINGNENG_KEY_PASSWORD
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
        // 其余保持不变
    }
}
```

  4. 重新 `.\gradlew.bat assembleRelease`。若走路线A，签名由 EAS 云端托管，本节整个跳过。

## 4. 路线C：不打包直接演示（最快，约 10 分钟）

**原理**：手机上装 Expo 官方的"壳 App"（Expo Go），电脑起一个开发服务器，手机扫码在线加载我们的 App。**没有安装包，但演示效果和真 App 一致。**

1. 安卓手机应用商店（或 https://expo.dev/go）安装 **Expo Go**（用最新版，需支持 SDK 57）。
2. 电脑上进入项目目录并启动：

```powershell
cd "E:\Axinjihua\2027竞赛项目研究\项目申报\创青春比赛项目\青能管家_2026创青春\prototype\apps\mobile"
npm install     # 首次需要
npx expo start
```

3. 确保**手机和电脑连同一个 Wi-Fi**，用 Expo Go 扫终端里出现的二维码，等几十秒加载完成即可演示。

**限制与提示**：

- 手机和电脑必须在同一网段，且演示全程电脑不能关（Metro 服务器在电脑上跑着）；
- 这不是独立安装包，评委手机上不会留下 App；需要"能自己装、能留在手机上"的效果请用路线A/B 打 APK；
- 校园网常隔离设备导致扫码连不上，改用 `npx expo start --tunnel`（走隧道，稍慢）或开手机热点让电脑连。

## 5. 三条路线对比

| | 路线A：EAS 云打包 | 路线B：本地 Gradle | 路线C：Expo Go 演示 |
| --- | --- | --- | --- |
| 适用场景 | 比赛演示要独立 APK，本机不想装环境（**推荐**） | 需要离线、可重复的本地打包能力 | 临时快速真机演示 |
| 前置条件 | Node.js + Expo 免费账号 + 网络 | JDK 17 + Android Studio/SDK + 环境变量 + 纯英文路径 | 手机装 Expo Go + 与电脑同 Wi-Fi |
| 预计耗时 | 首次约 30–60 分钟（含注册），之后每次 10–30 分钟 | 装环境 1–3 小时 + 首次构建 30–60 分钟，之后每次约 10 分钟 | 约 10 分钟 |
| 产物 | `.apk`（preview 档）/ `.aab`（production 档，上架用） | `.apk`（本地生成） | 无安装包（在线加载） |
| 主要风险 | 依赖外网连通性、免费队列排队 | 环境安装繁琐、中文路径坑 | 断网/不同网段就没法演示 |

## 6. 打包后验收清单

拿到 APK 装到安卓手机后，逐项勾选：

- [ ] APK 正常安装，图标与名称显示为"青能管家"，启动屏正常，冷启动进入首页不闪退；
- [ ] 场景切换功能可在 **5 个演示场景**之间切换，页面数据随场景变化；
- [ ] 完成一次"任务打卡"后**积分正确增加**，退出重进 App 数据仍在；
- [ ] 用能异常提醒展示**可解释文案**，且表述为"**需人工复核的线索**"（提供依据，不下安全结论）；
- [ ] 界面上"**原型仿真数据**"标注清晰可见（演示数据均为确定性仿真，非真实采集）；
- [ ] 各页面文案中不出现承诺安全效果的表述（见下节）。

## 7. 表述合规提醒（重要）

本项目定位是**基于校园用能数据的节能行为引导与服务原型**。对外的一切材料（App 文案、答辩 PPT、演示话术）请守住表述边界：

- 不得使用任何承诺安全效果的表述，不得宣称本产品能消除或避免安全事故，也不得声称可替代任何专业电气保护装置或人工管理职责；
- 用能异常提醒只能定位为"**需人工复核的线索**"：系统给出的是数据层面的可解释依据，最终判断和处置由宿管/后勤人员完成；
- 演示数据请始终保留"原型仿真数据"标注，不宣称为真实采集数据。

## 8. 源码包完整性校验

| 项目 | 值 |
| --- | --- |
| 文件 | `青能管家_安卓App_项目源码包.zip`（与本文档同目录） |
| 大小 | 620,682 字节（约 606 KB） |
| SHA256 | `B01E390A4BA2F7AFF26B39510F003962F9ACD3CDF6158DA1653D6207F829294E` |
| 打包内容 | 52 个文件，顶层为 `mobile/`，已排除 node_modules、.expo、.expo-build-check、.expo-build-check-ios、.claude、.git |

拿到 zip 后可在 PowerShell 里重新计算哈希，和上表比对，一致说明文件完整未被改动：

```powershell
Get-FileHash "青能管家_安卓App_项目源码包.zip" -Algorithm SHA256
```
