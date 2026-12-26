# 持续复刻执行记录

## 12 月 26 日接续

- `30b9ac8` 已推送。7 个向导的 44 项操作、修复选中标记后 9 个入门页的 44 项操作，以及两库 32 项真实源码、剪贴板和下载检查与 2 项目录检查都通过。最终版本通过格式、lint、类型检查、两库构建和 709 项工具测试。64 份下载的独立验收另计。`8caebbb` 的排队任务由后续推送替换，修复保留。
- 源码面板与项目下载现在按 Application、Commerce、Data 分别请求源码，复用已解析的模块，只在生成时加入当前主题。新测试按两套组件库将每个入口的完整依赖图与仓库文件逐项比对，并逐条检查目录归属。试验对比 sheet-20、blog-1、chart-1 的默认文件、复制结果、单文件与 ZIP 内容相同。三项初次打开传输量约减少 49%、64%、30%。其中 sheet-20 一次完整渲染耗时增加约 0.37 秒，不能据此声称所有场景加速。

- `c3a76f9` 远端三组浏览器检查通过，第三组 1084 项通过、3 项失败，Pages 跳过。除审计标题外，回滚测试在确认框完成焦点交接前发送了 Escape，防火墙测试在切换中同时匹配两个面板。`8caebbb` 已推送，增加确认框取消键、关闭后原按钮焦点与流量断言，用对应标签页限定规则和 9 条历史记录，切回后再确认草稿。审计、回滚、防火墙本地共 30 项通过。
- 向导与入门页第二轮 82/86。修复后 320 像素双库时区操作通过，390 像素点击返回也能继续到工作区。工作区的选中对勾向右突出 3.0625 像素，现为标记预留间距，补充两库 320 像素逐个选择 8 档人数的面板宽度检查。

- 向导和入门首轮原生测试 30 项通过、56 项失败，其中 42 项在共用时区输入框出现 4 像素横溢。保留失败记录和原断言。调整末端按钮边距、按钮点击区和窄屏标签换行，修复发票行隐式网格列、提交时的加载图标改变按钮名称，以及 Base UI 滑块拇指未继承标签和当前值的问题。产品测试限定在新建的 Material 选项组，并检查原组未变。
- 二轮检查暴露了窄屏返回按钮按下位移和默认下拉容器为空的问题。返回按钮居中改用独立变换；时区菜单在弹窗内仍挂载到弹窗，无弹窗时使用组件默认容器。后续账单与商品表单直接复用发票摘要、金额检查和图库上传，原向导仍允许 10 张图片。

- `48e154f` 已限定审计事件面板的当前标题，并核对关闭相关事件后的焦点，10 项本地交互通过。此提交单独的排队任务被后续推送替换，改动已包含在后续版本内。
- `d228293` 已推送。24 个侧栏均已改用对应界面。最新一批通过 676 项工具测试、类型检查和两套构建。56 项原生交互首轮 54 项通过，另 2 项在 Radix 方向键按下与异步焦点移动之间提前松键。检查改为按键期间核实选中项和焦点，松键后再次确认。14 项设置交互复核、18 项源码和下载检查、35 项共用弹窗及通知回归通过。58 份原始包的下载与独立运行另行记录。
- 7 个向导及 9 个入门入口已从通用表单拆分。按公开预览分别组织步骤、摘要、侧栏、弹窗和命令行视图。复用 ReUI Stepper、Frame、NumberField、CodeBlock、Badge、颜色选择器、头像上传与日期选择示例。金额、席位、草稿、邀请、产品、设置和本地安装进度由各流程维护。付款、邮件、凭据和命令行均为本地示例，不调用外部服务。

- 已核实 `09f4ff3` 的四组浏览器检查和 GitHub Pages 自动部署均成功。复核该版本的 48 份原始下载，源码、剪贴板、单文件及项目清单已比对。12 份业务项目通过独立构建及 24 项移动和桌面操作，36 份面板按原始依赖单独检查。
- 对照公开 Sheet 的标题、层级、标签、窄屏和表单流程，先拆分 `sheet-12..14` 与 `sheet-22..24`。以真实 Sheet 打开正文，关闭后焦点回到触发按钮。Cron 使用 Strata 排程和时区计算，审计支持事件链接、请求时间线和复核撤销，数据连接支持测试后选表、脱敏预览和本地关联。
- 实际复用免费 ReUI CodeBlock、Timeline、NumberField、Stepper、Frame、Badge、Alert 与既有图表。任务运行、凭据检测、记录复核和数据采样均在本地模拟，不执行命令或连接外部服务。下一批核对发布、规则和 SLO，再接续其余 Sheet。
- `3761987` 已推送，646 项工具测试、50 项定向浏览器检查、类型检查和两套生产构建通过。远端构建与三组浏览器检查通过。第 3 组在切换审计标签时同时匹配了详情标题和时间线标题，导致部署跳过。`48e154f` 精确检查详情二级标题，退出旧面板后再次验证焦点。本地 10 项审计检查均通过。
- `sheet-15..21` 接续改为独立的部署、规则和服务目标面板。部署的暂停、回滚和重试改变本地运行记录；规则编辑保留匹配条件，取消后恢复请求标签与焦点；服务目标按观察期和排除项重新计算错误预算。复用免费 ReUI Filters、Marker、CodeBlock、Timeline 和图表，未连接生产环境。

- `c3a76f9` 已推送，659 项工具测试、32 项交互和图表检查、两套生产构建通过。首轮并行构建时 3 项源码加载超时。停止并发编译后，原有时限下单独运行的 22 项源码、复制和下载检查全部通过。
- `09f4ff3` 的 36 份账户和运维面板原始下载也已完成清单复核和独立构建，加上业务场景共 48 份。
- `sheet-1..11` 接续使用独立项目、工单、帮助、快捷键、评论、通知、聊天、设置与指标界面。删除通用占位正文，所有 24 个入口共用可返回焦点的真实 Sheet。编辑类使用受控选择器，聊天和通知复用已有的本地会话、消息组件与免费上传、滚动及提示控件。仅模拟本地操作，不调用模型、不向外发送消息或文件。

## 从 `1061382` 接续

- 首批提交 `3c02c5c` 和 `1ee280d` 已推送。18 个区块的源码面板直接定位到表单内容的实现文件。Manifest 的客户分组接通现有目录、创建表单和分组成员导出。旧版的 8 项专项检查均复现问题，首批修复通过 10 项浏览器检查和 632 项工具测试。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/48918674099)
- 第二批已推送至 `0f2eb96`。预约日期与时段、赛事名单与发球分组、备件与工单、客户名录 CSV 均接通本地演示数据。12 个原始下载项目通过严格类型检查与生产构建，在手机和桌面完成 24 组独立交互。[分项记录](2026-11-12-visual-replication-backlog.md)
- 后续复核发现，隔离安装时 Robot Fleet 地图无法直接解析 GeoJSON 类型。下载模板现显式声明该类型包。预约页随浏览器显示时区，重置时恢复首日和键盘焦点。赛事编辑器按开球方式显示时间提示，返回列表时关闭未保存的详情编辑器。备件表在直接打开时也能显示缺货与补货状态。
- `0bc60ab` 通过 633 项工具测试、两库构建、48 项专项浏览器检查及 16 项源码与下载检查。GitHub Pages 队列由新版本接替尚未启动的 `0f2eb96`。预约页再按实测调整日期标题和手机日期按钮高度。
- 补查 Manifest 和 Surge 订单详情、履约状态与 CSV。打开订单时只查看，明确选择操作才修改该订单。Golf 的报名控件、名单人数和详情按同一规则判断满员或关闭，保留进行中赛事的现场报名。
- 上述修改已推送至 `0c96735`，两库构建、634 项工具测试、68 项专项浏览器检查和 16 项源码及下载检查通过。8 份下载项目分别通过严格类型检查及构建。
- Miro 的 Open Time 对照了公开诊所演示的标题快捷按钮、医生入口、展开与收起、具体时段预填。复用 ReUI SidebarMenuButton、Progress、ScrollArea、Sheet 和 Event Calendar。演示空档按本地 10 月 22 日的椅位、营业时间和已保存的预约计算。[公开演示](https://miro-clinic.reui.io/dashboard)
- `da3bc8c` 已推送，14 项专项检查通过，两个原始下载项目都通过独立构建和手机、桌面预约验证。复核时发现新预约在窄屏上将开始和结束时刻分成两行，诊室和备注在保存时丢失。后续修复沿用原有表单和椅位日历，取消后清空草稿，保存后可在该次预约的详情查看诊室和多行备注。
- `5cd1dca` 已推送。两库的 20 项 Miro 专项检查和 38 项源码及下载检查通过。对照 390px 公开页，开始和结束时间同在距顶部 411px 的一行，备注框在底栏上方。16 份原始下载项目已核对 5,252 个成员与 20,491 条本地引用。
- 交叉检查了预约时区、诊所员工看板、赛事计分和异地备件。时区取预约时刻的偏移量。员工看板沿用免费 ReUI Kanban，显示预约诊室和实际时长，备注只在详情显示。Golf 的分组、场上时长和成绩卡采用同一开球时间。Robot Fleet 的工单区分机器人所在地点与备件库存地。
- `2680bf8` 的 48 份原始下载项目均通过类型检查和生产构建。独立运行时，两库都复现了手机维护页的撤销提示遮挡补货按钮。`bf33637` 将该页的手机提示移到上方，保留撤销功能。两份修复后的原包均通过构建及 390px、1440px 的原操作检查。
- 对照公开预览，`profile-2`、`profile-4`、`profile-6`、`profile-7` 和 `settings-5` 有五种独立布局。拆开原先共用的表单，消除 Radix 下部分按钮误提交，分别验证管理员、邮箱、推荐奖励、会议记录和角色权限。源码选择同步指向各自实现。区块下载须包含复用的电话、审批人和时区控件，连同类型定义和许可声明。[对照记录](2026-11-12-visual-replication-backlog.md#account-settings)

## 12 月 8 日第二批

- 本批基于 `55f19f9`，四个浏览器分片合计通过 4,052 项，Pages 部署 `8373203536` 成功。[上一批工作流](https://github.com/caovc/reui-pro-block/actions/runs/48008634214)
- Pulse 知识库把窄屏的 ReUI SidebarTrigger 放回顶栏布局。旧版在 320px、390px 和 540px 的面包屑图标下方仍有一个重叠的侧栏点击区。两库都保留原有手机导航与文章入口。
- Calendar Contacts Hub 调整手机 Schedule 面板的成功提示位置。共用的事件表单保留现有 ReUI 日历和 Dialog，Schedule 的 New Event 可在上一条成功提示可见时再次点击。
- Environment Shell 搜索使用侧栏已有的 12 个页面，嵌套结果显示所属分组。免费 ReUI Sidebar、Command 和手机 Sheet 共用当前页面状态。演示内容区使用 Bricklane 占位内容。[公开说明](https://reui.io/blocks/application/app-shell/app-shell-7.md)
- Environment 手机顶栏允许分行显示原有的免费 ReUI DropdownMenu 和 System Monitor 控件。此前 Sera 390px 下，Monitor 遮住 Production 的标签末尾和箭头；320px 下，点击 Production 中央实际打开 Monitor。窄屏现在为完整的组织、环境名称和状态留出空间。四个新增回归在旧产物全部复现，并在修复后与六个既有导航和监控用例一同通过。
- 区块详情的抽屉和 Code 标签复用已有模板源码选择器及免费 ReUI Combobox。按完整路径或文件名过滤，默认入口和空查询文件顺序保留。源码数据、复制和下载继续读取既有导出结果。
- Signal Accounts 在同一次模板会话中保留交接结果与搜索词。可按公司或负责人查找，并下载筛选后的 CSV。交接建议仍按完整本地工作量计算，筛选后看不到原入口时焦点回到搜索框。[公开 Accounts](https://signal-analytics.reui.io/accounts)
- Strata 新建事件的 ReUI CalendarSelect 显示草稿所属的年月，并可从演示当前年选到下一年。普通日历与 On-call 继续共用 General 的周起始日和 UTC 日期。
- Meeting Scheduler 取消时同时恢复初始日期和可见月份。Session Booking 继续通过同一个免费 ReUI CalendarSelect 支持键盘选日、切换月份与重订场次。[公开说明](https://reui.io/blocks/application/schedule/schedule-3.md)
- 冻结候选通过两库生产构建、36 项专项浏览器用例和 8 项未修改的源码面板回归。六个改动面在旧构建复现失败，源码面板也在旧构建实际打开后确认缺少搜索输入。四份实际 FAQ ZIP 均通过源码、依赖及许可核对。
- 七处改动在两库、八样式和两档视口共通过 224 组交互，另有 86 项相关回归通过。16 份实际下载项目均通过严格类型检查、生产构建、源码及依赖核对。独立项目在手机和桌面完成了 32 组主要交互。

## 12 月 8 日接续

- 重新核对官网 79 个区块分类。687 个现行区块的地址和短标题均有本地记录，另外保留旧 Deploy Board。官网 24 个模板入口均有对应的本地模板。Signal 与 Margin 的现行官方演示均返回 HTTP 200，模板工具栏已改用这两个直达链接。[Signal](https://signal-analytics.reui.io/) · [Margin](https://margin-finance.reui.io/)
- 接续基线为 `7fddf9c`。四个浏览器分片各通过 1,003 项，Pages 部署 `8230465270` 成功。上一版的 Base UI／Sera 手机 Golf 搜索与机器人详情焦点回归也随该次验收通过。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/46901485269)
- Pulse 知识库会清理搜索词两端的空白，并向读屏软件播报匹配数。关闭直接打开或通过历史记录打开的文章时，焦点回到该指南；如果筛选已隐藏指南，焦点回到搜索框。两库的 23 项浏览器检查通过，覆盖 320px、390px 和 1440px、文章操作和实际源码下载。
- Strata 的每周起始日现在由本地模板会话中的 General 设置控制。ReUI EventCalendar 与新建事件的 CalendarSelect 共用该值，默认从周一开始，普通日历和 On-call 日历均响应修改。两库共通过 28 项浏览器检查。两份实际 ZIP 内的四个改动模块及两个免费日历实现均与生产候选源码一致。
- Calendar Contacts Hub 的搜索可以打开四个实际面板，切换面板会保留本次预览中新建的联系人与事件。三个事件入口共用日程数据，Schedule 按提交日期显示事件。复用 ReUI Sidebar、Calendar 和 Command。两库桌面与手机的八项新检查通过，另有三项共享日历面板回归通过。
- Inventory Admin 的搜索现按实际分组打开 Stock Alerts、Refunds 等入口，手机可从侧栏按钮打开原生导航面板，关闭后焦点返回入口。两库通过八项浏览器检查，覆盖 320px、390px 和桌面。实际源码、剪贴板、单文件和 ZIP 均完成核对，两个 ZIP 均保留对应库的 ReUI 侧栏及许可。
- Signal 的公开演示已可访问，并确认 North Star 与 Goals 是独立入口。Bricklane 将原有关系图移到 `/north-star`，计分卡保留 `/goals`，指标链接会恢复分组和焦点并保留预设。切换页面保留会话内对连线与权重的修改。两库的 14 项原生检查通过，覆盖直接进入、浏览器历史、源码复制、单文件与 ZIP。关系图继续使用现有 React Flow 和本地数据，页面复用免费 ReUI Frame 和 Badge。[公开 North Star](https://signal-analytics.reui.io/strategy/north-star)
- Golf Tee sheet 现在按仍可编辑的场次推荐加人，Open places 与剩余名额也读取同一条件。3:28 PM 小组开球后，工具栏推荐 3:44 PM，剩余可售名额从 7 变为 5。两库桌面与手机的四项专项检查通过，另有 12 项既有场次流程与源码下载检查通过。场次筛选在桌面验证，手机验证真实工具栏和弹窗回焦。
- 六个模块的八样式、双库和两宽主流程共通过 192 组首轮检查。截图复查发现三处控件重叠。Inventory 手机侧栏改用免费 ReUI 的图标轨道按钮，并让两组顶栏按钮分行。Pulse 的紧凑图标按钮保留无障碍名称。Golf 的 Tee sheet 和 Members 搜索文字与图标留出 8px。三处问题共用十个回归用例，旧产物全部复现，修复后全部通过。

## 12 月 2 日接续

- Pulse 文章保留本地内容、头像和下载行为。文章分类现在位于带书本图标的 SheetTitle，文章标题下的两个 ReUI Badge 分别带锁和认证图标，作者和日期同排。手机端 390px 时，标题、徽标和作者与官网的位置差在 0.22px 以内。两库八样式与额外的 Nova 手机检查共 34 组，复制和关闭回焦全部通过。
- 双栏 FAQ 对应官网的一组多选 Accordion。两栏共用六个问题的键盘次序；“Book a review”使用 ReUI Button 渲染链接，保留官网示例的占位地址。官网不同样式的边框、内边距和手机底部联系区分别核对。

## 12 月 1 日接续

- Category Tabs FAQ 保留 ReUI Tabs 和 Accordion。Base 的方向键移动分类焦点，Enter 或空格确认；Radix 随焦点切换。支持入口使用链接。两库、八种样式在 390px 和 1440px 的 32 组交互全部通过，另测 320–1024px 的 128 组布局。Nova 两种宽度下，12 个控件的外框坐标均与对应官网预览一致。
- Pulse 知识库的 18 个指南入口支持复制、在新标签页打开，以及浏览器前进和后退。图库链接保留当前预设，下载项目使用独立文章参数。从列表打开再关闭会把焦点还给原链接。文章面板复用 ReUI 按钮并在面板内反馈复制结果，窄屏操作区可以换行。桌面卡片区顶部位于 y=128，官网为 y=127。

- Seat Stepper Pricing 的两份官网预览采用不同的提示框定位。Radix 首个提示与按钮相隔 10px，手机上左沿可到 x=0；Base 相隔 4px，左沿保留 5px。两份公开预览的 20 条提示内容和尺寸一致。价格区块现在为实际组件库传入对应定位参数，保留已有 ReUI NumberField、Badge 和原生 Tooltip。两库独立下载项目均验证了键盘、鼠标、席位数量与月付/年付切换。[价格区块工作流](https://github.com/caovc/reui-pro-block/actions/runs/46621175614)
- Tempo 看板的工具栏现在直接读取 Kanban 中的任务数和列数。手机可以点击“New task”按钮下缘，新建后总数和所在列一起更新。任务卡片复用 ReUI Frame、Badge 和 ProgressCircle。源码面板列出实际的 `boards.tsx` 和 `tempo-board.css`。

- Overture 的首个 Tab 现在显示跳到正文的链接，继续 Tab 可直接进入邮箱。保留原生校验和本地报名确认，在 320px Sera 下完整显示长邮箱。首屏按视口高度排版，1440×844 下报名表单回到官网实测的 y=552.5；600px 宽时表单纵排，从 y=529 开始。两库的 12 项布局检查及 8 项键盘与报名检查在生产构建上通过。简短视口和带模板工具栏的预览也验证了按钮边缘的真实点击。

- 重新读取官网 79 个公开分类。687 个当前区块的地址与短标题全部对应本地记录；本地另外保留旧 Deploy Board。官网模板索引的 24 个入口也全部对应本地模板。这次清点核对目录身份，逐页视觉验收范围见视觉待办。
- Schedule 9 现在允许预约后改选时段，再次确认时保留原日期和时长。复用的 ReUI CalendarSelect 和 Calendar 使用稳定的根节点及月份、年份下拉组件，原生选择控件在日期变化后能把键盘焦点还给原按钮。在 Nova、Sera 和两种宽度下，两库共八项年月键盘用例在旧版全红、修复版全绿。另有 11 项 Atlas、Roster、Strata 与日程日历的现有用例通过。
- 在 Sera 390px 手机上，60m 按钮右缘曾到达 x=385.66，超出 x=350 的预约面板。时长按钮组现在允许换行，保留 ReUI 按钮尺寸。两库 × 八风格 × 两宽度的 32 组实测中，全部 160 个按钮的文字及左右点击位置都可达。

- 在 `7e0c621` 部署版本上继续审阅。Review 3 手机评论区、评论提交后的焦点、Schedule 3 手机排会按钮与 Limelight 首屏控制台均已修复并推送至 `2676ecf`。三项各自的两库实际下载项目均通过严格类型检查与生产构建。六个独立项目分别在桌面和手机上完成评论、排会或指标切换，共 12 种组合。[首批工作流](https://github.com/caovc/reui-pro-block/actions/runs/46556992071)
- Brand Scorecard 的默认表体现有 18 行，涵盖销售、毛利、客户及库存。分组采用现有 ReUI Data Grid 的原生展开控件。选择指标可联动月份图与排名，隐藏品牌列或差值列也会调整页脚。原有四项附加财务指标仍可通过分组选择器查看。
- 客户、订单、评价与库龄指标使用 Bricklane 独立编写的月度观测数据。销售和订单量覆盖所选期间，期末库存量按本地采购成本估值，评价均分按评价数加权。新增商品线没有这些记录时显示缺失值。本地分组排名对该组有优劣方向的指标名次等权计分。必要指标缺失时不排名，持平时并列。此公式未在公开参考页得到确认。
- Schedule 2、3、9 的源码选择器现在直接打开实际预订组件。评分卡与预订源码均已加入对应的浏览器与下载检查。
- 在独立下载的 Sera 评分卡中，Bracken 的品牌提示曾覆盖 Columns 按钮。鼠标从提示内容移到按钮中心时，点击被提示框接收。品牌提示现在使用实际工具栏边界与提示尺寸决定原生定位，打开时才监听滚动和尺寸变化。新增用例覆盖首次悬停、隐藏再恢复品牌列、键盘关闭和矮视口。
- GitHub 上的手机用例测得 “Customers rank” 文字宽 89px，从 x=40 延伸到 x=129，超出右界为 x=125 的单元格。手机分组标题改用独立的展开按钮列，文字可以在剩余空间换行。同一 CI 镜像复验 Radix 和 Base 下的 Nova 390px 与 Sera 320px，原版四项均失败，修复版四项均通过。[修复前](https://github.com/caovc/reui-pro-block/actions/runs/46574592308) · [修复后](https://github.com/caovc/reui-pro-block/actions/runs/46574688072)

## 11 月 30 日接续

- 编辑器的原生导航键现在在浏览器移动或扩展选区后，将新光标同步给 ProseMirror。原 CI 记录中，第一次 Ctrl+End 后的 Enter 插在旧段落，随后加粗选中了文末的示例文字。Radix 和 Base 的新增回归均在旧版测得 DOM 位置 761、编辑器位置 183。修复后的生产构建通过 40 项编辑器检查，包括输入、撤销、重做、加粗、刷新、表格选区和只读模式。[原失败分片](https://github.com/caovc/reui-pro-block/actions/runs/46411922094/job/141837307396)

- 浏览器分片连续两次在安装 Chromium 时退出。工作流现在从锁定依赖读取 Playwright 版本，使用同版本官方镜像。四个分片已成功启动容器、校验同一 Pages 构建产物并进入原生测试。[镜像修复的运行记录](https://github.com/caovc/reui-pro-block/actions/runs/46427195643)

- Golf Robot Fleet 的十页候选已经接入主站，目录共有 24 个模板。独立预览、两库源码查看与 ZIP 下载已验收。两个独立项目均验证了一笔会员消费与首页计数联动，以及刷新后仍保留 66 笔销售记录。工具测试通过 615 项，CI 收集到 3,773 个浏览器用例。十页在 Base UI 和 Radix UI、八种样式及两个宽度下，共 320 种组合通过页面与交互检查。首轮 288 项通过。其余 32 项均是手机 Tee sheet 和 Shop 的标题，文字测量包含字形上方的留白。复测逐一检查截图中实际墨迹与裁切边界，32 项均通过。另逐张比对了 20 张官方参考图与两库的 40 张默认样式截图。

- `012200f` 的 Actions 通过 3,824 项，四项失败，部署跳过。两项会员预设修复见 `23764ad`。另一项出现在从搜索打开 Dunelet 详情并按 Escape 之后：Base UI 的已关闭透明遮罩仍拦住地图上的实际指针点击。Golf 现在只对自己已关闭的对应遮罩释放点击，仍打开的相邻弹窗保留拦截。正式重建的两库共通过 8 项原首页检查和 8 项遮罩、焦点及地图回归。[失败分片](https://github.com/caovc/reui-pro-block/actions/runs/46402434299/job/141804173939)

- 第四项失败发生在 Base UI／Sera 的 Mossvale 品牌提示框。远端记录显示弹窗回焦后按 Escape，提示框仍可见。本地旧版未稳定重现原顺序，但以真实鼠标移动复现了按 Escape 后同一触发器不能重新显示提示框。品牌触发器现明确处理 Escape，丢弃该次尚未完成的打开请求，并在新的鼠标动作或重新聚焦时恢复。最终候选的 16 项原品牌回归和 4 项新回归全部通过，覆盖两库、Nova 与 Sera、相邻提示框及内容悬停。[失败分片](https://github.com/caovc/reui-pro-block/actions/runs/46402434299/job/141804174083)

- Filebox 与 Filespace 的主应用栏使用现有 ReUI SidebarRailButton，Drive、Workspace、Pricing、Settings 现在分别具有真实的路由链接。本站内普通跳转会收起手机侧栏，打开新标签及复制链接保留原挂载路径和预设。20 项两库导航验收、53 项原有回归和 3 项原有源码与下载检查通过。两模板的四份实际 ZIP 分别通过严格类型检查与构建，独立站点的中键新页、返回和键盘操作均通过。Filebox 新标签页登录后仍进入原目标页面。公开参考中的新标签行为来自 Filespace；Filebox 官网在此次核对时要求登录。

- 最终整合版 `012200f` 在两个基础库、八种样式和两个宽度下，Golf 的六个改动页面及全局搜索共 224 项通过；同一产物上的八项状态与焦点回归也全部通过。两库的 Golf 和 Flow-2 各有一份从页面实际下载的项目，均已独立严格构建并验证业务操作。用户日志中的 Roster 源码列表与 ZIP、Lucent 手机侧栏 Escape 和 Manifest 两库手机刻度也在整站复验通过。[整合提交](https://github.com/caovc/reui-pro-block/commit/012200fb8a484cd936196271019c57a32948e307)

- Golf 初版 `0495665` 的 Actions 通过 3,770 项，有三项失败。Manifest 空 SKU 问题已在 `a5a05b2` 修复。另外两项都是会员创建测试将无效的 `preset=nova` 传给整站入口，Base UI 被重定向到默认 Radix。现用合法的 JSON 预设保留基础库、Nova 样式和暗色模式，并核验进入名册、打开档案、返回和刷新的实际 URL。旧用例在整站重现两红，修正后的四个原组合及 20 项相邻用例通过。[原失败分片](https://github.com/caovc/reui-pro-block/actions/runs/46391920370/job/141766636409)

- Golf 的 Requests 服务卡统一为 166px，补齐停靠状态和数量；Sera 手机的展开箭头与目的地文字之间保留 4px 以上间距。Robots 根据搜索结果更新状态计数，六格电量指示器保留可访问数值。Course 的四态地图图例及标记共同反映限制状态，从地图打开弹窗后按 Escape 会返回原标记。两库、两宽的 Requests 12 项验收和 Course／Robots 16 项验收通过，另有 12 项既有操作及 8 项入库用例通过。

- Golf Members 在两库、两宽的名册行均为 56px，间隔 4px。桌面标题与完整元信息并排。此前各列的位置和宽度均保留，20 项既有功能及几何用例通过。

- Flow 节点菜单在两库均可用指针及键盘打开。节点内按钮的按键与画布拖拽独立；以 Enter 打开手机编辑面板时，新的关闭按钮不会接收同一次按键。选择框用例验证原生选项列表与对应的弹出层。最终同一份代码和测试在两库分别通过 29 项，一次共 58 项。默认 CI 入口明确覆盖 11 项 Base UI 相关用例。[交互修复](https://github.com/caovc/reui-pro-block/commit/28c415864ca2809601dd5461e3bf853bdcbb8758)

- Manifest 允许新建商品时留空可选 SKU。库存台账为这些变体分配货号，之后清空货号、重命名或调整行顺序都保留原库存记录。删除仍有未结采购单的变体会提示取消订单，已归档变体的历史订单继续指向原记录。19 项模型检查、10 项双库业务回归、原 CI 两项创建流程及 12 项既有库存流程通过。两份实际下载的独立项目均通过严格类型检查与构建；留空货号创建售价 149、库存 7 的变体后，编辑页和台账使用同一个自动货号。

- Golf 的会员目录现在使用与官方对应的工具栏排序。两库、两宽均核验四种排序下全部 60 行的顺序，修复前后各列宽度相同。搜索会员后打开其稳定编号对应的档案，选择开球时间则打开 Tee sheet。独立预览、目录和块内预览的键盘与触摸导航共 24 项通过。[提交](https://github.com/caovc/reui-pro-block/commit/22eac1b4943226cee61451e391684f7ce8606e8d)

- Flow 预览现直接加载已有画布组件。在相同生产构建与冷浏览器中，Radix 请求从 277 减至 78，Base UI 从 283 减至 85，传输字节分别下降 73.8% 和 73.3%。两个基础库、八种样式的节点、连线、字体及控件测量一致。把原有用例也放到 Base UI 运行时发现 7 项失败，旧版本在相同用例上也全部复现。指针操作无法打开节点菜单，按 Enter 则会同时打开编辑器，该交互问题已单独排查。[按需加载提交](https://github.com/caovc/reui-pro-block/commit/307f28e4478273697652391dbf2757b2b8ac47e5)

- Tee sheet 现按筛选后的时段统计每小时的开球组数与球员人数。390px 和 1440px 的列表行在两库均为 64px，相邻行间隔 4px，与官方参考相同。十项浏览器用例通过，包括添加或移除球员时对应小时的人数变化。

- Robot Fleet 提交 `96d0897` 的四个浏览器分片共通过 3,613 项。两项 Flow 字体验证失败与 Merchant 中复现的问题相同，后续提交 `4f66e4a` 已处理。另一项失败来自 Manifest 创建含变体商品时留空可选 SKU，现已在本地新旧两版复现。此次部署跳过。[Robot Fleet Actions](https://github.com/caovc/reui-pro-block/actions/runs/46382460234)

- Merchant 提交 `91ec6cf` 的 Actions 通过 3,526 项，3 项失败，部署跳过。两个宽度的 Flow 字体断言因浏览器资源记录达到 250 项而缺少已经加载过的 Inter 文件，`4f66e4a` 对应的 27 项原用例与回归已通过。第三项出现在相邻品牌提示框切换。Radix 两种样式复现后，将品牌提示框的原生 Provider 局部隔离；包含旧断言的 16 项通过，修复为 `0c07290`。[Merchant Actions](https://github.com/caovc/reui-pro-block/actions/runs/46373225054)

- Fourplex 的 26 条有义财务行及 ROI 页脚与公开参考逐行对应。年/月/百分比切换、贷款摊销、行复制和编辑都使用同一模型。两库通过 16 项原生操作、4 项源码与下载验证，以及 4 项既有编辑和粘贴回归。两个实际 ZIP 均可独立构建，修改贷款期限会重新计算现金流。

- Robot Fleet 加入 Dashboard 目录，包含调度、机器人、任务、地图、维护、告警及设置。通过 20 项两库业务流程和 32 项响应式布局检查。地图在外部瓦片不可用时显示原创示意图，保留真实标记与可访问列表。两份实际 ZIP 均可独立构建运行。

- 品牌提示框修复已随 `9576608` 推送。保留原 8 项断言，新增 4 项逐帧验证，实测 84 帧均能完整显示品牌名。其父提交 `b6f391d` 包含 Manifest 库存修复，单独运行在排队期间被 GitHub 取消，两项修复一起进入新流水线。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/46379766640)

- Manifest 的库存台账、补货队列和采购单已接入共享的 SKU 库存。创建或编辑目录商品、首页补货、采购收货会同步更新相关页面。两库手机与桌面共通过 28 项新增库存流程，两份实际下载项目均通过严格类型检查、构建和独立浏览器验证。
- 表头修复 `ead613d` 的 Actions 共通过 3,449 项，唯一失败位于 Radix Nova 的 390px 品牌名提示框。首次显示时透明度为零，测试在同一帧测量文本可见性。该运行跳过了部署。[失败日志](https://github.com/caovc/reui-pro-block/actions/runs/46362811568/job/141684024912)

- Merchant 已作为 `91ec6cf` 推送到 main；该提交包含 Lucent 折叠箭头修复。GitHub 替换了排队的 Lucent 单独运行，未为它执行测试或创建部署。Merchant 的 Actions 运行以 3,529 项浏览器用例为目标。[Merchant Actions](https://github.com/caovc/reui-pro-block/actions/runs/46373225054)

- Sera 的登录页条款按钮继承了过高的按钮尺寸，390px 页脚超出首屏。选品表头同样继承了 24px 横向内边距，商品分类名出现纵向裁切。两个使用方现通过实际 Button 的尺寸与字排属性消除冲突。登录验收 16 项通过，选品表头的原 4 个失败及 4 个 Nova 对照全部通过。
- 在 CI 同款 Vite 预览中，门店两页的 8 个流程、损益及设置的 11 项检查通过。门店审批快照来自实际账本，覆盖取消回焦、确认、继续编辑和重新打开页面。两库的自定义工作区名称另通过 4 项成员及连接状态隔离检查。

- 月度计分板 `ec07cb0` 的四个 Actions 浏览器分片分别通过 861、861、860、860 项，合计 3,442 项。该提交已由 Pages 部署 `8159107528` 成功发布。[部署记录](https://github.com/caovc/reui-pro-block/actions/runs/46358575070/job/141683282887)

- Merchant 已从模板目录接入，可通过模板预览、独立预览及 ZIP 项目打开。页面复用免费 Sidebar、Frame、Data Grid、Filters、Kanban、日历、Gantt、数值输入和弹窗组件。库存、采购、选品与门店汇总按原创示例账本计算。
- 两库的 16 条路由在手机和桌面共通过 64 次页面检查。另对 16 页、两库、八种样式、两个宽度进行了 512 次页面加载、视口和头栏点击区域检查。首页另通过 32 次真实采购按钮检查。另有 14 项核心回归、16 项登录流程和 517 项工具测试通过。实测两份下载项目均能独立构建运行。独立项目也验证了盘点、预测确认和登录入口。
- 官网页面的运行说明区分了各类数据的生命周期。Forecast 保留当前会话的编辑；Sales & Margin 与门店模块离页后重新初始化。退出时重新载入登录页。登录直接打开选定的首页，公开业务地址可直接访问。[官网说明](https://reui.io/template/merchant-retail)

- Quick Entry 修复 `d45429f` 的四个分片各通过 859 项，共 3,436 项；同一 SHA 的 Pages 部署 `8158244662` 已成功。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/46356150981)
- Lucent 的 Services 收起时现指向右侧，展开时指向下方。实际复用了免费 SidebarCollection 的 Collapsible 与现有图标，只在 Lucent 内响应原生展开状态。两库共 14 项原生导航验收通过，覆盖手机和桌面；新增断言测量箭头路径的宽高。

- `main` 上的 `dd0b012` 完成了全部 3,432 项浏览器测试，3,431 项通过。唯一失败在 Base UI 的 1440px Quick Entry Brief，高度与预期 621px 相差 212px。四个分片中另外三个成功。上次失败的六项 Roster 日期表头检查已通过。此轮跳过 Pages 部署，最近一次成功部署仍为 `c812033`（部署 `8126187499`）。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/46138990824)

- 在上次提交的生产包复现了 Base UI 的切换瞬间。旧 Action 面板的 192px 高度和 20px 间距仍参与布局，使新 Brief 对话框高达 833px。Quick Entry 现同步隐藏旧面板，保留原生选项卡和各自的草稿。两库的 390px、1440px 回归及相邻流程共 24 项首次通过。修复已推送至 `d45429f`。[Actions](https://github.com/caovc/reui-pro-block/actions/runs/46356150981)

- 新版 Brand Scorecard 默认展示 Markdown。七个可由账本计算的月度指标共用同一组坐标刻度，各品牌以不同颜色标出最高月、中位数和最低月。组合统计按每月原始金额、件数汇总。选择 Styles 可查看每款商品在整段期间的毛利，原有 Weekly 区间仍可从菜单选择。Nova 双库的手机与桌面实测中，四个刻度均与各品牌网格线同高，文字完整。首条指标分别从 y=395 和 y=327 开始。

- 两库八种样式分别在 390px 和 1440px 通过了全部 32 项计分板验收。另有 4 项账本补充检查、46 项相关浏览器回归和 477 项工具测试通过。两库各下载了 Brand Scorecard 和 Category Margin 两个独立项目，18 项源码与下载检查、四份严格构建及四项独立项目浏览器检查全部通过。严格构建复用了已核对版本的依赖。

- 月度计分板已推送至 `ec07cb0`。后续修正了 Sera 品牌按钮和最右侧 Spread 控件的裁切。两库在 390px、1440px 的 Nova 和 Sera 共八项首次通过。测试覆盖实际横向滚动、完整文字、品牌详情和三次排序恢复，另有 22 项相邻回归通过。[月度计分板 Actions](https://github.com/caovc/reui-pro-block/actions/runs/46358575070)

- 官网 79 类、687 个 Block 在本地均有同名条目。官网新增了三个 Dashboard，模板总数升至 24。Merchant 的公开首页、规划、选品、采购、门店、促销和设置均可访问；Robot Fleet 和 Golf Robot Fleet 分别有自己的 Dashboard 和业务路由，三个模板独立跟踪。

## 11 月 28 日接续

- `0a01840` 的 Actions `45552159237` 和 Pages 部署 `8049898823` 成功。后续提交 `f0b68b0` 的 Actions `45554925051` 共 3,331 项浏览器用例通过、一项失败，部署跳过。失败发生在 Radix、Sera、320px 的 Quick Entry 邀请流程，按 Escape 后父对话框仍然打开。
- 在旧生产包上保留选择器真实的退出动画，Quick Entry 和 Create Project 的两库用例均复现了相同问题。选择器已经设置原生关闭状态，父对话框仍将挂载中的元素当作打开。两个使用方现只在选择器仍打开时拦截 Escape，沿用已接入的免费选择器和两套原生对话框。
- Atlas 的三个账户导航链接在 Sera 390px 将页面撑到 402px。窄屏导航现按可用宽度排布真实链接，保留完整标签、路由和键盘焦点。
- Dispatch Map 手机端原先在隐藏的桌面面板挂载尺寸为零的图表。现在仅在可见概览中挂载已有的 ReUI 环形图，保留路线面板的 DOM、已选站点和滚动位置。
- Base UI 的 New delivery 在取消后将焦点留在页面主体。Dispatch 现等关闭状态提交后再把焦点还给发起控件。双库的 8 项检查覆盖了手机与桌面图表、取消、Escape、提交、嵌套弹窗和跨面板焦点。
- Atlas 手机导航通过 40 项原生检查，覆盖双库八样式的 320px、390px 以及 Sera 的浏览器 32px 默认字号。另行检查桌面时，两库 Nova 通过；两库 Sera 的按钮下缘比导航底线多 2px，标签与点击点可见，和下一张卡片仍有 17px 间距。该测量保留在视觉待办。
- 从官网逐类核对 79 个分类，687 个公开 Block 的名称、编号、类别及链接均与本地一致。本地另保留历史 Deploy Board。21 个公开模板名称及类别一致。云 Chromium 以系统信任链和既有网络策略打开 Strata 设置页，返回 200。
- 最终两库产物的 Quick Entry 与 Create Project 共 12 项通过，涵盖原 CI 失败路径、关闭动画、退出后焦点、实际文件上传和项目下载。Dispatch 的 4 项扩展检查还验证了 24 次图表测量、真实新建与撤销，两库均无零尺寸图表告警。地图使用本地底图。
- 上述修复已推送为 `c812033`。Actions `46117142171` 的 3,345 项浏览器用例全部通过，同一提交已成功部署到 Pages（部署 `8126187499`）。四个项目在两库共通过 20 项源码与下载检查。8 份真实 ZIP 各自通过依赖闭包、严格构建和独立运行验证，构建复用经过清单与版本核对的依赖。
- 在官网和本地分别打开 Atlas 账户的三项导航，验证了桌面与手机的路由和当前项。官网桌面 Settings 侧栏项有 28px 高的灰色选中背景，本地两库均缺少。设置项现将当前账户路由传给已有 SidebarMenuButton。在 390px 手机放大浏览器默认字号到 32px 时，头像 Remove 按钮右缘原为 457px，超出表单右缘 366px；手机头像操作现可换行。
- Atlas 头像在双库的 38 项检查通过，含系统文件选择、真实 PNG 预览、移除和取消恢复。Settings 的两库桌面回归确认三条账户路由都有选中态，返回 Dashboard 后恢复原色。
- 390px 下，Dispatch Map 在 Vega、Maia、Luma 和 Sera 的 New delivery 图标按钮不完整，Sera 的按钮右缘达到 473.5px。手机工具栏现在按实际控件宽度换行。两库八种样式共 16 项验证了图表、按钮点击区域及取消和 Escape 后的焦点。另有 2 项 Sera 回归确认 320px 与 390px 的地图画布填满剩余空间，2 项桌面检查确认按钮仍显示文字。
- Atlas 和 Dispatch Map 的 4 份实际下载通过了 10 项源码与下载检查。已按原始文件、媒体、许可证及依赖闭包逐项核验。

- Atlas 和 Dispatch Map 的上述改动已推送为 `fd61669`，对应 Actions `46118601815`。
- 在官网的 Quick Create Entry 预览中，390px 的 Brief 表单将 Status 与 Assignee、Due date 与 Priority 各排一行。七个字段的帮助按钮在手机和桌面均能独立获得键盘焦点，并在悬停与聚焦时展示说明。本地此前没有这些帮助按钮。
- 单独打开再按 Escape 关闭 Assignee、Due date、Priority、Labels 时，旧版 Base UI 四次均将焦点交给父对话框，Radix 四次均还给原按钮。五个真实选择器现复用同一个焦点处理函数；Status 继续支持选中选项后归还焦点。
- 官网五个标签的标题图标不同。分别切换后，在 390px 和 1440px 都观察到 16px 的标题图标及主按钮上的发送图标。本地从已安装的 Lucide 图标中选用对应图形，主按钮保留原有名称与操作。
- 在官网 Miro 的 Procedure Mix 中，蓝色和浅蓝色分别表示 Completed 和 Scheduled，悬停与键盘切换时的提示沿用这两个名称。本地原有图例文字正确，但两库的提示都显示 Blocked 和 Watched。390px 的八个横轴标签有六对相邻文字重叠，最窄处重叠 9.125px。

- Quick Entry 的 80 项手机、桌面、样式与焦点检查通过，Radix 和 Base 各 40 项。Nova 390px 的两列及左右边距已对齐，当前对话框仍比官网截图高约 71px，后续按字段和页脚实测间距调整。
- Miro 的图例和提示现直接复用已有 ChartLegend 与 ChartTooltip。手机仅隐藏放不下的轴标签，保留所有柱和键盘操作。双库 14 项图表回归通过，320px 的标签之间至少留 17.63px，390px 至少留 17.38px，桌面保留八个标签。
- 模板目录已有 21 项，主导航和侧栏此前仍显示 18。两个徽标现从实际目录读取总数，品牌和导航两项回归均通过。

- Quick Entry 与 Miro 在两库合计通过 24 项源码查看、复制和下载检查。4 份原始 ZIP 均通过依赖闭包、严格构建和独立运行；复用了按版本与清单核对的依赖。Quick 的 Radix 下载包首次检查以单次指针跳跃离开提示，停在悬停宽限区域。按正常移动路径离开后，同一份产物在原有时间限制内通过，原失败记录已保留。

- 上述 Quick Entry、Miro 和目录计数修复已推送为 `63e0026`，对应 Actions `46123106509`。
- `fd61669` 的完整 Actions 有 3,350 项浏览器用例通过、一项失败，Pages 跳过部署。Dispatch Map 的 Nova 工具栏在 390px 应高 65px，实测 89px。四组控件加三个横向间距共需 367.55px，实际可用 366px。
- 手机横向间距由 8px 调为 6px，纵向仍为 8px。两库 Nova 的工具栏恢复为 65px 单行，较宽的预设仍能换行。原失败用例、两库回归与八样式补充检查共 39 项通过，覆盖真实点击、取消、Escape、焦点和地图空间。
- 两库的 Nova 与 Sera 共四份实际下载包均通过源码查看、复制、单文件下载、完整 ZIP、依赖与许可证核对。每份原包都用自身的严格构建命令构建成功，并在 320px、390px 和 1440px 验证控件与焦点。地图采用本地样式测试 SDK 与界面。构建复用了与清单及版本相符的已安装依赖。

- 官网 Roster 的 Time 展开后，Dashboard 留在原位。Time off 和 Timesheets 分别有自己的 URL，可以复制链接或在新标签页打开。原本地菜单点击后直接进入 Team calendar。新页面保留原有团队日历入口，并使用已有的 ReUI EventCalendar、CalendarSelect、工时数据表、Timeline 和原生弹层。
- 输入访客时，Radix 第一次按 Escape 会把请假面板也关闭。针对实际打开的 People 列表调整后，两库在 390px 和 1440px 的四项检查通过。第一次 Escape 关闭列表并保留输入焦点，选人后可保存带时间的请假，再从 Agenda 查看时间和访客。
- Roster 的 Time off 和 Timesheets 现有真实链接。两库均通过新标签页打开、保留预设查询串、折叠菜单键盘导航及浏览器返回的检查。工时表通过双库 12 项完整用例。十行各高 66px，1440×1000 桌面的分页下缘为 954.14px，390px 手机上显示六个完整行和第七行的一部分。调整后又用两库复验 18 项手机样式与交互用例。
- Quick Entry 的 Nova Brief 现使用实测的内边距、字段行距和页脚间距。两库都在 390×844 测得 661px 高，在 1440×1000 测得 621px 高。表头、正文、属性组与页脚的外框也对齐了公开预览。该区块沿用全站所选字体。
- Dispatch 修复已独立推送为 `8a2dcd3`，对应 Actions `46127201554`。从该提交的双库生产构建重新下载 Nova、Sera 四个 ZIP，四包各自通过严格构建及手机、桌面交互检查。
- 复查 Quick Entry 的实际 Base UI 包时，在 Labels 刚打开、焦点还在按钮的间隙按 Escape，列表仍展开。现在该按钮调用已有 Combobox 的原生关闭操作。在两库，第一次 Escape 关闭列表并将焦点还给 Labels，下一次才关闭 Quick Entry。两库各三项原有布局检查及两项新增键盘检查通过。

- Roster 的手机请假详情中，保存成功提示挡住了已启用的删除按钮。请假页现在在标题旁显示可见的实时状态，编辑后可立即删除。双库 390px 和 1440px 共 14 项通过，包含带访客的预约、日期与时段、保存、取消和删除。
- 团队日历还会吞掉关闭详情后的第一次空白日期点击。在 Base UI 的旧构建上，点击 Marco、按 Escape，再于 180ms 后点击 8 月 14 日，表单没有打开。新构建在 176ms 的同一操作中正确打开新建表单。两库拖动跨周后仍会移动原事件，松开指针也不会误建事件。
- 双库的 Time 面包屑均能导航和返回。Timesheets 的一组周选择按钮宽度分别为 32、168、32px，与官网手机和桌面相同。两库的 12 项导航与周选择检查、18 项手机样式检查通过。工时与请假数据在当前演示工作区内更新，刷新后重新载入样例。
- `63e0026` 的完整 Actions 有 3,363 项通过、两项失败，Pages 跳过部署。一项为 Dispatch 390px 的 65px 断言，另一项为 Base UI 的 Quick Entry 在 1440px 按 Escape 后仍显示选择器。Quick 的完整原用例已在本地候选版通过。GitHub 注解列出了失败位置，未给出当时的字段名称。

- 复跑了此前反馈的三项 390px 回归。Lucent Services 的菜单按 Escape 后关闭并归还焦点。Manifest 的 Radix 与 Base 图表均保留全部七个可访问柱，最右标签距图表内缘 7.69px。

- Quick Entry 的五个免费选择器现共用已有焦点处理函数。两库均验证了焦点还在按钮时按 Escape 只关闭当前选择器，四个搜索框和日期列表也按各自方式正常关闭。再次按 Escape 关闭父对话框，焦点回到入口按钮。
- 恢复 Dashboard 日期按钮的原生名称后，原有三模板移动端用例在 Radix 和 Base 均通过。团队日历四项原工作流和四项 Roster 源码与 ZIP 检查通过。共享布局变更后还复验了 Pulse 的九个文件，实际展示、剪贴板、单文件下载与原始 ZIP 字节一致。

- 官网的工时表以 32px 头像和 10px 间距显示员工姓名，日期列标题居中并带逗号，批量签批按钮只显示文字。复用现有 Avatar 组件后，两套组件库在 390px、1440px 的 12 项工时用例均通过，包含员工行与星期标题实测、筛选、分页、签批和退回。

- Quick Entry 与 Roster 的两套实际下载共通过 42 项源码及 ZIP 检查。四个原包各自完成严格构建。下载后独立运行的 16 条流程中，15 条首次通过。另一条 Radix 请假流程的测试在链接暂不可见时按了 Enter；轨迹显示当时 Time 已展开，这次按键反而将它收起。测试改为读取分组的原生展开状态后，在同一原包上走完了预约、编辑、删除和重置。四包均复用经清单和版本核实的依赖。

- Roster 和 Quick Entry 已推送为 `e3b5d4f`，对应 Actions `46130920833`。页面构建包含两套真实基础库，最终清单有 3,414 项浏览器用例。
- `8a2dcd3` 的 Actions `46127201554` 完成。3,366 项通过，唯一失败为 Base UI 1440px 下 Quick Entry 按 Escape 后仍有一个选择层；包含 Dispatch 手机工具栏的分片已通过。该轮跳过 Pages 部署。
- 官网 Category Margin 首屏已进入一个部门。390px 手机上，表头位于 y=319，第一项产品位于 y=415。这次审阅时，本地进入相同层级后的表头位于 y=790.5，首屏容不下一个完整产品行。官网的 Months 和 Drivers 使用同一批行，切换后把月度毛利、环比和同比替换为销售、季度、库存与计划指标。当时已据此重新打开该项。

- Category Margin 现在默认进入本地 Home 部门。Months 展示 12 个月的毛利率、环比和同比。Drivers 保留当前部门、商品行和搜索条件，将列切换为销售额、同比、季度、库存覆盖、售罄率和计划差额。两种视图共用免费 ReUI DataGrid、Frame、Toggle Group 和现有的图表组件。所有数值都取自本地商品记录；缺失的去年数据和未结束的季度有独立标注。
- 在 Radix 和 Base UI 中，390px 与 1440px 的表头均已分别对齐官网的 y=319 和 y=283。手机滚动区域为 356×512px，可见三条完整商品行和第四条的一部分。商品行高 64px，首条商品在手机和桌面分别从 y=415 和 y=379 开始。手机操作列跟在 12 个月份之后，额外财务列在其右侧。两库八种样式的手机验收通过，20 项原生业务、视觉、键盘与真实 ZIP 回归通过。470 项工具测试通过，完整浏览器清单有 3,424 项。

- 真实下载验收发现，预览能切换 Months 和 Drivers，但从界面导出的四份项目都漏掉了现有免费 Toggle Group 适配器，原始 Radix ZIP 的严格编译因此报缺少模块。修复源码收集后，Category Margin 和相邻的 Brand Scorecard 在两库共通过 28 项源码、复制、单文件与下载检查。四份重新下载的 ZIP 均通过依赖检查及严格构建，构建使用经过清单和版本核对的依赖。这四份项目独立运行的 6 项浏览器验证也通过，覆盖视图和期间切换、真实财务编辑、CSV、删除、撤销及焦点归还。

- Category Margin 已推送至 `3388877`，对应 Actions `46136509423`。继续复核相邻 Brand Scorecard 时，390px 手机上官网表格从 y=171 开始，原本地实现从 y=849.75 开始。官网切换 Months 与 Styles 只更换图表和汇总，数据行保留。本地继续使用四个原创品牌及其实际商品记录。

- Roster 的 Actions `46130920833` 最终有 3,408 项通过、6 项失败，Pages 跳过部署。第四分片有 847 项通过，全部六项失败均来自该分片。六项都已切到 7 月 13–19 日，失败在随后检查周一表头。此前官网工时表检查已确认日期含逗号。这次 CI 中两库都显示 `Mon, 13 Jul`，旧工具栏用例漏了逗号。改为核对完整表头，保留了上一周、下一周、日历弹层和 Escape 焦点检查。该修正单独提交为 `1f37013`。同六个完整流程已在本地两库的 320px、390px 和 1440px 通过，均为首次运行。

- Brand Scorecard 使用已有免费 Toggle Group、DataGrid 和 Chart。切换 Months 与 Styles 时，四个原创品牌的八行指标保留，图表及组合汇总随之更新。复核过两库的手机和桌面截图，Nova 表格起点分别为 y=171 和 y=103，指标行高 28px。免费 Tooltip 将提示显示在表头外，能读全 Storage basket 和按商品记录计算的 $171,063.86 毛利。
- 两个财务表共用的明细面板现将横向滚动限制在标签栏。旧版在 390px 会横移 39px，标题左边缘退至 −22px。该面板的 320px 和 390px 回归已通过，包含真实滚轮、键盘换标签、纵向滚动与 Escape 后焦点归还。正式两库产物的 40 项浏览器检查和 470 项工具测试均通过，本次完整浏览器清单为 3,432 项。 两库八种样式另通过 32 项计分板检查，覆盖 390px 手机和 1440px 桌面。320px 的财务面板另有 16 项通过。Sera 面板内的标签栏可横滚 147px，标题和面板原地保留。

- 从正式预览重新下载了两个 Block 各自的 Radix 与 Base UI 项目。20 项源码显示、复制、单文件与 ZIP 检查均通过。四份原包各自通过引用、素材和许可核查及严格构建，编译依赖已核对清单和版本。下载项目独立运行的八项浏览器检查全部首次通过，覆盖提示框、财务编辑、CSV、撤销、详情标签滚动和焦点归还。

- 计分板和财务面板修复已推送至 `dd0b012`，对应 Actions `46138990824`。官网两种宽度的下拉菜单均以 Markdown 为初始指标。选择 Net Sales 后，图表和组合统计随之变化，表格数值保留。再切至 Styles 查看 Profit per Style，返回 Months 后仍显示刚选的 Net Sales。下一轮按本地月度账本对齐这些图表和统计。

## 11 月 25 日接续

- 已部署基线为 `2956e02`。GitHub Actions `45311380793` 的 3,304 项浏览器测试通过，Pages 部署 `8017325823` 对应同一提交。
- Margin 在导航时重建账本。两库各四项回归在部署基线上复现了跨页付款、发票、待审分录和审核规则丢失。现将演示账本放在财务工作区，由应收、交易、审核、首页、损益表和现金流页面共用。刷新页面会重新载入演示数据。
- Quick Entry 通过 Assignee → Invite 打开的邀请表单在两库 Sera 320px 都将保存按钮挤出邀请卡。原卡片右缘为 256px，保存按钮右缘为 493px。窄屏操作随可用宽度换行。
- Echo 的账户菜单和 General 外观选项改用原生 `aria-checked` 显示选中态。基线的 Radix 用例通过；Base UI 在选中 Light 时仍缺少背景、图标色和阴影区分。修复后两库的 Nova 桌面和 Sera 手机四项回归均通过，覆盖 Light、Dark、System 点击与键盘切换。
- Margin 新增八项跨页回归与十二项既有浏览器用例均通过。付款、建票、分录审批、锁账和审核规则与报表或导出数据一致。
- 第一批提交为 `0a01840`。Quick Entry 在两库八样式的 320px、Sera 390px 与 Nova 桌面共通过 20 项。三个项目的两套实际下载包均通过源码字节、依赖闭包、独立严格构建和运行测试。覆盖 Margin 的跨页收款、Quick Entry 的手机邀请和 Echo 的选中主题，构建复用了已核对清单和版本的依赖。
- 继续按实际操作复查时，在 Margin 两库的 390px 应收页面发现第二行标签比容器底部多出 47px，遮住新建发票提示。另有 Atlas、Miro、Surge 和 Drive 的主题选项在 Base UI 上切换成功但缺少可见高亮，已通过八项手机与桌面旧版用例复现。
- Margin 窄屏标签按每行实际高度排列，两库的 390px 定点与 320px 八样式检查通过。Dispatch Map 的站点和改派车辆卡现跟随原生单选状态高亮，保留既有改派、撤销和键盘行为。地图检查使用本地图层。
- 四个模板的主题选项使用同一原生选中语义，Drive 的视觉隐藏单选框移出图标所在的伸缩行。双库实测 Drive 的三枚图标从 2×16px 恢复到 16×16px。四个模板的八项永久回归和十六项桌面、手机三态切换检查均通过。

## 11 月 24 日接续

- 已部署基线 `3e9e848` 的 Actions `45213097149` 通过 3,300 项浏览器测试，Pages 部署 `8006332843` 成功。
- Cohort 的 Job Title、Department 和 Employment Type 原生标签把点击交给了帮助按钮。现在由现有 Label 关联真实 Input 或 Select，帮助按钮独立。双库永久回归通过标签点击、菜单关闭和帮助提示验证。
- Strata Calendar 在 Sera 320px 的日期宽度原为 0.48px，New event 和 Ownership 也伸出视口。手机日期独占一行，筛选按钮可按空间换行，页头保留新增按钮完整文字。双库 20 项浏览器检查通过，覆盖八种 320px 样式、Sera 390px 和 Nova 桌面。

## 11 月 23 日接续

- 本轮开始时以 `ad691a0` 为已部署基线。Actions `45181966620` 的 3,294 项浏览器用例和 GitHub Pages 部署 `8001929898` 均通过。
- Cohort 工作周在手机保存后立即继续编辑时，成功提示覆盖已启用的底部操作。两库 320px、390px 都复现。手机设置现在使用表单底部的实时保存状态。两库六项手机回归、两项桌面保存确认和两项实际源码及 ZIP 校验均通过。
- Cohort Manager 的选项触发了外层标签的帮助按钮，Base UI 还会在 Escape 后把焦点交给编辑面板。修正标签结构并归还原生选择器焦点后，两库在 Nova 与 Sera 的 320px 和 390px 手机端及 Nova 桌面共通过十项原生交互，未保存草稿保留。
- Strata Monitors 的 Sera 320px 页头新增按钮和面板提交按钮在两库都被裁切。窄屏页头保留完整文字，表单底部操作可在面板内换行。两条永久回归与 20 项浏览器检查均通过，覆盖两库八样式的 320px 视口、Sera 的 389px 和 390px、控件边界、真实点击、验证及 Escape 焦点。
- Cohort Manager 补查了两库在 320px 的全部八种样式，16 项通过。复查发现 Sera 编辑页的 Reset 按钮左侧伸出视口 16.7px。手机页脚现按按钮的实际宽度换行。两库的 Reset 和 Save changes 回归在旧版复现裁切，修正后通过了边界、点击、草稿恢复和真实保存检查，两项 Manager 回归也通过。

- Quick Entry 的选中 Action 标签在 Nova 320px 被截断，在 Sera 320px、390px 完全隐藏。现有 ReUI TabsList 从起始边排列后，八项手机标签检查、八项 Status 弹层检查和两项桌面对照通过。两条新增的 Sera 320px 永久回归在旧版失败、在修正后通过。两份实际 ZIP 与文件显示、剪贴板、单文件下载逐字节一致。
- Strata Overview 经官网和平板实测后，将四列指标卡的起始宽度调到 1024px。两库 Nova 的 Jobs 表格从 508px 提前到 312px。两库八种样式的文字边界与 New Job 键盘焦点均通过，1000px 与 1101px 对照也通过。样式与两份实际项目 ZIP 逐字节一致。
- 重连时本地与 GitHub main 均为 `9fa51ae`。Actions run `44335945039` 构建和四个分片通过，共 2,987 项浏览器测试。Pages 部署 `7889336460` 已成功。
- Surge Purchase orders 的面包屑在 320px 和 390px 被 Store status 按钮遮挡。修复保留 Inventory 链接，将面包屑放入独立的换行区域，并扩大分页按钮的触摸范围。候选在两库完成 32 项检查，覆盖 320、390、640、1440px、相邻页面、原有订单交互和实际源码导出。
- 五个并行开发会话分别负责 Chat 7、Flux、Drive 双库适配、Surge 手机端和 CI。接受的发布点以实际 GitHub Actions 和 Pages SHA 为准。
- Chat 7 已推送为 `82d25fc`。两库共 42 项交互、样式和源码检查通过。修复 Recharts 3.11 的图表类型兼容后，实际 Base 下载包以全新安装的依赖完成严格构建和桌面、手机运行检查。
- Signal 的目录详情可访问，独立应用预览域仍返回 403。本地独立实现提供 10 个视图、演示登录、数据源联动、漏斗校验、留存编辑、图表导出和路线图锁定规则。使用 ReUI Frame、徽标、图表和 Gantt 等免费实现与原创数据。双库生产构建、12 项浏览器检查、32 项样式与视口检查、两份导出包的严格构建和运行检查均通过。导出构建复用了同一清洁安装的依赖。未核对的官方页面及交互继续保留在待办。

- Drive 侧栏导航分别使用 Radix 的真实 `asChild` 和 Base 的 `render`。两库共 42 项本地浏览器检查通过，覆盖八种样式、默认样式、焦点、Get More Storage、返回焦点、修饰键及中键保留真实链接。两份实际项目下载都经过全新安装、严格构建和浏览器检查。
- 11 月 23 日重新读取官方目录后确认 21 个模板入口。本地接入 Margin 后达到 21 个。独立实现的 Ledger Studio 包含总览、损益、预算、情景、现金流、应收、交易和审批，以及演示登录和通知。预算、情景、收款与分录写入原始本地数据模型，图表和下载反映相同的账务结果。

- 已从 `33598b3` 单独构建，确认导出模块没有混入待提交的主题修复。Signal 与 Drive 的 14 项生产集成检查及 Signal 32 项样式检查均通过。这组干净产物替代了先前共享工作区的生产验收证据。
- Flux 增加独立的 Failures 空间，可筛选、录入、编辑、重试、撤销与检查运行资料。打开详情时，保存和关闭失败项的撤销动作留在原生弹层内。Base 全部 20 项通过，Radix 对涉及最终变更的交互和源码做了复验。两份实际下载项目通过严格构建和运行检查。
- Flux 的 All runs 现打开独立 Run Queue，支持分组筛选、优先级派发、编辑、撤销和本地结果模拟，Run tree 与 Failures 保留独立路由。两库各完成 12 项核心和 11 项源码检查。实际下载的 Radix 455 文件和 Base 460 文件项目均经过全新安装、严格构建和运行验证。 随后的正式样式复验覆盖两库、八种样式和 390px、1440px，32 项全部通过。复验包括真实菜单、Timeline、弹层边界和 Escape 返回焦点。

- 在无 URL 预设、空存储且系统为浅色的浏览器里，两库的 Todo AppShell 深色导出均被自身应用切回浅色。生成入口先初始化完整主题快照后，两份实际下载的项目都通过全新安装、严格构建和运行检查。浏览器验证了初始深色、Sera 控件、Light/System 切换、系统夜间模式和返回焦点。源码查看、复制、单文件和 ZIP 的暗色快照保持一致。

- Drive 累计提交 `33598b3` 的远端第 1 分片报 17 项 Base Chat 7 失败。十条详细注解均显示点击后立即读取 `aria-controls` 得到空值。测试现等待真实原生模型列表挂载，使用原有 5 秒与 30 秒预算。干净的 `33598b3` 产物上 20 项 Base 定点检查首轮通过，包含远端失败的全部用例。

- Atlas 工时表已接入日期范围、筛选、排序、分页、新增与编辑、按日查看和报表同步。两套组件库的 48 项浏览器检查覆盖 320px、390px 和桌面，以及八种样式和相邻页面。实际 Base 和 Radix ZIP 均通过全新安装、严格构建和运行检查。
- Margin 已通过 12 项纯模型、14 项核心浏览器和 32 项样式与视口检查。实际 Radix 与 Base 下载包的 81 和 86 个文件均校验原始字节，两份项目各自完成严格构建和浏览器运行，复用同一套清洁安装的依赖。
- 官网 79 个 Blocks 分类的 687 个公开条目均与本地目录逐条比对了名称、链接和编号。九个新增 Advanced Data Grid 条目均有本地独立实现。本地共 688 个 Blocks，包含历史 Deploy Board。21 个公开模板入口也已逐条核对。
- Scale-up Index 使用真实 ReUI DataGrid、Frame 和原生单选菜单，实现年度与省份筛选、排名与奖牌、资格检查、撤销、经营历史和 CSV。两套组件库的 8 项浏览器检查和 32 项样式与视口检查均通过。Radix 391 文件与 Base 396 文件的实际下载均完成全新安装、严格构建和运行检查，原始文件逐字节保持。
- Family Budget 支持计划与实际数录入、年度预测和净值。Inventory Manager 支持库存滚动、盘点、预算和采购单状态更新。Vendor SLA Scorecard 支持按月复核、限额分摊、账单索赔和恢复后关闭整改。三项共通过 64 个站内浏览器用例，包含 48 项样式检查及 6 项源码和实际下载检查。六份下载均全新安装、严格构建并独立运行，原始 Radix 396 文件与 Base 401 文件逐字节保持。
- Category Margin 支持类别下钻、毛利和计划对比；Brand Scorecard 支持品牌比较、销售区间、编辑与撤销。两库通过 10 项核心交互、32 项源码检查和 64 个桌面或手机样式状态。Sera 390px 单品牌视图的真实点击发现相邻表头遮挡操作，调整后两库均通过操作命中、弹层焦点和删除撤销复验。四份最终下载均经过全新安装、严格构建和独立运行，Radix 394 文件与 Base 399 文件的原始字节逐一核验。
- Supplier Quality Board 支持批次得分、供应商筛选、收货审核和支出复核。Category Forecast 支持部门增长调整、月度分配、草案撤销和计划对比。两库通过核心交互、4 项实际源码下载和 64 项 320px 或桌面样式检查。四份实际下载各自全新安装、严格构建并运行，完整 Radix 400 文件与 Base 405 文件逐字节保留。
- Sales to Target 新增月度、近三月和年度累计销售、目标与达成率，支持区域分组、原生固定列、金额编辑和撤销、筛选和 CSV。复用 ReUI DataGrid、Filters、Frame、Badge、Alert 和 NumberField。两库通过 12 项核心交互、4 项窄屏定点、14 项源码与下载、32 项样式和视口检查。390px 的 Sera 曾将部分总额拆成两行。手机汇总改为两列后，两库重新通过 390px 八样式交互，并在 Sera 的 390px 和 430px 测量了全部 12 个值的实际文字边界。两版候选均实际下载了 Radix 397 文件与 Base 402 文件项目，并逐字节核对更新后的源码闭包。最初两份项目经过全新安装、严格构建和独立运行。320px 固定列、文档宽度和 390px 金额单行显示均有永久回归。
- Strata Overview 的 390px 卡片间距从 12px 调到 8px，手机面板改为随内容定高。两库实测首卡保持在 60px，Next Run 从 720px 提前到 700px。真实 Inter 字体、两库八样式手机布局、两项桌面对照和 New Job 键盘焦点链全部通过。两份实际 ZIP 中的样式与源码显示、剪贴板和单文件逐字节一致。
- Project Budget 和 Invoice Manager 的 320px 复审覆盖两套组件库和八种样式。32 项均通过，手机工具栏留在视口内，新增弹窗支持键盘打开、Escape 关闭及返回原触发控件。
- Project Budget 的 320px 统计卡轨道宽 286px，修正前首卡超出 2px，第二张完全不可见。首卡缩至 254px 后，下一张露出 20px，长说明在 360px 以下换行。修正通过 8 项原生及导出测试、16 项 320px 样式验证和 4 项较宽视口对照。
- `33598b3` 的 Actions run `45120805794` 最终有 3,023 项通过、19 项失败。第 1 分片的 17 项 Base Chat 已另行修复。第 2 分片报告 Filebox 的 Drive 源码固定哈希发生变化，以及 Mesh 缩略图元素未找到。冻结的 `33598b3` 产物复现了同一 Mesh 失败。全局主题测试滚动到实际 Mesh 卡片后通过，深色与 Emerald 色值断言和原有等待时间保持。
- 已将 Filebox 的固定 Drive 哈希更新为双库导航迁移后的实际文件。其余固定哈希和完整校验逻辑保持。两项修正均在干净的 `ead10af` 生产产物通过，Filebox 的源码查看、真实剪贴板、单文件和原始 ZIP 中三个指定文件逐字节一致。
- `24f0640` 的 Actions run `45136992888` 共 3,187 项通过，第 4 分片有一项源码滚动失败。实际浏览器记录中，原文件先进入剪贴板，完整的 113 行源码随后才挂载。测试现在先逐行等待所选源码的准确内容。原滚动范围、实际滚动、剪贴板、UTF-8 单文件与 ZIP 断言在干净的 `984cf67` 产物均通过。
- Actions run `45132424691` 针对 `78d12f0` 构建、四个分片和 Pages 部署均通过。共 3,114 项浏览器测试，精确部署记录为 `7993828854`。
- `ead10af` 第 1 分片的两条 Activity 下载测试把主题初始化也捕获为 JSON。本地在同一生产产物复现 Activity 两条与 Flow2 一条失败。改用 TypeScript 语法树提取实际 `block` 对象后，三条现有测试通过，新旧共六份下载的 ZIP 成员逐字节一致。目录对象、依赖闭包和许可的原有断言保持。

## 11 月 18 日验收进展

- 已确认 Pages 部署 `7881288443` 对应 `5bc3541`，四个浏览器分片和构建全部通过。稍后的 `ba8817a` 已推送 Strata Services 每三天剩余预算图，两库八种桌面样式及两项响应式检查通过。
- Working Agreements 摘要区已完成手机几何比对和两个独立导出包的运行检查。源码抽屉入口的两项下载检查仍失败，继续跟踪控件就绪和源码加载。Strata 侧栏、Lucent 导航行距、Manifest 图表纹理分别跟踪。

## 11 月 18 日重连

- 已快进到远端 `5bfe1f2`，该提交更新六个测试文件。Actions run `44253141969` 构建与三个浏览器分片通过，第 4 分片有两个失败、735 个通过，部署跳过。
- Flux 在打开菜单后立即读取到空选项列表。等待相同文件前缀及顺序后，原用例通过，耗时 8.3 秒。提交为 `c0e72c3`。Job Schedule 快速切换时，旧菜单将焦点从新打开的筛选器夺回。修复和永久回归已推送为 `2024de1`，合计十项验证通过。
- Filebox 候选 5469 的原始双库构建通过，耗时 126.363 秒。Nova 桌面 Radix/Base 的 New Folder 原生用例均已通过，涵盖 Escape 焦点、创建和重命名。独立 Base 导出包的 263 项校验、全新安装、严格构建、登录后创建文件夹均已通过，永久键盘用例两项通过。已推送 `71081b8`（Actions run `44266585745`）。Quick Entry 的修复已通过 Nova 桌面双库四项原生检查，另有两项永久测试直接运行通过。已推送至 main 的提交为 `56b7f2a`，对应 Actions run `44264169336`。

- Strata Overview 的 SLO 标签和超出目标的采样点已推送为 `71779c1`，两库八样式、两个宽度共 32 项通过。Cohort Sera 部门及地点页脚修复推送为 `2a6e38d`，八项针对性检查及七项对照通过。
- 在 390px 的 Working Agreements 中，Sera 样式的周按钮宽于表格单元，两套组件库都能复现鼠标打开相邻周。构建 5480 的 28 次边缘点击校验通过；Luma 的最左周按钮原有 2px 被遮挡，`5f4addf` 修复初始滚动位置后，两库八种样式的手机与桌面矩阵 32 项、永久回归 4 项均通过。Prospect Database 的 Base/Sera 和 Base/Rhea 交接账户弹窗仍有远端失败，已开始采集真实焦点及点击时序。71779c1 的第 4 分片 739 项通过；第 2 分片另有 Tiptap 选区失败，部署跳过。Strata Services 的官网可访问性标签显示每三天的剩余预算。旧候选绘制每日达标比例，已退回重做。

- 环境第 2 版策略已生效。官方目录有 20 个模板，Signal 的 `reui-template-signal.vercel.app` 尚未列入访问名单。官网主域可访问，官方 Working Agreements 默认参考截图和本地测量已留存。
- 从 Git archive 创建快照时，复用已安装依赖会跳过正常安装时的 `postinstall`。在首次构建前运行仓库的 `npm run postinstall`，即可生成 Excalidraw 所需的静态字体和许可证。

## 11 月 12 日历史接续点（23:41 UTC）

- Root已完成本批验证并开始两个逻辑commit：CohortCI修复3268510400ced6826dc9f8acc95325a156920f24（CSS scope、footer readiness测试、QA3files），SourceViewer+Round3 full-byte等待+永久focus4+QA/计划随后；push以最终head为准，勿把commit当已push。Round3 corrected全5首过：Cohort11079/Flux6757/Pulse4514/Roster4982/Echo4980ms，8DOM/Clipboard/selectedZIP字节链、5ZIP1735成员CRC完整审，原blankLoading失败仍保留；报告 `/tmp/source-round3-5466-offline-audit-20261112/handoff.md`。全仓format2104files过/lint exit0有既存warning。FileboxNewFolder只读诊断23:45:30.806首FAIL，原263/dist/lock前后exact，独立实际目标/根因解读中，原smoke目标仍unknown。
- Git main仍4d0e3ee已push，Source5未提交；新增Source永久focus4共享464bfb已通过直接adapter2（5470/5180ms，8focus断言，2trace/4JPEGview），全proof在 `/tmp/source-picker-permanent-adapter2-5458-first-native-20261112-9b758324/final-handoff.md`。Source当前Main5458 fullbuild101.988/critical3/phone4/core26+natural4+realFault2全已审，原asyncnull故障注入失败保留；QA已准备。Base原263包正常freshinstall80.464/strictbuild20.778实过，own34dist5465 smoke首FAIL：NewFolder Escape后opener未获焦，实际目标未捕/Create未到；所有263+dist+lock保持，不能冒export运行绿。独立consumer诊断静态READY `/tmp/filebox-new-folder-focus-diagnostic-prep-20261112`，现owner filebox_focus_resume4。
- 4d run43320050985已最终FAIL：build/browser2/3success，1/4fail，deploySKIPPED。browser1是旧Cohort Profilefooter76vs48，browser4三Basefooter status-hit加CohortRound3即时DOM；实际完整证据 `/tmp/ci-4d0e-browser1-failure-20261112-5xnflt99`、`/tmp/ci-4d0e-browser4-failure-20261112-_l_rrk1o`（Source diff被截断，824/413是显示diff计数，非完整文件行数，也非Clipboard/ZIP失败）。当前真正成功Pages仍a0e1d3c/7751633176，run43314161973，22:40:33Z。
- Root已精确apply Cohort consumer-only38d4：两mobile selector限定[data-setting-section=working]，CSS6e59b78d，其余5声明保留。新5466从5458仅该runtimeCSS+Source永久test非runtime，dual9.599/7.694过，runtime1629/changes7，完整2453src/1430artifact/shared1632/12HTTP；preview5466session58317重连后session未知但监听仍在。原5458 phone首红delta28保留，新5466同原phone全body首PASS48px/header52（23:21:28.745）；原footer6首4pass/2Basefail（23:22:23.081），几何全过，仅finalReturn在role dialog hidden后hit正在退出的sheet-overlay。
- 真实Base lifecycle+原trace证明closed popup先inert/aria-hidden，但portal/Backdrop直到150–200ms动画完成才卸载。Root已apply两条原5s expect实际sheet-overlay count0就绪检查（初始/最终Escape后），共享footerTS df2b5908；全部原命中/Range/边界/键盘/30s/R0未变。相同5466无需rebuild的新footer6首6/6通过23:33:27.600705，49.177s。30status-hit/12overlay断言实过，18PNG逐张view、6CRC完整trace/1950DOM/1283帧/738GET200/90可取body字节exact，所有前后guards过。Root已apply私有3c8fed docs补丁，旧4/2和phone通过分别保留。Sera其他footer仍可见挤压/320Locations动作越右，已另入COHORT-SET-04；不能再泛化CSS破坏Profile48。
- SourceViewerQA私有4a48d2两doc已Rootapply（SourceP2段落仅局部替换，未覆盖新Cohort记录），新的docs/qa/2026-11-12-source-worker-cache-focus.md以及backlog都未提交。FILEBOX-FOCUS-01也入清单。新CI Round3 original tests/templates-source-round3.spec.ts889原Code是选People后即时textContent，在现5466首轮也FAIL（3275ms）：filename People，诚实Loading，DOM空，Copy/ZIP未到。原CI旧Source收到main片段，仅证明当时DOM，不推断其后Clipboard/ZIP。
- 真实freeCodeBlock useDeferredValue/async以及Source worker/effect/startTransition说明click/filename不代表模型完整。Root已apply74d9两条精确未归一化字符串expect.poll(原5000)；原全部native/Clipboard/ZIP/whole30/R0保留，共享Round3 d5236c02。相同5466 corrected Cohort1首PASS11079ms（23:39:04.531），真实People空3次后完整、detail空1次后完整、settings空2次后完整；4Copy/Clipboard+原ZIP1175716B都执行。旧失败未改，原snapshot889不改。source_milestone_resume4正获GO其余flux/pulse/roster/echo四原case首次，同artifact不重Cohort，待结果后提交push本批CI和Source。
- 环境23:25重连后全部模型agent消失，Root已恢复5个明确GPT6.1Sol/xhigh：ci_monitor_resume4/cohort_ci_resume4/source_milestone_resume4/filebox_focus_resume4/visual_backlog_resume4；Root唯一Git/CPU/browser。当前source_milestone获唯一native其余4Round3，其他不启动。QuickEntry4当前5466独立binder `/tmp/quick-entry-status-focus-5466-prep-20261112`已READY仍0native，风险不先判缺陷；SCV04/05提案仍未apply。GeneralTimestamp6图观察采集但整体FAIL一条/settings ERR_ABORTED，NY/en-US10相同EVT时间不变/回General UTC，仅瞬时观察有进度条，Profile zone/cause未知不可作全局policy；Date0仍deferred。
- 唯一watcher296535仍活至23:55，绝不重复；届满核zero再Root有界续。最新运行网络仍observations_current/enforced rev1，Signal域Draft5未生效，Root不发布环境/不绕网络。公共infra教训：Playwrightgrep含filename不可用裸title的^锚；--list用list reporter避免预建nativeoutput；私有共享test哈希变更必须只更新显式shared pin而不改immutable snapshot。0native预检错误全保留不冒case重跑。

## 历史接续点（22:57 UTC）

- Git main仍已push `4d0e3eeb36716a58f1b2fa2e41f1e3879ec98e24`，Source5仍WIP未暂存。a0e run43314161973已全部build/四browser/deploy success，真实Pages7751633176/status22076928552在22:40:33Z成功，精确SHA a0e1d3c，线上基线已从cb0更新；报告 `/tmp/ci-pages-a0e1d3c-verified-20261112-8joe202i/summary.json`。4d run43320050985 buildsuccess/四browserrunning，尚未部署。唯一watcher296535至23:55有界仍活，不重复/取消健康run。
- 最终集成5458从5456+精确已commit main4d的17file差异构成，Source5 hash ef65/4b02/f4/c114/04均不变。原始npmrunbuild（全Types+双Vite）101.988s实过22:38:46.388Z，manifest `/tmp/reui-5458-source-manifest.json`，runtime1629/changes5前后exact。preview5458session40294、Base独立根5459session25860，Root/Base实际HTML9a2017e6/932de0c1。
- 手机v1四case首轮全停在错误aria-modal属性断言，未到picker；原失败 `/tmp/template-source-5456-phone4-first-native-20261112-f9s1mx4k` 保留。v2仅将该oracle换成实际Base root inert /Radix body scrolllock+pointer禁用、Popup auto的各自原生契约，余正文逆变换相同。最终5458 v2首轮4/4过，实际22:41:29.279192Z退出0（每case6.5–7.3s），Nova/Sera两真库390。8图实际view/4CRCtrace/552DOM/437帧/368GET200/40可取body exact/64native max306ms/20focus max26.915ms；2452source/1430artifact/当前1631 zeroDiff/HTTP2前后exact。CSS完整模型/真实Clipboard/file/auth选择焦点/查询全序列/Escape已过，auth完整模型和ZIP未冒覆盖。报告 `/tmp/source-5458-phone-v2-offline-audit-20261112/handoff.md`。
- 最终5458关键原流程首轮3/3过：Radix Filebox18.5/Pulse26.8s（22:53:50.923315Z退出0），真Base5459完整Filebox18.7s（22:54:55.389150Z退出0）。所有原bodies/strict helper04/30/5/R0不变，2452/1430/1631 zeroDiff/HTTP3前后exact，真实fullDOM/Clipboard/file/ZIP继续离线审，Base263需与旧包比较。目录 `/tmp/template-source-5458-critical-radix2-first-native-20261112-k5p8w2fn` 和 `/tmp/template-source-5458-critical-base1-first-native-20261112-v6n3ht8q`。此前5456原6与Base1不冒成同一轮更多不同case；Pulse5456余量窄与当前26.8s均按实际记录，不声称稳定矩阵。
- 私有worker CORE5464从5456仅13overlay，真实SourceDialog ef65完整prefix+唯一测试export145b，其余官方renderer/worker不变；旧真实Select壳用于worker/model契约，不冒新Combo验收。Types6.638/双Vite3.698,4.167过，preview5464session24271，manifest `/tmp/reui-5464-source-manifest.json`。原始13×2首轮26/26过，Radix缓存natural2也首过（8581/8347ms），实际LRU corpus62533UTF16/620100serialized bytes、仅count cap隔离；oversize/raw/payload admission未runtime实测。2454source/698双artifact/10HTTP前后exact。
- Core第三缓存故障注入v1(null post)首FAIL已保留：worker async handler只产生真实rejection/pageError，没有预期parent ErrorEvent，不能归为产品监听器缺陷；Root最初异步语义假设也有误。独立v2只改注入为实际唯一SourceWorker.evaluate→0ms同步未捕Error(marker)，保留trustedErrorEvent/真实terminate+close/plain/sticky/Clipboard/5s，产品未改/未重build。Root已GO剩余四个首次case：未跑Base natural2+v2fault每库1，不能重跑原26/Radixnatural2。旧准备 `/tmp/source-contract-5456-static-prep-20261112-x1yf77w5`，v2 `/tmp/source-cache-transport-v2-static-20261112-en_aetwf`，旧失败 `/tmp/source-core-cache-5464-native-20261112-3bggtpja`。
- 原Base5452独立包263所有成员与5456实际BaseZIP全部字节一致，969881B archive只DOS时间戳1052bytes不同；actual-5456-base-263-member-equality/container-timestamp-only两个JSON在原包目录。新正常install/build/smoke仍0，静态runner已READY，待CPU窗逐阶段GO。source_validation在最终3离线proof后准备窄scope permanent Sourcefocus4，无生产QAexport或私有archive夹带。
- General官网只读locator v1首失败为新增textContent caption含隐藏SVG箭头；v2只恢复旧innerText.trim同5s后单logs诊断实过5.9s，2PNG实际view/95pairedAPI/72帧/46GET200，无HTTP资源body。真正Settings anchor207×28全3hit；32px副本在inert+opacity0层但Playwright isVisible仍true；General还有无href breadcrumb SPAN。Settings-only locator提案限定真实anchor/href/slot/noinert+freshpaint3hit，其他旧locator不动。两新偏好参考probe静态准备：时间戳独立NY/en-US避免UTC同值歧义+EVT ID比较；日期保留CalendarNewEvent Start/End/Due原面。未实际选偏好、不加未知功能。报告 `/tmp/strata-general-settings-locator-proposal-20261112/HANDOFF.md`。
- SCV04旧5462单Nova390已首红7.783s只missingLabel，2443/1391/16HTTP exact/失败图view/traceCRC95GET200；2file50f1456f提案仍未apply，SCV05独立1file794a1b86也静态未build/native。visual_backlog正在审QuickEntry等真实Modal内Combo的未覆盖焦点风险，不能从代码相似先判缺陷。Signal仍待用户应用draft5的域名到当前rev1，Root不发布环境/不绕网络。

## 历史接续点（22:32 UTC）

- Root已实际push `4d0e3eeb36716a58f1b2fa2e41f1e3879ec98e24`（Cohortfooter6files+前一CI注释证据docs b43f85a），Source5完全未暂存/未提交；全仓format:check2102files过、提交hooks正常。对应run43320050985 pending；a0e run43314161973 build/browser1/3/4已success，仅browser2仍跑，当前每case分片归属未据新增case推断，尚无新部署成功，最后Pages仍cb0。
- 新5456真Base完整Filebox1首轮PASS20361ms，实际native退出22:27:35.756611Z。两次菜单Escape焦点18.565/107.065ms、两次选中后焦点26.016/16.003ms、两次外层Escape→opener9.198/11.090ms。原19inline/DOM/真Clipboard/file/ZIP原样；ZIP969881B/263/254原bytes+9完整generated表达式重算、29Base映射/234sources/847edges/9media/333SVG+LF全过，5图实际view/159DOM/121帧，2443source/1430artifact/23HTTP前后exact。报告 `/tmp/filebox-base-5456-native-20261112-mfinkt4b/final-handoff.md`；独立包未install/build。
- 5456原Radix6首轮整批6/6通过86.926s，实际22:30:18Z退出0，Filebox20.322/Pulse29.848/CodeBlock8.230,6.817,7.013/Map5.710。Pulse余量窄，不称稳定矩阵；完整2443/1430/HTTP与明确UI3例外前后exact。目录 `/tmp/template-source-5456-original6-first-native-20261112-h6q8z0rp`，离线原文/原ZIP/trace继续审。phone4已list4 READY未native；core26/cache静态所有权交给source_focus，source_validation保留6/phone及原Base包，Root仍唯一CPU/browser调度。
- 下轮独立任务：SCV04 Overview缺SLO99.5%标签/6个黄点，参考与本地7图离线核对，private50f1456f真实免费chart组合2file提案+32新case静态READY，尚未apply/Types/build。旧5462单Nova390red待唯一browser窗；SCV05 Services历史颜色另待办。cohort_footer转General参考重复Settingslocator的只读bbox/paint/hit诊断准备，不拿旧无trace原件冒fulltrace，不根据未知官方偏好加功能。
- 环境再次接续后模型agent均已消失，实际文件/监听器/唯一CI watcher保留。Root核对实际Git仍a0e1d3c已push，恢复5个GPT-6.1-Sol/xhigh工作agent：source_focus_resume3、source_validation_resume3、cohort_footer_resume3、ci_monitor_resume3、visual_backlog_resume3；Root仍唯一Git writer与重编译/浏览器调度。
- 新真实Base5453原Filebox首轮失败13.082s，第二次打开文件菜单再Escape后listbox消失，但原trigger焦点5s断言失败（spec148）；首次Escape焦点成功。原件 `/tmp/filebox-base-5453-native-20261112-8ZHxKt` 保留，离线证据与根因调查继续，不能沿用旧5452Base通过冒新候选通过。Source5继续未提交。
- 5453原Radix剩余CodeBlock3与Map1各自首轮通过，连同Filebox/Pulse共6；Pulse29.7s余量窄，未冒稳定矩阵。完整raw/Clipboard/file/ZIP/trace离线审查与真实worker/cache26、phone/query4仍待办。
- Footer旧5460两库Sera390真实首红均17个soft几何失败，8图/原完整trace和各guard保留；status仅27.40625px，changes/Unsaved的文字Range与Discard重叠9.0625/10.375px，所有原生状态/Discard/Save/路由链已完成。另有保存toast遮下行，候选须实测不能隐藏。Root已应用5项手机consumerCSS声明c802，建立5462仅相对5461该CSS差异，Source WIP排除。
- 5462实际双Vite已在22:08前退出0：Radix9.207s、Base8.444s，`/tmp/reui-5462-build/summary.json`；接续后核实无在跑build，未重跑。新6case的HTTP绑定和首次浏览器验收待接续。
- Footer5462原6新case首轮6/6通过54.542s，实际child在22:16:10.822740Z退出0，完整1636source/1391artifact/12harness/12HTTP在22:16:11.908Z后校验exact。18PNG逐张实际view、6CRC完整trace/1926DOM/1345帧/705GET200/90可取body字节审结。Sera status由27.40625扩大为saved103.0625/dirty101.625，390footer84px，320footer136px并stack原Buttons，Nova390仍48px单行。所有30个status片段中心命中，dirty原生控件/键盘/状态链过；savedtoast仍覆盖部分disabled动作区，不声称整个footer无遮挡、不隐藏toast。永久6提取TS a92404e2已Root精确apply新tests/cohort-settings-footer.spec.ts，17非注册runtime语句与原casebody在类型擦除后完全相同，fmt/lint/list6过；额外2 adapter首轮2/2通过21.4s，真实22:22:11.909510Z退出0，6新图/2trace逐一审阅，全部fullguards及新TS/helper/adapter前后exact；非新增不同覆盖。
- Base5453只读诊断首轮也实际FAIL，独立于旧原case：这次在首次helper Escape即触发，所以第二循环未到。原生事件证明input→body→outerDialog→trigger→outerDialog，3793.0ms trigger曾获焦，3794.8ms RAF仍trigger，3795.0ms再被parent接走，9348.3ms实际active仍outerdialog。与实际Base Dialog restoreFocus=popup的microtask/queuedRAF路径相符；旧第二Escape当时active未捕仍unknown。原诊断目录 `/tmp/source-picker-focus-5453-diagnostic-native-20261112-ebatw468`，实际22:19:12.873214Z退出1，完整2443source/1430双artifact/23HTTP及diag freeze前后exact；无产品改动/重试/强制测试focus，consumer小修待审。
- Root已审并apply Source焦点consumer-only patch108faf0，picker7ffc→4b02；仅Escape/item-press在真实onOpenChange关闭前focus已连接trigger，保留finalFocus、modal、portal、原worker/cache/bytes。新5456仅相对5453该picker差异，Types5.780/双Vite8.903与8.122实际exit0，runtime1629/changes5前后exact。Root5456与Base独立根5457实际200exact（4821c357/c29a54af），新真Base完整Filebox1准备并获唯一native窗，未有通过声明；原Radix6/phone4/corecache仍待5456验收。
- a0e exact run43314161973在22:12仍build success/四browser in_progress，尚无新成功部署；唯一watcher296535仍活，约23:55有界到期，勿重复。环境当前observations_current/enforced仍revision1，Signal预览域仍未生效，draft5待用户操作；不发布环境、不绕过域策略。

## 历史接续点（21:59 UTC）

- Root已成功push三逻辑commit至main，最新 `a0e1d3c7183e0d31d6c6fd8fa9eb38095b1c9769`：Cohort weekday da7f5e2（7files，CSS+永久16+范围文档）、实际CI缩略图前提修正98529a9（2files）、Strata Settings a0e1d3c（7files，runtime2+v3 tests2+QA）。Source5全部未暂存/未提交。新run43314161973已build success、四browser运行；8e旧最终仅Mesh主题case失败/deployskip保留，最后真正成功Pages仍cb0，不把push/build当已部署。
- CI原case在5460首红10.351s，Mesh top878.234375刚超过1280×720+150margin=870，父dark/Skeleton有/iframe无。Root只加4行原生滚真实父card，全部5原主题断言/5s/30s不变；fixed1新首绿9.979s，实际scrollY689、Mesh top189.234375/framecomplete，子dark638ms→新frame light589ms。两图实际view但child画面仍加载，DOM主题与断言真过不冒完整Mesh视觉加载；source2443/artifact1391/HTTP21前后exact。完整报告 `/tmp/ci-template-thumbnail-theme-fixed-5460-native-20261112-WbUAyi/final-handoff.md`。
- Cohort16+原Base2、36图/18trace全部审结；永久提取v2 b9b两文件已commit，额外adapter4首轮全过，8新图/4trace/所有guards实际审结，非另16/新增不同覆盖。Cohort-SET-01已闭本范围；SeraFooter COHORT-SET-02/P2另open。
- Settings5461原v3 c686全22首轮22/0/0通过95.118s，42PNG逐张view、22trace/2118DOM/1488帧/2115GET200/22healthy断言全审，20未focus实际透明2/-2，34键盘focus实际focused/focusVisible且solid2/-2与3点hit真过；Radix仅10入口用了被证实的list0后额外Tab，Base0fallback。Root已精确apply共享v3并提交全部UI4文件+QA。旧5450 red/5460三次失败与诊断全保持。报告 `/tmp/strata-settings-selected-tabs-v3-5461-native-20261112/final-handoff.md`，实际postguard21:43:53.360087Z，后续Source变化不套回旧窗口。
- SourceRoot已审并精确apply实际官方free c21两文件c923：shared SourceDialog ef6503fb、新host-only source-file-picker7ffcde71；真实worker/cache/Copy/ZIP代码未变，SourceDialog各自真modaltrue，Combo官方两registry本就共享Base，非假Radix。依既有WorkspaceFinal surface state callback/portalContainer/Escape/finalFocus模式，query独立空、limit-1、全序列不slice/不减行。新5453仅5452这2runtime差异，baseline8e/5override/1629runtime，排除本批UI3，当前shared只3UI差异逐个pin，不豁免candidate hashes。
- 5453限定Types6.926/双Vite10.145,9.325通过；preview5453 session13291/logfile。Root/Base HTTP200 exact a665d5f0/73dfe288，fullsource2443/artifact1430/3096subjects冻结。最初shared预检只用runtime建expected却核changes里的helper引起KeyError，0native原件保留；修为runtime+changes后新目录真正首次。原Filebox1 53rfdf6o首轮PASS22.9s；原Pulse1 g4g1yecg首轮PASS29.7s，原完整9file/真实Clipboard/file/原ZIP/焦点/strict04/30/5/R0/fulltrace都没改。Pulse余量窄，非稳定矩阵，旧所有失败不改判。两scope before/after全guard及knownUI3/HTTP exact，正文proof/帧离线审阅继续。
- Source owner已获下一唯一native：5453原CodeBlock3 phase mkkbs6hm/session83735真正开始，Map新03a00q2q后续精确原title list1再首次；其他Core/phone/新ComboBase尚未过，不用旧5452Base冒新。Root无compile/browser。新Combo两modal portal/Escape/全249顺序/query恢复/phone等计划及真实cache adapter26沿旧5410静态准备，生产无QA导出或假model。
- source_copy先保旧Base5452 runnable原包 `/tmp/filebox-base-original-5452-runnable-20261112-qH8RUT/project`：原263全解/254raw+9gen逐表达式provenance，12许可，原严格base scripts/TS，无lock/node_modules；0install/build/smoke，不能冒Root依赖fresh。当前优先准备5453新Combo真Base完整Filebox1，需真实parent BaseModal与Combo portal证明（Combo本来两registry共享Base，单Combo不能证明外层foundation），旧Select proof不硬套；先静态不serve/不browser。
- Footer候选只/tmp READY `/tmp/cohort-set-02-footer-proposal-20261112/README.md`，5手机consumerCSS声明 patch5557fc5b，ad1→c802b1ff；6新case两库Sera390/320+Nova390，先旧5460两Sera390量化red，后新candidate6。Node syntax/fmt仅静态过，list/fullsource-artifact-HTTP/font绑定待补，0native/compile/apply。旧8图实际view、bbox未捕不造，source官方Sera精确布局未知。Source剩4交窗后Root可给原red2。
- 原CI watcher259531在21:54:58实查自然消失（原session因重连unknown无法确认exitcode，未虚称0），末心跳21:54:13保留；Root明确授权核zero后同watch.py/hash续起唯一296535/session40541，start21:55:14.916、上限23:55:14.916，stdout/stderr日志文件，canonical同路径/历史changes保留。未改策略/手动取消健康run。
- Root只读确认环境draft仍revision5（Signal预览域已写），当前生效revision1；已异步请用户应用/重新加载，用户此前禁止Root发布环境所以不publish。Signal仍唯一缺模板，预览地址始终reui-template-signal.vercel.app，不重复尝试被明确拒绝的路径。可推进其他工作持续，环境若重连先等exact env ready，读取本记录+实际Git/PIDs，不能重跑在飞native/重起watcher/重做已commit改动。

## 历史接续点（21:37 UTC）

- main仍8e05661已push；新工作由Root唯一Git writer协调，Source4与未完成Settings修复保持WIP。8e run43297522859已最终failure：build/browser1/2/3success，仅browser4fail、deploy skipped。真实failure annotation已可读：tests/templates.spec.ts117主题持久化/缩略图，125:85 Mesh iframe html待dark时5s元素未找到；本job1failed724passed46.7m。官方github reporter的success summary与真实title/location/stack都实际进入GitHub，旧448/b09未知名不追认修复。线上成功仍cb0。唯一watcher259531约21:55有界到期，续起前核活进程，勿重复。
- CI owner/source_copy已实际静态核和本地原case单次red复现10.351s。1280×720、scrollY0、父html dark正确，但Mesh thumbnail top878.234375大于viewport720+IO margin150=870，Skeleton有而iframe无；只Strata iframe已挂。产品既有主题存储/iframe初始化链保持。Root审并精确应用tests/templates.spec.ts唯一4行真实父card.scrollIntoViewIfNeeded前提，原5s和暗/重载/浅色所有断言不变；patch bd913220，fixed1新单次首轮9.979s通过，全部5个原主题断言保持，child dark638ms/light589ms，2图实际view。原CI annotation/本地红全留。准备包 `/tmp/ci-template-thumbnail-theme-8e-5460-prep-20261112`，原红 `/tmp/ci-template-thumbnail-theme-original-5460-native-20261112-e8EZC2`。
- Cohort weekday实际原旧5422 baseNova新case首次red：Sunday fullright380.1875超过FramePanel client372，7center却都命中。Root已审apply独立6行CSS ad107c53，5460首轮两真库8styles16/16与原Base2/2全部过，36PNG全部实际view、18trace CRC/原body/2082GET200/238可取body及54font响应exact，source1636/artifact1391/harness/HTTP全前后不漂。其余1844JS无embedded body不冒全字节比对。报告 `/tmp/cohort-working-week-v2-5460-first-native-20261112-l5r4j3yv/handoff.md`。
- 新COHORT-SET-02/P2另open：两库Sera footer状态文案被动作按钮挤压/覆盖，4原PNG及4JPEG/DOM已留，但无bbox不编造。修复weekday不等于关闭footer；已写Cohort新QA草稿，待必要提交核对及时push。
- 永久Cohort16提取v2 b9b01605已Root精确apply共享，仅2新tests；原完整casebody/helper逆变换回已验7172/1b13字节，保30/5/R0/fulltrace/390，移除多余serial以沿用正常4shards。静态fmt/lint/list4/16/无私有路径已过，提取版Nova/Sera两库4子集首轮全过，8图实际view、4完整trace及全后guard通过；这是抽取adapter验证，不冒第二轮16或新增不同功能覆盖。Source/Settings WIP不能误暂存。
- Strata旧5450 Security新red1真实right437.859375>390。5460 v2新22首轮0pass/1fail/21notrun，在程序focus ManageBilling→1Tab后期望Profile失败。独立只读Profile1仍原断言fail但附件真实证实焦点在Radix本来就tabindex0的list。v3 c686只允许该确切Radix入口再1nativeTab，Base无fallback/最终焦点/paint/contain/hit和预算不变；v3首轮仍0/1/21，键盘成功，paint即时width2/offset-1失败。真实free transition-all与颜色alpha插值、目标CSS却-2，几何过渡为有证据候选，不改oracle/不等延时。
- Root已精确apply CSS-only b0eb4b54，新SettingsCSS7fb95b9c把透明outline2/-2预置于未focus，focus只换颜色；新5461仅5460这1CSS差异，SourceWIP排除，原v3外部spec未改。沿用5460scoped Types9.334，新双Vite12.599/9.263过；preview5461 session5119，rootindexe7a82387/Baseba6a186e HTTP200 exact。manifest `/tmp/reui-5461-source-manifest.json`；22新native首轮22/22通过95.118s，21:43:40.544666Z退出；全部前后guard通过，42图/22trace离线审阅继续。旧所有失败/诊断保持。
- Source5451真实CDP已诊断：auth主SelectItemAlignedPosition getBRect self采样约1027.951ms，worker仅145.8ms；其余scrollUp/Presence/RemoveScroll独立，不误归chunk名字。真实coalescible token不足1%，未动renderer。5452=5451仅Source SelectContent popper，scoped5.971/dual9.593,9.045过，预览5452 session34462。原Radix Filebox完整首轮25.341s PASS，原ZIP258/229raw/829edges/9media/SVG333全过；Pulse仍30s在第7file选择截止，仅前6四路完成。Source P2未关闭，不推完工。
- 真Base5452在同Base artifact独立根5454 session72284，原完整Filebox适配1首轮23.841s PASS，原19inline/15native/4Escape/focus全过。原ZIP969881B/263members SHAa265b6ed、254实际原bytes+9generated、29Base映射、native234source/847edges、9media strict04全比、DriveSVG333含LF；source2442/双artifact1419/HTTP20全前后exact，5图实际view。未install/build独立包、不冒其他style。报告 `/tmp/filebox-base-5452-native-20261112-GFrjnt/final-handoff.md`，旧5361SVGskip边界保留。
- Source新免费picker已静态研究与两文件私有提案 `/tmp/source-free-picker-research-20261112-8bdo73fy/README.md`，patch c923026d，0cc→ef6503fb，新host-only picker7ffcde71。实际已装官方c21/c26在radix/base registry本就共享真实Base Combo，支持modal=false/limit-1；外层SourceDialog仍各自defaultmodaltrue，沿既有WorkspaceFinal portalContainer+surface state callback+Escape/finalFocus已验模式，完整filename顺序/query独立空/真实roles，无假模型/减行减选项。原worker/cache/Copy/ZIP代码exact，新picker不进入模板ZIP/glob。尚未Rootapply/semanticTypes/build/native；Sourceshared仍0cc，不能把私有提案当新产品。
- 当前共享UI有CohortCSSad1、SettingsTSX26b6e117/CSS7fb，以及Cohort2/Settings2新tests；Settings共享spec仍v2 f400，v3仅私有。SourceDialog0cc/workerf4be/Vitec114/stricthelper04未提交。Root独占构建与Git；browser唯一当前给实际CI原/fixed主题case，静态并行。下一优先CI固定case结果→Cohort可review提交→5461v3全22与Source新Combo候选，Base/19Source/缓存状态和footer仍独立待办。

## 历史接续点（约20:32 UTC）

- Root未新增主分支runtime提交：main仍已push的8e05661，当前Source4+3QA/plan文档为共享WIP。唯一CI watcher259531活跃；b09 build/browser1/3success、2/4仍跑，8e run43297522859 pending，最后成功Pages仍cb0。各新SHA必须独立查，不沿用旧绿。
- Strata原26最终审阅完成：26首轮全过150.453s，32PNG逐张view，26case+2identity完整trace，2490记录GET200、26faults空、107native动作max1076.104ms；旧source2439/artifact1419精确ledger无增减漂移。最终 `/tmp/strata-public-parent-remaining26-native-5450-20261112/final-handoff.md`。离线v1 parser误把4个verbose DOM提示算fault，原件保留，v2据真实messageType纠正；未重跑case/改oracle。新STRATA-SET-02/P2 selectedSecurity phone裁切已加入backlog，不用26行为pass关闭视觉问题。
- 5451完整app/node Types113.917/2.655s、双Vite13.048/11.915s过，真实preview5451 session5703/stdout文件 `/tmp/reui-5451-preview.log`。完整artifact1419、source2441、3083subjects guards和根/Base HTTP均exact。Root source snapshot基线8e、Sourcecache35e74e14/workerf4be95f3/Vitec114/helper04d33未改，无QA入口。
- 5451原Filebox1仍whole30 FAIL，report32317ms，15nativeclick均<5；完整3file DOM/真实Clipboard/单file、258原ZIP/229原字节/829闭包边真过，但deadline后才完成第二DOM/末Escape/focus/fourwayproof，整体不是pass。精确阶段表/6帧实际view见 `/tmp/template-source-5451-filebox-original-20261112-8xqrrigc/review-report.md`；cachehit只有单次workerGET和实际DOM一致迹象，未构造/postMessage插桩不能直接证明。
- 同5451其余5原case各一次：Pulse1 whole30 FAIL，第7ticket-detail Copy后新Clipboardpoll仅0.976ms即deadline；前6四路成功，后2CSS/原ZIP/close未到，不称Clipboard内容错。28nativeclick max3080.824ms都<5。CodeBlock3首轮PASS9.7/9.9/8.3s，实际原MapSDK1 PASS6.3s。初CLI wrapper位置过滤只收前4，保该实际集合，之后精确title list1再第一次跑Map；不算Map重试。Source WIP仍不promote。
- 原spec19次inline Buffer深比较已用真实3文件/443548bytes每侧做一次Node计时：565.425ms wall vs已有strict helper4.377ms，原trace合499.571ms；18真实末byte/截尾负例全拒绝。开销有限，不能称rootcause或用改oracle冒修复，原spec未动。证据 `/tmp/filebox-buffer-equality-cpu-20261112-BdHUlU/README.md`。
- Root已审并给唯一CDP诊断GO `/tmp/source-5451-cdp-diagnostic-plan-20261112-ldky3kwx/README.md`：只cold Source初开→nativeauth两段，30/5/fulltrace+browser真实CPU/timeline/worker metadata，无Copy/ZIP/完整case重试/假模型。source_export_resume2正准备执行，Root无compile/browser。真实DOM1373line+1373line-content+5910真彩token；非结构无样式token span0，不能凭猜测删节点声称优化。采样后才提有证据的最小改动。
- 官方General两case各首次严格TLS因CERT失败，0PNG，无消费者结论。唯一normalcurl200/verify0证明系统/Node trust正常。Root审独立infra脚本ffa34eb7，在require_escalated正式可写执行上下文只goto一次，严格TLS/Cloudproxy原样，HTTP200/titleStrata/cert及networkerrors空，3479ms，20:25:41.842Z正常close。现NSS已含同管理CA，NSS只读初始化差异仍候选非唯一证明；未改CA/HOME/发布环境。原两失败保留，正式上下文两原runner fresh命令待下一明确窗口，不自动重试。
- 两个独立UI修复只/tmp READY未apply：Cohort runtime.patch89669db3仅consumer CSS6行，原4focused静态过，owner正扩完整两库8style16；Strata runtime-only.patch ceca59f4仅Settings TSX/CSS，22新case static/list过，regression patchb7692cb0。保持实际免费ToggleGroup/Tabs，官方精确Cohort换行视觉合同未知。Root待Source诊断交窗后先原旧候选red，再独立新UI候选Types/dual/原2+focusedstyle/22回归，验证后及时commit/push。Source19仍未bind/native。

## 历史接续点（约20:16 UTC）

- 约20:13云环境再次重连；Root按exact environment id等待工具返回ready。源码、/tmp、CI watcher、原Strata26 OS进程全保留；旧模型agents已从live tree消失。Root新建六个6.1 Sol xhigh owner，suffix resume2，不能依赖environment_context过时名字或重起现存测试。Root唯一Git writer/重构建调度不变。
- 原26实际start20:11:22.516Z、duration150452.911ms，20:13:52完成26passed/0failed/0notrun。原30/5/R0/W1/maxfail1/fulltrace不变；只读接续owner没有重跑case。postflight实际checkedAtUTC20:14:57.184551Z，全1628runtime/31overrides和原两库HTTP/index/entry均不漂；共享仅先前授权SourceDialog独立cache差异。26完整trace/截图正在离线逐项审阅。所有手写近似时间以证据真实字段优先，不能把估计时间当测试事件。
- Root已于20:15:30左右开始新5451 fullTypes/dual，session36551（脚本 `/tmp/reui-next-source-candidate.py 5451 --build`）。source/manifest已冻结baseline8e/4overrides/1628runtime；新artifact未完成，不得先跑Source native。旧5450原Filebox整体30s失败照旧。6原gate准备由source_export_resume2接续，Source19准备由source_copy_resume2接续；原26/allpublicUI不与缓存性能结论混同。
- Calendar reference owner获显式仅dateFormat与timestamps两case远端官方源窗口，各fresh匿名/GET守卫/单次120s/原30/5。可与Root编译CPU重叠，仅取参考行为，不作本地性能推论；结束立即关闭browser并交窗。其余4项未经GO不运行，不复制premium源码/素材。5451原生性能门禁等这两项与编译都结束后才启动。
- 当前main仍8e05661已push；最新canonical见20:15:56，新run43297522859 pending，2a自动cancelled，b09 build/browser1success、余browserrunning。唯一watcher259531持续，没有重复实例；最后成功Pages仍cb0。Cohort P2修复只/tmp提案待整合。公开QA已记录26pass/图审未完，Source19仍未跑。

## 历史接续点（约20:12 UTC）

- Root已提交并推送公开Strata `2a933fd01371a8bfd83505a0c09c7ee91f813372`（30明确文件，27code/tests+3docs，Source worker/Vite/helper均未暂存）。然后独立推送 `8e05661e73e56590d224c958b732f1eab4bfe170`：仅CI官方github reporter一行和QA文档。当前main是8e，run43297522859 pending；2a的pending run43296348545实际无jobs被GitHub自动取消，未人工取消。新SHA包含公开Strata，不能把排队称部署完成。
- b09的run43287988328当前build/browser1成功、2/3/4执行中。448最终browser1/4失败的真实名/stack仍未知，待用户日志；官方reporter不能追补旧日志。唯一watcher259531/session95466继续，最新成功Pages仍cb0/7746519113。
- CI一行把既有list,blob追加github，没有新增JSON/权限/预算/退出语义变动。实际独立无browser deliberate-failure probe按真实Playwright1.64.1退出1，11项title/location/error/stack/encoding/list/blob验证全过；远端GitHub annotation ingestion未实际验证。见 `docs/qa/2026-11-12-ci-failure-annotations.md`。
- 真Base Cohort原2flow在不可变5422首轮2/2通过43.494s，4图实际view、2完整trace和runtime空、前后hash/HTTP/实际Base路径与html证明全部过。但phone Working group右侧Sunday被FramePanel裁切，新增COHORT-SET-01/P2；此2case从未测7按钮可达性，不能以行为pass关闭缺陷。Foundation在/tmp准备consumer-only修复和两库Nova/Sera七按钮几何/命中/焦点回归，不直接改共享。
- Strata余26原case正在唯一native窗口，尚未结果。原26未开browser前guard捕获Root已应用独立Source cache共享差异，失败预检原件保留；Root精确授权只许共享SourceDialog c3ada→35e74e14，5450 snapshot/artifact仍全部原hash严格冻结。原spec/预算/断言未改，不构成case重试。所有61 Strata runtime与5422 exact。
- Root已审并精确应用Source consumer cache一文件patch SHA a0ee235257df8ab07c48746c07feb903eb737276b6846b34829396607779ac24，共享SourceDialog现35e74e14。最大9条、raw262144 UTF16 units、retained serialized payload8MiB（非heap测量），exact template/file/language/raw；只缓存验证完整且真有高亮的官方Line[]，sticky transport失败先cache，hit已有worker仍留真实error监听，close仍terminate。不clone/freeze大模型，不改free renderer/DOM/raw/预算，尚未提交。
- 新5451 snapshot已准备：baseline8e，4overrides/1628runtime，manifest `/tmp/reui-5451-source-manifest.json`。实际source `/tmp/reui-5451-source`，artifact尚未构建，不称cache性能通过。Root等原26交窗才全Types/双构建；原5450整体30s失败保持，不能原产物重跑转绿。
- Strata19 Copy/file静态READY `/tmp/strata19-source-native-prep-20261112/README.md`：19模块/65公开依赖 exact，strict helper04d33e57真字节，不跑ZIP也不能冒SVG门禁。artifact尚未绑定，Root待5451业务验证后明确给窗口。官方General其余6消费者参考合同仍未知，Calendar owner只准备匿名GET守卫探针，尚未启动browser。
- 所有共享runtime从原26重新GO时冻结，其他提案只/tmp。Root仍唯一Git writer/重构建调度；静态并行、native错峰。接下来原26交窗→5451 fullTypes/dual→原Filebox/Pulse/CodeBlock/Map→Source19/缓存合同；并接Cohort修复。新全绿、提交或汇报都不结束整体任务。

## 历史接续点（约20:05 UTC）

- 当前 main 是已推送的 `b09f29072eef43d5906ea9a210f12f89950a6f86`，对应 run43287988328 已完成 build，四 browser 仍执行中。前一448的 run43276208221 最终 browser1/4 失败，2/3及build成功、deploy skipped；实际失败名和stack尚未取得，已分别向用户请求日志。正常GitHub job页面需要登录，日志下载仍被策略拦截，不把本地Source超时冒称CI根因。最新实际成功Pages仍是cb0/7746519113。
- 原只读watcher达到两小时上限后正常结束，CI owner核实零活跃副本，再续起唯一 pid259531/session95466，约21:55到期。canonical记录仍为 `/tmp/reui-continuous-ci-watch/latest.json`；恢复时先读实际新时间，勿照旧记录再起重复实例。
- Strata公开父、目录19、真实路由与账号/workspace/auth整合已构成独立可预览里程碑。本批只提交公开UI、域测、永久phone-popup回归和范围文档，不混入仍未通过完整业务门禁的Source worker、Vite worker配置或更严格SVG测试helper。使用实际免费ReUI组件与原创Bricklane素材。
- 5422新增48样式shell首轮48/48，96张截图逐张查看；覆盖两真实foundation与8styles的desktopTheme/phoneWorkspace/phoneAccount。public pins v2首轮16/16，16图全view；v2只在物理工具栏测量中包含被原生Sheet aria-hidden的背景toolbar，原失败与原DOM保留。Calendar12/Auth20/原workspace2/Theme+SignOut12/永久popup4也已分别完成，不相加伪称同轮全矩阵。余26 workspace/account与19 Source Copy/file仍待执行。
- 5422原ZIP最终完整报告已交接，436成员严格一致、9生成、433成员对旧包未变；原postinstall/strictbuild和5442新dist smoke通过。明确使用经728包与两锁核对的物理依赖复制，非再次fresh install。详见本批公开QA文档。
- 当前共享源还包含Source隔离WIP：5360的真实免费highlightCode worker原三文件patch已精确推广到工作树但未提交，原始patch SHA d1cecebbd073068f1483f6ad21b55d81cca64c871675e4a9a8f8faeb9530f490。新组合5450全appTypes114.628s、node1.680s、双Vite13.687/15.273s通过。原Filebox1在首次5s动作改善后，完整30s仍失败，绝不称业务门禁通过。
- 5450所有15原生click均在原5s内，但drive→auth选择4846.734ms仍窄；3文件DOM/Clipboard/download及真实ZIP258成员/原字节/DriveSVG333通过，第二次打开后的默认文件重复冷高亮跨过ZIP/Node闭包阶段。末DOMpoll仅0.313ms即整体截止，无法据此声称raw不等。原失败、完整trace和实际帧保留在 `/tmp/template-source-5450-filebox-original-20261112-4cmqucm0`。Source owner正准备有界完整模型缓存私有提案，未应用或重新浏览器执行。
- 当前format/lint退出0、350 tooling tests通过。六owner均按6.1 Sol xhigh接续；Root独占Git与重构建，静态工作并行，native窗口串行。接下来先提交推送已验证公开UI并跟踪新SHA；再审缓存新候选、原Filebox/Pulse/CodeBlock/Map门禁，接余26、Source19和真实Base Cohort2。一次提交或状态回答不结束持续协调。

## 历史接续点（约19:15 UTC）

- Head/main已推送 `b09f29072eef43d5906ea9a210f12f89950a6f86`（block SVG11行+完整QA），run43287988328排队。448fcef的run43276208221构建成功、四browser执行中；最新实际成功线上为cb0/Pages7746519113（18:48:17Z），不能沿旧C2或把WIP Strata算上线。现只读watcher实际pid211065、原session31486仍活，约19:53到有界上限；无需重起双实例。
- 5430原AppShell33完整门禁已完成：442成员/433原字节/21SVG/31assets/24notices全过；正常install127.716s/712packages、原strictbuild50.528s、5441独立artifactsmoke1首轮5.538s。原442、ZIP、lock、246public、428dist及host source/artifact全前后不变，2新图实际view。证据 `/tmp/export02b-fresh-5430-20261112-je6v_eu0/final-original-project-handoff.md`。Source drawer仍Loading那张图不冒完整viewer验收，Base/其他styles/group仍分开。
- 最新Strata实际候选为5422：在5421仅Shell phone account menu top+8px collision/Cron/Overview source周期+paused7d三runtime及6域测变动。限定Types17.047s、双Vite14.227/11.183s过；新增6+旧jobs8域测14/14。实际 `/tmp/reui-5422-source`、candidate、source-manifest.json，25overrides/1627runtime，未混入block collector或私有Source worker。
- STRATA-SHELL-01已真实old5421 Base390 red（menu x231/right455）再new5422 additive4首轮全过；8+1图实际view，phone x8/right232/y494/bottom779.65625，两库两宽所有10controls真hit/Pointer Theme/System同步/真Escape焦点过。原v2 accountTheme+SignOut12/12和原2workspace创建结果保留，不把旧phone裁切图删去。
- Root已把只4已验additive提为共享3个新tests（spec db43640a、helpers fb32eaea、geometry bd8019b3），尚未Git提交。永久提取版在系统Chromium的私有基础设施适配config首轮4/4过45.492s，8新图实际view；repo默认Playwright缓存binary不存在，不谎称其默认路径可运行，repo主config未改。CI自身安装浏览器按原流程运行。私有48style矩阵已冻结（spec33cfd537/configee497fed），覆盖原desktopTheme16+phoneWorkspace16及新增phoneAccount16；当前唯一native窗在执行此48，不启动其他browser或重编译。
- Calendar5422 public v3原12首轮12/12过117.856s，24新图实际view、12trace完整、4真实Back/Forward，1152记录GET全200，所有runtime错误/写attempt为0。精确public desktop scroll105/9AMy296、phone116/9AMy325与源加36工具栏匹配；原5382的8/4及裸69/68未证原因保持。报告 `/tmp/strata-calendar-5422-native-20261112-bo9txfil/review-report.md`。Auth20此前首批全过，12图/隐私与写guard已view核验，模块未改变。
- 新5422原ZIP首轮过：1548299B/436members SHA902c9592740537f7cd8dfd2ddde0f4922a72ffd047627dd4ab27a520cc92bea4，427原成员exact+9生成，19promoted/7family/18notices/399source/1767edges完整。对旧436仅上述3runtime变，其余433包括9生成/package完全相同。与旧正常安装的728实际包/两锁/provenance精确匹配后复制依赖、原postinstall与原strictbuild56.568s均首轮过；明确freshInstall=false。独立5442新dist475 smoke1首轮10.193s，3新图实际view，新旧原包/475dist/public246/锁均未漂。完整证据 `/tmp/strata-public-export-5422-20261112-fr2zs5vf/final-handoff.md`，不要说重复coldinstall。
- 新tracked测试helper04d33e57移除旧SVG比较豁免，所有media统一已有完整Buffer comparator；fmt/lint与既有3单测过，但当前原Filebox/Pulse stronger native仍未跑，不能重写旧Base319字节边界。Source19 Copy/File、public pins16、余26workspace/account仍未跑；Source worker全部私有。
- 18:53左右环境连接重新启动后，源码/WIP/tmp与watcher/安装进程均保留，模型agents已重置。已重新以6.1 Sol xhigh恢复六owner：strata_ui_review、calendar_qa、ci_monitor、source_export_qa、block_export_owner、foundation_audit。Root没有重做代码或重复install；从真实install-result接strictbuild完成。旧5422 HTTP监听留存但empty reply，Root只停该exact preview并以同一artifact重起，日志改文件；新preview5422 session91310，旧HTTP失败在无case/browser前保留。
- Signal最新官方目录/详情正常GET再次确认20卡和固定真实preview `reui-template-signal.vercel.app`。此host仍不在生效rev1，未重试旧CONNECT403；可选媒体host `asritjtgazoshiobjtcv.supabase.co`。仅缺Signal，本地新19目录仍WIP未推。Source firstDay匿名完整4图已view：Sunday→Calendar仍Mon19-Sun25→正常UI返回General已Monday，0写/错误；不捏造全局Sunday源合同，不推广其他六项。网络/环境只记录所需设置，禁止Root发布环境。
- 下一：48style native结束交窗后优先public pins16、Source19file/strictSVG原业务，完成reviewable Strata Git里程碑并查新exact SHA CI；所有Git仍Root唯一writer，先按文件显式提交，不能把helper/其他WIP误暂存。新的检查点或任何一批通过都不是整体结束。

## 历史接续点（约18:20 UTC）

- 已推送 `448fcefb3e439fc8cd12e971da9b15bfe9b6bf7d`，仅模板SVG原始字节修复和QA文档。run43276208221排队，cb0的四browser仍运行，不能取消健康流水线。最新成功线上仍C2/Pages7745135457，watcher31486正常持续。
- SVG5400真实Pulse ZIP首轮1/1过，258CRC/SHA全验、249原成员bytes exact、8许可、233源/829本地依赖边完整。对旧5390仅DriveSVG从319变333，其余257成员完全相同；没有在新5400包重复install/build/smoke，也不冒称执行。
- Strata公共5420全量Types/双构建通过，但原Radix1440 core1在原5s仍Loading；13.45s原trace才出现完整Overview。112已记请求均200，不能仅归因网络未完。5421唯二loader改动：renderer直接lazy Strata，family index延迟Strata并有真实Suspense，其余6旧模板import不改、源码导出仍完整7家族。
- 5421完整app/node Types123.39/1.29s与双Vite12.30/11.46s过。原同core1在Radix1440、Base390分批各1/1过，原30/5/0retry/spec不变；6张新图已实际查看，workspace defaults/真实Select/livepreview/Create/5项radio/checked/Escape/触发器焦点与36px公共toolbar高度均过。仅2/40覆盖，其余38未执行，不称整矩阵全绿。候选 `/tmp/reui-5421-source`、`/tmp/reui-5421-candidate`，preview5421 session24838。
- 真实Strata原ZIP首轮1/1过，1548023B/436成员、427原成员逐字节相等、9生成文件、399源/1767本地边无缺失，19 promoted TSX及7家族全保、18许可记录完整。该闭包实际没有SVG资产，favicon333bytes独立严格比对；不能冒称覆盖DriveSVG。证据 `/tmp/strata-public-export-5421-20261112-TUiUSD`。当前唯一CPU窗是Lucent对原未修改解压包normal install→原strict build，smoke另待GO。
- Calendar三prop最终7–20/scrollTo9，b17e3fe2。新5421只读6图已全实际view，两库public桌面viewport273/727/832、scroll105、9AMy296与源一致；手机313/531/832、scroll116、9AMy325恰为源加36工具栏。裸桌面最终max69但scroll68、卡y297，原因仍未证，不用最终clamp假解释。原12仍8/4；新v3交互12尚未执行。
- General审阅确认2项已接通（全局theme、同挂载auth landing），7项只表单state（dateFormat/firstDay/refresh/markdown/timestamps/reduceMotion/tooltips），已记STRATA-GEN-01待办。源原版效果尚未推定；CI owner准备匿名firstDay/dateFormat原生Source探针，未ready不能自行browser。当前无本地native验收，远程源窄探针仅在Root明确许可CPU重叠窗内进行，不作本地性能推论。
- 剩余冻结native：Atlas公共40中38未选与8style32；Foundation Auth20/public pins16；Chart Calendar v3 12；Lucent Strata19文件Copy/file与原项目smoke。Source worker仍私有；其合同26和真Base业务1通过不等于新公开Strata或所有SVG通过。
- EXPORT02b仅新共享WIP `src/lib/bundle.ts`（776d4ede）11行，21SVG encoderprobe过，native未执行。独立5430 source从448HEAD+这1文件准备，1620runtime/public、无新公共Strata/QA/worker，尚未TSC/build，等待当前install/build CPU窗释放；Manifest准备其精确ledger/原FleetCenter AppShell33下载门禁，不得引用5421结果。
- 其余公共Strata代码仍未提交，SCV07 cron/paused7d仍仅私有proposal。Root唯一Git writer，不能把bundle WIP误暂存进Strata里程碑；也不因本检查点结束整体协调。

## 历史接续点（约17:55 UTC）

- 已推送 `cb0dd5df45be89b0f192972522cd0939fbd8ff0e`：65个未注册Strata runtime/domain文件和5份范围文档。该SHA的run43269301294构建成功、四浏览器分片运行中，不能沿用前一SHA结论。
- 当前最新成功线上是 `c2efdbff4191ed67a0026f9f6d236dfa4f236231`，run43263389053构建、四分片、部署全部成功；Pages7745135457于17:49:44Z成功。只读watcher旧6896正常达到两小时上限，已由CI owner核实无旧实例后续起session31486，约19:53到期，canonical latest.json恢复更新。
- Source5410实际adapter合同两库26/26首轮通过，保留原30/5、零重试、单worker、完整trace。覆盖八种换行、真实DOM/Clipboard/单文件字节、快速A-B-A、关闭重开和worker入口故障；不是完整Filebox性能/原ZIP验收。worker仍私有，生产SourceDialog未推广。true-Base完整Filebox一例仍待独立根origin5361和唯一native窗口。
- Calendar5382原12首轮8pass/4fail，无runtime/spec/预算改动。两桌面默认scrollTop预期69而实际68，两桌面pin流程另有全页Unpin严格命中两个控件的oracle问题；全部四create流程及手机默认/Ownership/history通过。额外真实视觉证据确认consumer的8–21小时范围比源7–20偏一小时，Chart获准仅修consumer并保留原失败；69/68原因单独定位，不能靠放宽断言关闭视觉问题。
- Root正在整合实际公共Strata父、目录/renderer/sourceTargets，含workspace模型、五个账户Settings query快捷入口、真实全局主题、SignOut确认与已观测sign-in/up；目前均未提交、未构建或native验收，不当作已上线19th。Auth4文件由Foundation交付，Workspace4文件由Atlas交付；Root纠正头像flex、公共36px工具栏高度、账户快捷入口关闭手机Sidebar及Theme键盘入口。139项Strata纯域测通过，不能替代公共界面验收。
- 5400是仅SVG原始字节导出的独立候选，限定Types和双构建已过；Manifest正在冻结完整真实ZIP验证，当前没有native通过声明。Root共享source.ts已应用7行修复但未提交。5410/5400不混入即将构建的5420公共父结论。
- 当前分工：Root公共整合/唯一Git writer和重构建调度；Foundation准备Auth native；Atlas准备workspace/account/Theme/SignOut native；Chart修已确认Calendar小时范围并整理原证据；Lucent完成26合同证据及Base Filebox预检；Manifest准备SVG导出native；CI owner持续exact SHA监测。native browser与重构建错峰，静态开发并行。恢复后先核当前资源/消息，不能重复此前已发GO。
- 用户再次询问如何持续协调。现有授权已充分，不需要反复要求“继续”；所有里程碑仍使用commentary接续。平台停止采样或聊天关闭后不能自行常驻/唤醒，跨会话靠本记录和外部调度接续，不能承诺后台永久开发。

## 历史接续点（约17:25 UTC）

- Main当前已推送c2efdbff4191ed67a0026f9f6d236dfa4f236231（byte比较工具4文件）。新run43263389053 build和browser1已成功，2/3/4执行中；成功线上仍d2d1e97/Pages7743634413。新SHA不能沿旧部署结论。Root6896只读watcher持续，CI owner保活。
- Strata5382实际13route私有parent2ba1151b，限定Types39.65s+双Vite11.24/8.61过；其65个新runtime/domain文件与共享repo已逐字节核对一致。默认原38经v3 35pass/1Base缺省aria oracle失败/2未跑，v4仅BaseSettings+两Merges3/3过；39输出图已全部实际view、所有runtime附件空。Base省略horizontal aria是实际库合同，不强迫添加Radix属性。证据`/tmp/strata-thirteen-5382-native-review-20261112.md`。
- 5382修正手机Settings justify-center导致Profile左负溢出；仅inactive真实横滚tabs可越viewport，nativeHome/End/Arrow五tab逐个focus/aria/panel/BBox与scrollLeft0→155→0真过。Collapsible asChild改slot导致小pill的CSS也已class限定修正。新CSShash65796b3b/b2210861。
- Logs专项Review4/4首轮真过、8图全部actualview。phone controlRight/contentRight=361/361；desktop=1406.984375相等，所有clip祖先内保至少16px，Tab/Enter4→3及可见撤回3→4全过。原11px被裁图保留，未靠主容器宽度冒称修复。Calendar12与四pin16还未native。
- Fresh5390精确d2d Pulse原ZIP gate已完成：真实下载1、258CRC/SHA/8license/favicon333、normalinstall165.3s、原strictbuild39.8s、5391实际artifactsmoke1全过，三张新图actualview。全原成员前后hash不变，没有repair。原ZIPsha51b761c8…，证据`/tmp/pulse-export01-fresh-5390-20261112-nuaofhyh/final-handoff.md`。只这一份RadixNova；旧5300/5297历史失败保留。EXPORT02 DriveSVG319vs333另有私有7行collector修复patch，尚未应用/构建/native。
- Base只读审阅未证实缺Base文件引入直接Radix交互回退；61shared/41Base/36替换，25中性或组合共享项逐一追caller，替换后1005本地renderer modules直接Radix runtime import为0。cmdk外包依赖不代表实际挂载其Dialog。确认旧绝对/#测试在默认CIroot不能靠baseURL=/base变Base；4分片也不是两库矩阵。新QA文档/优先补测清单已准备，不用静态闭包冒全站native。Atlas另有SCV07/pausedAge私有2文件patch+6域测，未改当前65freeze。
- Source true-Base Filebox adapted flow与5410实际adapter13cases×2已静态freeze未跑。Base可用独立serve5360/base根，必须html primitiveproof、Base原始closure映射和strict--mode base-ui，不假改baseURL；Budget30/5保留。5410只c3ada模块末追加export+真实worker/10rawfixtures，无假token/ZIP，待Root独立build。5370一次Radix29984ms仍窄余量，P2未闭合。
- 最新共享shell参考6图全部actualview：NewWorkspace是双栏CreateDialog，name空/EnvProduction/RegionEUWest，右实时preview+Owner；Account先open→Profile最后确实/settings?tab=profile，中间progressframe不当完成；Theme是inline Light/Dark/System radio，SignOut仅inspect无href未点。本窗0网络/console失败，browser17:23已关交回。证据`/tmp/strata-shell-actions-reference-20261112/`。接续真实公共Strata父不能发布QAalert或捏造authURL。
- Root准备提交已验证的65个未注册Strata模块及scope/基础层审阅文档作为可review开发里程碑；不含private QA入口、不改catalog18计数。后续公共父/注册/sourceTargets与原ZIP仍要接续。Root唯一Git writer，所有agent现共享runtime冻结，其他提案只/tmp。

## 最新接续点（约16:50 UTC，优先于下面历史检查点）

- 精确main `d2d1e97a53ca7e39b5a5c6658117e4c3bad06535` 的run43252176828 completed/success，build+4browser+deploy全部过；Pages deployment7743634413 success16:48:45Z，网站 https://caovc.github.io/reui-pro-block/ 。旧c636未知failure保历史，不能据分片号宣称根因修复。Root6896只读watcher持续，后续push需新SHA核验。
- 当前新增可独立提交的test-utility：完整Buffer.equals取代8处深buffer比较，不少任何成员/字节/许可证/依赖/AST断言；实际ZIP229对2737529B单次纯Node旧2151.4ms/新17.8ms，三负例双算法拒绝。Root准备仅helper+3永久二进制/offset/CRLF/诊断域测+QA文档/本记录，不把Strata WIP暂存。Source worker仍私有未推广。
- Source5370仅tests clone5360并换helperbc3586，使用同5360真实产物/3runtime hash。原Filebox完整1/1通过29984ms（余量很窄，非稳定矩阵）；15click原5s均过、两次真实Escape/opener过，真实DOM/Clipboard/3file/原ZIP四路bytes相等，258members/229verified/827edges。原5360旧helper30deadline失败保留，末focus收尾竞态不当runtime bug。CodeBlock3和Map1此前已过；Base/LF/rapid/close/error合同未闭合，Lucent准备私有5410 actual-adapter harness，不伪token/ZIP。
- Strata5322 corrected14+6通过；首浮点精确240与Recharts3.8 label sibling两个new oracle错误保留。实际图/JSON另证Review control在phone right389而父Frame378（11px被裁），desktop同态；新CSSf962 flex:1/width0已静态修，尚待新clip-ancestor native。不能把20main-bound通过称无剪裁。
- Strata5380从d2d+65runtime/test覆盖及私有九页harnessfba冻结，限定语义Types通过；随后5381仅10项更新：真实API说明toasts/Yearly10倍报价、Calendar纯forPreset、RootSettings稳态手机横nav/全宽。限定Types24.8s+双构建6.2/4.2s+127域测全过，private preview5381 session18199。它仍未注册公开19th；主源码全部untrackedWIP。
- 九页原38首轮2pass/1fail/35notrun，仅Logsroot重复命中TreeItem与section；另静态发现range实际portal在header。两项scope-only更正v2已--list38，spec41ac68e4…，旧failure保留；native暂等Manifest CPU窗口。Foundation负责v2 38与独立13route16pin新harness，Chart准备Calendar12Flow与Review祖先裁切spec，尚不冒通过。
- 最新Settings手机源06早竖栏属于响应式过渡：14点击General、15 freshGET最终均横tabs/366全卡，16 DOM与PNG稳定且15/16像素完全相同。Root已actualview14；CIScout已更正全部旧私有报告。Profile由preDOM竖到PNG横亦证明采样跨响应式阶段。源本窗22console502+22chunkERR_ABORTED无URL时间映射，phoneCalendar空白仍unknown，不定因。新证据`/tmp/strata-settings-actions-reference-20261112/`。
- EXPORT01新5390是精确d2d、零runtime覆盖、不含Strata/私有worker；dualVite过，preview5390 session96528。真实Pulse下载1/1 9s、258成员CRC/SHA/8许可/inlinefavicon严格333bytes含LF全部过；不可变原ZIP与解压包在`/tmp/pulse-export01-fresh-5390-20261112-nuaofhyh/`。Manifest获normal install+原strictbuild CPU窗，smoke浏览器仍等GO，不能repair解压源码。已知Drive原创SVG319vs磁盘333为Vite内联序列化，parsedXML相等但raw不同，另作EXPORT02静态定位，不用favicon例外掩盖。
- Atlas只在私有目录准备Overview cron/paused age补丁，不写共享；其他owner当前全部runtime冻结。Root唯一Git writer/生产构建调度者。继续取证→开发→验收→推送→新SHA Actions，不在当前全绿部署或任何检查点结束整体工作。

## 最新接续点（约16:20 UTC，优先于下面历史检查点）

- 已推送当前HEAD/main `d2d1e97a53ca7e39b5a5c6658117e4c3bad06535`，包含营销真实ToggleGroup/Tabs、Trial opener回焦、favicon333bytes末LF。run43252176828最新build成功、browser1–4运行中，须读共享watcher最新时间；不把push或build成功称部署已更新。c636的browser4真实失败名仍待用户日志，异步问题保留，其他开发持续。
- Root只读CI watcher当前session6896；旧59394已结束。CI owner仍metadata-only监视，不以10min检查点结束整体协调。
- Strata5321原14例：12默认通过；13删除pin后tree数据读取undefined导致页面真正崩溃，1未跑。trace有实际pageError，不是单纯focus oracle；Root新shell用稳定全catalog取数据、同步只render可见项，未弱化旧断言。5322私有snapshot已准备，只覆盖shell03dcc2b5…与LogsCSS38b509c4…，尚未构建/验收。
- 新独立双库390原5321 bbox：main390但scrollWidth1180，Logs宽366而grid track1168，summary与两Frame1168，chart1134。修正只给Logs根grid加minmax(0,1fr)，不裁切隐藏控件；12旧docwidth通过不等于内部无溢出。测量在`/tmp/strata-core-5321-geometry-20261112/measurements.json`，浏览器已关。
- Source5350单次instrumented仍原5s首次click失败；真实2177ms长任务主要codeToHast/tokenizeLine2/findNextMatchSync，grammar约2081ms，其他约idle/program未解析，不许诺worker足够。新5360仅在5350之上改SourceDialog/new module worker/Vite ES worker3项（c3ada6a8/f4be95f3/c11442fa），完整ready一次提交、实际free高亮，不恢复旧progressive/CSS/popper实验。私有snapshot和manifest已准备，Root fullTS+dualbuild session48800进行；未跑browser，P2未闭合。
- 新remote19图逐张实际view，15成功状态：Neon Configure、四pin实际GET、5General与2Profile真实options；07/08/09目标未进入和19Scopes未激活保留作探针边界，不能称产品bug或schema。证据`/tmp/strata-source-pins-reference-20261112/`；browser16:15已交回。SettingsAPI Edit/Scopes、BillingYearly/portal、手机pin/深表单仍open。
- Calendar已补实际NewEvent/6Ownership及normal/pin独立缓存：22域测/限定语义Types通过，新freeze在`/tmp/strata-calendar-observed-schema-freeze.sha256`。Sources已补11provider首步+Neon实际Configure，13域测过，真实外部连接/Datasets未实现且不造成功。Releases/Board Merges已真实TabsContent+7record/5merged1merging1blocked，14域测过；源PNG7与稍晚ARIA8为时态差，已记清。
- Root正在Settings壳/General/Profile/纯query-routing，Atlas并行API/Security/Billing；Foundation准备九页私有harness36默认+2Merges，不注册空模板。Settings路由与identity6域测过；所有新UI尚未整合构建/浏览器验收。Chart接Logs pin，Manifest接Services pin；Monitors pin自动Sheet仍需接续。全Strata runtime仍untrackedWIP，不能git add .。

## 最新接续点（约15:45 UTC，优先于下面历史检查点）

- Main已推送到c6363f0；run43235459944最终build和browser1/2/3成功、browser4 job131248280752失败、deploy skipped。API仅exit1，真实失败名仍缺；已异步请用户提供该新job片段，不能猜旧Roster/Lucent原因。最近成功Pages仍7579c5f / deployment7739954144。
- Root新增只读CI后台快照：`/tmp/reui-continuous-ci-watch/{watch.py,latest.json,changes.jsonl}`，当前两小时有界进程session6896（修正终态缓存后重启），每45s读取metadata，不cancel/write/publish；模型仍须读变更并协调。它不意味着聊天关闭后模型继续开发。
- 营销5300六文件完成Root审阅：全TS/双构建/202tooling；正式新增用例分批21/22通过，Sera原30s超时保留。随后直接import原case的单次instrumented诊断完整通过含Trial回焦，3新图实际view；不宣称同一轮全绿。旧Radix4与修正Base原生accordion状态后的Base1通过。候选/文档精确范围见营销QA报告。
- Strata原六个未访主页面已取得两宽12稳定默认图并逐张view，另一个Calendar过渡图排除。新窄schema含NewMonitor、Merges、CalendarNewEvent/Ownership、NewSource第一步和Settings五tab。私有目录分别为`/tmp/strata-six-main-defaults-20261112/`和`/tmp/strata-narrow-schemas-20261112/`。部分源旗帜图GET被代理拒绝，不声称零console错误。
- 初三页私有harness5320：全TS/双构建/41领域测试过；原native首批3 desktop通过、phoneOverview侧栏292.5px而非240px失败、10未跑。交叉视觉另证Logs三header堆叠令表下移约90px。新5321只改Root侧栏width优先级和Logs header CSS，双构建过，待重跑原14并actual view。它不是catalog注册或公开19th template。
- Source5350新document-ready候选只改私有SourceDialog，SHA3d69bb14…；全TS/双构建通过，原Filebox首5s click仍fail，原CodeBlock3/3过。前5310关闭syntax、5330只popper亦未过首gate，均不推广。Shared tracked SourceDialog仍已提交A ad72；P2开放。
- Strata默认叶静态已分派并交付：Overview8域测、Services11、Logs19（schema2+headerCSS）、Monitors9（已加真实NewMonitor）、Calendar15、Sources10、Releases/Board10。Root尚未公开注册，新增leaf大多未render验证，remaining动作/pinned详情/Settings与auth仍需接续。Owner哈希和限制在各`/tmp`handoff；不能暂存未验收WIP或称完整模板。

## 完成标准

1. 先核对官方目录和真实页面身份，再完成相应本地页面及可见交互。2026-11-23 核对了官方 21 个模板入口和 687 个 Blocks。本地已有 21 个模板入口，新增 Advanced Data Grid 的推进记录见本日进展。
2. 实际优先复用 ReUI 官方免费实现，保留 Bricklane 原创品牌、许可和明确的本地模拟数据边界。不得把付费源码、原站 logo、头像、截图和提取的 SVG 分发到产品或 ZIP。
3. 逐项完成已确认的视觉和功能问题，对已宣称完成的 blocks/templates 继续有范围的审阅。目录入口存在或一张截图相似不等于所有页面完成。
4. Base UI / Radix UI 必须是真实组件实现；八种 style 在适用的桌面、手机、弹层和键盘行为中验证。代表性通过不得扩大为全部目录通过。
5. 源码预览、真实复制、单文件下载、完整原始 ZIP、依赖闭包、许可证及下载后构建须分别验证。Source worker、缓存、源码选择焦点的已验范围见 11 月 12 日专项报告。
6. 每个可评审里程碑经必要检查立即提交推送；按精确 SHA 核对完整 Actions 和 Pages 部署。push、本地测试、CI 通过和部署成功是不同状态。

## 已有基线

- Job密度/工具栏里程碑已提交推送：`9ae5e9243aef3260be960220b6b69d7479053e95`，run43233734705待执行。此前 `7579c5f` 包括Job直接筛选、六种可创建类型和手机表单；`ba2958a` 修复Base禁用选项Escape被兼容层误取消；`d127fb1` 修复CI图表边界及Lucent菜单就绪检查。
- 5270 本地产物完成全量 TypeScript、两库生产构建、格式/lint、202项 tooling。Job 原55例首轮52通过、3失败，失败保留；共享修复后三个原定点通过、七项 Base 共享回归通过。最终表单18/18及22张新截图完成，另两库动态日期说明已观察。
- 这些是有范围的结果，不是新候选单轮55/55，也不表示所有679个 block 和18个模板都已全面复验。
- Actions 当前需重新读取 API：`d127fb1` run `43218584940`，`7579c5f` run `43224303995`。不能沿用旧状态；完整日志重定向域在当前运行策略中仍受限。

## 11 月 12 日历史分工

| 任务                 | 所有者                   | 当前事实                                                                                                  | 下一步                                                                                                  |
| -------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| CI 与部署            | `ci_review`              | 逐精确 SHA 读取状态，健康运行保留                                                                         | 检查上述两run；真实失败先提取证据再分派修复                                                             |
| Job V03 密度         | `chart55_mobile_fix`     | 5280修正oracle版18/18、原22/22、风险3/3通过；28新图实看，首失败保留                                       | Root提交推送四文件，继续exact-SHA CI；该owner接续Strata Logs                                            |
| Source 性能          | `lucent_current`         | 5280原Filebox首5秒动作仍失败；原CodeBlock3/3通过真实高亮/全文/Wrap/PageDown/焦点/复制与selected ZIP bytes | A仅稳定CodeBlock身份、Copy按文件重置，可独立提交；P2首挂载与完整Filebox闭包继续开放，准备独立非发布探针 |
| Strata               | Root / 三个独立叶owner   | 13个href、三个实际页面两宽/24图；Root共享clock/身份/路由类型与header portal合同已落盘                     | Atlas做Jobs；Manifest做Services/SLO；Chart做Logs；Root做shell并排队其余真实参考，不注册空模板           |
| Signal               | `manifest_axis_qa`       | detail200；预览Vercel域和公开图Supabase域均CONNECT403                                                     | 先完成公开功能说明/免费组件映射；网络真正生效后再取UI与路由，不把营销说明当实测                         |
| Limelight / Overture | `foundation_style_audit` | 两ID真实独立；期间/计费组和四段tour存在已证实免费组件复用缺口                                             | 迁移真实ToggleGroup/Tabs，补导航状态语义，保留原视觉/业务/原创素材，冻结后双库浏览器验收                |

## 恢复与整合规则

- 读 AGENTS、本文、视觉待办、实际 `git status` / HEAD，先确认每个 WIP 的 owner。不能 `git add .` 或覆盖他人快照。
- Root 独占 Git 写操作及生产候选构建；agent 不擅自重编译或启动第二个正在计时的浏览器。独立静态工作持续并行。
- 不把当前工作树冒称与旧产物一致；候选要记录源码/配置 hash。必要时以非 Git 临时源码快照隔离已冻结变更和其他 WIP，保留真实源及所有资产。
- 原失败结果、trace、实际查看的图片和未完成范围保留。一次定点通过不抹去首轮失败，不宣称未实际执行的完整矩阵。
- 每完成一项立即更新本记录和视觉待办，分派下一项；只有完成标准达成、用户叫停或所有可做路径均被外部阻塞时，才结束整轮。

## 网络与私有证据

最近恢复点（约14:50 UTC）：

- 已推送HEAD `c6363f0ba91669d63382af86d1b951b2b3da9d2c`，包含V03、Source身份与首版favicon生成修复。Root尚未提交的图标末LF修正用完整字符串检查通过333bytes；5300旧332bytes保持原样。
- `7579c5f` 的run43224303995全部成功，Pages deployment7739954144成功；c636 run43235459944 build成功、四browser执行中。旧pending9ae/ed自动被新push替换，未手动取消健康run。
- 营销5300基于c636加六项冻结覆盖，排除全部StrataWIP；全TS/双构建/格式/lint/202tooling通过。Nova8/8、非Nova首12pass/1Sera整case超时/1未跑，正在原Radix4+Base1及未跑Rhea，勿把后续分段证据冒称首轮全绿。FSA-08真实Trial回焦修复已在该候选，待Root最终整合提交。
- Source私有CSS-only原例失败且实际丢行号，无CSS几何control通过；CSS几何例未到宽度/Wrap验证就超时。不应用该CSS。5310只关闭整个syntaxpipeline做诊断，原Filebox首click5s仍失败，不能发布或关闭P2；正式代码保留真实高亮。
- Strata三叶静态交付，Root私有三页集成harness仅有语法检查，未build/browser/目录注册。Logs按真实新建表单Schema继续调整；Overview枚举已按真HeaderEnv改Sandbox；Services空history保留null和真实TabsContent。其余六主页面仍未访，CI owner已备仅GET六页优先runner。
- Foundation目前独占本地原生browser，其他仅静态；Source5310浏览器已退出。Root独占Git writer，勿暂存Strata未验收文件。

14:00 UTC新核对：D `d127fb1` 的run43218584940全绿，Pages deployment7738573232成功；
7579 run43224303995的build/browser1成功，余三分片仍运行；72f69a3 run43229592153待执行。
后续milestone必须重查实际状态，不能从该记录推断新commit已部署。

当前运行环境仍为 network revision1；新草稿已保存精确 Signal 预览域和公共图域，并保留原规则与既有日志域。工具返回 `requires_publish: true`，保存草稿不等于应用。用户禁止 agent 发布环境，因此不自动发布，也不绕过代理/TLS；独立开发继续。

关键证据位置：

- `/tmp/strata-reference-scout-2026-11-12/`：Strata实际路由、24图清单及免费组件映射。
- `/tmp/signal-template-reference-2026-11-12/`：公开说明、403证据与实现映射，尚无真实preview截图。
- `/tmp/reui-source-performance-p2-20261112/`：当前Source基线与CPU/native事件；旧worker实验留在独立归档，不恢复为正式代码。
- `/tmp/marketing-template-static-audit-2026-11-12/`：真实ID分支、复用缺口和测试路由边界。
- `docs/plans/2026-11-12-visual-replication-backlog.md`：已确认问题、验收与后续清单。
