import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import {
  HomeFilled,
  Monitor,
  InfoFilled,
  UserFilled,
  Setting,
  Menu,
  Box,
  Operation,
  Document,
  DataBoard,
} from '@element-plus/icons-vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import ParentView from '../layouts/components/ParentView.vue'
import { documentationFiles } from '@/utils/documentation'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: 'menu.login', hidden: true },
  },
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
    children: [
      {
        path: '/dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: 'menu.dashboard', icon: HomeFilled, affix: true, permission: 'dashboard' },
      },
      {
        path: '/ep-demo',
        name: 'ep-demo',
        component: () => import('../views/EpDemoView.vue'),
        meta: { title: 'menu.epDemo', icon: Monitor, permission: 'demo:ep' },
      },
      {
        path: '/about',
        name: 'about',
        component: () => import('../views/AboutView.vue'),
        meta: { title: 'menu.about', icon: InfoFilled, permission: 'about' },
      },
      {
        path: '/api-demo',
        name: 'api-demo',
        component: () => import('../views/ApiDemoView.vue'),
        meta: { title: 'menu.apiDemo', icon: UserFilled, permission: 'demo:api' },
      },
      {
        path: '/pro-demo',
        name: 'pro-demo',
        component: () => import('../views/ProDemoView.vue'),
        meta: { title: 'menu.proDemo', icon: Box, permission: 'demo:pro' },
      },
      {
        path: '/common-components',
        name: 'common-components',
        component: () => import('../views/CommonComponentsView.vue'),
        meta: {
          title: 'menu.commonComponents',
          icon: Operation,
          permission: 'demo:common',
        },
      },
      {
        path: '/big-screen',
        component: ParentView,
        redirect: '/big-screen/config',
        meta: { title: 'menu.bigScreen', icon: DataBoard, alwaysShow: true },
        children: [
          {
            path: '/big-screen/config',
            name: 'big-screen-config',
            component: () => import('@/views/big-screen/BigScreenConfigView.vue'),
            meta: { title: 'menu.bigScreenConfig', permission: 'big-screen:config' },
          },
        ],
      },
      {
        path: '/docs',
        name: 'documentation',
        component: ParentView,
        redirect: documentationFiles[0] ? `/docs/${documentationFiles[0].slug}` : '/dashboard',
        meta: { title: 'menu.documentation', icon: Document, alwaysShow: true },
        children: documentationFiles.map(({ slug, title }) => ({
          path: `/docs/${slug}`,
          name: `doc-${slug}`,
          component: () => import('../views/ComponentDocsView.vue'),
          props: { docSlug: slug },
          meta: { title, permission: `docs:${slug.replaceAll('/', ':')}` },
        })),
      },
      {
        path: '/system',
        component: ParentView,
        redirect: '/system/user',
        meta: { title: 'menu.system', icon: Setting },
        children: [
          {
            path: '/system/user',
            name: 'system-user',
            component: () => import('@/views/system/UserManageView.vue'),
            meta: { title: 'menu.systemUser', permission: 'system:user' },
          },
          {
            path: '/system/role',
            name: 'system-role',
            component: () => import('@/views/system/RoleManageView.vue'),
            meta: { title: 'menu.systemRole', permission: 'system:role' },
          },
          {
            path: '/system/menu',
            name: 'system-menu',
            component: () => import('@/views/system/MenuManageView.vue'),
            meta: { title: 'menu.systemMenu', permission: 'system:menu' },
          },
        ],
      },
      {
        path: '/403',
        name: 'forbidden',
        component: () => import('@/views/common/ForbiddenView.vue'),
        meta: { title: 'menu.forbidden', hidden: true },
      },
      {
        path: '/nested',
        component: ParentView,
        redirect: '/nested/menu1',
        meta: { title: 'menu.nested', icon: Menu },
        children: [
          {
            path: '/nested/menu1',
            name: 'nested-menu1',
            component: ParentView,
            redirect: '/nested/menu1/menu1-1',
            meta: { title: 'menu.nested1' },
            children: [
              {
                path: '/nested/menu1/menu1-1',
                name: 'nested-menu1-1',
                component: () => import('@/views/common/PlaceholderView.vue'),
                meta: { title: 'menu.nested1a', permission: 'nested:menu1:1' },
              },
              {
                path: '/nested/menu1/menu1-2',
                name: 'nested-menu1-2',
                component: () => import('@/views/common/PlaceholderView.vue'),
                meta: { title: 'menu.nested1b', permission: 'nested:menu1:2' },
              },
            ],
          },
          {
            path: '/nested/menu2',
            name: 'nested-menu2',
            component: () => import('@/views/common/PlaceholderView.vue'),
            meta: { title: 'menu.nested2', permission: 'nested:menu2' },
          },
        ],
      },
    ],
  },
  {
    path: '/big-screen-display',
    name: 'big-screen-display',
    component: () => import('@/views/big-screen/BigScreenDisplayView.vue'),
    meta: { title: 'menu.bigScreenDisplay', hidden: true, permission: 'big-screen:display' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
