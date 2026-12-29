// 这一层集中放置前端与 Spring Boot 的通信代码；页面不直接拼接接口请求。
// 静态文件与后端同源，因此使用以 / 开头的实际接口路径，不需要额外代理配置。
const API_ROOT = "";
const SESSION_KEY = "staffy.session";

async function request(path, { method = "GET", data, query } = {}) {
  const url = new URL(`${API_ROOT}${path}`, window.location.origin);
  const options = { method, headers: {} };
  const session = getSession();
  // 后端拦截器读取的请求头名是 token（不是 Authorization: Bearer）。
  if (session?.token && path !== "/login") options.headers.token = session.token;

  if (query) {
    // @RequestParam List<Integer> ids 使用重复的 ids 参数，例如 ?ids=1&ids=2。
    for (const [key, value] of Object.entries(query)) {
      if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, item));
      else if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
    }
  }

  if (data instanceof URLSearchParams) {
    options.headers["Content-Type"] = "application/x-www-form-urlencoded;charset=UTF-8";
    options.body = data.toString();
  } else if (data !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(data);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error(`无法连接后端（${error.message || "网络错误"}）。请确认 Spring Boot 已启动。`);
  }

  if (response.status === 401 && path !== "/login") {
    clearSession();
    window.dispatchEvent(new CustomEvent("staffy:unauthorized"));
    throw new Error("登录状态已失效，请重新登录。");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`后端返回的不是 JSON（HTTP ${response.status}）。请检查接口路径或服务日志。`);
  }
  if (!response.ok) {
    throw new Error(result.msg || `请求失败（HTTP ${response.status}）`);
  }
  // 项目统一使用 code=1 表示成功，code=0 表示业务失败。
  if (result.code !== 1) throw new Error(result.msg || "后端返回业务错误");
  return result.data;
}

export function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return session && typeof session.token === "string" ? session : null;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session) {
  if (!session || typeof session.token !== "string" || !session.token) {
    throw new Error("登录响应缺少 data.token，无法建立登录状态。");
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function formData(values) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  });
  return params;
}

export const api = {
  // 登录接口使用 JSON 请求体，字段名与 LoginRequest 完全一致。
  login: (username, password) => request("/login", {
    method: "POST",
    data: { username, password },
  }),

  // 分页查询使用表单参数，因为 Controller 使用 @ModelAttribute 接收查询 DTO。
  staffPage: (filters) => request("/staffs/page", { method: "POST", data: formData(filters) }),
  staffInfo: (id) => request("/staffs/getInfo", { method: "POST", query: { id } }),
  createStaff: (staff) => request("/staffs/insert", { method: "POST", data: staff }),
  updateStaff: (staff) => request("/staffs/update", { method: "PUT", data: staff }),
  deleteStaff: (ids) => request("/staffs/delete", { method: "DELETE", query: { ids } }),
  staffCounts: () => request("/staffs/count", { method: "POST" }),

  studentPage: (filters) => request("/stus/page", { method: "POST", data: formData(filters) }),
  studentInfo: (id) => request("/stus/select", { method: "POST", query: { id } }),
  createStudent: (student) => request("/stus/insert", { method: "POST", data: student }),
  updateStudent: (student) => request("/stus/update", { method: "PUT", data: student }),
  deleteStudents: (ids) => request("/stus/delete", { method: "DELETE", query: { ids } }),

  classPage: (filters) => request("/clazzs/list", { method: "POST", data: formData(filters) }),
  classOptions: () => request("/clazzs/listById", { method: "POST" }),
  createClass: (clazz) => request("/clazzs/insert", { method: "POST", data: clazz }),
  deleteClasses: (ids) => request("/clazzs/delete", { method: "DELETE", query: { ids } }),
  departmentList: () => request("/depts/lists", { method: "POST" }),
};
