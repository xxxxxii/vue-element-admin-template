<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref, watch, type CSSProperties } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Back, FullScreen, Refresh } from '@element-plus/icons-vue'
import AppLoading from '@/components/AppLoading.vue'
import BigScreenRenderer from './components/BigScreenRenderer.vue'
import { loadCustomComponents } from './component-registry'
import { navigateToScreenKey, screenQueryKey } from './context'
import { applyEnabledVersion } from './model'
import { bigScreenRepository } from './repository'
import type { BigScreen, NavigateToScreen, ScreenNavigatePayload } from './types'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const loadError = ref('')
const screenList = ref<BigScreen[]>([])
const currentScreen = ref<BigScreen | null>(null)
const viewportRef = ref<HTMLElement | null>(null)
const viewportSize = ref({ width: 0, height: 0 })

const scale = computed(() => {
  if (!currentScreen.value || !viewportSize.value.width || !viewportSize.value.height) return 1
  const availableWidth = Math.max(320, viewportSize.value.width - 32)
  const availableHeight = Math.max(240, viewportSize.value.height - 32)
  return Math.min(
    availableWidth / currentScreen.value.screenWidth,
    availableHeight / currentScreen.value.screenHeight,
  )
})

const stageStyle = computed<CSSProperties>(() => {
  if (!currentScreen.value) return {}
  return {
    width: `${currentScreen.value.screenWidth * scale.value}px`,
    height: `${currentScreen.value.screenHeight * scale.value}px`,
  }
})

const rendererStyle = computed<CSSProperties>(() => ({
  transform: `scale(${scale.value})`,
  transformOrigin: 'top left',
}))

const screenQuery = computed(() =>
  Object.fromEntries(
    Object.entries(route.query).flatMap(([key, value]) => {
      const normalized = Array.isArray(value) ? value[0] : value
      return typeof normalized === 'string' ? [[key, normalized]] : []
    }),
  ),
)

function updateViewportSize(): void {
  viewportSize.value = {
    width: viewportRef.value?.clientWidth ?? window.innerWidth,
    height: viewportRef.value?.clientHeight ?? window.innerHeight,
  }
}

function selectCurrentScreen(): void {
  const screenId = typeof route.query.screenId === 'string' ? route.query.screenId : ''
  currentScreen.value =
    (screenId ? screenList.value.find((screen) => screen.id === screenId) : undefined) ??
    screenList.value.find((screen) => screen.isMainScreen) ??
    screenList.value[0] ??
    null
}

async function loadScreens(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const [, screens] = await Promise.all([
      loadCustomComponents(),
      bigScreenRepository.loadDisplayScreens(),
    ])
    screenList.value = screens
      .map(applyEnabledVersion)
      .filter((screen): screen is BigScreen => screen !== null)
    selectCurrentScreen()
  } catch (error) {
    screenList.value = []
    currentScreen.value = null
    loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    loading.value = false
  }
}

const navigateToScreen: NavigateToScreen = (screenIdOrName, params = {}) => {
  const target = screenList.value.find(
    (screen) => screen.id === screenIdOrName || screen.name === screenIdOrName,
  )
  if (!target) {
    ElMessage.warning(`目标大屏不存在、未发布或已停用：${screenIdOrName}`)
    return
  }
  void router.push({ path: '/big-screen-display', query: { ...params, screenId: target.id } })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function appendSimpleParams(target: Record<string, string>, value: unknown): void {
  if (!isRecord(value)) return
  Object.entries(value).forEach(([key, item]) => {
    if (['string', 'number', 'boolean'].includes(typeof item)) target[key] = String(item)
  })
}

function handleNavigate(payload: ScreenNavigatePayload): void {
  const { navigateTo, clickData } = payload
  const query: Record<string, string> = {}
  if (navigateTo.passClickData) appendSimpleParams(query, clickData)

  try {
    if (navigateTo.paramsJson.trim()) {
      const extraParams = JSON.parse(navigateTo.paramsJson) as unknown
      if (!isRecord(extraParams)) throw new TypeError('额外参数必须是 JSON 对象')
      appendSimpleParams(query, extraParams)
    }
  } catch (error) {
    ElMessage.error(`跳转参数解析失败：${error instanceof Error ? error.message : String(error)}`)
    return
  }
  navigateToScreen(navigateTo.screenId, query)
}

function handleScreenChange(screenId: string): void {
  navigateToScreen(screenId, { ...screenQuery.value, screenId: '' })
}

async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (error) {
    ElMessage.warning(`无法切换全屏：${error instanceof Error ? error.message : String(error)}`)
  }
}

provide(navigateToScreenKey, navigateToScreen)
provide(screenQueryKey, screenQuery)

watch(() => route.query.screenId, selectCurrentScreen)

onMounted(() => {
  updateViewportSize()
  window.addEventListener('resize', updateViewportSize)
  void loadScreens()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateViewportSize)
})
</script>

<template>
  <div ref="viewportRef" class="big-screen-display">
    <AppLoading :visible="loading" text="正在加载大屏..." />

    <div v-if="!loading && currentScreen" class="screen-stage" :style="stageStyle">
      <BigScreenRenderer
        :key="currentScreen.id"
        :screen="currentScreen"
        :show-empty-placeholder="false"
        :style="rendererStyle"
        @navigate="handleNavigate"
      />
    </div>

    <div v-else-if="!loading" class="display-empty">
      <el-result
        icon="info"
        :title="loadError ? '大屏加载失败' : '暂无可展示的大屏'"
        :sub-title="loadError || '请先在配置页发布并启用大屏'"
      >
        <template #extra>
          <el-button type="primary" @click="router.push('/big-screen/config')">返回大屏配置</el-button>
          <el-button @click="loadScreens">重新加载</el-button>
        </template>
      </el-result>
    </div>

    <div v-if="currentScreen" class="display-toolbar">
      <el-select
        v-if="screenList.length > 1"
        :model-value="currentScreen.id"
        size="small"
        aria-label="切换大屏"
        @change="handleScreenChange"
      >
        <el-option v-for="screen in screenList" :key="screen.id" :label="screen.name" :value="screen.id" />
      </el-select>
      <el-tooltip content="刷新配置" placement="bottom">
        <el-button :icon="Refresh" circle @click="loadScreens" />
      </el-tooltip>
      <el-tooltip content="切换全屏" placement="bottom">
        <el-button :icon="FullScreen" circle @click="toggleFullscreen" />
      </el-tooltip>
      <el-tooltip content="返回配置" placement="bottom">
        <el-button :icon="Back" circle @click="router.push('/big-screen/config')" />
      </el-tooltip>
    </div>
  </div>
</template>

<style scoped>
.big-screen-display {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 120%, rgb(12 27 48 / 80%) 0%, transparent 55%),
    #04060a;
}

.screen-stage {
  position: absolute;
  top: 50%;
  left: 50%;
  /* clip 不创建滚动容器，避免点击缩放画布中的按钮时浏览器自动滚动舞台 */
  overflow: clip;
  border: 1px solid rgb(64 158 255 / 16%);
  transform: translate(-50%, -50%);
  box-shadow:
    0 0 60px rgb(0 0 0 / 45%),
    0 0 80px rgb(64 158 255 / 8%);
}

.display-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: #0a0f1a;
}

.display-toolbar {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 20;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  opacity: 0.25;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 10px;
  background: rgb(8 15 28 / 82%);
  backdrop-filter: blur(8px);
  transition: opacity 0.2s ease;
}

.display-toolbar:hover,
.display-toolbar:focus-within {
  opacity: 1;
}

.display-toolbar .el-select {
  width: 180px;
}

.display-toolbar .el-button + .el-button {
  margin-left: 0;
}

@media (prefers-reduced-motion: reduce) {
  .display-toolbar {
    transition: none;
  }
}
</style>
