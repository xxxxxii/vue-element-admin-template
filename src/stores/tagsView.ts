import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { RouteMeta } from 'vue-router'

export interface TagView {
  path: string
  name: string
  title: string
  affix?: boolean
}

/** 可加入页签的视图：兼容路由配置项（RouteRecordRaw）与已解析路由 */
interface AddableView {
  path: string
  name?: string | symbol
  meta?: RouteMeta
}

export const useTagsViewStore = defineStore('tagsView', () => {
  const visitedViews = ref<TagView[]>([])

  function addView(view: AddableView) {
    if (view.meta?.hidden) return
    if (visitedViews.value.some((v) => v.path === view.path)) return
    visitedViews.value.push({
      path: view.path,
      name: (view.name as string) ?? '',
      title: (view.meta?.title as string) || 'no-name',
      affix: view.meta?.affix,
    })
  }

  function delView(path: string) {
    const idx = visitedViews.value.findIndex((v) => v.path === path)
    if (idx > -1 && !visitedViews.value[idx]?.affix) {
      visitedViews.value.splice(idx, 1)
    }
  }

  function delOthersViews(path: string) {
    visitedViews.value = visitedViews.value.filter((v) => v.affix || v.path === path)
  }

  function delAllViews() {
    visitedViews.value = visitedViews.value.filter((v) => v.affix)
  }

  return { visitedViews, addView, delView, delOthersViews, delAllViews }
})
