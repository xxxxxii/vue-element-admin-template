<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useTagsViewStore, type TagView } from '@/stores/tagsView'
import { useI18n } from '@/locales'

const emit = defineEmits<{ (e: 'refresh'): void }>()

const route = useRoute()
const router = useRouter()
const tagsViewStore = useTagsViewStore()
const { t } = useI18n()
const tagsWrapper = ref<HTMLElement>()

const activePath = computed(() => route.path)

const scrollActiveTagIntoView = async () => {
  await nextTick()
  const wrapper = tagsWrapper.value
  const activeTag = wrapper?.querySelector<HTMLElement>('.tag-item.el-tag--primary')
  if (!wrapper || !activeTag) return

  const wrapperRect = wrapper.getBoundingClientRect()
  const tagRect = activeTag.getBoundingClientRect()
  const visibleLeft = wrapperRect.left + wrapper.clientLeft
  const visibleRight = visibleLeft + wrapper.clientWidth
  const offset =
    tagRect.left < visibleLeft
      ? tagRect.left - visibleLeft
      : tagRect.right > visibleRight
        ? tagRect.right - visibleRight
        : 0

  if (offset !== 0) {
    wrapper.scrollTo({ left: wrapper.scrollLeft + offset, behavior: 'smooth' })
  }
}

/** 递归收集所有标记了 affix 的路由，用于初始化固定页签 */
function collectAffix(
  routes: readonly RouteRecordRaw[],
  result: RouteRecordRaw[] = [],
): RouteRecordRaw[] {
  for (const r of routes) {
    if (r.meta?.affix) result.push(r)
    if (r.children) collectAffix(r.children, result)
  }
  return result
}

onMounted(() => {
  collectAffix(router.options.routes).forEach((r) => tagsViewStore.addView(r))
})

// 路由变化时把当前页加入页签（hidden 的除外）
watch(
  () => route.path,
  () => {
    tagsViewStore.addView(route)
    void scrollActiveTagIntoView()
  },
  { immediate: true },
)

const go = (path: string) => {
  if (path !== route.path) router.push(path)
  else void scrollActiveTagIntoView()
}

const handleTagsWheel = (event: WheelEvent) => {
  const wrapper = tagsWrapper.value
  if (!wrapper) return

  const maxScrollLeft = wrapper.scrollWidth - wrapper.clientWidth
  if (maxScrollLeft <= 0) return

  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  const nextScrollLeft = Math.min(maxScrollLeft, Math.max(0, wrapper.scrollLeft + delta))
  if (nextScrollLeft === wrapper.scrollLeft) return

  event.preventDefault()
  wrapper.scrollLeft = nextScrollLeft
}

const closeView = (tag: TagView, evt?: Event) => {
  evt?.stopPropagation()
  const list = tagsViewStore.visitedViews
  const idx = list.findIndex((v) => v.path === tag.path)
  tagsViewStore.delView(tag.path)
  // 若关闭的是当前激活页，则跳到相邻页
  if (route.path === tag.path) {
    const next = list[idx] ?? list[idx - 1] ?? list[0]
    if (next) router.push(next.path)
    else router.push('/')
  }
}

const handleCommand = (cmd: string, tag: TagView) => {
  switch (cmd) {
    case 'refresh':
      if (tag.path === route.path) {
        emit('refresh')
      } else {
        router.push(tag.path).then(() => emit('refresh'))
      }
      break
    case 'close':
      closeView(tag)
      break
    case 'closeOthers':
      tagsViewStore.delOthersViews(tag.path)
      if (route.path !== tag.path) router.push(tag.path)
      break
    case 'closeAll':
      tagsViewStore.delAllViews()
      {
        const first = tagsViewStore.visitedViews[0]
        if (first && route.path !== first.path) router.push(first.path)
        else if (!first) router.push('/')
      }
      break
  }
}
</script>

<template>
  <div class="tags-view">
    <div ref="tagsWrapper" class="tags-wrapper" @wheel="handleTagsWheel">
      <el-dropdown
        v-for="tag in tagsViewStore.visitedViews"
        :key="tag.path"
        trigger="contextmenu"
        @command="(cmd: string | number | object) => handleCommand(cmd as string, tag)"
      >
        <el-tag
          :type="tag.path === activePath ? 'primary' : 'info'"
          effect="plain"
          class="tag-item"
          :closable="!tag.affix"
          @click="go(tag.path)"
          @close="closeView(tag, $event)"
        >
          {{ t(tag.title) }}
        </el-tag>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="refresh">
              <el-icon class="menu-icon"><Refresh /></el-icon>
              {{ t('tags.refresh') }}
            </el-dropdown-item>
            <el-dropdown-item v-if="!tag.affix" command="close">
              {{ t('tags.close') }}
            </el-dropdown-item>
            <el-dropdown-item command="closeOthers">{{ t('tags.closeOthers') }}</el-dropdown-item>
            <el-dropdown-item command="closeAll">{{ t('tags.closeAll') }}</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style scoped>
.tags-view {
  flex-shrink: 0;
  background-color: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
  padding: 8px 16px;
}

.tags-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  white-space: nowrap;
}

.tag-item {
  flex-shrink: 0;
  height: 26px;
  margin: 0;
  padding: 0 10px;
  border-color: transparent;
  border-radius: var(--app-radius-sm);
  background-color: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color var(--app-transition),
    color var(--app-transition);
}

.tag-item:hover {
  background-color: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  color: var(--el-color-primary);
}

.tag-item.el-tag--primary {
  border-color: transparent;
  background-color: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
  color: var(--el-color-primary);
}

.tag-item.el-tag--primary::before {
  content: '';
  width: 5px;
  height: 5px;
  margin-right: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.tag-item :deep(.el-tag__close) {
  color: inherit;
}

.tag-item :deep(.el-tag__close:hover) {
  background-color: var(--el-color-primary);
  color: #fff;
}

.menu-icon {
  margin-right: 6px;
}
</style>
