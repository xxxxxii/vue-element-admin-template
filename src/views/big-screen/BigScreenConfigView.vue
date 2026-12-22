<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, type CSSProperties } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Bottom, Box, Close, CopyDocument, LocationInformation, Plus, Top } from '@element-plus/icons-vue'

import AppLoading from '@/components/AppLoading.vue'
import BigScreenRenderer from './components/BigScreenRenderer.vue'
import {
  customComponents,
  loadCustomComponents,
  presetComponents,
  resolveScreenComponent,
  type CustomComponentDefinition,
  type PresetComponentDefinition,
} from './component-registry'
import { bigScreenModeLabel } from './config'
import { withAlpha } from './color'
import {
  getBooleanOption,
  getComponentOptions,
  getNumberOption,
  getOptionValue,
  getStringOption,
  resetComponentOptions,
  setOptionValue,
} from './component-options'
import {
  cloneBigScreen,
  createBigScreen,
  createDataSource,
  createDefaultZones,
  createHeaderZone,
  createId,
  createNavigateTo,
  createVersionFromCurrent,
  getScreenVersion,
  getTemplateZoneCount,
  layoutTemplates,
  markVersionEnabled,
  markVersionPublished,
  nextVersionName,
  normalizeScreens,
  removeScreenVersion,
  switchScreenVersion,
  syncCurrentVersion,
} from './model'
import { bigScreenRepository } from './repository'
import type {
  BigScreen,
  ScreenComponent,
  ScreenNavigate,
  ScreenNavigatePayload,
  ScreenTemplate,
  ScreenVersion,
  ScreenZone,
} from './types'

type ComponentDefinition = PresetComponentDefinition | CustomComponentDefinition
type SelectedZoneType = 'header' | 'body' | 'map'

const DISPLAY_ROUTE = '/big-screen-display'
const DRAG_MIME = 'application/x-big-screen-component'

const router = useRouter()
const loading = ref(false)
const saving = ref(false)
const screenList = ref<BigScreen[]>([])
const currentScreenId = ref('')
const draft = ref<BigScreen | null>(null)
const selectedZoneType = ref<SelectedZoneType>('body')
const selectedZoneIndex = ref(0)
const customSearchKey = ref('')
const previewVisible = ref(false)
const previewReady = ref(false)
const previewScreen = ref<BigScreen | null>(null)
const versionDialogVisible = ref(false)
const importInputRef = ref<HTMLInputElement | null>(null)

const currentVersion = computed<ScreenVersion | null>(() =>
  draft.value ? getScreenVersion(draft.value, draft.value.version) : null,
)

const filteredCustomComponents = computed(() => {
  const keyword = customSearchKey.value.trim().toLocaleLowerCase()
  if (!keyword) return customComponents.value
  return customComponents.value.filter(
    (component) =>
      component.label.toLocaleLowerCase().includes(keyword) ||
      component.name.toLocaleLowerCase().includes(keyword),
  )
})

const selectedZone = computed<ScreenZone | null>(() => {
  if (selectedZoneType.value !== 'body') return null
  return draft.value?.zones[selectedZoneIndex.value] ?? null
})

const selectedComponents = computed<ScreenComponent[]>(() => {
  if (!draft.value) return []
  if (selectedZoneType.value === 'header') {
    return draft.value.headerZone.component ? [draft.value.headerZone.component] : []
  }
  if (selectedZoneType.value === 'map') {
    return draft.value.mapZone.component ? [draft.value.mapZone.component] : []
  }
  return selectedZone.value?.components ?? []
})

const selectedZoneLabel = computed(() => {
  if (selectedZoneType.value === 'header') return '头部区域'
  if (selectedZoneType.value === 'map') return '地图背景'
  return `区域 ${selectedZoneIndex.value + 1}`
})

const showCanvasMap = computed(() => {
  const mapZone = draft.value?.mapZone
  if (!mapZone?.component) return false
  return mapZone.config.fullscreen || draft.value?.template === 'map'
})

const headerCanvasStyle = computed<CSSProperties>(() => {
  const config = draft.value?.headerZone.config
  if (config?.heightMode !== 'fixed') return {}
  return { height: `${config.height}px`, minHeight: `${config.height}px`, flex: 'none' }
})

const canvasStyle = computed<CSSProperties>(() => {
  if (!draft.value) return {}
  return { aspectRatio: `${draft.value.screenWidth} / ${draft.value.screenHeight}` }
})

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isDialogCancel(error: unknown): boolean {
  return error === 'cancel' || error === 'close'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function resetSelection(): void {
  selectedZoneType.value = 'body'
  selectedZoneIndex.value = 0
}

function setDraft(screen: BigScreen | null): void {
  draft.value = screen ? cloneBigScreen(screen) : null
  currentScreenId.value = screen?.id ?? ''
  previewVisible.value = false
  previewScreen.value = null
  resetSelection()
}

function enforceSingleMainScreen(screens: BigScreen[]): BigScreen[] {
  const result = screens.map(cloneBigScreen)
  let mainScreenFound = false
  for (const screen of result) {
    if (!screen.isMainScreen) continue
    if (mainScreenFound) screen.isMainScreen = false
    else mainScreenFound = true
  }
  return result
}

function handleScreenChange(screenId: string): void {
  const screen = screenList.value.find((item) => item.id === screenId)
  if (screen) setDraft(screen)
}

function collectScreens(): BigScreen[] | null {
  const screens = screenList.value.map(cloneBigScreen)
  if (!draft.value) return screens

  const name = draft.value.name.trim()
  if (!name) {
    ElMessage.warning('大屏名称不能为空')
    return null
  }
  if (screens.some((screen) => screen.id !== draft.value?.id && screen.name.trim() === name)) {
    ElMessage.warning('大屏名称已存在')
    return null
  }

  const snapshot = cloneBigScreen(draft.value)
  snapshot.name = name
  syncCurrentVersion(snapshot)
  if (snapshot.isMainScreen) {
    for (const screen of screens) screen.isMainScreen = false
  }

  const index = screens.findIndex((screen) => screen.id === snapshot.id)
  if (index === -1) screens.push(snapshot)
  else screens[index] = snapshot
  return screens
}

/** 把当前草稿写回列表（主屏只保留一个），用于版本状态变化后同步下拉/跳转数据 */
function replaceDraftInList(): void {
  if (!draft.value) return
  const snapshot = cloneBigScreen(draft.value)
  const index = screenList.value.findIndex((item) => item.id === snapshot.id)
  const screens =
    index === -1
      ? [...screenList.value, snapshot]
      : screenList.value.map((item) => (item.id === snapshot.id ? snapshot : item))
  screenList.value = enforceSingleMainScreen(screens)
}

async function runPersist(action: () => Promise<boolean>, successMessage: string): Promise<boolean> {
  saving.value = true
  try {
    const synced = await action()
    if (synced) ElMessage.success(successMessage)
    else ElMessage.warning(`${successMessage}，已保存到本地缓存，但未能同步 screens.json`)
    return true
  } catch (error) {
    ElMessage.error(`保存失败：${getErrorMessage(error)}`)
    return false
  } finally {
    saving.value = false
  }
}

async function handleNewScreen(): Promise<void> {
  let name: string
  try {
    const result = await ElMessageBox.prompt('请输入大屏名称', '新建大屏', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '请输入非空且唯一的名称',
      inputValidator: (value: string) => {
        const normalizedName = value?.trim() ?? ''
        if (!normalizedName) return '大屏名称不能为空'
        if (screenList.value.some((screen) => screen.name.trim() === normalizedName)) {
          return '大屏名称已存在'
        }
        return true
      },
    })
    name = result.value.trim()
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error))
    return
  }

  const screen = createBigScreen(name)
  screenList.value = [...screenList.value, cloneBigScreen(screen)]
  setDraft(screen)
  await runPersist(() => bigScreenRepository.createScreen(cloneBigScreen(screen)), '新建大屏成功')
}

async function handleDeleteScreen(): Promise<void> {
  if (!draft.value) return
  try {
    await ElMessageBox.confirm(`确定删除大屏「${draft.value.name}」吗？此操作不可恢复。`, '删除确认', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error))
    return
  }

  const deletedId = draft.value.id
  const screens = screenList.value.filter((screen) => screen.id !== deletedId)
  screenList.value = screens
  setDraft(screens[0] ?? null)
  await runPersist(() => bigScreenRepository.deleteScreen(deletedId), '删除成功')
}

async function handleSave(): Promise<void> {
  if (!draft.value) {
    ElMessage.warning('请先选择或新建大屏')
    return
  }
  const screens = collectScreens()
  if (!screens) return
  screenList.value = screens
  const snapshot = screens.find((screen) => screen.id === draft.value?.id)
  if (!snapshot) return
  await runPersist(() => bigScreenRepository.updateScreen(snapshot), '配置保存成功')
}

function handleVersionChange(version: string): void {
  if (!draft.value) return
  switchScreenVersion(draft.value, version)
  resetSelection()
}

function openVersionDialog(): void {
  if (!draft.value) return
  syncCurrentVersion(draft.value)
  versionDialogVisible.value = true
}

async function handleCreateVersion(): Promise<void> {
  if (!draft.value) return
  let versionName: string
  try {
    const result = await ElMessageBox.prompt('请输入新版本号，创建后基于当前编辑内容复制', '新建版本', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: nextVersionName(draft.value.versions),
      inputValidator: (value: string) => {
        const normalized = value?.trim() ?? ''
        if (!normalized) return '版本号不能为空'
        if (!/^[\w.-]{1,20}$/.test(normalized)) return '仅支持字母、数字、点、下划线和中划线（1-20 个字符）'
        if (draft.value?.versions.some((item) => item.version === normalized)) return '版本号已存在'
        return true
      },
    })
    versionName = result.value.trim()
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error))
    return
  }

  createVersionFromCurrent(draft.value, versionName)
  switchScreenVersion(draft.value, versionName)
  replaceDraftInList()
  resetSelection()
  ElMessage.success(`已创建版本 ${versionName}，编辑后请保存并发布`)
}

function handleEditVersion(version: string): void {
  if (!draft.value) return
  switchScreenVersion(draft.value, version)
  resetSelection()
  versionDialogVisible.value = false
}

async function publishVersion(version: string): Promise<void> {
  if (!draft.value) return
  markVersionPublished(draft.value, version)
  replaceDraftInList()
  await runPersist(
    () => bigScreenRepository.publishVersion(cloneBigScreen(draft.value!), version),
    `版本 ${version} 已发布并启用`,
  )
}

async function enableVersion(version: string): Promise<void> {
  if (!draft.value) return
  if (!markVersionEnabled(draft.value, version)) {
    ElMessage.warning(`版本 ${version} 尚未发布，请先发布`)
    return
  }
  replaceDraftInList()
  await runPersist(
    () => bigScreenRepository.enableVersion(cloneBigScreen(draft.value!), version),
    `已启用版本 ${version}`,
  )
}

async function removeVersion(version: string): Promise<void> {
  if (!draft.value) return
  if (draft.value.versions.length <= 1) {
    ElMessage.warning('至少保留一个版本')
    return
  }
  try {
    await ElMessageBox.confirm(`确定删除版本「${version}」吗？`, '删除版本', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error))
    return
  }

  if (!removeScreenVersion(draft.value, version)) return
  replaceDraftInList()
  resetSelection()
  await runPersist(
    () => bigScreenRepository.updateScreen(cloneBigScreen(draft.value!)),
    `版本 ${version} 已删除`,
  )
}

async function handlePublish(): Promise<void> {
  if (!draft.value) return
  await publishVersion(draft.value.version)
}

function formatTime(value?: string): string {
  return value ? new Date(value).toLocaleString() : '—'
}

function selectTemplate(template: ScreenTemplate): void {
  if (!draft.value || draft.value.template === template) return
  const zoneCount = getTemplateZoneCount(template)
  const zones = draft.value.zones.slice(0, zoneCount)
  if (zones.length < zoneCount) zones.push(...createDefaultZones(zoneCount - zones.length))
  draft.value.template = template
  draft.value.zones = zones
  selectedZoneType.value = 'body'
  selectedZoneIndex.value = Math.min(selectedZoneIndex.value, zoneCount - 1)
}

function createScreenComponent(definition: ComponentDefinition): ScreenComponent {
  const base = {
    id: createId('component'),
    label: definition.label,
    dataSource: createDataSource(),
    navigateTo: createNavigateTo(),
  }
  if (definition.isPreset) {
    return {
      ...base,
      type: definition.type,
      icon: definition.icon,
      isPreset: true,
    }
  }
  return {
    ...base,
    name: definition.name,
    isPreset: false,
    width: definition.width ?? null,
  }
}

function handleDragStart(event: DragEvent, definition: ComponentDefinition): void {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData(DRAG_MIME, JSON.stringify(definition))
  event.dataTransfer.setData('text/plain', definition.label)
}

function getDraggedDefinition(event: DragEvent): ComponentDefinition | null {
  const payload = event.dataTransfer?.getData(DRAG_MIME)
  if (!payload) return null
  try {
    const value: unknown = JSON.parse(payload)
    if (!isRecord(value) || typeof value.label !== 'string') return null
    if (
      value.isPreset === true &&
      typeof value.type === 'string' &&
      typeof value.icon === 'string'
    ) {
      return {
        type: value.type,
        label: value.label,
        icon: value.icon,
        isPreset: true,
      }
    }
    if (value.isPreset === false && typeof value.name === 'string') {
      return {
        name: value.name,
        label: value.label,
        isPreset: false,
        ...(typeof value.width === 'number' ? { width: value.width } : {}),
      }
    }
  } catch {
    ElMessage.error('拖拽组件数据无法解析')
  }
  return null
}

function selectHeaderZone(): void {
  selectedZoneType.value = 'header'
}

function selectZone(index: number): void {
  selectedZoneType.value = 'body'
  selectedZoneIndex.value = index
}

function selectMapZone(): void {
  if (!draft.value?.mapZone.component) return
  selectedZoneType.value = 'map'
}

function addMapComponent(): void {
  if (!draft.value) return
  if (!draft.value.mapZone.component) {
    draft.value.mapZone.component = {
      id: createId('component'),
      type: 'map-chart',
      label: '高德地图',
      icon: 'MapLocation',
      isPreset: true,
      dataSource: createDataSource(),
      navigateTo: createNavigateTo(),
      options: {},
    }
  }
  selectedZoneType.value = 'map'
}

function removeMapComponent(): void {
  if (!draft.value) return
  draft.value.mapZone.component = null
  if (selectedZoneType.value === 'map') {
    selectedZoneType.value = 'body'
    selectedZoneIndex.value = 0
  }
}

function handleHeaderDrop(event: DragEvent): void {
  event.preventDefault()
  if (!draft.value) return
  const definition = getDraggedDefinition(event)
  if (!definition) return
  draft.value.headerZone.component = createScreenComponent(definition)
  selectHeaderZone()
}

function handleZoneDrop(event: DragEvent, zoneIndex: number): void {
  event.preventDefault()
  const zone = draft.value?.zones[zoneIndex]
  if (!zone) return
  const definition = getDraggedDefinition(event)
  if (!definition) return
  zone.components.push(createScreenComponent(definition))
  selectZone(zoneIndex)
}

function removeHeaderComponent(): void {
  if (draft.value) draft.value.headerZone.component = null
}

function removeZoneComponent(zoneIndex: number, componentId: string): void {
  const zone = draft.value?.zones[zoneIndex]
  if (!zone) return
  zone.components = zone.components.filter((component) => component.id !== componentId)
}

function moveZoneComponent(componentIndex: number, offset: number): void {
  if (selectedZoneType.value !== 'body') return
  const zone = draft.value?.zones[selectedZoneIndex.value]
  if (!zone) return
  const targetIndex = componentIndex + offset
  if (targetIndex < 0 || targetIndex >= zone.components.length) return

  const nextComponents = [...zone.components]
  const [moved] = nextComponents.splice(componentIndex, 1)
  if (!moved) return
  nextComponents.splice(targetIndex, 0, moved)
  zone.components = nextComponents
}

function duplicateZoneComponent(componentIndex: number): void {
  if (selectedZoneType.value !== 'body') return
  const zone = draft.value?.zones[selectedZoneIndex.value]
  const source = zone?.components[componentIndex]
  if (!zone || !source) return

  const copy = JSON.parse(JSON.stringify(source)) as ScreenComponent
  copy.id = createId('component')
  copy.label = `${source.label} 副本`
  zone.components.splice(componentIndex + 1, 0, copy)
}

function moveComponentToZone(componentIndex: number, targetZoneIndex: number): void {
  if (selectedZoneType.value !== 'body') return
  const currentZoneIndex = selectedZoneIndex.value
  if (targetZoneIndex === currentZoneIndex) return

  const sourceZone = draft.value?.zones[currentZoneIndex]
  const targetZone = draft.value?.zones[targetZoneIndex]
  if (!sourceZone || !targetZone) return

  const [moved] = sourceZone.components.splice(componentIndex, 1)
  if (!moved) return
  targetZone.components.push(moved)
  selectedZoneIndex.value = targetZoneIndex
}

function getZoneLabel(zoneIndex: number): string {
  const title = draft.value?.zones[zoneIndex]?.props.title
  return `区域 ${zoneIndex + 1}${title ? ` · ${title}` : ''}`
}

function getCanvasZoneStyle(zone: ScreenZone): CSSProperties {
  const mapZone = draft.value?.mapZone
  if (!mapZone?.config.fullscreen) return { background: zone.props.background }
  return { background: withAlpha(zone.props.background, mapZone.config.contentOpacity) }
}

const testingDataSourceId = ref('')

async function testDataSource(component: ScreenComponent): Promise<void> {
  const source = component.dataSource
  if (source.type === 'json') {
    if (!source.json.trim()) {
      ElMessage.warning('请先填写 JSON 数据')
      return
    }
    try {
      const parsed: unknown = JSON.parse(source.json)
      ElMessage.success(`JSON 校验通过（${JSON.stringify(parsed).length} 字符）`)
    } catch (error) {
      ElMessage.error(`JSON 格式错误：${getErrorMessage(error)}`)
    }
    return
  }

  if (source.type !== 'api') return
  if (!source.api.trim()) {
    ElMessage.warning('请先填写 API 地址')
    return
  }

  testingDataSourceId.value = component.id
  try {
    const method = source.method || 'GET'
    const response = await fetch(source.api, {
      method,
      headers: { 'Content-Type': 'application/json', ...source.headers },
      ...(method === 'POST' && source.body ? { body: source.body } : {}),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const result: unknown = await response.json()
    const preview = JSON.stringify(result)
    void ElMessageBox.alert(preview.length > 600 ? `${preview.slice(0, 600)}...` : preview, '接口返回预览', {
      confirmButtonText: '知道了',
    }).catch(() => undefined)
  } catch (error) {
    ElMessage.error(`接口请求失败：${getErrorMessage(error)}`)
  } finally {
    testingDataSourceId.value = ''
  }
}

async function handleClear(): Promise<void> {
  if (!draft.value) return
  try {
    await ElMessageBox.confirm('确定清空当前大屏的头部和全部区域组件吗？', '清空确认', {
      confirmButtonText: '清空',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error))
    return
  }
  draft.value.zones = createDefaultZones(getTemplateZoneCount(draft.value.template))
  draft.value.headerZone = createHeaderZone()
  resetSelection()
  ElMessage.success('当前画布已清空')
}

function handlePreview(): void {
  if (!draft.value) return
  previewReady.value = false
  previewScreen.value = cloneBigScreen(draft.value)
  previewVisible.value = true
}

function parseNavigationParams(paramsJson: string): Record<string, string> {
  if (!paramsJson.trim()) return {}
  const parsed: unknown = JSON.parse(paramsJson)
  if (!isRecord(parsed)) throw new TypeError('额外参数必须是 JSON 对象')
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => {
      if (typeof value === 'string') return [key, value]
      if (value !== null && typeof value === 'object') return [key, JSON.stringify(value) ?? '']
      return [key, value === null ? '' : String(value)]
    }),
  )
}

async function navigateFromConfig(navigateTo: ScreenNavigate, clickData?: unknown): Promise<void> {
  if (!navigateTo.screenId) {
    ElMessage.warning('请先选择目标大屏')
    return
  }
  const target = screenList.value.find(
    (screen) => screen.id === navigateTo.screenId || screen.name === navigateTo.screenId,
  )
  if (!target) {
    ElMessage.warning(`未找到目标大屏：${navigateTo.screenId}`)
    return
  }

  try {
    const query: Record<string, string> = {
      ...parseNavigationParams(navigateTo.paramsJson),
      screenId: target.id,
    }
    if (navigateTo.passClickData && clickData !== undefined) {
      const serializedClickData = JSON.stringify(clickData)
      if (serializedClickData !== undefined) query.clickData = serializedClickData
    }
    await router.push({ path: DISPLAY_ROUTE, query })
  } catch (error) {
    ElMessage.error(`跳转参数无效：${getErrorMessage(error)}`)
  }
}

function testNavigateTo(navigateTo: ScreenNavigate): void {
  void navigateFromConfig(navigateTo)
}

function handlePreviewNavigate(payload: ScreenNavigatePayload): void {
  void navigateFromConfig(payload.navigateTo, payload.clickData)
}

function openDisplayWindow(): void {
  if (!draft.value) return
  const route = router.resolve({
    path: DISPLAY_ROUTE,
    query: { screenId: draft.value.id },
  })
  window.open(route.href, '_blank', 'noopener,noreferrer')
}

function handleExport(): void {
  const screens = collectScreens()
  if (!screens) return
  const blob = new Blob([JSON.stringify(screens, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'screens.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  ElMessage.success('配置已导出')
}

function triggerImport(): void {
  importInputRef.value?.click()
}

async function handleImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  try {
    const parsed: unknown = JSON.parse(await file.text())
    if (!Array.isArray(parsed)) throw new TypeError('导入文件必须包含大屏配置数组')
    const screens = enforceSingleMainScreen(normalizeScreens(parsed))
    const names = new Set<string>()
    for (const screen of screens) {
      screen.name = screen.name.trim()
      if (!screen.name) throw new TypeError('导入配置中存在空的大屏名称')
      if (names.has(screen.name)) throw new TypeError(`导入配置中存在重复名称：${screen.name}`)
      names.add(screen.name)
    }

    screenList.value = screens
    setDraft(screens[0] ?? null)
    await runPersist(() => bigScreenRepository.replaceScreens(screens), '配置导入成功')
  } catch (error) {
    ElMessage.error(`导入失败：${getErrorMessage(error)}`)
  } finally {
    input.value = ''
  }
}

function handleSaveShortcut(event: KeyboardEvent): void {
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return
  event.preventDefault()
  if (!saving.value && draft.value) void handleSave()
}

onMounted(async () => {
  window.addEventListener('keydown', handleSaveShortcut)
  loading.value = true
  try {
    const [, loadedScreens] = await Promise.all([
      loadCustomComponents(),
      bigScreenRepository.loadScreens(),
    ])
    const screens = enforceSingleMainScreen(loadedScreens)
    screenList.value = screens
    setDraft(screens[0] ?? null)
  } catch (error) {
    screenList.value = []
    setDraft(null)
    ElMessage.error(`加载大屏配置失败：${getErrorMessage(error)}`)
  } finally {
    loading.value = false
  }
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleSaveShortcut)
})
</script>

<template>
  <div class="big-screen-config">
    <AppLoading :visible="loading" :fullscreen="false" />
    <section class="panel screen-settings">
      <div class="screen-primary-row">
        <div class="field-inline screen-selector">
          <span class="field-label">选择大屏</span>
          <el-select
            v-model="currentScreenId"
            placeholder="请选择大屏"
            :disabled="screenList.length === 0"
            @change="handleScreenChange"
          >
            <el-option v-for="screen in screenList" :key="screen.id" :label="screen.name" :value="screen.id" />
          </el-select>
        </div>
        <div v-if="draft" class="field-inline screen-name-field">
          <span class="field-label">名称</span>
          <el-input v-model="draft.name" maxlength="50" placeholder="大屏名称" />
        </div>
        <div class="screen-actions">
          <el-tag class="mode-tag" type="info" effect="plain" title="大屏数据来源模式">
            {{ bigScreenModeLabel }}
          </el-tag>
          <el-button type="primary" @click="handleNewScreen">新建大屏</el-button>
          <el-button type="danger" plain :disabled="!draft" @click="handleDeleteScreen">删除</el-button>
          <el-button @click="triggerImport">导入 JSON</el-button>
          <el-button :disabled="!draft && screenList.length === 0" @click="handleExport">导出 JSON</el-button>
        </div>
      </div>

      <div v-if="draft" class="screen-secondary-row">
        <div class="field-inline compact-field">
          <span class="field-label">版本</span>
          <el-select
            :model-value="draft.version"
            :disabled="draft.versions.length <= 1"
            @change="handleVersionChange"
          >
            <el-option
              v-for="version in draft.versions"
              :key="version.version"
              :label="version.version"
              :value="version.version"
            />
          </el-select>
        </div>
        <div class="field-inline">
          <span class="field-label">主屏</span>
          <el-switch v-model="draft.isMainScreen" inline-prompt active-text="是" inactive-text="否" />
          <span class="field-hint">保存后仅保留一个主屏</span>
        </div>
        <div class="field-inline screen-size-field">
          <span class="field-label">尺寸</span>
          <el-input-number v-model="draft.screenWidth" :min="800" :max="7680" :step="100" controls-position="right" />
          <span class="size-separator">×</span>
          <el-input-number v-model="draft.screenHeight" :min="600" :max="4320" :step="100" controls-position="right" />
          <span class="field-hint">px</span>
        </div>
        <el-tag :type="currentVersion?.published ? 'success' : 'info'" effect="dark">
          {{ currentVersion?.published ? (currentVersion.enabled ? '已发布 · 启用中' : '已发布') : '草稿' }}
        </el-tag>
        <el-button type="success" :loading="saving" @click="handlePublish">
          {{ currentVersion?.published ? '重新发布' : '发布并启用' }}
        </el-button>
        <el-button @click="openVersionDialog">版本管理</el-button>
      </div>
    </section>

    <section v-if="draft" class="panel template-settings">
      <div class="section-heading">
        <span>布局模板</span>
        <span class="section-subtitle">切换布局会保留可复用的区域配置</span>
      </div>
      <div class="template-options">
        <button
          v-for="template in layoutTemplates"
          :key="template.id"
          type="button"
          class="template-option"
          :class="{ active: draft.template === template.id }"
          @click="selectTemplate(template.id)"
        >
          <span class="template-preview grid-layout" :class="`grid-${template.id}`">
            <span v-for="index in template.zoneCount" :key="index" class="template-cell"></span>
          </span>
          <span class="template-name">{{ template.name }}</span>
        </button>
      </div>
    </section>

    <div v-if="draft" class="config-body">
      <aside class="panel component-panel">
        <div class="panel-title">预设组件</div>
        <div class="component-list">
          <div
            v-for="component in presetComponents"
            :key="component.type"
            class="component-item"
            draggable="true"
            @dragstart="handleDragStart($event, component)"
          >
            <el-icon :size="20"><component :is="component.icon" /></el-icon>
            <span>{{ component.label }}</span>
          </div>
        </div>

        <div class="panel-title custom-panel-title">自定义组件</div>
        <el-input v-model="customSearchKey" placeholder="搜索名称或组件" clearable />
        <div class="component-list custom-component-list">
          <div
            v-for="component in filteredCustomComponents"
            :key="component.name"
            class="component-item"
            draggable="true"
            @dragstart="handleDragStart($event, component)"
          >
            <el-icon :size="20"><Box /></el-icon>
            <span class="component-label">{{ component.label }}</span>
            <span class="component-badge">自定义</span>
          </div>
          <div v-if="filteredCustomComponents.length === 0" class="component-empty">
            <template v-if="customComponents.length === 0">
              暂无自定义组件
              <span class="component-empty-hint">在 src/views/big-screen/custom 添加 .vue 后自动加载</span>
            </template>
            <template v-else>没有匹配的组件</template>
          </div>
        </div>
        <div class="panel-title custom-panel-title">地图背景</div>
        <div class="map-panel">
          <template v-if="draft.mapZone.component">
            <div class="map-panel-info">
              <el-icon><LocationInformation /></el-icon>
              <span class="map-panel-name">{{ draft.mapZone.component.label }}</span>
              <span class="component-badge">
                {{ draft.mapZone.config.fullscreen ? '全屏' : '居中' }}
              </span>
            </div>
            <div class="map-panel-actions">
              <el-button size="small" @click="selectMapZone">配置</el-button>
              <el-button size="small" type="danger" plain @click="removeMapComponent">移除</el-button>
            </div>
            <div v-if="!showCanvasMap" class="map-panel-hint">
              当前布局不显示地图，请切换「全屏地图」布局或开启全屏背景
            </div>
          </template>
          <el-button v-else class="map-add-button" size="small" type="primary" plain @click="addMapComponent">
            添加地图背景
          </el-button>
          <div class="map-panel-hint">居中时中间上方/下方可放置组件，也可铺满画布作为全屏背景</div>
        </div>

        <div class="drag-tip">拖拽组件到头部或指定区域</div>
      </aside>

      <main class="canvas-area">
        <div class="panel canvas-toolbar">
          <div>
            <div class="canvas-title">{{ draft.name }}</div>
            <div class="canvas-meta">{{ draft.screenWidth }} × {{ draft.screenHeight }} · {{ draft.version }}</div>
          </div>
          <div class="canvas-actions">
            <el-button type="primary" :loading="saving" title="保存（Ctrl/⌘ + S）" @click="handleSave">保存</el-button>
            <el-button @click="handlePreview">预览</el-button>
            <el-button type="danger" plain @click="handleClear">清空</el-button>
            <el-button type="warning" plain @click="openDisplayWindow">新窗口展示</el-button>
          </div>
        </div>

        <div class="canvas-scroll">
          <div class="layout-canvas" :style="canvasStyle">
            <div
              class="canvas-header-zone"
              :class="{
                selected: selectedZoneType === 'header',
                'has-component': draft.headerZone.component,
                'no-padding': draft.headerZone.config.noPadding,
              }"
              :style="headerCanvasStyle"
              @click="selectHeaderZone"
              @dragover.prevent
              @drop="handleHeaderDrop"
            >
              <template v-if="draft.headerZone.component">
                <div class="canvas-component header-component">
                  <component
                    :is="resolveScreenComponent(draft.headerZone.component)"
                    v-if="resolveScreenComponent(draft.headerZone.component)"
                    :title="draft.headerZone.component.label"
                    :data-source="draft.headerZone.component.dataSource"
                    :options="draft.headerZone.component.options"
                  />
                  <div v-else class="component-placeholder">{{ draft.headerZone.component.label }}</div>
                  <el-button
                    class="remove-component"
                    type="danger"
                    size="small"
                    circle
                    title="移除头部组件"
                    @click.stop="removeHeaderComponent"
                  >
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>
              </template>
              <div v-else class="zone-empty">
                <el-icon><Plus /></el-icon>
                <span>头部区域 · 拖拽一个组件到此处</span>
              </div>
            </div>

            <div
              v-if="showCanvasMap && draft.mapZone.component"
              class="canvas-map-layer"
              :class="{
                'is-fullscreen': draft.mapZone.config.fullscreen,
                'is-center': !draft.mapZone.config.fullscreen,
                selected: selectedZoneType === 'map',
              }"
              :style="{ opacity: draft.mapZone.config.opacity }"
              @click.stop="selectMapZone"
            >
              <component
                :is="resolveScreenComponent(draft.mapZone.component)"
                v-if="resolveScreenComponent(draft.mapZone.component)"
                :options="{ ...draft.mapZone.component.options, roam: false }"
              />
              <span class="canvas-map-caption">地图背景 · 点击配置</span>
            </div>

            <div v-if="draft.mapZone.component" class="canvas-map-toolbar">
              <span>{{ draft.mapZone.config.fullscreen ? '全屏地图' : '居中地图' }}</span>
              <el-button link size="small" @click="selectMapZone">配置地图</el-button>
            </div>

            <div class="canvas-zones grid-layout" :class="`grid-${draft.template}`">
              <section
                v-for="(zone, zoneIndex) in draft.zones"
                :key="zoneIndex"
                class="canvas-zone"
                :class="{
                  selected: selectedZoneType === 'body' && selectedZoneIndex === zoneIndex,
                  'has-component': zone.components.length > 0,
                }"
                :style="getCanvasZoneStyle(zone)"
                @click="selectZone(zoneIndex)"
                @dragover.prevent
                @drop="handleZoneDrop($event, zoneIndex)"
              >
                <div class="zone-caption">
                  区域 {{ zoneIndex + 1 }}<template v-if="zone.props.title"> · {{ zone.props.title }}</template>
                </div>
                <div v-if="zone.components.length > 0" class="zone-components">
                  <div v-for="component in zone.components" :key="component.id" class="canvas-component">
                    <component
                      :is="resolveScreenComponent(component)"
                      v-if="resolveScreenComponent(component)"
                      :title="component.label"
                      :data-source="component.dataSource"
                      :options="component.options"
                    />
                    <div v-else class="component-placeholder">{{ component.label }}</div>
                    <el-button
                      class="remove-component"
                      type="danger"
                      size="small"
                      circle
                      title="移除组件"
                      @click.stop="removeZoneComponent(zoneIndex, component.id)"
                    >
                      <el-icon><Close /></el-icon>
                    </el-button>
                  </div>
                </div>
                <div v-else class="zone-empty">
                  <el-icon><Plus /></el-icon>
                  <span>拖拽组件到此处，可添加多个</span>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <aside class="panel property-panel">
        <div class="panel-title">属性配置</div>
        <div class="selected-zone-label">
          {{ selectedZoneLabel }}
        </div>

        <el-form label-position="top" size="small">
          <template v-if="selectedZoneType === 'header'">
            <el-form-item label="头部边距">
              <el-switch
                v-model="draft.headerZone.config.noPadding"
                active-text="无边距"
                inactive-text="保留边距"
              />
            </el-form-item>
            <el-form-item label="高度模式">
              <el-select v-model="draft.headerZone.config.heightMode">
                <el-option label="自适应" value="auto" />
                <el-option label="固定高度" value="fixed" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="draft.headerZone.config.heightMode === 'fixed'" label="固定高度（px）">
              <el-input-number v-model="draft.headerZone.config.height" :min="40" :max="600" :step="10" />
            </el-form-item>
          </template>

          <template v-else-if="selectedZoneType === 'map'">
            <el-form-item label="展示方式">
              <el-radio-group v-model="draft.mapZone.config.fullscreen">
                <el-radio-button :value="false">居中展示</el-radio-button>
                <el-radio-button :value="true">全屏背景</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="地图透明度">
              <el-slider v-model="draft.mapZone.config.opacity" :min="0.2" :max="1" :step="0.05" />
            </el-form-item>
            <el-form-item v-if="draft.mapZone.config.fullscreen" label="其他组件背景透明度">
              <el-slider v-model="draft.mapZone.config.contentOpacity" :min="0.2" :max="1" :step="0.05" />
            </el-form-item>
            <div class="field-hint map-property-hint">
              居中展示仅对「全屏地图」布局生效，中间上方/下方可放置组件；全屏背景会铺满画布并置于所有区域下方，透明度只影响区域背景。地图基于 MapLibre + OpenStreetMap，无需 Key，可在组件配置中切换区域、底图样式、区域面与边界图层及 3D 视角。
            </div>
          </template>

          <template v-else-if="selectedZone">
            <el-form-item label="区域标题">
              <el-input v-model="selectedZone.props.title" maxlength="20" placeholder="留空则不显示标题" />
            </el-form-item>
            <el-form-item label="区域背景色">
              <div class="color-field">
                <el-color-picker v-model="selectedZone.props.background" />
                <el-input v-model="selectedZone.props.background" placeholder="#1a1a2e" />
              </div>
            </el-form-item>

            <section class="property-section">
              <div class="property-section-title">区域跳转</div>
              <el-form-item label="目标大屏">
                <el-select v-model="selectedZone.props.navigateTo.screenId" placeholder="不跳转" clearable>
                  <el-option
                    v-for="screen in screenList"
                    :key="screen.id"
                    :label="screen.name"
                    :value="screen.id"
                    :disabled="screen.id === draft.id"
                  />
                </el-select>
              </el-form-item>
              <template v-if="selectedZone.props.navigateTo.screenId">
                <el-form-item label="传递点击数据">
                  <el-switch v-model="selectedZone.props.navigateTo.passClickData" />
                </el-form-item>
                <el-form-item label="额外 JSON 参数">
                  <el-input
                    v-model="selectedZone.props.navigateTo.paramsJson"
                    type="textarea"
                    :rows="3"
                    placeholder='{"key":"value"}'
                  />
                </el-form-item>
                <el-button type="primary" plain @click="testNavigateTo(selectedZone.props.navigateTo)">
                  测试区域跳转
                </el-button>
              </template>
            </section>
          </template>

          <section v-if="selectedComponents.length > 0" class="property-section component-property-section">
            <div class="property-section-title">组件配置</div>
            <div v-for="(component, componentIndex) in selectedComponents" :key="component.id" class="component-properties">
              <div class="component-properties-title">
                <span class="component-name" :title="component.label">{{ component.label }}</span>
                <span class="component-toolbar">
                  <template v-if="selectedZoneType === 'body'">
                    <el-tooltip content="上移" placement="top">
                      <el-button
                        link
                        size="small"
                        :icon="Top"
                        :disabled="componentIndex === 0"
                        @click="moveZoneComponent(componentIndex, -1)"
                      />
                    </el-tooltip>
                    <el-tooltip content="下移" placement="top">
                      <el-button
                        link
                        size="small"
                        :icon="Bottom"
                        :disabled="componentIndex === selectedComponents.length - 1"
                        @click="moveZoneComponent(componentIndex, 1)"
                      />
                    </el-tooltip>
                    <el-tooltip content="复制组件" placement="top">
                      <el-button link size="small" :icon="CopyDocument" @click="duplicateZoneComponent(componentIndex)" />
                    </el-tooltip>
                  </template>
                  <span class="component-index">#{{ componentIndex + 1 }}</span>
                </span>
              </div>

              <el-form-item v-if="selectedZoneType === 'body' && draft.zones.length > 1" label="所在区域">
                <el-select
                  :model-value="selectedZoneIndex"
                  @change="moveComponentToZone(componentIndex, Number($event))"
                >
                  <el-option
                    v-for="(zone, zoneIndex) in draft.zones"
                    :key="zoneIndex"
                    :label="getZoneLabel(zoneIndex)"
                    :value="zoneIndex"
                  />
                </el-select>
              </el-form-item>

              <section v-if="getComponentOptions(component).length > 0" class="component-option-section">
                <div class="component-option-head">
                  <span>展示配置</span>
                  <el-button link size="small" @click="resetComponentOptions(component)">恢复默认</el-button>
                </div>
                <el-form-item
                  v-for="option in getComponentOptions(component)"
                  :key="option.key"
                  :label="option.label"
                >
                  <el-switch
                    v-if="option.type === 'switch'"
                    :model-value="getBooleanOption(component, option)"
                    @update:model-value="setOptionValue(component, option, Boolean($event))"
                  />
                  <el-input-number
                    v-else-if="option.type === 'number'"
                    :model-value="getNumberOption(component, option)"
                    :min="option.min"
                    :max="option.max"
                    :step="option.step ?? 1"
                    @update:model-value="setOptionValue(component, option, Number($event ?? 0))"
                  />
                  <el-select
                    v-else-if="option.type === 'select'"
                    :model-value="getOptionValue(component, option)"
                    @update:model-value="setOptionValue(component, option, $event)"
                  >
                    <el-option
                      v-for="choice in option.choices ?? []"
                      :key="String(choice.value)"
                      :label="choice.label"
                      :value="choice.value"
                    />
                  </el-select>
                  <div v-else-if="option.type === 'color'" class="color-field">
                    <el-color-picker
                      :model-value="getStringOption(component, option) || undefined"
                      @update:model-value="setOptionValue(component, option, String($event ?? ''))"
                    />
                    <el-input
                      :model-value="getStringOption(component, option)"
                      :placeholder="option.placeholder"
                      @update:model-value="setOptionValue(component, option, String($event))"
                    />
                  </div>
                  <el-input
                    v-else
                    :model-value="getStringOption(component, option)"
                    :type="option.type === 'textarea' ? 'textarea' : 'text'"
                    :rows="option.type === 'textarea' ? 3 : undefined"
                    :placeholder="option.placeholder"
                    @update:model-value="setOptionValue(component, option, String($event))"
                  />
                  <div v-if="option.hint" class="field-hint option-hint">{{ option.hint }}</div>
                </el-form-item>
              </section>

              <template v-if="selectedZoneType !== 'map'">
                <el-form-item label="数据源">
                  <el-radio-group v-model="component.dataSource.type">
                  <el-radio-button value="mock">Mock</el-radio-button>
                  <el-radio-button value="json">JSON</el-radio-button>
                  <el-radio-button value="api">API</el-radio-button>
                </el-radio-group>
              </el-form-item>
              <el-form-item v-if="component.dataSource.type === 'json'" label="JSON 数据">
                <el-input
                  v-model="component.dataSource.json"
                  type="textarea"
                  :rows="5"
                  placeholder='{"xAxis":[],"series":[]}'
                />
              </el-form-item>
              <template v-if="component.dataSource.type === 'api'">
                <el-form-item label="API 地址">
                  <el-input v-model="component.dataSource.api" placeholder="https://example.com/api/data" />
                </el-form-item>
                <el-form-item label="请求方式">
                  <el-select v-model="component.dataSource.method">
                    <el-option label="GET" value="GET" />
                    <el-option label="POST" value="POST" />
                  </el-select>
                </el-form-item>
                <el-form-item v-if="component.dataSource.method === 'POST'" label="POST Body（JSON）">
                  <el-input v-model="component.dataSource.body" type="textarea" :rows="3" placeholder='{"key":"value"}' />
                </el-form-item>
              </template>
              <el-form-item label="定时刷新（秒，0 为不刷新）">
                <el-input-number v-model="component.dataSource.refreshInterval" :min="0" :max="3600" />
              </el-form-item>
              <el-form-item v-if="component.dataSource.type !== 'mock'" label="数据源调试">
                <el-button size="small" :loading="testingDataSourceId === component.id" @click="testDataSource(component)">
                  测试数据源
                </el-button>
              </el-form-item>
              </template>

              <template v-if="selectedZoneType !== 'map'">
                <div class="component-navigate-title">
                组件跳转
                <span v-if="selectedZoneType === 'body'">覆盖区域配置</span>
                </div>
              <el-form-item label="目标大屏">
                <el-select
                  v-model="component.navigateTo.screenId"
                  :placeholder="selectedZoneType === 'body' ? '使用区域配置' : '不跳转'"
                  clearable
                >
                  <el-option
                    v-for="screen in screenList"
                    :key="screen.id"
                    :label="screen.name"
                    :value="screen.id"
                    :disabled="screen.id === draft.id"
                  />
                </el-select>
              </el-form-item>
              <template v-if="component.navigateTo.screenId">
                <el-form-item label="传递点击数据">
                  <el-switch v-model="component.navigateTo.passClickData" />
                </el-form-item>
                <el-form-item label="额外 JSON 参数">
                  <el-input
                    v-model="component.navigateTo.paramsJson"
                    type="textarea"
                    :rows="2"
                    placeholder='{"key":"value"}'
                  />
                </el-form-item>
                <el-button type="primary" plain @click="testNavigateTo(component.navigateTo)">
                  测试组件跳转
                </el-button>
              </template>
              </template>
            </div>
          </section>
          <el-empty v-else description="当前区域暂无组件" :image-size="64" />
        </el-form>
      </aside>
    </div>

    <section v-else-if="!loading" class="panel empty-screen-state">
      <el-empty description="暂无大屏，请新建大屏或导入配置">
        <el-button type="primary" @click="handleNewScreen">新建大屏</el-button>
        <el-button @click="triggerImport">导入 JSON</el-button>
      </el-empty>
    </section>

    <input ref="importInputRef" class="import-input" type="file" accept=".json,application/json" @change="handleImportFile" />

    <el-dialog v-model="versionDialogVisible" title="版本管理" width="720px" top="8vh">
      <div class="version-toolbar">
        <span class="field-hint">线上仅展示「已发布且启用」的版本；同一大屏同时只能启用一个版本</span>
        <el-button type="primary" size="small" @click="handleCreateVersion">新建版本</el-button>
      </div>
      <el-table :data="draft?.versions ?? []" size="small" border>
        <el-table-column prop="version" label="版本" width="110" />
        <el-table-column label="状态" min-width="180">
          <template #default="{ row }">
            <el-tag v-if="row.enabled" type="success" size="small" effect="dark">启用中</el-tag>
            <el-tag v-else-if="row.published" type="warning" size="small" effect="plain">已发布</el-tag>
            <el-tag v-else type="info" size="small" effect="plain">草稿</el-tag>
            <el-tag v-if="row.version === draft?.version" class="editing-tag" size="small" effect="plain">编辑中</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" min-width="180">
          <template #default="{ row }">{{ formatTime(row.publishedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="row.version === draft?.version"
              @click="handleEditVersion(row.version)"
            >
              编辑
            </el-button>
            <el-button link type="success" @click="publishVersion(row.version)">发布</el-button>
            <el-button
              link
              type="warning"
              :disabled="!row.published || row.enabled"
              @click="enableVersion(row.version)"
            >
              启用
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="(draft?.versions.length ?? 0) <= 1"
              @click="removeVersion(row.version)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog
      v-model="previewVisible"
      title="大屏预览"
      width="96%"
      top="2vh"
      destroy-on-close
      @opened="previewReady = true"
      @closed="previewScreen = null; previewReady = false"
    >
      <div v-if="previewReady && previewScreen" class="preview-container">
        <BigScreenRenderer
          :screen="previewScreen"
          :fixed-size="false"
          :show-empty-placeholder="false"
          @navigate="handlePreviewNavigate"
        />
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.big-screen-config {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  min-height: calc(100vh - 150px);
  box-sizing: border-box;
  color: #dce7f5;
}

.panel {
  box-sizing: border-box;
  border: 1px solid #22314b;
  border-radius: 10px;
  background: linear-gradient(145deg, #121c2f 0%, #0f1728 100%);
  box-shadow: 0 8px 24px rgb(0 0 0 / 16%);
}

.screen-settings {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 18px;
}

.screen-primary-row,
.screen-secondary-row,
.field-inline,
.screen-actions,
.canvas-toolbar,
.canvas-actions,
.color-field {
  display: flex;
  align-items: center;
}

.screen-primary-row,
.screen-secondary-row {
  flex-wrap: wrap;
  gap: 14px 20px;
}

.screen-actions {
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

.screen-actions .el-button + .el-button,
.canvas-actions .el-button + .el-button {
  margin-left: 0;
}

.mode-tag {
  margin-right: 2px;
}

.version-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.editing-tag {
  margin-left: 6px;
}

.field-inline {
  gap: 8px;
  min-width: 0;
}

.field-label {
  flex: none;
  color: #9eacc2;
  font-size: 13px;
}

.field-hint,
.section-subtitle,
.canvas-meta {
  color: #72839e;
  font-size: 12px;
}

.option-hint {
  width: 100%;
  margin-top: 2px;
  line-height: 1.4;
}

.screen-selector .el-select {
  width: 210px;
}

.screen-name-field .el-input {
  width: 180px;
}

.compact-field .el-select {
  width: 105px;
}

.screen-size-field .el-input-number {
  width: 126px;
}

.size-separator {
  color: #71809a;
}

.template-settings {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 14px 18px;
  overflow-x: auto;
}

.section-heading {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 5px;
  color: #ecf3ff;
  font-size: 14px;
  font-weight: 600;
}

.template-options {
  display: flex;
  gap: 10px;
}

.template-option {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 112px;
  padding: 8px;
  color: #9fb0c8;
  font: inherit;
  background: #101a2d;
  border: 1px solid #293852;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}

.template-option:hover,
.template-option.active {
  color: #77b8ff;
  background: #122642;
  border-color: #409eff;
  transform: translateY(-1px);
}

.template-preview {
  width: 100%;
  height: 52px;
  gap: 3px;
  padding: 4px;
  box-sizing: border-box;
  background: #09111f;
  border-radius: 4px;
}

.template-cell {
  min-width: 0;
  min-height: 0;
  background: #28517d;
  border-radius: 2px;
}

.template-option.active .template-cell {
  background: #409eff;
}

.template-name {
  font-size: 12px;
  text-align: center;
}

.grid-layout {
  display: grid;
}

.grid-two-column {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.grid-three-column {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.grid-left-main {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
}

.grid-left-main > :first-child {
  grid-row: 1 / 3;
}

.grid-dashboard {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.grid-dashboard > :nth-child(4) {
  grid-column: span 2;
}

.grid-four-grid {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.grid-map {
  grid-template-rows: minmax(0, 0.85fr) minmax(0, 1.6fr) minmax(0, 0.85fr);
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
}

.grid-map > :nth-child(1) {
  grid-row: 1 / 4;
  grid-column: 1;
}

.grid-map > :nth-child(2) {
  grid-row: 1 / 4;
  grid-column: 3;
}

.grid-map > :nth-child(3),
.grid-map > :nth-child(4) {
  grid-column: 2;
  background: rgb(8 18 32 / 18%) !important;
}

.grid-map > :nth-child(3) {
  grid-row: 1;
}

.grid-map > :nth-child(4) {
  grid-row: 3;
}

.grid-map > :nth-child(n + 5) {
  display: none;
}

.config-body {
  display: grid;
  grid-template-columns: 190px minmax(420px, 1fr) 340px;
  gap: 14px;
  align-items: start;
  min-width: 0;
}

.component-panel,
.property-panel {
  min-width: 0;
  padding: 16px;
}

.component-panel {
  max-height: 800px;
  overflow-y: auto;
}

.panel-title {
  margin-bottom: 12px;
  padding-bottom: 10px;
  color: #edf4ff;
  font-size: 14px;
  font-weight: 600;
  border-bottom: 1px solid #25344e;
}

.custom-panel-title {
  margin-top: 20px;
}

.map-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.map-panel-info {
  display: flex;
  gap: 6px;
  align-items: center;
  color: #c6d4e6;
  font-size: 12px;
}

.map-panel-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-panel-actions {
  display: flex;
  gap: 6px;
}

.map-panel-actions .el-button {
  flex: 1;
  margin-left: 0;
}

.map-add-button {
  width: 100%;
}

.map-panel-hint {
  color: #5c6f8c;
  font-size: 11px;
  line-height: 1.5;
}

.map-property-hint {
  margin-bottom: 8px;
}

.component-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.custom-component-list {
  margin-top: 10px;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 10px;
  color: #b9c9df;
  font-size: 13px;
  background: #152239;
  border: 1px solid #263853;
  border-radius: 7px;
  cursor: grab;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.component-item:hover {
  color: #fff;
  background: #17304f;
  border-color: #409eff;
}

.component-item:active {
  cursor: grabbing;
}

.component-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.component-label {
  flex: 1;
  min-width: 0;
}

.component-badge {
  flex: none;
  padding: 1px 5px;
  color: #77b8ff;
  font-size: 10px;
  background: rgb(64 158 255 / 12%);
  border: 1px solid rgb(64 158 255 / 25%);
  border-radius: 3px;
}

.component-empty-hint {
  display: block;
  margin-top: 4px;
  color: #5c6f8c;
  font-size: 11px;
  line-height: 1.5;
  white-space: normal;
}

.component-empty,
.drag-tip {
  color: #71829e;
  font-size: 12px;
  text-align: center;
}

.component-empty {
  padding: 16px 0;
}

.drag-tip {
  margin-top: 18px;
  line-height: 1.6;
}

.canvas-area {
  min-width: 0;
}

.canvas-toolbar {
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px 14px;
}

.canvas-title {
  max-width: 230px;
  overflow: hidden;
  color: #edf4ff;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.canvas-meta {
  margin-top: 4px;
}

.canvas-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 7px;
}

.canvas-scroll {
  padding: 2px;
  overflow: auto;
}

.layout-canvas {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 720px;
  min-height: 430px;
  max-height: 680px;
  padding: 16px;
  overflow: hidden;
  box-sizing: border-box;
  background:
    linear-gradient(rgb(64 158 255 / 4%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(64 158 255 / 4%) 1px, transparent 1px),
    radial-gradient(circle at 50% 0%, #0f2036 0%, #080f1c 62%);
  background-size: 32px 32px, 32px 32px, 100% 100%;
  border: 1px solid #263652;
  border-radius: 10px;
  box-shadow: inset 0 0 40px rgb(25 68 112 / 10%);
}

.canvas-map-layer {
  position: absolute;
  z-index: 0;
  overflow: hidden;
  cursor: pointer;
  border-radius: 8px;
}

.canvas-map-layer.is-fullscreen {
  inset: 0;
  border-radius: 10px;
}

.canvas-map-layer.is-center {
  top: 12%;
  right: 25%;
  bottom: 4%;
  left: 25%;
}

.canvas-map-layer.selected,
.canvas-map-layer:hover {
  outline: 2px solid #409eff;
  outline-offset: -2px;
}

.canvas-map-caption {
  position: absolute;
  right: 8px;
  bottom: 6px;
  padding: 1px 6px;
  color: #9fc7ff;
  font-size: 10px;
  background: rgb(8 18 32 / 70%);
  border: 1px solid rgb(64 158 255 / 25%);
  border-radius: 3px;
  pointer-events: none;
}

.canvas-map-toolbar {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 3;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 2px 9px;
  color: #9fc7ff;
  font-size: 11px;
  background: rgb(8 18 32 / 82%);
  border: 1px solid rgb(64 158 255 / 30%);
  border-radius: 999px;
  backdrop-filter: blur(4px);
}

.canvas-map-toolbar .el-button {
  padding: 0;
  font-size: 11px;
}

.canvas-header-zone,
.canvas-zones {
  position: relative;
  z-index: 1;
}

.canvas-zones {
  pointer-events: none;
}

.canvas-zone {
  pointer-events: auto;
}

.canvas-header-zone {
  position: relative;
  display: flex;
  flex: none;
  align-items: stretch;
  justify-content: center;
  width: 100%;
  min-height: 76px;
  overflow: hidden;
  box-sizing: border-box;
  background: #13243c;
  border: 1px dashed #3a4d6c;
  border-radius: 7px;
  cursor: pointer;
}

.canvas-header-zone.no-padding {
  width: calc(100% + 32px);
  margin-right: -16px;
  margin-left: -16px;
  border-radius: 0;
}

.canvas-header-zone:hover,
.canvas-header-zone.selected {
  border-color: #e6a23c;
}

.canvas-header-zone.selected,
.canvas-zone.selected {
  border-style: solid;
  box-shadow: inset 0 0 0 1px currentcolor, 0 0 12px rgb(64 158 255 / 12%);
}

.canvas-header-zone.has-component {
  border-style: solid;
}

.canvas-zones {
  flex: 1;
  gap: 12px;
  min-width: 0;
  min-height: 0;
}

.canvas-zone {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 110px;
  padding: 10px;
  overflow: hidden;
  box-sizing: border-box;
  color: #409eff;
  border: 1px dashed #3a4d6c;
  border-radius: 7px;
  cursor: pointer;
}

.canvas-zone:hover,
.canvas-zone.selected {
  border-color: #409eff;
}

.canvas-zone.has-component {
  border-style: solid;
}

.zone-caption {
  position: absolute;
  top: 5px;
  left: 7px;
  z-index: 3;
  padding: 1px 5px;
  color: #7187a5;
  font-size: 10px;
  background: rgb(5 12 23 / 60%);
  border-radius: 3px;
  pointer-events: none;
}

.zone-components {
  display: grid;
  flex: 1;
  grid-auto-rows: minmax(80px, 1fr);
  gap: 8px;
  min-width: 0;
  min-height: 0;
}

.canvas-component {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: rgb(8 17 31 / 24%);
  border-radius: 5px;
}

.canvas-component > :not(.remove-component) {
  width: 100%;
  height: 100%;
}

.header-component {
  flex: 1;
  width: 100%;
}

.remove-component {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 5;
  width: 24px !important;
  height: 24px !important;
  min-height: 24px;
  padding: 0;
  opacity: 0.78;
}

.remove-component:hover {
  opacity: 1;
}

.zone-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 64px;
  color: #667a97;
  font-size: 12px;
  text-align: center;
}

.component-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 70px;
  color: #8da3c1;
  border: 1px dashed #3b4d68;
}

.property-panel {
  max-height: 850px;
  overflow-y: auto;
}

.selected-zone-label {
  margin-bottom: 14px;
  padding: 8px 10px;
  color: #77b8ff;
  font-size: 13px;
  background: #122641;
  border-left: 3px solid #409eff;
  border-radius: 4px;
}

.property-section {
  margin: 16px 0;
  padding: 12px;
  background: #0d1728;
  border: 1px solid #243650;
  border-radius: 7px;
}

.property-section-title {
  margin-bottom: 12px;
  color: #dbe9fb;
  font-size: 13px;
  font-weight: 600;
}

.component-property-section {
  padding: 0;
  background: transparent;
  border: 0;
}

.component-properties {
  margin-bottom: 14px;
  padding: 12px;
  background: #0d1728;
  border: 1px solid #243650;
  border-radius: 7px;
}

.component-properties-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  color: #e6a23c;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid #263750;
}

.component-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.component-toolbar {
  display: flex;
  flex: none;
  gap: 2px;
  align-items: center;
}

.component-toolbar .el-button + .el-button {
  margin-left: 0;
}

.component-index {
  color: #6f819c;
  font-size: 11px;
  font-weight: 400;
}

.component-option-section {
  margin-bottom: 14px;
  padding: 10px 12px;
  background: rgb(20 34 55 / 55%);
  border: 1px dashed rgb(64 158 255 / 22%);
  border-radius: 7px;
}

.component-option-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: #77b8ff;
  font-size: 13px;
  font-weight: 600;
}

.component-option-section :deep(.el-form-item) {
  margin-bottom: 8px;
}

.component-option-section :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}

.component-navigate-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 12px;
  padding-top: 12px;
  color: #67c23a;
  font-size: 13px;
  font-weight: 600;
  border-top: 1px solid #263750;
}

.component-navigate-title span {
  color: #71829e;
  font-size: 11px;
  font-weight: 400;
}

.color-field {
  gap: 8px;
  width: 100%;
}

.color-field .el-input {
  flex: 1;
}

.property-panel :deep(.el-form-item) {
  margin-bottom: 13px;
}

.property-panel :deep(.el-form-item__label) {
  color: #93a5bf;
  line-height: 1.4;
}

.property-panel :deep(.el-select),
.property-panel :deep(.el-input-number),
.property-panel :deep(.el-radio-group) {
  width: 100%;
}

.property-panel :deep(.el-radio-button__inner) {
  padding-right: 12px;
  padding-left: 12px;
}

.big-screen-config :deep(.el-input__wrapper),
.big-screen-config :deep(.el-select__wrapper),
.big-screen-config :deep(.el-textarea__inner),
.big-screen-config :deep(.el-input-number .el-input__wrapper) {
  color: #d7e4f5;
  background: #0b1525;
  box-shadow: 0 0 0 1px #2a3a54 inset;
}

.big-screen-config :deep(.el-input__inner),
.big-screen-config :deep(.el-textarea__inner) {
  color: #d7e4f5;
}

.big-screen-config :deep(.el-radio-button__inner) {
  color: #9fb0c8;
  background: #111e33;
  border-color: #2b3d59;
  box-shadow: none;
}

.big-screen-config :deep(.el-empty__description p) {
  color: #71829e;
  font-size: 12px;
}

.empty-screen-state {
  min-height: 320px;
  padding: 50px 20px;
}

.import-input {
  display: none;
}

.preview-container {
  width: 100%;
  height: 88vh;
  min-height: 480px;
  overflow: hidden;
  background: #080f1c;
  border-radius: 8px;
}

.component-panel::-webkit-scrollbar,
.property-panel::-webkit-scrollbar,
.canvas-scroll::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.component-panel::-webkit-scrollbar-thumb,
.property-panel::-webkit-scrollbar-thumb,
.canvas-scroll::-webkit-scrollbar-thumb {
  background: #324563;
  border-radius: 6px;
}

@media (max-width: 1500px) {
  .config-body {
    grid-template-columns: 175px minmax(360px, 1fr) 310px;
  }

  .screen-secondary-row {
    gap: 12px 16px;
  }
}

@media (max-width: 1200px) {
  .config-body {
    grid-template-columns: 180px minmax(0, 1fr);
  }

  .property-panel {
    grid-column: 1 / -1;
    max-height: none;
  }

  .component-property-section {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 12px;
  }

  .component-property-section > .property-section-title {
    grid-column: 1 / -1;
  }
}

@media (max-width: 760px) {
  .config-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .component-panel {
    max-height: 360px;
  }

  .property-panel {
    grid-column: auto;
  }

  .screen-actions,
  .canvas-actions {
    width: 100%;
    margin-left: 0;
    justify-content: flex-start;
  }

  .canvas-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .layout-canvas {
    min-height: 500px;
  }
}
</style>
