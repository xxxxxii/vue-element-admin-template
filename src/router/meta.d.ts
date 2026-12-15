import type { Component } from 'vue'

/**
 * 模块文件中的 declare module 才是「模块增强」，
 * 不会覆盖 vue-router 原有类型，仅向 RouteMeta 追加字段。
 * （放在无 import/export 的全局脚本 .d.ts 中会被当作环境模块声明，覆盖原类型）
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** 菜单 / 页签 / 面包屑标题，取值为 locales 中的 i18n key（如 menu.dashboard） */
    title?: string
    /** 菜单图标（Element Plus 图标组件） */
    icon?: Component
    /** 是否在菜单和页签中隐藏 */
    hidden?: boolean
    /** 仅有一个可见子路由时是否始终显示父级菜单 */
    alwaysShow?: boolean
    /** 页签是否固定（不可关闭） */
    affix?: boolean
  }
}

export {}
