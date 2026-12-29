import { api, clearSession, getSession, saveSession } from "/api.js";

const content = document.querySelector("#app-content");
const modalRoot = document.querySelector("#modal-root");
const loginScreen = document.querySelector("#login-screen");
const appShell = document.querySelector("#app-shell");
const breadcrumb = document.querySelector("#breadcrumb-current");
const todayLabel = document.querySelector("#today-label");
const viewTitles = {
  dashboard: "工作概览",
  staff: "员工管理",
  students: "学员管理",
  classes: "班级管理",
  departments: "部门管理",
};

const state = {
  view: "dashboard",
  staff: { page: 1, pageSize: 20, filters: {}, rows: [], total: 0, selected: new Set() },
  students: { page: 1, pageSize: 10, filters: {}, rows: [], total: 0, selected: new Set() },
  classes: { page: 1, pageSize: 10, filters: {}, rows: [], total: 0, selected: new Set() },
  departments: [],
  classOptions: [],
};

todayLabel.textContent = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric", month: "long", day: "numeric", weekday: "short",
}).format(new Date());

function showLogin(message = "") {
  appShell.hidden = true;
  loginScreen.hidden = false;
  const notice = document.querySelector("#login-message");
  notice.textContent = message;
  notice.hidden = !message;
  document.querySelector("#login-password").value = "";
  const rememberedName = localStorage.getItem("staffy.username") || "";
  const username = document.querySelector("#login-username");
  username.value = rememberedName;
  document.querySelector("#remember-username").checked = Boolean(rememberedName);
}

function showApp(session) {
  loginScreen.hidden = true;
  appShell.hidden = false;
  const displayName = session.name || session.username || "Staffy 用户";
  document.querySelector("#active-user-name").textContent = displayName;
  document.querySelector(".sidebar-user strong").textContent = displayName;
  document.querySelector(".sidebar-user small").textContent = session.username || "已登录";
  document.querySelector(".sidebar-user .avatar").textContent = String(displayName).slice(0, 1);
}

async function submitLogin(form) {
  const username = form.elements.username.value.trim();
  const password = form.elements.password.value;
  const message = document.querySelector("#login-message");
  const submit = document.querySelector("#login-submit");
  if (!username || !password) {
    message.textContent = "请输入用户名和密码。";
    message.hidden = false;
    return;
  }

  submit.disabled = true;
  submit.classList.add("is-loading");
  message.hidden = true;
  try {
    const result = await api.login(username, password);
    if (!result || typeof result !== "object" || !result.token) {
      throw new Error("登录响应格式不匹配：期望 data 中包含 token。");
    }
    saveSession(result);
    if (document.querySelector("#remember-username").checked) {
      localStorage.setItem("staffy.username", username);
    } else {
      localStorage.removeItem("staffy.username");
    }
    form.elements.password.value = "";
    showApp(result);
    await navigate("dashboard");
  } catch (error) {
    message.textContent = error.message || "登录失败，请稍后重试。";
    message.hidden = false;
    form.elements.password.value = "";
    form.elements.password.focus();
  } finally {
    submit.disabled = false;
    submit.classList.remove("is-loading");
  }
}

window.addEventListener("staffy:unauthorized", () => {
  clearSession();
  showLogin("登录状态已过期，请重新登录。");
});

function escapeHTML(value) {
  // API 数据会显示在 HTML 中；先转义，避免把数据库内容当成 HTML 执行。
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function toast(message, type = "success") {
  const element = document.createElement("div");
  element.className = `toast ${type}`;
  element.textContent = message;
  document.querySelector("#toast-region").append(element);
  window.setTimeout(() => element.remove(), 4200);
}

function showError(error) {
  if (error?.message === "登录状态已失效，请重新登录。") return;
  toast(error?.message || "发生未知错误", "error");
}

function emptyValue(value) {
  return value === null || value === undefined || value === "" ? "—" : escapeHTML(value);
}

function dateOnly(value) {
  return value ? escapeHTML(String(value).slice(0, 10)) : "—";
}

function setLoading() {
  content.innerHTML = '<div class="loading">正在读取后端数据…</div>';
}

function heading(kicker, title, description, action = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${escapeHTML(kicker)}</div><h1>${escapeHTML(title)}</h1><p class="page-subtitle">${escapeHTML(description)}</p></div>${action}</div>`;
}

function pageQuery(section) {
  return {
    ...section.filters,
    page: section.page,
    pageSize: section.pageSize,
  };
}

function requirePageData(data, label) {
  if (!data || !Array.isArray(data.rows) || !Number.isFinite(Number(data.total))) {
    throw new Error(`${label}接口响应格式不符合预期，应包含 total 和 rows。`);
  }
  return { rows: data.rows, total: Number(data.total) };
}

async function loadLookups() {
  const results = await Promise.allSettled([api.departmentList(), api.classOptions()]);
  if (results[0].status === "fulfilled" && Array.isArray(results[0].value)) {
    state.departments = results[0].value;
  }
  if (results[1].status === "fulfilled" && Array.isArray(results[1].value)) {
    state.classOptions = results[1].value;
  }
  if (results[0].status === "rejected") showError(results[0].reason);
  if (results[1].status === "rejected") showError(results[1].reason);
}

async function navigate(view) {
  if (!viewTitles[view]) return;
  state.view = view;
  breadcrumb.textContent = viewTitles[view];
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.view === view);
  });
  setLoading();
  try {
    if (view === "dashboard") await renderDashboard();
    if (view === "staff") await renderStaff();
    if (view === "students") {
      await loadLookups();
      await renderStudents();
    }
    if (view === "classes") await renderClasses();
    if (view === "departments") await renderDepartments();
  } catch (error) {
    content.innerHTML = `<div class="notice"><span>!</span><span><strong>读取失败</strong><br>${escapeHTML(error.message)}</span></div>`;
    showError(error);
  }
}

async function renderDashboard() {
  // 概览数字只从后端分页总数、部门列表和已有统计接口读取。
  const results = await Promise.allSettled([
    api.staffPage({ page: 1, pageSize: 1 }),
    api.studentPage({ page: 1, pageSize: 1 }),
    api.classPage({ page: 1, pageSize: 1 }),
    api.departmentList(),
    api.staffCounts(),
  ]);
  const totalFromPage = (result, label) => {
    if (result.status !== "fulfilled") return "—";
    return escapeHTML(requirePageData(result.value, label).total);
  };
  const departments = results[3].status === "fulfilled" && Array.isArray(results[3].value)
    ? results[3].value : [];
  const departmentCount = results[3].status === "fulfilled" ? departments.length : "—";
  const counts = results[4].status === "fulfilled" && Array.isArray(results[4].value)
    ? results[4].value : [];
  const failures = results.filter((result) => result.status === "rejected");
  failures.forEach((result) => showError(result.reason));
  const maxCount = Math.max(1, ...counts.map((item) => Number(item.num) || 0));
  const chart = counts.length
    ? `<div class="bar-list">${counts.slice(0, 6).map((item) => {
      const count = Number(item.num) || 0;
      return `<div class="bar-row"><span class="bar-name" title="${escapeHTML(item.deptName)}">${emptyValue(item.deptName)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3, count / maxCount * 100)}%"></div></div><span class="bar-value">${escapeHTML(count)}</span></div>`;
    }).join("")}</div>`
    : `<div class="empty-chart">${results[4].status === "rejected" ? "统计接口暂时不可用，请检查后端连接。" : "目前没有可展示的部门统计数据。"}</div>`;

  content.innerHTML = `
    <section class="welcome-card">
      <div class="welcome-copy"><div class="eyebrow">STAFFY · MANAGEMENT</div><h1>把团队管理，变得轻松一点。</h1><p>欢迎回来。这里展示的数据均从你的后端接口实时读取。</p></div>
      <div class="welcome-art" aria-hidden="true">✿</div>
    </section>
    <section class="stats-grid">
      ${statCard("员工总数", totalFromPage(results[0], "员工分页"), "来自 /staffs/page", "♙")}
      ${statCard("学员总数", totalFromPage(results[1], "学员分页"), "来自 /stus/page", "♧")}
      ${statCard("班级总数", totalFromPage(results[2], "班级分页"), "来自 /clazzs/list", "▦")}
      ${statCard("部门数量", departmentCount, "来自 /depts/lists", "⌘")}
    </section>
    <section class="overview-grid">
      <div class="panel">
        <div class="panel-header"><div><div class="panel-title">常用管理入口</div><div class="panel-subtitle">快速前往业务列表</div></div></div>
        <div class="quick-links">
          ${quickLink("staff", "员工管理", "查询、筛选与维护员工", "♙")}
          ${quickLink("students", "学员管理", "查看班级学员信息", "♧")}
          ${quickLink("classes", "班级管理", "浏览班级与开班日期", "▦")}
          ${quickLink("departments", "部门管理", "查看当前部门数据", "⌘")}
        </div>
        <div class="api-note"><span class="api-note-icon">✦</span><span>前端直接请求同源 Spring Boot API。若服务不可用，页面会显示后端错误，不会用静态样例掩盖问题。</span></div>
      </div>
      <div class="panel">
        <div class="panel-header"><div><div class="panel-title">部门员工分布</div><div class="panel-subtitle">来源于后端 /staffs/count</div></div></div>
        ${chart}
      </div>
    </section>`;
}

function statCard(label, value, note, icon) {
  return `<article class="stat-card"><div><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div><span class="stat-icon">${icon}</span></article>`;
}

function quickLink(view, label, description, icon) {
  return `<button class="quick-link" data-view="${view}"><span class="quick-link-icon">${icon}</span><span><strong>${label}</strong><small>${description}</small></span></button>`;
}

async function renderStaff() {
  const section = state.staff;
  const data = requirePageData(await api.staffPage(pageQuery(section)), "员工分页");
  section.rows = data.rows;
  section.total = data.total;
  section.selected = new Set([...section.selected].filter((id) => section.rows.some((row) => String(row.id) === id)));
  content.innerHTML = `${heading("PEOPLE · STAFF", "员工管理", "查看并维护员工档案，筛选条件与后端查询 DTO 一一对应。", '<button class="button button-primary" data-action="create-staff"><span>＋</span> 新增员工</button>')}
    <form class="toolbar" id="staff-filter">
      <div class="field"><label for="filter-name">员工姓名</label><input class="input" id="filter-name" name="name" placeholder="输入姓名关键词" value="${escapeHTML(section.filters.name || "")}"></div>
      <div class="field"><label for="filter-gender">性别值</label><input class="input" id="filter-gender" name="gender" type="number" placeholder="按后端约定填写" value="${escapeHTML(section.filters.gender ?? "")}"></div>
      <div class="field"><label for="filter-begin">入职日期起</label><input class="input" id="filter-begin" name="begin" type="date" value="${escapeHTML(section.filters.begin || "")}"></div>
      <div class="field"><label for="filter-end">入职日期止</label><input class="input" id="filter-end" name="end" type="date" value="${escapeHTML(section.filters.end || "")}"></div>
      <div class="filter-actions"><button class="button button-primary" type="submit">⌕ 查询</button><button class="button button-secondary" type="reset" data-action="reset-staff">重置</button></div>
    </form>
    <div class="table-panel">
      <div class="table-topline"><span class="result-count">共 <strong>${section.total}</strong> 位员工</span><div class="selection-actions">${section.selected.size ? `<span>已选 ${section.selected.size} 项</span><button class="button button-danger button-small" data-action="delete-staff-selected">删除所选</button>` : ""}</div></div>
      ${staffTable(section)}
      ${pager("staff", section)}
    </div>`;
}

function staffTable(section) {
  if (!section.rows.length) return `<div class="empty-state"><strong>还没有匹配的员工</strong>请调整筛选条件，或新增一位员工。</div>`;
  const allSelected = section.rows.length > 0 && section.rows.every((row) => section.selected.has(String(row.id)));
  return `<div class="table-wrap"><table><thead><tr>
    <th><input type="checkbox" data-action="toggle-all-staff" ${allSelected ? "checked" : ""} aria-label="选择本页员工"></th>
    <th>员工</th><th>账号</th><th>部门</th><th>性别值</th><th>薪资</th><th>籍贯</th><th>入职日期</th><th>操作</th>
    </tr></thead><tbody>${section.rows.map((row) => `<tr>
      <td><input type="checkbox" data-action="toggle-staff" data-id="${escapeHTML(row.id)}" ${section.selected.has(String(row.id)) ? "checked" : ""} aria-label="选择${escapeHTML(row.name)}"></td>
      <td><div class="person-cell"><span class="person-initial">${escapeHTML(String(row.name || "?").slice(0, 1))}</span><span><strong>${emptyValue(row.name)}</strong><small>ID ${emptyValue(row.id)}</small></span></div></td>
      <td>${emptyValue(row.account || row.username)}</td><td><span class="badge">${emptyValue(row.deptName || row.department)}</span></td>
      <td>${emptyValue(row.gender)}</td><td>${row.salary == null ? "—" : `${escapeHTML(row.salary)} 元`}</td><td>${emptyValue(row.nativePlace)}</td><td>${dateOnly(row.entryDate)}</td>
      <td><button class="table-action" data-action="edit-staff" data-id="${escapeHTML(row.id)}">编辑</button><button class="table-action danger" data-action="delete-staff" data-id="${escapeHTML(row.id)}">删除</button></td>
    </tr>`).join("")}</tbody></table></div>`;
}

async function renderStudents() {
  const section = state.students;
  const data = requirePageData(await api.studentPage(pageQuery(section)), "学员分页");
  section.rows = data.rows;
  section.total = data.total;
  section.selected = new Set([...section.selected].filter((id) => section.rows.some((row) => String(row.id) === id)));
  content.innerHTML = `${heading("LEARNING · STUDENTS", "学员管理", "按姓名、班级、性别值和毕业日期筛选学员档案。", '<button class="button button-primary" data-action="create-student"><span>＋</span> 新增学员</button>')}
    <form class="toolbar" id="student-filter">
      <div class="field"><label for="student-name">学员姓名</label><input class="input" id="student-name" name="name" placeholder="输入姓名关键词" value="${escapeHTML(section.filters.name || "")}"></div>
      <div class="field"><label for="student-class">所属班级</label>${classSelect("classId", section.filters.classId, "student-class", true)}</div>
      <div class="field"><label for="student-gender">性别值</label><input class="input" id="student-gender" name="gender" type="number" placeholder="按后端约定填写" value="${escapeHTML(section.filters.gender ?? "")}"></div>
      <div class="field"><label for="student-begin">毕业日期起</label><input class="input" id="student-begin" name="begin" type="date" value="${escapeHTML(section.filters.begin || "")}"></div>
      <div class="field"><label for="student-end">毕业日期止</label><input class="input" id="student-end" name="end" type="date" value="${escapeHTML(section.filters.end || "")}"></div>
      <div class="filter-actions"><button class="button button-primary" type="submit">⌕ 查询</button><button class="button button-secondary" type="reset" data-action="reset-students">重置</button></div>
    </form>
    <div class="table-panel">
      <div class="table-topline"><span class="result-count">共 <strong>${section.total}</strong> 位学员</span><div class="selection-actions">${section.selected.size ? `<span>已选 ${section.selected.size} 项</span><button class="button button-danger button-small" data-action="delete-students-selected">删除所选</button>` : '<span class="readonly-tag">新增 · 编辑 · 删除</span>'}</div></div>
      ${studentTable(section)}
      ${pager("students", section)}
    </div>`;
}

function studentTable(section) {
  if (!section.rows.length) return `<div class="empty-state"><strong>还没有匹配的学员</strong>请调整筛选条件，或新增一位学员。</div>`;
  const allSelected = section.rows.length > 0 && section.rows.every((row) => section.selected.has(String(row.id)));
  return `<div class="table-wrap"><table><thead><tr><th><input type="checkbox" data-action="toggle-all-students" ${allSelected ? "checked" : ""} aria-label="选择本页学员"></th><th>学员</th><th>学号</th><th>班级</th><th>性别值</th><th>联系电话</th><th>学历</th><th>毕业日期</th><th>操作</th></tr></thead><tbody>
    ${section.rows.map((row) => `<tr>
      <td><input type="checkbox" data-action="toggle-student" data-id="${escapeHTML(row.id)}" ${section.selected.has(String(row.id)) ? "checked" : ""} aria-label="选择${escapeHTML(row.name)}"></td>
      <td><div class="person-cell"><span class="person-initial">${escapeHTML(String(row.name || "?").slice(0, 1))}</span><span><strong>${emptyValue(row.name)}</strong><small>ID ${emptyValue(row.id)}</small></span></div></td>
      <td>${emptyValue(row.no)}</td><td><span class="badge">${emptyValue(row.clazzName)}</span></td><td>${emptyValue(row.gender)}</td><td>${emptyValue(row.phone)}</td><td>${emptyValue(row.degree)}</td><td>${dateOnly(row.graduationDate)}</td>
      <td><button class="table-action" data-action="edit-student" data-id="${escapeHTML(row.id)}">编辑</button><button class="table-action danger" data-action="delete-student" data-id="${escapeHTML(row.id)}">删除</button></td>
    </tr>`).join("")}</tbody></table></div>`;
}

async function renderClasses() {
  const section = state.classes;
  const data = requirePageData(await api.classPage(pageQuery(section)), "班级分页");
  section.rows = data.rows;
  section.total = data.total;
  section.selected = new Set([...section.selected].filter((id) => section.rows.some((row) => String(row.id) === id)));
  content.innerHTML = `${heading("LEARNING · CLASSES", "班级管理", "浏览班级信息；班级日期筛选与后端查询条件一致。", '<button class="button button-primary" data-action="create-class"><span>＋</span> 新增班级</button>')}
    <div class="notice"><span>i</span><span><strong>删除班级会连带删除班级内的全部学员。</strong>这是当前后端服务的处理方式；删除前会再次确认，请先核对所选班级。</span></div>
    <form class="toolbar" id="class-filter">
      <div class="field"><label for="class-name">班级名称</label><input class="input" id="class-name" name="name" placeholder="输入班级名称" value="${escapeHTML(section.filters.name || "")}"></div>
      <div class="field"><label for="class-begin">结业日期起</label><input class="input" id="class-begin" name="begin" type="date" value="${escapeHTML(section.filters.begin || "")}"></div>
      <div class="field"><label for="class-end">结业日期止</label><input class="input" id="class-end" name="end" type="date" value="${escapeHTML(section.filters.end || "")}"></div>
      <div class="filter-actions"><button class="button button-primary" type="submit">⌕ 查询</button><button class="button button-secondary" type="reset" data-action="reset-classes">重置</button></div>
    </form>
    <div class="table-panel"><div class="table-topline"><span class="result-count">共 <strong>${section.total}</strong> 个班级</span><div class="selection-actions">${section.selected.size ? `<span>已选 ${section.selected.size} 项</span><button class="button button-danger button-small" data-action="delete-classes-selected">删除所选</button>` : ""}</div></div>
      ${classTable(section)}${pager("classes", section)}
    </div>`;
}

function classTable(section) {
  if (!section.rows.length) return `<div class="empty-state"><strong>没有匹配的班级</strong>调整筛选条件后再试试。</div>`;
  const allSelected = section.rows.length > 0 && section.rows.every((row) => section.selected.has(String(row.id)));
  return `<div class="table-wrap"><table><thead><tr><th><input type="checkbox" data-action="toggle-all-classes" ${allSelected ? "checked" : ""} aria-label="选择本页班级"></th><th>班级</th><th>教室</th><th>课程值</th><th>班主任 ID</th><th>开班日期</th><th>结业日期</th><th>班级 ID</th><th>操作</th></tr></thead><tbody>
    ${section.rows.map((row) => `<tr><td><input type="checkbox" data-action="toggle-class" data-id="${escapeHTML(row.id)}" ${section.selected.has(String(row.id)) ? "checked" : ""} aria-label="选择${escapeHTML(row.name)}"></td><td><div class="person-cell"><span class="person-initial">班</span><strong>${emptyValue(row.name)}</strong></div></td><td>${emptyValue(row.room)}</td><td>${emptyValue(row.subject)}</td><td>${emptyValue(row.masterId)}</td><td>${dateOnly(row.beginDate)}</td><td>${dateOnly(row.endDate)}</td><td>${emptyValue(row.id)}</td><td><button class="table-action danger" data-action="delete-class" data-id="${escapeHTML(row.id)}">删除</button></td></tr>`).join("")}
    </tbody></table></div>`;
}

async function renderDepartments() {
  const departments = await api.departmentList();
  if (!Array.isArray(departments)) throw new Error("部门列表接口响应格式不符合预期，应为数组。");
  state.departments = departments;
  content.innerHTML = `${heading("ORGANIZATION · DEPARTMENTS", "部门管理", "部门列表来自现有 /depts/lists 接口。", '<span class="readonly-tag">只读 · 可扩展</span>')}
    <div class="notice info"><span>i</span><span>当前后端只提供部门列表与写入接口，没有部门分页或筛选能力；此处展示实际返回的部门数据。</span></div>
    ${departments.length ? `<div class="department-grid">${departments.map((dept) => `<article class="department-card"><div class="department-id">DEPARTMENT · ${emptyValue(dept.id)}</div><div class="department-name">${emptyValue(dept.name)}</div><div class="department-date">创建于 ${dateOnly(dept.createDate)}</div></article>`).join("")}</div>` : `<div class="panel empty-state"><strong>部门列表为空</strong>接口已连接，但目前没有返回部门数据。</div>`}`;
}

function classSelect(name, selected, id, includeAll = false) {
  const options = state.classOptions.map((item) => `<option value="${escapeHTML(item.id)}" ${String(item.id) === String(selected ?? "") ? "selected" : ""}>${escapeHTML(item.name)}（${escapeHTML(item.id)}）</option>`).join("");
  return `<select class="select" id="${escapeHTML(id)}" name="${escapeHTML(name)}">${includeAll ? '<option value="">全部班级</option>' : '<option value="">请选择班级</option>'}${options}</select>`;
}

function pager(key, section) {
  const pages = Math.max(1, Math.ceil(section.total / section.pageSize));
  const start = section.total ? (section.page - 1) * section.pageSize + 1 : 0;
  const end = Math.min(section.page * section.pageSize, section.total);
  const buttons = [];
  const first = Math.max(1, Math.min(section.page - 2, pages - 4));
  const last = Math.min(pages, Math.max(5, section.page + 2));
  for (let page = first; page <= last; page += 1) {
    buttons.push(`<button class="pager-button ${page === section.page ? "current" : ""}" data-action="page" data-section="${key}" data-page="${page}">${page}</button>`);
  }
  return `<div class="pager"><span class="pager-info">显示 ${start}–${end} 条，共 ${section.total} 条</span><div class="pager-controls">
    <button class="pager-button" data-action="page" data-section="${key}" data-page="${section.page - 1}" ${section.page <= 1 ? "disabled" : ""} aria-label="上一页">‹</button>
    ${buttons.join("")}
    <button class="pager-button" data-action="page" data-section="${key}" data-page="${section.page + 1}" ${section.page >= pages ? "disabled" : ""} aria-label="下一页">›</button>
    <select class="pager-size" data-action="page-size" data-section="${key}" aria-label="每页条数">${[10, 20, 50].map((size) => `<option value="${size}" ${section.pageSize === size ? "selected" : ""}>${size} 条/页</option>`).join("")}</select>
  </div></div>`;
}

function staffFields(staff = {}) {
  return `<div class="form-grid">
    ${textField("name", "姓名", staff.name, true)}
    ${textField("username", "用户名", staff.username)}
    ${textField("account", "账号", staff.account)}
    ${textField("gender", "性别值（按后端约定）", staff.gender, false, "number")}
    ${textField("nativePlace", "籍贯", staff.nativePlace)}
    <div class="field"><label for="staff-dept">所属部门</label><select class="select" id="staff-dept" name="deptId"><option value="">请选择部门</option>${state.departments.map((dept) => `<option value="${escapeHTML(dept.id)}" ${String(dept.id) === String(staff.deptId ?? "") ? "selected" : ""}>${escapeHTML(dept.name)}（${escapeHTML(dept.id)}）</option>`).join("")}</select></div>
    ${textField("department", "岗位 / 部门值（整数）", staff.department, false, "number")}
    ${textField("salary", "薪资", staff.salary, false, "number")}
    ${textField("entryDate", "入职日期", staff.entryDate, false, "date")}
    <div class="field wide"><label for="staff-image">头像地址（可选）</label><input class="input" id="staff-image" name="image" value="${escapeHTML(staff.image || "")}" placeholder="可留空；当前上传接口不返回可用头像地址"></div>
  </div>`;
}

function studentFields(student = {}) {
  return `<div class="form-grid">
    ${textField("name", "姓名", student.name, true)}
    ${textField("no", "学号", student.no, true)}
    <div class="field"><label for="student-form-class">所属班级</label>${classSelect("classId", student.classId, "student-form-class")}</div>
    ${textField("gender", "性别值（按后端约定）", student.gender, false, "number")}
    ${textField("phone", "联系电话", student.phone)}
    ${textField("degree", "学历", student.degree)}
    ${textField("graduationDate", "毕业日期", student.graduationDate, false, "date")}
    <div class="field wide"><label for="student-address">联系地址</label><input class="input" id="student-address" name="address" value="${escapeHTML(student.address || "")}"></div>
  </div>`;
}

function classFields(clazz = {}) {
  return `<div class="form-grid">
    ${textField("name", "班级名称", clazz.name, true)}
    ${textField("room", "教室", clazz.room)}
    ${textField("subject", "课程值（整数）", clazz.subject, false, "number")}
    ${textField("masterId", "班主任 ID（整数）", clazz.masterId, false, "number")}
    ${textField("beginDate", "开班日期", clazz.beginDate, false, "date")}
    ${textField("endDate", "结业日期", clazz.endDate, false, "date")}
  </div>`;
}

function textField(name, label, value, required = false, type = "text") {
  return `<div class="field"><label for="form-${escapeHTML(name)}">${escapeHTML(label)}${required ? " *" : ""}</label><input class="input" id="form-${escapeHTML(name)}" name="${escapeHTML(name)}" type="${type}" value="${escapeHTML(value ?? "")}" ${required ? "required" : ""}></div>`;
}

function openModal({ title, description, kind, record = {}, create }) {
  const fields = kind === "staff" ? staffFields(record) : kind === "student" ? studentFields(record) : classFields(record);
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="dismiss-modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header"><div><h2 id="modal-title">${escapeHTML(title)}</h2><p>${escapeHTML(description)}</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button></header>
    <form class="modal-form" id="record-form" data-kind="${kind}" data-create="${create}">
      ${fields}
      <footer class="modal-footer"><button class="button button-secondary" type="button" data-action="close-modal">取消</button><button class="button button-primary" type="submit">保存</button></footer>
    </form>
  </section></div>`;
  const form = document.querySelector("#record-form");
  if (!create) form.dataset.recordId = record.id;
  if (kind === "staff" && !create) {
    // 员工更新服务会先删除再重建工作经历；保留详情接口返回的原始列表，避免编辑基本资料时误删经历。
    form.dataset.exprList = JSON.stringify(record.exprList);
  }
  document.querySelector("#form-name")?.focus();
}

function closeModal() {
  modalRoot.innerHTML = "";
}

function formObject(form) {
  const result = {};
  new FormData(form).forEach((value, key) => {
    if (String(value).trim() !== "") result[key] = value;
  });
  for (const field of form.querySelectorAll('input[type="number"]')) {
    if (field.value !== "") result[field.name] = Number(field.value);
  }
  // 这些属性在 Java DTO 中是 Integer；将下拉框值也转为 JSON 数字。
  for (const name of ["classId", "deptId"]) {
    if (result[name] !== undefined) result[name] = Number(result[name]);
  }
  return result;
}

async function submitRecord(form) {
  const kind = form.dataset.kind;
  const create = form.dataset.create === "true";
  const payload = formObject(form);
  if (kind === "staff") {
    if (!create) payload.exprList = JSON.parse(form.dataset.exprList);
    const operation = create ? api.createStaff(payload) : api.updateStaff({ ...payload, id: Number(form.dataset.recordId) });
    await operation;
  } else if (kind === "student") {
    const operation = create ? api.createStudent(payload) : api.updateStudent({ ...payload, id: Number(form.dataset.recordId) });
    await operation;
  } else {
    await api.createClass(payload);
  }
  closeModal();
  toast(create ? "已提交新增请求" : "已提交更新请求");
  if (kind === "staff") await renderStaff();
  else if (kind === "student") await renderStudents();
  else await renderClasses();
}

function updateFilter(section, form) {
  section.filters = Object.fromEntries(new FormData(form).entries());
  section.filters = Object.fromEntries(Object.entries(section.filters).filter(([, value]) => value !== ""));
  section.page = 1;
}

async function deleteStaff(ids) {
  if (!ids.length) return;
  const prompt = ids.length === 1 ? "确定删除这位员工吗？关联工作经历也会被删除。" : `确定删除选中的 ${ids.length} 位员工吗？关联工作经历也会被删除。`;
  if (!window.confirm(prompt)) return;
  await api.deleteStaff(ids.map(Number));
  state.staff.selected.clear();
  toast("员工记录已删除");
  await renderStaff();
}

async function deleteStudents(ids) {
  const studentIds = [...new Set(ids.map(Number))].filter(Number.isInteger);
  if (!studentIds.length) return;
  const prompt = studentIds.length === 1
    ? "确定删除这位学员吗？此操作无法撤销。"
    : `确定删除选中的 ${studentIds.length} 位学员吗？此操作无法撤销。`;
  if (!window.confirm(prompt)) return;
  await api.deleteStudents(studentIds);
  state.students.selected.clear();
  toast(studentIds.length === 1 ? "学员记录已删除" : `已删除 ${studentIds.length} 位学员`);
  if (state.students.page > 1 && state.students.rows.length === studentIds.length) state.students.page -= 1;
  await renderStudents();
}

async function deleteClasses(ids) {
  const classIds = [...new Set(ids.map(Number))].filter(Number.isInteger);
  if (!classIds.length) return;
  const warning = "删除班级会同时永久删除该班级内的全部学员。";
  const prompt = classIds.length === 1
    ? `确定删除班级 #${classIds[0]} 吗？${warning}此操作无法撤销。`
    : `确定删除选中的 ${classIds.length} 个班级吗？${warning}此操作无法撤销。`;
  if (!window.confirm(prompt)) return;
  await api.deleteClasses(classIds);
  const section = state.classes;
  section.selected.clear();
  toast(classIds.length === 1 ? "班级及其学员记录已删除" : `已删除 ${classIds.length} 个班级及其学员记录`);
  if (section.page > 1 && section.rows.length === classIds.length) section.page -= 1;
  await renderClasses();
}

document.addEventListener("click", async (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    event.preventDefault();
    await navigate(viewButton.dataset.view);
    return;
  }
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const { action, id } = control.dataset;
  try {
    if (action === "toggle-password") {
      const password = document.querySelector("#login-password");
      const show = password.type === "password";
      password.type = show ? "text" : "password";
      control.textContent = show ? "隐藏" : "显示";
      control.setAttribute("aria-label", show ? "隐藏密码" : "显示密码");
    }
    if (action === "logout") {
      clearSession();
      showLogin();
    }
    if (action === "refresh") await navigate(state.view);
    if (action === "close-modal") closeModal();
    if (action === "dismiss-modal" && event.target === control) closeModal();
    if (action === "create-staff") {
      await loadLookups();
      openModal({ title: "新增员工", description: "填写资料后将以 JSON 提交到 /staffs/insert。", kind: "staff", create: true });
    }
    if (action === "edit-staff") {
      await loadLookups();
      const record = await api.staffInfo(id);
      if (!record) throw new Error("员工详情接口没有返回对应记录。");
      if (!Array.isArray(record.exprList)) {
        throw new Error("员工详情未返回工作经历列表；为避免更新时清空现有经历，已阻止本次编辑。");
      }
      openModal({ title: "编辑员工", description: `正在编辑员工 #${id}，保存后调用 /staffs/update。`, kind: "staff", record, create: false });
    }
    if (action === "create-student") {
      if (!state.classOptions.length) await loadLookups();
      openModal({ title: "新增学员", description: "填写学员资料后将以 JSON 提交到 /stus/insert。", kind: "student", create: true });
    }
    if (action === "create-class") {
      openModal({ title: "新增班级", description: "填写班级资料后将以 JSON 提交到 /clazzs/insert。", kind: "class", create: true });
    }
    if (action === "edit-student") {
      if (!state.classOptions.length) await loadLookups();
      const record = await api.studentInfo(id);
      if (!record) throw new Error("学员详情接口没有返回对应记录。");
      openModal({ title: "编辑学员", description: `正在编辑学员 #${id}，保存后调用 /stus/update。`, kind: "student", record, create: false });
    }
    if (action === "delete-staff") await deleteStaff([id]);
    if (action === "delete-staff-selected") await deleteStaff([...state.staff.selected]);
    if (action === "delete-student") await deleteStudents([id]);
    if (action === "delete-students-selected") await deleteStudents([...state.students.selected]);
    if (action === "delete-class") await deleteClasses([id]);
    if (action === "delete-classes-selected") await deleteClasses([...state.classes.selected]);
    if (action === "toggle-student") {
      if (control.checked) state.students.selected.add(String(id));
      else state.students.selected.delete(String(id));
      await renderStudents();
    }
    if (action === "toggle-all-students") {
      state.students.rows.forEach((row) => {
        if (control.checked) state.students.selected.add(String(row.id));
        else state.students.selected.delete(String(row.id));
      });
      await renderStudents();
    }
    if (action === "toggle-class") {
      if (control.checked) state.classes.selected.add(String(id));
      else state.classes.selected.delete(String(id));
      await renderClasses();
    }
    if (action === "toggle-all-classes") {
      state.classes.rows.forEach((row) => {
        if (control.checked) state.classes.selected.add(String(row.id));
        else state.classes.selected.delete(String(row.id));
      });
      await renderClasses();
    }
    if (action === "toggle-staff") {
      if (control.checked) state.staff.selected.add(id);
      else state.staff.selected.delete(id);
      await renderStaff();
    }
    if (action === "toggle-all-staff") {
      state.staff.rows.forEach((row) => {
        if (control.checked) state.staff.selected.add(String(row.id));
        else state.staff.selected.delete(String(row.id));
      });
      await renderStaff();
    }
    if (action === "page") {
      const section = state[control.dataset.section];
      if (section) {
        section.page = Math.max(1, Number(control.dataset.page));
        await navigate(state.view);
      }
    }
  } catch (error) {
    showError(error);
  }
});

document.addEventListener("change", async (event) => {
  const control = event.target.closest('[data-action="page-size"]');
  if (!control) return;
  const section = state[control.dataset.section];
  if (!section) return;
  section.pageSize = Number(control.value);
  section.page = 1;
  await navigate(state.view);
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  try {
    if (form.id === "login-form") {
      await submitLogin(form);
    } else if (form.id === "staff-filter") {
      updateFilter(state.staff, form);
      await renderStaff();
    } else if (form.id === "student-filter") {
      updateFilter(state.students, form);
      await renderStudents();
    } else if (form.id === "class-filter") {
      updateFilter(state.classes, form);
      await renderClasses();
    } else if (form.id === "record-form") {
      const save = form.querySelector('button[type="submit"]');
      save.disabled = true;
      await submitRecord(form);
    }
  } catch (error) {
    const save = form.querySelector('button[type="submit"]');
    if (save) save.disabled = false;
    showError(error);
  }
});

document.addEventListener("reset", (event) => {
  const form = event.target;
  if (form.id === "staff-filter" || form.id === "student-filter" || form.id === "class-filter") {
    window.setTimeout(() => {
      const section = form.id === "staff-filter" ? state.staff : form.id === "student-filter" ? state.students : state.classes;
      section.filters = {};
      section.page = 1;
      navigate(state.view);
    });
  }
});

document.querySelector("#refresh-button").addEventListener("click", () => navigate(state.view));

// 未登录时只显示登录页面；业务数据在拿到后端令牌后才请求。
const currentSession = getSession();
if (currentSession) {
  showApp(currentSession);
  navigate("dashboard");
} else {
  showLogin();
}
