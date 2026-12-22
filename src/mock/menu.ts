import type { ApiResult } from "@/utils/request";
import type { MenuItem, MenuQuery } from "@/api/types";
import { documentationFiles } from "../utils/documentation";

import { withMockDelay } from "./utils";

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: "ok", data });

/** 平铺存储，返回时按 parentId 组装成树；button 为按钮权限节点 */
const seed: MenuItem[] = [
  {
    id: 1,
    parentId: 0,
    title: "首页",
    path: "/dashboard",
    icon: "HomeFilled",
    permission: "dashboard",
    type: "menu",
    sort: 1,
    status: 1,
  },
  {
    id: 2,
    parentId: 0,
    title: "系统管理",
    path: "/system",
    icon: "Setting",
    permission: "",
    type: "catalog",
    sort: 2,
    status: 1,
  },
  {
    id: 21,
    parentId: 2,
    title: "用户管理",
    path: "/system/user",
    icon: "UserFilled",
    permission: "system:user",
    type: "menu",
    sort: 1,
    status: 1,
  },
  {
    id: 211,
    parentId: 21,
    title: "新增用户",
    path: "",
    icon: "",
    permission: "system:user:create",
    type: "button",
    sort: 1,
    status: 1,
  },
  {
    id: 212,
    parentId: 21,
    title: "编辑用户",
    path: "",
    icon: "",
    permission: "system:user:update",
    type: "button",
    sort: 2,
    status: 1,
  },
  {
    id: 213,
    parentId: 21,
    title: "删除用户",
    path: "",
    icon: "",
    permission: "system:user:delete",
    type: "button",
    sort: 3,
    status: 1,
  },
  {
    id: 214,
    parentId: 21,
    title: "分配角色",
    path: "",
    icon: "",
    permission: "system:user:assign",
    type: "button",
    sort: 4,
    status: 1,
  },
  {
    id: 22,
    parentId: 2,
    title: "角色管理",
    path: "/system/role",
    icon: "Avatar",
    permission: "system:role",
    type: "menu",
    sort: 2,
    status: 1,
  },
  {
    id: 221,
    parentId: 22,
    title: "新增角色",
    path: "",
    icon: "",
    permission: "system:role:create",
    type: "button",
    sort: 1,
    status: 1,
  },
  {
    id: 222,
    parentId: 22,
    title: "编辑角色",
    path: "",
    icon: "",
    permission: "system:role:update",
    type: "button",
    sort: 2,
    status: 1,
  },
  {
    id: 223,
    parentId: 22,
    title: "删除角色",
    path: "",
    icon: "",
    permission: "system:role:delete",
    type: "button",
    sort: 3,
    status: 1,
  },
  {
    id: 224,
    parentId: 22,
    title: "分配权限",
    path: "",
    icon: "",
    permission: "system:role:assign",
    type: "button",
    sort: 4,
    status: 1,
  },
  {
    id: 23,
    parentId: 2,
    title: "菜单管理",
    path: "/system/menu",
    icon: "Menu",
    permission: "system:menu",
    type: "menu",
    sort: 3,
    status: 1,
  },
  {
    id: 231,
    parentId: 23,
    title: "新增菜单",
    path: "",
    icon: "",
    permission: "system:menu:create",
    type: "button",
    sort: 1,
    status: 1,
  },
  {
    id: 232,
    parentId: 23,
    title: "编辑菜单",
    path: "",
    icon: "",
    permission: "system:menu:update",
    type: "button",
    sort: 2,
    status: 1,
  },
  {
    id: 233,
    parentId: 23,
    title: "删除菜单",
    path: "",
    icon: "",
    permission: "system:menu:delete",
    type: "button",
    sort: 3,
    status: 1,
  },
  {
    id: 10,
    parentId: 0,
    title: "大屏管理",
    path: "/big-screen",
    icon: "DataBoard",
    permission: "",
    type: "catalog",
    sort: 5,
    status: 1,
  },
  {
    id: 101,
    parentId: 10,
    title: "大屏配置",
    path: "/big-screen/config",
    icon: "Setting",
    permission: "big-screen:config",
    type: "menu",
    sort: 1,
    status: 1,
  },
  {
    id: 102,
    parentId: 10,
    title: "大屏展示",
    path: "/big-screen-display",
    icon: "Monitor",
    permission: "big-screen:display",
    type: "menu",
    sort: 2,
    status: 1,
  },
  {
    id: 3,
    parentId: 0,
    title: "嵌套菜单",
    path: "/nested",
    icon: "Grid",
    permission: "",
    type: "catalog",
    sort: 3,
    status: 1,
  },
  {
    id: 31,
    parentId: 3,
    title: "菜单 1",
    path: "/nested/menu1",
    icon: "",
    permission: "",
    type: "catalog",
    sort: 1,
    status: 1,
  },
  {
    id: 311,
    parentId: 31,
    title: "菜单 1-1",
    path: "/nested/menu1/menu1-1",
    icon: "",
    permission: "nested:menu1:1",
    type: "menu",
    sort: 1,
    status: 1,
  },
  {
    id: 312,
    parentId: 31,
    title: "菜单 1-2",
    path: "/nested/menu1/menu1-2",
    icon: "",
    permission: "nested:menu1:2",
    type: "menu",
    sort: 2,
    status: 1,
  },
  {
    id: 32,
    parentId: 3,
    title: "菜单 2",
    path: "/nested/menu2",
    icon: "",
    permission: "nested:menu2",
    type: "menu",
    sort: 2,
    status: 1,
  },
  {
    id: 4,
    parentId: 0,
    title: "组件封装",
    path: "/pro-demo",
    icon: "Box",
    permission: "demo:pro",
    type: "menu",
    sort: 4,
    status: 1,
  },
  {
    id: 7,
    parentId: 0,
    title: "关于",
    path: "/about",
    icon: "InfoFilled",
    permission: "about",
    type: "menu",
    sort: 7,
    status: 1,
  },
  {
    id: 8,
    parentId: 0,
    title: "通用组件",
    path: "/common-components",
    icon: "Operation",
    permission: "demo:common",
    type: "menu",
    sort: 8,
    status: 1,
  },
  {
    id: 9,
    parentId: 0,
    title: "文档中心",
    path: "/docs",
    icon: "Document",
    permission: "",
    type: "catalog",
    sort: 9,
    status: 1,
  },
  ...documentationFiles.map(
    (document, index): MenuItem => ({
      id: 300 + index,
      parentId: 9,
      title: document.title,
      path: `/docs/${document.slug}`,
      icon: "",
      permission: `docs:${document.slug.replaceAll("/", ":")}`,
      type: "menu",
      sort: index + 1,
      status: 1,
    }),
  ),
];

let menus: MenuItem[] = [...seed];
let seq = 1000;

/** 当前启用状态下的全部权限码（菜单级 + 按钮级，供鉴权 mock 使用） */
export function getAllPermissions(): string[] {
  return menus.filter((m) => m.status === 1 && !!m.permission).map((m) => m.permission);
}

/** 按菜单/按钮节点 id 取权限码（角色授权派生权限用） */
export function getPermissionsByMenuIds(ids: number[]): string[] {
  const set = new Set(ids);
  return menus
    .filter((m) => set.has(m.id) && m.status === 1 && !!m.permission)
    .map((m) => m.permission);
}

const getIdFromUrl = (url: string): number => {
  const match = url.match(/\/menus\/(\d+)/);
  return match ? Number(match[1]) : 0;
};

/** 平铺 -> 树 */
const buildTree = (list: MenuItem[]): MenuItem[] => {
  const nodes = list.map((m) => ({ ...m }) as MenuItem);
  const ids = new Set(nodes.map((n) => n.id));
  const roots: MenuItem[] = [];
  nodes.forEach((node) => {
    // 父级不存在时按根节点处理
    if (node.parentId && ids.has(node.parentId)) {
      const parent = nodes.find((n) => n.id === node.parentId) as MenuItem;
      parent.children = parent.children ?? [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortTree = (arr: MenuItem[]) => {
    arr.sort((a, b) => a.sort - b.sort);
    arr.forEach((n) => n.children && sortTree(n.children));
  };
  sortTree(roots);
  return roots;
};

/** 关键词 / 状态过滤：命中或存在命中的子级时保留（便于看到层级上下文） */
const filterTree = (nodes: MenuItem[], keyword: string, status: number | ""): MenuItem[] => {
  const result: MenuItem[] = [];
  nodes.forEach((node) => {
    const children = filterTree(node.children ?? [], keyword, status);
    const matchKeyword =
      !keyword ||
      node.title.includes(keyword) ||
      node.path.includes(keyword) ||
      node.permission.includes(keyword);
    const matchStatus = status === "" || status === undefined || node.status === status;
    if ((matchKeyword && matchStatus) || children.length) {
      const item: MenuItem = { ...node };
      if (children.length) item.children = children;
      else delete item.children;
      result.push(item);
    }
  });
  return result;
};

/** 判断 candidateId 是否为 id 的子孙节点（防止把父级挂到自己的子级下） */
const isDescendant = (id: number, candidateId: number): boolean => {
  const children = menus.filter((m) => m.parentId === id);
  return children.some((c) => c.id === candidateId || isDescendant(c.id, candidateId));
};

/** 按钮权限相关校验，返回错误信息（undefined 表示通过） */
const validateButton = (id: number, body: Partial<MenuItem>, type: string): string | undefined => {
  const parent = menus.find((m) => m.id === (body.parentId ?? 0));
  if (parent?.type === "button") return "按钮权限下不能再添加子级";
  if (type !== "button") return undefined;
  if (!body.parentId) return "按钮权限必须挂在某个菜单下";
  if (!body.permission) return "按钮类型必须填写权限标识";
  if (menus.some((m) => m.parentId === id)) return "按钮类型不能有子级，请先删除其子菜单";
  return undefined;
};

export async function handleMenuMock(request: Request): Promise<ApiResult | null> {
  const { pathname, searchParams } = new URL(request.url);

  if (request.method === "GET" && pathname.endsWith("/menus")) {
    const params = searchParams;
    const keyword = params.get("keyword") || "";
    const statusValue = params.get("status") || "";
    const status: MenuQuery["status"] = statusValue === "" ? "" : Number(statusValue);
    const tree = filterTree(buildTree(menus), keyword, status);
    return withMockDelay(ok(tree));
  }

  // 新增
  if (request.method === "POST" && pathname.endsWith("/menus")) {
    const body = (await request.json()) as Partial<MenuItem>;
    const type = body.type ?? "menu";
    const buttonError = validateButton(-1, body, type);
    if (buttonError) return withMockDelay({ code: 1006, message: buttonError, data: null });
    if (body.permission && menus.some((m) => m.permission === body.permission)) {
      return withMockDelay({
        code: 1009,
        message: `权限标识「${body.permission}」已存在`,
        data: null,
      });
    }
    if (body.path && menus.some((m) => m.path === body.path)) {
      return withMockDelay({ code: 1003, message: `路由地址「${body.path}」已存在`, data: null });
    }
    const item: MenuItem = {
      id: ++seq,
      parentId: body.parentId ?? 0,
      title: body.title || "新菜单",
      path: type === "button" ? "" : body.path || "",
      icon: body.icon || "",
      permission: body.permission || "",
      type,
      sort: body.sort ?? 1,
      status: body.status ?? 1,
    };
    menus.push(item);
    return withMockDelay(ok(item));
  }

  // 更新
  const id = getIdFromUrl(pathname);
  if (request.method === "PUT" && id) {
    const body = (await request.json()) as Partial<MenuItem>;
    const current = menus.find((m) => m.id === id);
    const type = body.type ?? current?.type ?? "menu";
    if (body.parentId === id) {
      return withMockDelay({ code: 1004, message: "上级菜单不能选择自己", data: null });
    }
    if (body.parentId && isDescendant(id, body.parentId)) {
      return withMockDelay({ code: 1004, message: "上级菜单不能选择自己的子级", data: null });
    }
    const buttonError = validateButton(id, body, type);
    if (buttonError) return withMockDelay({ code: 1006, message: buttonError, data: null });
    if (body.permission && menus.some((m) => m.permission === body.permission && m.id !== id)) {
      return withMockDelay({
        code: 1009,
        message: `权限标识「${body.permission}」已存在`,
        data: null,
      });
    }
    if (body.path && menus.some((m) => m.path === body.path && m.id !== id)) {
      return withMockDelay({ code: 1003, message: `路由地址「${body.path}」已存在`, data: null });
    }
    const normalized: Partial<MenuItem> =
      type === "button" ? { ...body, path: "", icon: "" } : body;
    menus = menus.map((m) => (m.id === id ? { ...m, ...normalized } : m));
    // 平铺存储不保留 children，避免前端把树结构回写造成重复子级
    menus.forEach((m) => delete m.children);
    return withMockDelay(ok(menus.find((m) => m.id === id) as MenuItem));
  }

  // 删除：存在子级时拒绝
  if (request.method === "DELETE" && id) {
    if (menus.some((m) => m.parentId === id)) {
      return withMockDelay({ code: 1005, message: "请先删除该菜单下的子菜单", data: null });
    }
    menus = menus.filter((m) => m.id !== id);
    return withMockDelay(ok(null));
  }

  return null;
}
