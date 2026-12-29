# Staffy 管理系统前端

这些文件由 Spring Boot 从 `src/main/resources/static` 静态托管。应用启动后，在浏览器打开 `http://localhost:8080/`；前端请求使用同源路径，不需要单独安装 Node.js、配置代理或添加前端依赖。

## 前后端连接

- `api.js`：集中管理请求方法、表单参数、JSON 请求体和后端 `Result` 响应校验。
- `app.js`：页面渲染、筛选、分页和表单交互。
- `styles.css`：粉色系响应式界面样式。
- `index.html`：页面入口。

当前页面调用的后端接口：

| 功能 | 接口 |
| --- | --- |
| 登录 | `POST /login`，JSON `{ "username": "...", "password": "..." }`，成功数据为 `{ "id", "username", "name", "token" }` |
| 员工分页、详情、新增、修改、删除、部门统计 | `/staffs/page`、`/staffs/getInfo`、`/staffs/insert`、`/staffs/update`、`/staffs/delete`、`/staffs/count` |
| 学员分页、详情、新增、修改、删除 | `/stus/page`、`/stus/select`、`/stus/insert`、`/stus/update`、`/stus/delete` |
| 班级分页、下拉选项、新增、删除 | `/clazzs/list`、`/clazzs/listById`、`/clazzs/insert`、`/clazzs/delete` |
| 部门列表 | `/depts/lists` |

分页查询使用 `application/x-www-form-urlencoded`，写入使用 JSON；每个成功响应应包含 `code: 1`，分页响应的 `data` 应包含 `total` 和 `rows`。
登录成功后令牌保存在浏览器本地存储；受保护请求按后端约定通过 `token` 请求头发送。登录页及其静态文件不需要令牌。退出登录会清除本地令牌。
登录背景图使用用户提供的图片 `images/taffy-background.jpg`，网站图标使用用户提供的图片裁切优化版 `images/favicon.png`。两者不依赖外部图片服务；背景以完整图片比例显示，右侧登录卡片使用半透明玻璃效果。

## 后端接口待校准

- 班级新增使用 `master_id` 列并绑定 `Clazz.masterId` 属性；班级删除按传入班级 ID 删除，`IN` 列表语法有效。删除班级时服务会先删除该班级下的学员，前端确认框会明确提醒这一点。
- 登录 DTO 和前端请求格式匹配：`LoginRequest` 的 `username/password` 与 JSON 字段一致，成功响应的 `LoginInfo.token` 也已接入。`TokenFilter` 与 `TokenInterceptor` 原先同时拦截静态文件，未登录时登录页面无法加载；现在仅放行登录页及其明确的静态文件，业务 API 仍需要令牌。
- 登录 SQL 读取 `staff.username` 与 `staff_pswd.password`，前端字段契约匹配；密码存储/校验策略由后端负责，建议不要在浏览器或日志中记录密码。
- 学员删除已连接到 `DELETE /stus/delete?ids=1&ids=2`。前端支持单条和本页批量删除；后端学生删除按学员 `id` 执行，班级删除其关联学员则按 `class_id` 执行。
- 部门删除 Controller 使用简单参数 `id` 但没有声明 `@RequestParam`；若参数名未保留，可能无法绑定，建议明确写成 `@RequestParam Integer id`。
- `TokenFilter` 与 `TokenInterceptor` 都执行令牌校验，属于重复认证层；当前两者使用相同的 `token` 请求头，运行行为一致但会重复校验。
- 性别只按整数值展示/提交，没有在前端假设 `1`、`2` 的含义；请按实际数据库约定输入。
- 修改密码功能仍未实现。

遇到后端连接或业务错误时，页面会显示后端返回的信息；请同时查看 Spring Boot 控制台日志，以便练习从前端请求定位到后端接口。
