<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  provide,
  ref,
  watch,
  type CSSProperties,
  type Directive,
} from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  ArrowRight,
  Bottom,
  Box,
  Close,
  CopyDocument,
  LocationInformation,
  Plus,
  Top,
} from "@element-plus/icons-vue";

import AppLoading from "@/components/AppLoading.vue";
import BigScreenRenderer from "./components/BigScreenRenderer.vue";
import ComponentPreview from "./components/ComponentPreview.vue";
import {
  customComponents,
  getCustomComponentPath,
  hasOwnHeight,
  isDockBottom,
  loadCustomComponents,
  presetComponents,
  resolveScreenComponent,
  type CustomComponentDefinition,
  type PresetComponentDefinition,
} from "./component-registry";
import { bigScreenModeLabel } from "./config";
import { withAlpha } from "./color";
import { createScreenMapRegistry, screenMapKey } from "./map-api";
import {
  getBooleanOption,
  getComponentOptions,
  getNumberOption,
  getOptionValue,
  getStringOption,
  resetComponentOptions,
  setOptionValue,
} from "./component-options";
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
  getZoneColumnPercent,
  layoutTemplates,
  markVersionEnabled,
  markVersionPublished,
  nextVersionName,
  normalizeScreens,
  removeScreenVersion,
  switchScreenVersion,
  syncCurrentVersion,
} from "./model";
import { bigScreenRepository } from "./repository";
import type {
  BigScreen,
  ScreenComponent,
  ScreenNavigate,
  ScreenNavigatePayload,
  ScreenTemplate,
  ScreenVersion,
  ScreenZone,
} from "./types";

type ComponentDefinition = PresetComponentDefinition | CustomComponentDefinition;
type SelectedZoneType = "header" | "body" | "map";

const DISPLAY_ROUTE = "/big-screen-display";
const DRAG_MIME = "application/x-big-screen-component";
const CONFIG_THEME_STORAGE_KEY = "big-screen-config-theme";
const configThemeOptions = [
  { value: "warm", label: "暖白" },
  { value: "deep", label: "深蓝" },
  { value: "mint", label: "灰青" },
] as const;
type ConfigTheme = (typeof configThemeOptions)[number]["value"];

function isConfigTheme(value: string | null): value is ConfigTheme {
  return configThemeOptions.some((option) => option.value === value);
}

const savedConfigTheme = localStorage.getItem(CONFIG_THEME_STORAGE_KEY);
const configTheme = ref<ConfigTheme>(isConfigTheme(savedConfigTheme) ? savedConfigTheme : "warm");
watch(configTheme, (theme) => {
  localStorage.setItem(CONFIG_THEME_STORAGE_KEY, theme);
});

const router = useRouter();
// 画布内的地图同样注册地图 API，便于在编辑态直接看到组件绘制的标记
provide(screenMapKey, createScreenMapRegistry());
const loading = ref(false);
const saving = ref(false);
const screenList = ref<BigScreen[]>([]);
const currentScreenId = ref("");
const draft = ref<BigScreen | null>(null);
const selectedZoneType = ref<SelectedZoneType>("body");
const selectedZoneIndex = ref(0);
/** 属性面板中展开配置的组件；默认不展开，避免一次渲染全部组件配置导致卡顿 */
const expandedComponentId = ref("");
const customSearchKey = ref("");
const previewVisible = ref(false);
const previewReady = ref(false);
const previewScreen = ref<BigScreen | null>(null);
const versionDialogVisible = ref(false);
const importInputRef = ref<HTMLInputElement | null>(null);

const currentVersion = computed<ScreenVersion | null>(() =>
  draft.value ? getScreenVersion(draft.value, draft.value.version) : null,
);

const filteredCustomComponents = computed(() => {
  const keyword = customSearchKey.value.trim().toLocaleLowerCase();
  if (!keyword) return customComponents.value;
  return customComponents.value.filter(
    (component) =>
      component.label.toLocaleLowerCase().includes(keyword) ||
      component.name.toLocaleLowerCase().includes(keyword) ||
      component.path.toLocaleLowerCase().includes(keyword),
  );
});

const selectedZone = computed<ScreenZone | null>(() => {
  if (selectedZoneType.value !== "body") return null;
  return draft.value?.zones[selectedZoneIndex.value] ?? null;
});

const selectedComponents = computed<ScreenComponent[]>(() => {
  if (!draft.value) return [];
  if (selectedZoneType.value === "header") {
    return draft.value.headerZone.component ? [draft.value.headerZone.component] : [];
  }
  if (selectedZoneType.value === "map") {
    return draft.value.mapZone.component ? [draft.value.mapZone.component] : [];
  }
  return selectedZone.value?.components ?? [];
});

const selectedZoneLabel = computed(() => {
  if (selectedZoneType.value === "header") return "头部区域";
  if (selectedZoneType.value === "map") return "地图背景";
  return `区域 ${selectedZoneIndex.value + 1}`;
});

const showCanvasMap = computed(() => {
  const mapZone = draft.value?.mapZone;
  if (!mapZone?.component) return false;
  return mapZone.config.fullscreen || draft.value?.template === "map";
});

const headerCanvasStyle = computed<CSSProperties>(() => {
  const screen = draft.value;
  const config = screen?.headerZone.config;
  const style: CSSProperties = {};
  if (config?.heightMode === "fixed") {
    style.height = `${config.height}px`;
    style.minHeight = `${config.height}px`;
    style.flex = "none";
  }
  const mapConfig = screen?.mapZone.config;
  if (mapConfig?.fullscreen) {
    style.background = `rgb(12 26 46 / ${mapConfig.contentOpacity})`;
    style.backdropFilter = "blur(2px)";
  }
  return style;
});

/** 画布按真实屏幕尺寸渲染后整体缩放，保证组件字号、间距与展示页比例一致 */
const MAX_CANVAS_HEIGHT = 680;
/** 窗口很窄时不再继续缩小，改为出现滚动条，避免画布小到无法编辑 */
const MIN_CANVAS_WIDTH = 720;
const canvasScrollRef = ref<HTMLElement | null>(null);
const canvasScale = ref(1);
let canvasResizeObserver: ResizeObserver | null = null;

function updateCanvasScale(): void {
  const screen = draft.value;
  const width = canvasScrollRef.value?.clientWidth ?? 0;
  if (!screen || width <= 0) return;
  const fitScale = Math.min(
    Math.max(320, width - 6) / screen.screenWidth,
    MAX_CANVAS_HEIGHT / screen.screenHeight,
  );
  const minScale = Math.min(1, MIN_CANVAS_WIDTH / screen.screenWidth);
  canvasScale.value = Math.max(fitScale, minScale);
}

const canvasStageStyle = computed<CSSProperties>(() => {
  const screen = draft.value;
  if (!screen) return {};
  return {
    width: `${screen.screenWidth * canvasScale.value}px`,
    height: `${screen.screenHeight * canvasScale.value}px`,
  };
});

const canvasStyle = computed<CSSProperties>(() => {
  const screen = draft.value;
  if (!screen) return {};
  return {
    width: `${screen.screenWidth}px`,
    height: `${screen.screenHeight}px`,
    transform: `scale(${canvasScale.value})`,
    transformOrigin: "top left",
    // 编辑态标记（序号、操作按钮）按反向比例缩放，保持可读
    "--canvas-inverse-scale": String(1 / canvasScale.value),
  };
});

watch(
  () => [draft.value?.screenWidth, draft.value?.screenHeight],
  () => {
    void nextTick(updateCanvasScale);
  },
  { immediate: true },
);

/** 绝对定位贴底的组件自身高度不撑开槽位，这里按组件真实高度回填槽位，让删除按钮贴在组件右上角 */
const dockObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const target = entry.target as HTMLElement;
    const slot = target.parentElement;
    if (!slot || !slot.classList.contains("canvas-component")) continue;
    slot.style.height = `${target.offsetHeight}px`;
  }
});
const dockedTargets = new Map<HTMLElement, Element>();

const vDockHeight: Directive<HTMLElement, boolean> = {
  mounted(el, binding) {
    if (!binding.value) return;
    const target = el.firstElementChild;
    if (!target) return;
    dockedTargets.set(el, target);
    dockObserver.observe(target);
  },
  unmounted(el) {
    const target = dockedTargets.get(el);
    if (!target) return;
    dockObserver.unobserve(target);
    dockedTargets.delete(el);
  },
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isDialogCancel(error: unknown): boolean {
  return error === "cancel" || error === "close";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function resetSelection(): void {
  selectedZoneType.value = "body";
  selectedZoneIndex.value = 0;
  expandedComponentId.value = "";
}

function setDraft(screen: BigScreen | null): void {
  draft.value = screen ? cloneBigScreen(screen) : null;
  currentScreenId.value = screen?.id ?? "";
  previewVisible.value = false;
  previewScreen.value = null;
  resetSelection();
}

function enforceSingleMainScreen(screens: BigScreen[]): BigScreen[] {
  const result = screens.map(cloneBigScreen);
  let mainScreenFound = false;
  for (const screen of result) {
    if (!screen.isMainScreen) continue;
    if (mainScreenFound) screen.isMainScreen = false;
    else mainScreenFound = true;
  }
  return result;
}

function handleScreenChange(screenId: string): void {
  const screen = screenList.value.find((item) => item.id === screenId);
  if (screen) setDraft(screen);
}

function collectScreens(): BigScreen[] | null {
  const screens = screenList.value.map(cloneBigScreen);
  if (!draft.value) return screens;

  const name = draft.value.name.trim();
  if (!name) {
    ElMessage.warning("大屏名称不能为空");
    return null;
  }
  if (screens.some((screen) => screen.id !== draft.value?.id && screen.name.trim() === name)) {
    ElMessage.warning("大屏名称已存在");
    return null;
  }

  const snapshot = cloneBigScreen(draft.value);
  snapshot.name = name;
  syncCurrentVersion(snapshot);
  if (snapshot.isMainScreen) {
    for (const screen of screens) screen.isMainScreen = false;
  }

  const index = screens.findIndex((screen) => screen.id === snapshot.id);
  if (index === -1) screens.push(snapshot);
  else screens[index] = snapshot;
  return screens;
}

/** 把当前草稿写回列表（主屏只保留一个），用于版本状态变化后同步下拉/跳转数据 */
function replaceDraftInList(): void {
  if (!draft.value) return;
  const snapshot = cloneBigScreen(draft.value);
  const index = screenList.value.findIndex((item) => item.id === snapshot.id);
  const screens =
    index === -1
      ? [...screenList.value, snapshot]
      : screenList.value.map((item) => (item.id === snapshot.id ? snapshot : item));
  screenList.value = enforceSingleMainScreen(screens);
}

async function runPersist(
  action: () => Promise<boolean>,
  successMessage: string,
): Promise<boolean> {
  saving.value = true;
  try {
    const synced = await action();
    if (synced) ElMessage.success(successMessage);
    else ElMessage.warning(`${successMessage}，已保存到本地缓存，但未能同步 screens.json`);
    return true;
  } catch (error) {
    ElMessage.error(`保存失败：${getErrorMessage(error)}`);
    return false;
  } finally {
    saving.value = false;
  }
}

const newScreenDialogVisible = ref(false);
const newScreenName = ref("");
const newScreenTemplate = ref<ScreenTemplate>("two-column");
const newScreenError = ref("");

function handleNewScreen(): void {
  newScreenName.value = "";
  newScreenTemplate.value = "two-column";
  newScreenError.value = "";
  newScreenDialogVisible.value = true;
}

async function confirmNewScreen(): Promise<void> {
  const name = newScreenName.value.trim();
  if (!name) {
    newScreenError.value = "大屏名称不能为空";
    return;
  }
  if (screenList.value.some((screen) => screen.name.trim() === name)) {
    newScreenError.value = "大屏名称已存在";
    return;
  }

  const screen = createBigScreen(name, newScreenTemplate.value);
  screenList.value = [...screenList.value, cloneBigScreen(screen)];
  setDraft(screen);
  newScreenDialogVisible.value = false;
  await runPersist(() => bigScreenRepository.createScreen(cloneBigScreen(screen)), "新建大屏成功");
}

async function handleDeleteScreen(): Promise<void> {
  if (!draft.value) return;
  try {
    await ElMessageBox.confirm(
      `确定删除大屏「${draft.value.name}」吗？此操作不可恢复。`,
      "删除确认",
      {
        confirmButtonText: "删除",
        cancelButtonText: "取消",
        type: "warning",
      },
    );
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error));
    return;
  }

  const deletedId = draft.value.id;
  const screens = screenList.value.filter((screen) => screen.id !== deletedId);
  screenList.value = screens;
  setDraft(screens[0] ?? null);
  await runPersist(() => bigScreenRepository.deleteScreen(deletedId), "删除成功");
}

async function handleSave(): Promise<void> {
  if (!draft.value) {
    ElMessage.warning("请先选择或新建大屏");
    return;
  }
  const screens = collectScreens();
  if (!screens) return;
  screenList.value = screens;
  const snapshot = screens.find((screen) => screen.id === draft.value?.id);
  if (!snapshot) return;
  await runPersist(() => bigScreenRepository.updateScreen(snapshot), "配置保存成功");
}

function handleVersionChange(version: string): void {
  if (!draft.value) return;
  switchScreenVersion(draft.value, version);
  resetSelection();
}

function openVersionDialog(): void {
  if (!draft.value) return;
  syncCurrentVersion(draft.value);
  versionDialogVisible.value = true;
}

async function handleCreateVersion(): Promise<void> {
  if (!draft.value) return;
  let versionName: string;
  try {
    const result = await ElMessageBox.prompt(
      "请输入新版本号，创建后基于当前编辑内容复制",
      "新建版本",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        inputValue: nextVersionName(draft.value.versions),
        inputValidator: (value: string) => {
          const normalized = value?.trim() ?? "";
          if (!normalized) return "版本号不能为空";
          if (!/^[\w.-]{1,20}$/.test(normalized))
            return "仅支持字母、数字、点、下划线和中划线（1-20 个字符）";
          if (draft.value?.versions.some((item) => item.version === normalized))
            return "版本号已存在";
          return true;
        },
      },
    );
    versionName = result.value.trim();
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error));
    return;
  }

  createVersionFromCurrent(draft.value, versionName);
  switchScreenVersion(draft.value, versionName);
  replaceDraftInList();
  resetSelection();
  ElMessage.success(`已创建版本 ${versionName}，编辑后请保存并发布`);
}

function handleEditVersion(version: string): void {
  if (!draft.value) return;
  switchScreenVersion(draft.value, version);
  resetSelection();
  versionDialogVisible.value = false;
}

async function publishVersion(version: string): Promise<void> {
  if (!draft.value) return;
  markVersionPublished(draft.value, version);
  replaceDraftInList();
  await runPersist(
    () => bigScreenRepository.publishVersion(cloneBigScreen(draft.value!), version),
    `版本 ${version} 已发布并启用`,
  );
}

async function enableVersion(version: string): Promise<void> {
  if (!draft.value) return;
  if (!markVersionEnabled(draft.value, version)) {
    ElMessage.warning(`版本 ${version} 尚未发布，请先发布`);
    return;
  }
  replaceDraftInList();
  await runPersist(
    () => bigScreenRepository.enableVersion(cloneBigScreen(draft.value!), version),
    `已启用版本 ${version}`,
  );
}

async function removeVersion(version: string): Promise<void> {
  if (!draft.value) return;
  if (draft.value.versions.length <= 1) {
    ElMessage.warning("至少保留一个版本");
    return;
  }
  try {
    await ElMessageBox.confirm(`确定删除版本「${version}」吗？`, "删除版本", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error));
    return;
  }

  if (!removeScreenVersion(draft.value, version)) return;
  replaceDraftInList();
  resetSelection();
  await runPersist(
    () => bigScreenRepository.updateScreen(cloneBigScreen(draft.value!)),
    `版本 ${version} 已删除`,
  );
}

async function handlePublish(): Promise<void> {
  if (!draft.value) return;
  await publishVersion(draft.value.version);
}

function formatTime(value?: string): string {
  return value ? new Date(value).toLocaleString() : "—";
}

function selectTemplate(template: ScreenTemplate): void {
  if (!draft.value || draft.value.template === template) return;
  const zoneCount = getTemplateZoneCount(template);
  const zones = draft.value.zones.slice(0, zoneCount);
  if (zones.length < zoneCount) zones.push(...createDefaultZones(zoneCount - zones.length));
  draft.value.template = template;
  draft.value.zones = zones;
  // 全屏地图布局默认让地图铺满画布，作为三列区域的背景
  if (template === "map") draft.value.mapZone.config.fullscreen = true;
  selectedZoneType.value = "body";
  selectedZoneIndex.value = Math.min(selectedZoneIndex.value, zoneCount - 1);
}

const layoutDialogVisible = ref(false);
const layoutDraftTemplate = ref<ScreenTemplate>("two-column");

function openLayoutDialog(): void {
  if (!draft.value) return;
  layoutDraftTemplate.value = draft.value.template;
  layoutDialogVisible.value = true;
}

function confirmLayout(): void {
  selectTemplate(layoutDraftTemplate.value);
  layoutDialogVisible.value = false;
}

function createScreenComponent(definition: ComponentDefinition): ScreenComponent {
  const base = {
    id: createId("component"),
    label: definition.label,
    dataSource: createDataSource(),
    navigateTo: createNavigateTo(),
  };
  if (definition.isPreset) {
    return {
      ...base,
      type: definition.type,
      icon: definition.icon,
      isPreset: true,
    };
  }
  return {
    ...base,
    name: definition.name,
    isPreset: false,
    width: definition.width ?? null,
  };
}

/** 组件列表悬停预览：仅在悬停时渲染一个组件实例，避免整列表常驻渲染 */
const previewDefinition = ref<ComponentDefinition | null>(null);
const previewStyle = ref<CSSProperties>({});
const previewComponent = computed<ScreenComponent | null>(() =>
  previewDefinition.value ? createScreenComponent(previewDefinition.value) : null,
);
/** 悬停预览不实例化高德地图，避免鼠标划过组件列表时反复加载地图 SDK 与行政区数据 */
const isMapPreview = computed(
  () => previewComponent.value?.isPreset === true && previewComponent.value.type === "map-chart",
);

function showComponentPreview(definition: ComponentDefinition, event: MouseEvent): void {
  previewDefinition.value = definition;
  const left = Math.min(event.clientX + 18, window.innerWidth - 352);
  const top = Math.min(Math.max(event.clientY - 40, 8), window.innerHeight - 240);
  previewStyle.value = { left: `${left}px`, top: `${top}px` };
}

function hideComponentPreview(): void {
  previewDefinition.value = null;
}

function componentPath(component: ScreenComponent | null): string | null {
  return component ? getCustomComponentPath(component) : null;
}

function handleDragStart(event: DragEvent, definition: ComponentDefinition): void {
  hideComponentPreview();
  if (!event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "copy";
  event.dataTransfer.setData(DRAG_MIME, JSON.stringify(definition));
  event.dataTransfer.setData("text/plain", definition.label);
}

function getDraggedDefinition(event: DragEvent): ComponentDefinition | null {
  const payload = event.dataTransfer?.getData(DRAG_MIME);
  if (!payload) return null;
  try {
    const value: unknown = JSON.parse(payload);
    if (!isRecord(value) || typeof value.label !== "string") return null;
    if (
      value.isPreset === true &&
      typeof value.type === "string" &&
      typeof value.icon === "string"
    ) {
      return {
        type: value.type,
        label: value.label,
        icon: value.icon,
        isPreset: true,
      };
    }
    if (value.isPreset === false && typeof value.name === "string") {
      return {
        name: value.name,
        label: value.label,
        isPreset: false,
        path:
          typeof value.path === "string"
            ? value.path
            : `src/views/big-screen/custom/${value.name}.vue`,
        ...(typeof value.width === "number" ? { width: value.width } : {}),
      };
    }
  } catch {
    ElMessage.error("拖拽组件数据无法解析");
  }
  return null;
}

function selectHeaderZone(): void {
  selectedZoneType.value = "header";
  expandedComponentId.value = draft.value?.headerZone.component?.id ?? "";
}

function selectZone(index: number): void {
  if (selectedZoneType.value !== "body" || selectedZoneIndex.value !== index) {
    expandedComponentId.value = "";
  }
  selectedZoneType.value = "body";
  selectedZoneIndex.value = index;
}

function selectMapZone(): void {
  if (!draft.value?.mapZone.component) return;
  selectedZoneType.value = "map";
  expandedComponentId.value = draft.value.mapZone.component.id;
}

/** 属性面板同时只展开一个组件的配置，其余组件只渲染标题行 */
function toggleComponentOptions(componentId: string): void {
  expandedComponentId.value = expandedComponentId.value === componentId ? "" : componentId;
}

/** 画布中点击组件：选中所在区域并展开该组件配置 */
function selectCanvasComponent(zoneIndex: number, componentId: string): void {
  selectedZoneType.value = "body";
  selectedZoneIndex.value = zoneIndex;
  expandedComponentId.value = componentId;
}

function addMapComponent(): void {
  if (!draft.value) return;
  if (!draft.value.mapZone.component) {
    draft.value.mapZone.component = {
      id: createId("component"),
      type: "map-chart",
      label: "高德地图",
      icon: "MapLocation",
      isPreset: true,
      dataSource: createDataSource(),
      navigateTo: createNavigateTo(),
      options: {},
    };
    // 全屏地图布局下新增地图时直接铺满画布
    if (draft.value.template === "map") draft.value.mapZone.config.fullscreen = true;
  }
  selectedZoneType.value = "map";
}

function removeMapComponent(): void {
  if (!draft.value) return;
  draft.value.mapZone.component = null;
  if (selectedZoneType.value === "map") {
    selectedZoneType.value = "body";
    selectedZoneIndex.value = 0;
  }
}

function handleHeaderDrop(event: DragEvent): void {
  event.preventDefault();
  if (!draft.value) return;
  const definition = getDraggedDefinition(event);
  if (!definition) return;
  draft.value.headerZone.component = createScreenComponent(definition);
  selectHeaderZone();
}

function handleZoneDrop(event: DragEvent, zoneIndex: number): void {
  event.preventDefault();
  const zone = draft.value?.zones[zoneIndex];
  if (!zone) return;
  const definition = getDraggedDefinition(event);
  if (!definition) return;
  zone.components.push(createScreenComponent(definition));
  selectZone(zoneIndex);
}

function removeHeaderComponent(): void {
  if (draft.value) draft.value.headerZone.component = null;
}

function removeZoneComponent(zoneIndex: number, componentId: string): void {
  const zone = draft.value?.zones[zoneIndex];
  if (!zone) return;
  if (expandedComponentId.value === componentId) expandedComponentId.value = "";
  zone.components = zone.components.filter((component) => component.id !== componentId);
}

function moveZoneComponent(componentIndex: number, offset: number): void {
  if (selectedZoneType.value !== "body") return;
  const zone = draft.value?.zones[selectedZoneIndex.value];
  if (!zone) return;
  const targetIndex = componentIndex + offset;
  if (targetIndex < 0 || targetIndex >= zone.components.length) return;

  const nextComponents = [...zone.components];
  const [moved] = nextComponents.splice(componentIndex, 1);
  if (!moved) return;
  nextComponents.splice(targetIndex, 0, moved);
  zone.components = nextComponents;
}

function duplicateZoneComponent(componentIndex: number): void {
  if (selectedZoneType.value !== "body") return;
  const zone = draft.value?.zones[selectedZoneIndex.value];
  const source = zone?.components[componentIndex];
  if (!zone || !source) return;

  const copy = JSON.parse(JSON.stringify(source)) as ScreenComponent;
  copy.id = createId("component");
  copy.label = `${source.label} 副本`;
  zone.components.splice(componentIndex + 1, 0, copy);
}

function moveComponentToZone(componentIndex: number, targetZoneIndex: number): void {
  if (selectedZoneType.value !== "body") return;
  const currentZoneIndex = selectedZoneIndex.value;
  if (targetZoneIndex === currentZoneIndex) return;

  const sourceZone = draft.value?.zones[currentZoneIndex];
  const targetZone = draft.value?.zones[targetZoneIndex];
  if (!sourceZone || !targetZone) return;

  const [moved] = sourceZone.components.splice(componentIndex, 1);
  if (!moved) return;
  targetZone.components.push(moved);
  selectedZoneIndex.value = targetZoneIndex;
}

function getZoneLabel(zoneIndex: number): string {
  const title = draft.value?.zones[zoneIndex]?.props.title;
  return `区域 ${zoneIndex + 1}${title ? ` · ${title}` : ""}`;
}

function getCanvasZoneStyle(zone: ScreenZone): CSSProperties {
  if (zone.components.length === 0 || zone.props.plain) return { background: "transparent" };
  const mapZone = draft.value?.mapZone;
  if (!mapZone?.config.fullscreen) return { background: zone.props.background };
  return { background: withAlpha(zone.props.background, mapZone.config.contentOpacity) };
}

/** 全屏地图布局的画布列宽：左右两列跟随组件宽度，中间列占剩余空间 */
const canvasGridStyle = computed<CSSProperties>(() => {
  const screen = draft.value;
  if (!screen || screen.template !== "map") return {};
  const [leftZone, , rightZone] = screen.zones;
  if (!leftZone || !rightZone) return {};
  const screenWidth = screen.screenWidth;
  return {
    gridTemplateColumns: `${getZoneColumnPercent(leftZone, screenWidth)} minmax(0, 1fr) ${getZoneColumnPercent(rightZone, screenWidth)}`,
  };
});

const testingDataSourceId = ref("");

async function testDataSource(component: ScreenComponent): Promise<void> {
  const source = component.dataSource;
  if (source.type === "json") {
    if (!source.json.trim()) {
      ElMessage.warning("请先填写 JSON 数据");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(source.json);
      ElMessage.success(`JSON 校验通过（${JSON.stringify(parsed).length} 字符）`);
    } catch (error) {
      ElMessage.error(`JSON 格式错误：${getErrorMessage(error)}`);
    }
    return;
  }

  if (source.type !== "api") return;
  if (!source.api.trim()) {
    ElMessage.warning("请先填写 API 地址");
    return;
  }

  testingDataSourceId.value = component.id;
  try {
    const method = source.method || "GET";
    const response = await fetch(source.api, {
      method,
      headers: { "Content-Type": "application/json", ...source.headers },
      ...(method === "POST" && source.body ? { body: source.body } : {}),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result: unknown = await response.json();
    const preview = JSON.stringify(result);
    void ElMessageBox.alert(
      preview.length > 600 ? `${preview.slice(0, 600)}...` : preview,
      "接口返回预览",
      {
        confirmButtonText: "知道了",
      },
    ).catch(() => undefined);
  } catch (error) {
    ElMessage.error(`接口请求失败：${getErrorMessage(error)}`);
  } finally {
    testingDataSourceId.value = "";
  }
}

async function handleClear(): Promise<void> {
  if (!draft.value) return;
  try {
    await ElMessageBox.confirm("确定清空当前大屏的头部和全部区域组件吗？", "清空确认", {
      confirmButtonText: "清空",
      cancelButtonText: "取消",
      type: "warning",
    });
  } catch (error) {
    if (!isDialogCancel(error)) ElMessage.error(getErrorMessage(error));
    return;
  }
  draft.value.zones = createDefaultZones(getTemplateZoneCount(draft.value.template));
  draft.value.headerZone = createHeaderZone();
  resetSelection();
  ElMessage.success("当前画布已清空");
}

function handlePreview(): void {
  if (!draft.value) return;
  previewReady.value = false;
  previewScreen.value = cloneBigScreen(draft.value);
  previewVisible.value = true;
}

function parseNavigationParams(paramsJson: string): Record<string, string> {
  if (!paramsJson.trim()) return {};
  const parsed: unknown = JSON.parse(paramsJson);
  if (!isRecord(parsed)) throw new TypeError("额外参数必须是 JSON 对象");
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => {
      if (typeof value === "string") return [key, value];
      if (value !== null && typeof value === "object") return [key, JSON.stringify(value) ?? ""];
      return [key, value === null ? "" : String(value)];
    }),
  );
}

async function navigateFromConfig(navigateTo: ScreenNavigate, clickData?: unknown): Promise<void> {
  if (!navigateTo.screenId) {
    ElMessage.warning("请先选择目标大屏");
    return;
  }
  const target = screenList.value.find(
    (screen) => screen.id === navigateTo.screenId || screen.name === navigateTo.screenId,
  );
  if (!target) {
    ElMessage.warning(`未找到目标大屏：${navigateTo.screenId}`);
    return;
  }

  try {
    const query: Record<string, string> = {
      ...parseNavigationParams(navigateTo.paramsJson),
      screenId: target.id,
    };
    if (navigateTo.passClickData && clickData !== undefined) {
      const serializedClickData = JSON.stringify(clickData);
      if (serializedClickData !== undefined) query.clickData = serializedClickData;
    }
    await router.push({ path: DISPLAY_ROUTE, query });
  } catch (error) {
    ElMessage.error(`跳转参数无效：${getErrorMessage(error)}`);
  }
}

function testNavigateTo(navigateTo: ScreenNavigate): void {
  void navigateFromConfig(navigateTo);
}

function handlePreviewNavigate(payload: ScreenNavigatePayload): void {
  void navigateFromConfig(payload.navigateTo, payload.clickData);
}

/** 预览按真实分辨率渲染后等比缩放到弹窗内，与配置画布、线上展示比例一致 */
const previewContainerRef = ref<HTMLElement | null>(null);
const previewScale = ref(1);
let previewResizeObserver: ResizeObserver | null = null;

function updatePreviewScale(): void {
  const screen = previewScreen.value;
  const box = previewContainerRef.value;
  if (!screen || !box) return;
  const { clientWidth, clientHeight } = box;
  if (!clientWidth || !clientHeight) return;
  previewScale.value = Math.min(
    clientWidth / screen.screenWidth,
    clientHeight / screen.screenHeight,
  );
}

const previewStageStyle = computed<CSSProperties>(() => {
  const screen = previewScreen.value;
  if (!screen) return {};
  return {
    width: `${screen.screenWidth * previewScale.value}px`,
    height: `${screen.screenHeight * previewScale.value}px`,
  };
});

const previewScreenStyle = computed<CSSProperties>(() => ({
  flex: "none",
  transform: `scale(${previewScale.value})`,
  transformOrigin: "top left",
}));

function handlePreviewOpened(): void {
  previewReady.value = true;
  void nextTick(() => {
    updatePreviewScale();
    const box = previewContainerRef.value;
    if (!box) return;
    previewResizeObserver?.disconnect();
    previewResizeObserver = new ResizeObserver(() => updatePreviewScale());
    previewResizeObserver.observe(box);
  });
}

function handlePreviewClosed(): void {
  previewScreen.value = null;
  previewReady.value = false;
  previewResizeObserver?.disconnect();
  previewResizeObserver = null;
}

function openDisplayWindow(): void {
  if (!draft.value) return;
  const route = router.resolve({
    path: DISPLAY_ROUTE,
    query: { screenId: draft.value.id },
  });
  window.open(route.href, "_blank", "noopener,noreferrer");
}

function handleExport(): void {
  const screens = collectScreens();
  if (!screens) return;
  const blob = new Blob([JSON.stringify(screens, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "screens.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  ElMessage.success("配置已导出");
}

function triggerImport(): void {
  importInputRef.value?.click();
}

async function handleImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  try {
    const parsed: unknown = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new TypeError("导入文件必须包含大屏配置数组");
    const screens = enforceSingleMainScreen(normalizeScreens(parsed));
    const names = new Set<string>();
    for (const screen of screens) {
      screen.name = screen.name.trim();
      if (!screen.name) throw new TypeError("导入配置中存在空的大屏名称");
      if (names.has(screen.name)) throw new TypeError(`导入配置中存在重复名称：${screen.name}`);
      names.add(screen.name);
    }

    screenList.value = screens;
    setDraft(screens[0] ?? null);
    await runPersist(() => bigScreenRepository.replaceScreens(screens), "配置导入成功");
  } catch (error) {
    ElMessage.error(`导入失败：${getErrorMessage(error)}`);
  } finally {
    input.value = "";
  }
}

function handleSaveShortcut(event: KeyboardEvent): void {
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
  event.preventDefault();
  if (!saving.value && draft.value) void handleSave();
}

onMounted(async () => {
  window.addEventListener("keydown", handleSaveShortcut);
  canvasResizeObserver = new ResizeObserver(() => updateCanvasScale());
  if (canvasScrollRef.value) canvasResizeObserver.observe(canvasScrollRef.value);
  loading.value = true;
  try {
    const [, loadedScreens] = await Promise.all([
      loadCustomComponents(),
      bigScreenRepository.loadScreens(),
    ]);
    const screens = enforceSingleMainScreen(loadedScreens);
    screenList.value = screens;
    setDraft(screens[0] ?? null);
  } catch (error) {
    screenList.value = [];
    setDraft(null);
    ElMessage.error(`加载大屏配置失败：${getErrorMessage(error)}`);
  } finally {
    loading.value = false;
  }
});
onUnmounted(() => {
  window.removeEventListener("keydown", handleSaveShortcut);
  canvasResizeObserver?.disconnect();
  canvasResizeObserver = null;
});
</script>

<template>
  <div class="big-screen-config" :data-theme="configTheme">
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
            <el-option
              v-for="screen in screenList"
              :key="screen.id"
              :label="screen.name"
              :value="screen.id"
            />
          </el-select>
        </div>
        <div v-if="draft" class="field-inline screen-name-field">
          <span class="field-label">名称</span>
          <el-input v-model="draft.name" maxlength="50" placeholder="大屏名称" />
        </div>
        <div class="screen-actions">
          <div class="field-inline theme-field">
            <span class="field-label">主题</span>
            <el-radio-group
              v-model="configTheme"
              class="theme-switch"
              size="small"
              aria-label="配置页主题"
            >
              <el-radio-button
                v-for="theme in configThemeOptions"
                :key="theme.value"
                :value="theme.value"
              >
                {{ theme.label }}
              </el-radio-button>
            </el-radio-group>
          </div>
          <el-tag class="mode-tag" type="info" effect="plain" title="大屏数据来源模式">
            {{ bigScreenModeLabel }}
          </el-tag>
          <el-button type="primary" @click="handleNewScreen">新建大屏</el-button>
          <el-button type="danger" plain :disabled="!draft" @click="handleDeleteScreen"
            >删除</el-button
          >
          <el-button @click="triggerImport">导入 JSON</el-button>
          <el-button :disabled="!draft && screenList.length === 0" @click="handleExport"
            >导出 JSON</el-button
          >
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
          <el-switch
            v-model="draft.isMainScreen"
            inline-prompt
            active-text="是"
            inactive-text="否"
          />
          <span class="field-hint">保存后仅保留一个主屏</span>
        </div>
        <div class="field-inline screen-size-field">
          <span class="field-label">尺寸</span>
          <el-input-number
            v-model="draft.screenWidth"
            :min="800"
            :max="7680"
            :step="100"
            controls-position="right"
          />
          <span class="size-separator">×</span>
          <el-input-number
            v-model="draft.screenHeight"
            :min="600"
            :max="4320"
            :step="100"
            controls-position="right"
          />
          <span class="field-hint">px</span>
        </div>
        <el-tag :type="currentVersion?.published ? 'success' : 'info'" effect="dark">
          {{
            currentVersion?.published
              ? currentVersion.enabled
                ? "已发布 · 启用中"
                : "已发布"
              : "草稿"
          }}
        </el-tag>
        <el-button type="success" :loading="saving" @click="handlePublish">
          {{ currentVersion?.published ? "重新发布" : "发布并启用" }}
        </el-button>
        <el-button @click="openLayoutDialog">修改布局</el-button>
        <el-button @click="openVersionDialog">版本管理</el-button>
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
            :title="component.label"
            @dragstart="handleDragStart($event, component)"
            @mouseenter="showComponentPreview(component, $event)"
            @mouseleave="hideComponentPreview"
          >
            <el-icon :size="20"><component :is="component.icon" /></el-icon>
            <span class="component-label">{{ component.label }}</span>
          </div>
        </div>

        <div class="panel-title custom-panel-title">自定义组件</div>
        <el-input v-model="customSearchKey" placeholder="搜索名称或路径" clearable />
        <div class="component-list custom-component-list">
          <div
            v-for="component in filteredCustomComponents"
            :key="component.name"
            class="component-item"
            draggable="true"
            :title="`${component.label} · ${component.path}`"
            @dragstart="handleDragStart($event, component)"
            @mouseenter="showComponentPreview(component, $event)"
            @mouseleave="hideComponentPreview"
          >
            <el-icon :size="20"><Box /></el-icon>
            <span class="component-label">{{ component.label }}</span>
            <span class="component-badge">自定义</span>
          </div>
          <div v-if="filteredCustomComponents.length === 0" class="component-empty">
            <template v-if="customComponents.length === 0">
              暂无自定义组件
              <span class="component-empty-hint"
                >在 src/views/big-screen/custom 添加 .vue 后自动加载</span
              >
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
                {{ draft.mapZone.config.fullscreen ? "全屏" : "居中" }}
              </span>
            </div>
            <div class="map-panel-actions">
              <el-button size="small" @click="selectMapZone">配置</el-button>
              <el-button size="small" type="danger" plain @click="removeMapComponent"
                >移除</el-button
              >
            </div>
            <div v-if="!showCanvasMap" class="map-panel-hint">
              当前布局不显示地图，请切换「全屏地图」布局或开启全屏背景
            </div>
          </template>
          <el-button
            v-else
            class="map-add-button"
            size="small"
            type="primary"
            plain
            @click="addMapComponent"
          >
            添加地图背景
          </el-button>
          <div class="map-panel-hint">可居中展示，也可铺满画布作为全屏背景</div>
        </div>

        <div class="drag-tip">拖拽组件到头部或指定区域</div>
      </aside>

      <main class="canvas-area">
        <div class="panel canvas-toolbar">
          <div>
            <div class="canvas-title">{{ draft.name }}</div>
            <div class="canvas-meta">
              {{ draft.screenWidth }} × {{ draft.screenHeight }} · {{ draft.version }}
            </div>
          </div>
          <div class="canvas-actions">
            <el-button
              type="primary"
              :loading="saving"
              title="保存（Ctrl/⌘ + S）"
              @click="handleSave"
              >保存</el-button
            >
            <el-button @click="handlePreview">预览</el-button>
            <el-button type="danger" plain @click="handleClear">清空</el-button>
            <el-button type="warning" plain @click="openDisplayWindow">新窗口展示</el-button>
          </div>
        </div>

        <div ref="canvasScrollRef" class="canvas-scroll">
          <div class="canvas-stage" :style="canvasStageStyle">
            <div class="layout-canvas" :style="canvasStyle">
              <div
                class="canvas-header-zone"
                :class="{
                  selected: selectedZoneType === 'header',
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
                    <div v-else class="component-placeholder">
                      {{ draft.headerZone.component.label }}
                    </div>
                    <span
                      v-if="componentPath(draft.headerZone.component)"
                      class="component-path-tag"
                      :title="componentPath(draft.headerZone.component) ?? ''"
                    >
                      {{ componentPath(draft.headerZone.component) }}
                    </span>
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
                :style="{
                  opacity: draft.mapZone.config.opacity,
                  '--map-render-scale': String(canvasScale),
                  '--map-render-inverse-scale': String(1 / canvasScale),
                }"
                @click.stop="selectMapZone"
              >
                <component
                  :is="resolveScreenComponent(draft.mapZone.component)"
                  v-if="resolveScreenComponent(draft.mapZone.component)"
                  :options="draft.mapZone.component.options"
                />
                <span
                  v-if="componentPath(draft.mapZone.component)"
                  class="component-path-tag"
                  :title="componentPath(draft.mapZone.component) ?? ''"
                >
                  {{ componentPath(draft.mapZone.component) }}
                </span>
                <span class="canvas-map-caption">地图背景 · 点击配置</span>
              </div>

              <div v-if="draft.mapZone.component" class="canvas-map-toolbar">
                <span>{{ draft.mapZone.config.fullscreen ? "全屏地图" : "居中地图" }}</span>
                <el-button link size="small" @click="selectMapZone">配置地图</el-button>
              </div>

              <div
                class="canvas-zones grid-layout"
                :class="`grid-${draft.template}`"
                :style="canvasGridStyle"
              >
                <section
                  v-for="(zone, zoneIndex) in draft.zones"
                  :key="zoneIndex"
                  class="canvas-zone"
                  :class="{
                    selected: selectedZoneType === 'body' && selectedZoneIndex === zoneIndex,
                    'is-empty': zone.components.length === 0,
                    'is-plain': zone.props.plain === true,
                  }"
                  :style="getCanvasZoneStyle(zone)"
                  @click="selectZone(zoneIndex)"
                  @dragover.prevent
                  @drop="handleZoneDrop($event, zoneIndex)"
                >
                  <div v-if="zone.props.title" class="zone-title">{{ zone.props.title }}</div>
                  <div class="zone-caption">区域 {{ zoneIndex + 1 }}</div>
                  <div v-if="zone.components.length > 0" class="zone-components">
                    <div
                      v-for="component in zone.components"
                      :key="component.id"
                      v-dock-height="isDockBottom(component)"
                      class="canvas-component"
                      :class="{
                        'has-own-height': hasOwnHeight(component),
                        'is-dock-bottom': isDockBottom(component),
                      }"
                      @click.stop="selectCanvasComponent(zoneIndex, component.id)"
                    >
                      <component
                        :is="resolveScreenComponent(component)"
                        v-if="resolveScreenComponent(component)"
                        :title="component.label"
                        :data-source="component.dataSource"
                        :options="component.options"
                      />
                      <div v-else class="component-placeholder">{{ component.label }}</div>
                      <span
                        v-if="componentPath(component)"
                        class="component-path-tag"
                        :title="componentPath(component) ?? ''"
                      >
                        {{ componentPath(component) }}
                      </span>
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
            <el-form-item
              v-if="draft.headerZone.config.heightMode === 'fixed'"
              label="固定高度（px）"
            >
              <el-input-number
                v-model="draft.headerZone.config.height"
                :min="40"
                :max="600"
                :step="10"
              />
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
              <el-slider
                v-model="draft.mapZone.config.contentOpacity"
                :min="0.2"
                :max="1"
                :step="0.05"
              />
            </el-form-item>
            <div class="field-hint map-property-hint">
              全屏背景会铺满画布并置于所有区域下方，透明度只影响区域背景；居中展示时地图位于画布中部。地图基于
              MapLibre + OpenStreetMap，无需
              Key，可在组件配置中切换区域、底图样式、区域面与边界图层及 3D 视角。
            </div>
          </template>

          <template v-else-if="selectedZone">
            <el-form-item label="区域宽度（px）">
              <el-input-number
                v-model="selectedZone.props.width"
                :min="120"
                :max="1920"
                :step="20"
                controls-position="right"
                placeholder="留空则跟随组件宽度"
              />
              <div class="field-hint">
                仅「全屏地图」布局的左右两列生效；留空时按区域内组件宽度、默认 320px
              </div>
            </el-form-item>
            <el-form-item label="区域样式">
              <el-switch
                v-model="selectedZone.props.plain"
                active-text="不使用"
                inactive-text="使用默认样式"
              />
              <div class="field-hint">
                不使用时不绘制区域边框、背景、装饰角标与内边距，由组件自身样式决定外观
              </div>
            </el-form-item>
            <el-form-item label="区域标题">
              <el-input
                v-model="selectedZone.props.title"
                maxlength="20"
                placeholder="留空则不显示标题"
              />
            </el-form-item>
            <el-form-item label="区域背景色">
              <div class="color-field">
                <el-color-picker
                  v-model="selectedZone.props.background"
                  :disabled="selectedZone.props.plain"
                />
                <el-input
                  v-model="selectedZone.props.background"
                  placeholder="#1a1a2e"
                  :disabled="selectedZone.props.plain"
                />
              </div>
            </el-form-item>

            <section class="property-section">
              <div class="property-section-title">区域跳转</div>
              <el-form-item label="目标大屏">
                <el-select
                  v-model="selectedZone.props.navigateTo.screenId"
                  placeholder="不跳转"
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
                <el-button
                  type="primary"
                  plain
                  @click="testNavigateTo(selectedZone.props.navigateTo)"
                >
                  测试区域跳转
                </el-button>
              </template>
            </section>
          </template>

          <section
            v-if="selectedComponents.length > 0"
            class="property-section component-property-section"
          >
            <div class="property-section-title">组件配置</div>
            <div v-if="!expandedComponentId" class="field-hint component-options-tip">
              点击组件名称展开配置，同时仅展开一个组件
            </div>
            <div
              v-for="(component, componentIndex) in selectedComponents"
              :key="component.id"
              class="component-properties"
            >
              <div
                class="component-properties-title"
                :class="{ 'is-expanded': expandedComponentId === component.id }"
                @click="toggleComponentOptions(component.id)"
              >
                <span class="component-name" :title="component.label">
                  <el-icon class="component-expand-icon"><ArrowRight /></el-icon>
                  {{ component.label }}
                </span>
                <span class="component-toolbar" @click.stop>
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
                      <el-button
                        link
                        size="small"
                        :icon="CopyDocument"
                        @click="duplicateZoneComponent(componentIndex)"
                      />
                    </el-tooltip>
                  </template>
                  <span class="component-index">#{{ componentIndex + 1 }}</span>
                </span>
              </div>

              <el-form-item
                v-if="
                  selectedZoneType === 'body' &&
                  draft.zones.length > 1 &&
                  expandedComponentId === component.id
                "
                label="所在区域"
              >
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

              <el-form-item
                v-if="component.isPreset && expandedComponentId === component.id"
                label="组件名称"
              >
                <el-input
                  v-model="component.label"
                  maxlength="20"
                  placeholder="组件名称，同时作为图表标题"
                />
              </el-form-item>

              <section
                v-if="
                  component.isPreset &&
                  expandedComponentId === component.id &&
                  getComponentOptions(component).length > 0
                "
                class="component-option-section"
              >
                <div class="component-option-head">
                  <span>展示配置</span>
                  <el-button link size="small" @click="resetComponentOptions(component)"
                    >恢复默认</el-button
                  >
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

              <template
                v-if="
                  component.isPreset &&
                  selectedZoneType !== 'map' &&
                  expandedComponentId === component.id
                "
              >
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
                    <el-input
                      v-model="component.dataSource.api"
                      placeholder="https://example.com/api/data"
                    />
                  </el-form-item>
                  <el-form-item label="请求方式">
                    <el-select v-model="component.dataSource.method">
                      <el-option label="GET" value="GET" />
                      <el-option label="POST" value="POST" />
                    </el-select>
                  </el-form-item>
                  <el-form-item
                    v-if="component.dataSource.method === 'POST'"
                    label="POST Body（JSON）"
                  >
                    <el-input
                      v-model="component.dataSource.body"
                      type="textarea"
                      :rows="3"
                      placeholder='{"key":"value"}'
                    />
                  </el-form-item>
                </template>
                <el-form-item label="定时刷新（秒，0 为不刷新）">
                  <el-input-number
                    v-model="component.dataSource.refreshInterval"
                    :min="0"
                    :max="3600"
                  />
                </el-form-item>
                <el-form-item v-if="component.dataSource.type !== 'mock'" label="数据源调试">
                  <el-button
                    size="small"
                    :loading="testingDataSourceId === component.id"
                    @click="testDataSource(component)"
                  >
                    测试数据源
                  </el-button>
                </el-form-item>
              </template>

              <template v-if="selectedZoneType !== 'map' && expandedComponentId === component.id">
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

    <div
      v-if="previewComponent"
      class="component-preview-pop"
      :style="previewStyle"
      aria-hidden="true"
    >
      <div class="component-preview-title">{{ previewComponent.label }}</div>
      <div v-if="componentPath(previewComponent)" class="component-preview-path">
        {{ componentPath(previewComponent) }}
      </div>
      <div class="component-preview-body">
        <div class="component-preview-stage">
          <ComponentPreview>
            <component
              :is="resolveScreenComponent(previewComponent)"
              v-if="!isMapPreview && resolveScreenComponent(previewComponent)"
              :title="previewComponent.label"
              :data-source="previewComponent.dataSource"
              :options="previewComponent.options"
            />
            <div v-else-if="isMapPreview" class="component-preview-map-tip">
              <el-icon :size="22"><LocationInformation /></el-icon>
              <span>高德地图 · 悬停预览不加载地图</span>
              <small>拖入画布或点击「预览」查看</small>
            </div>
          </ComponentPreview>
        </div>
      </div>
    </div>

    <input
      ref="importInputRef"
      class="import-input"
      type="file"
      accept=".json,application/json"
      @change="handleImportFile"
    />

    <el-dialog v-model="newScreenDialogVisible" title="新建大屏" width="560px" top="10vh">
      <el-form label-position="top" size="small" @submit.prevent>
        <el-form-item label="大屏名称" :error="newScreenError" required>
          <el-input
            v-model="newScreenName"
            maxlength="30"
            placeholder="请输入非空且唯一的名称"
            @input="newScreenError = ''"
            @keyup.enter="confirmNewScreen"
          />
        </el-form-item>
        <el-form-item label="布局模板">
          <div class="template-options new-screen-templates">
            <button
              v-for="template in layoutTemplates"
              :key="template.id"
              type="button"
              class="template-option"
              :class="{ active: newScreenTemplate === template.id }"
              @click="newScreenTemplate = template.id"
            >
              <span class="template-preview grid-layout" :class="`grid-${template.id}`">
                <span v-for="index in template.zoneCount" :key="index" class="template-cell"></span>
              </span>
              <span class="template-name">{{ template.name }}</span>
            </button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="newScreenDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmNewScreen">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="layoutDialogVisible" title="修改布局" width="560px" top="10vh">
      <div class="field-hint layout-dialog-tip">切换布局会保留可复用的区域配置</div>
      <div class="template-options new-screen-templates">
        <button
          v-for="template in layoutTemplates"
          :key="template.id"
          type="button"
          class="template-option"
          :class="{ active: layoutDraftTemplate === template.id }"
          @click="layoutDraftTemplate = template.id"
        >
          <span class="template-preview grid-layout" :class="`grid-${template.id}`">
            <span v-for="index in template.zoneCount" :key="index" class="template-cell"></span>
          </span>
          <span class="template-name">{{ template.name }}</span>
        </button>
      </div>
      <template #footer>
        <el-button @click="layoutDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmLayout">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="versionDialogVisible" title="版本管理" width="720px" top="8vh">
      <div class="version-toolbar">
        <span class="field-hint"
          >线上仅展示「已发布且启用」的版本；同一大屏同时只能启用一个版本</span
        >
        <el-button type="primary" size="small" @click="handleCreateVersion">新建版本</el-button>
      </div>
      <el-table :data="draft?.versions ?? []" size="small" border>
        <el-table-column prop="version" label="版本" width="110" />
        <el-table-column label="状态" min-width="180">
          <template #default="{ row }">
            <el-tag v-if="row.enabled" type="success" size="small" effect="dark">启用中</el-tag>
            <el-tag v-else-if="row.published" type="warning" size="small" effect="plain"
              >已发布</el-tag
            >
            <el-tag v-else type="info" size="small" effect="plain">草稿</el-tag>
            <el-tag
              v-if="row.version === draft?.version"
              class="editing-tag"
              size="small"
              effect="plain"
              >编辑中</el-tag
            >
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
      @opened="handlePreviewOpened"
      @closed="handlePreviewClosed"
    >
      <div v-if="previewReady && previewScreen" ref="previewContainerRef" class="preview-container">
        <div class="preview-stage" :style="previewStageStyle">
          <BigScreenRenderer
            :screen="previewScreen"
            fixed-size
            :show-empty-placeholder="false"
            :style="previewScreenStyle"
            @navigate="handlePreviewNavigate"
          />
        </div>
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
  width: 100%;
  min-width: 0;
  min-height: calc(100vh - 150px);
  padding: 16px;
  box-sizing: border-box;
  color: var(--bs-text);
  background: var(--bs-page-bg);
  border-radius: 12px;
  /* 三套主题共享控件变量，切换时同步更新面板、表单与操作按钮 */
  --el-bg-color: var(--bs-panel-elevated);
  --el-bg-color-overlay: var(--bs-panel-elevated);
  --el-fill-color: var(--bs-control-hover);
  --el-fill-color-light: var(--bs-control-bg);
  --el-fill-color-lighter: var(--bs-inset-bg);
  --el-fill-color-blank: var(--bs-panel-elevated);
  --el-text-color-primary: var(--bs-heading);
  --el-text-color-regular: var(--bs-text);
  --el-text-color-secondary: var(--bs-secondary);
  --el-text-color-placeholder: var(--bs-muted);
  --el-border-color: var(--bs-border-strong);
  --el-border-color-light: var(--bs-border);
  --el-border-color-lighter: var(--bs-border-soft);
  --el-disabled-bg-color: var(--bs-inset-bg);
  --el-disabled-text-color: var(--bs-muted);
  --el-disabled-border-color: var(--bs-border-soft);
  --el-switch-off-color: var(--bs-border-strong);
  --el-color-primary: var(--bs-accent);
  --el-color-primary-light-3: var(--bs-accent-hover);
  --el-color-primary-light-5: var(--bs-primary-light-5);
  --el-color-primary-light-7: var(--bs-primary-light-7);
  --el-color-primary-light-8: var(--bs-primary-light-8);
  --el-color-primary-light-9: var(--bs-primary-light-9);
  --el-color-primary-dark-2: var(--bs-primary-dark-2);
}

/* 滚动条使用低对比中性色，避免成为视觉焦点 */
.big-screen-config * {
  scrollbar-width: thin;
  scrollbar-color: var(--bs-scrollbar) transparent;
}

.big-screen-config *::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.big-screen-config *::-webkit-scrollbar-thumb {
  background: var(--bs-scrollbar);
  border-radius: 4px;
}

.big-screen-config *::-webkit-scrollbar-thumb:hover {
  background: var(--bs-scrollbar-hover);
}

.big-screen-config *::-webkit-scrollbar-track {
  background: transparent;
}

.panel {
  box-sizing: border-box;
  border: 1px solid var(--bs-border);
  border-radius: 10px;
  background: var(--bs-panel-bg);
  box-shadow: var(--bs-panel-shadow);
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
  color: var(--bs-secondary);
  font-size: 13px;
}

.field-hint,
.section-subtitle,
.canvas-meta {
  color: var(--bs-muted);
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
  color: var(--bs-muted);
}

.template-options {
  display: flex;
  gap: 10px;
}

/* 新建大屏弹窗中模板需要换行展示 */
.new-screen-templates {
  flex-wrap: wrap;
}

.layout-dialog-tip {
  display: block;
  margin-bottom: 10px;
}

.template-option {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 112px;
  padding: 8px;
  color: var(--bs-secondary);
  font: inherit;
  background: var(--bs-control-bg);
  border: 1px solid var(--bs-border-strong);
  border-radius: 8px;
  cursor: pointer;
  transition:
    border-color 0.2s,
    background 0.2s,
    transform 0.2s;
}

.template-option:hover,
.template-option.active {
  color: var(--bs-accent-text);
  background: var(--bs-accent-soft);
  border-color: var(--bs-accent);
  transform: translateY(-1px);
}

.template-preview {
  width: 100%;
  height: 52px;
  gap: 3px;
  padding: 4px;
  box-sizing: border-box;
  background: var(--bs-inset-bg);
  border-radius: 4px;
}

.template-cell {
  min-width: 0;
  min-height: 0;
  background: var(--bs-preview-cell);
  border-radius: 2px;
}

.template-option.active .template-cell {
  background: var(--bs-accent);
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

.grid-three-column,
.grid-map {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.grid-map > .canvas-zone:nth-child(2) .canvas-component {
  min-height: 120px;
}

/* 组件自带高度时槽位严格跟随组件，不再被最小高度撑开 */
.grid-map > .canvas-zone:nth-child(2) .canvas-component.has-own-height,
.grid-map > .canvas-zone:nth-child(2) .canvas-component.is-dock-bottom {
  min-height: 0;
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

.config-body {
  display: grid;
  grid-template-columns: 240px minmax(420px, 1fr) 340px;
  gap: 14px;
  /* 左右两侧工具栏同高对齐 */
  align-items: stretch;
  min-width: 0;
}

.component-panel,
.property-panel {
  min-width: 0;
  max-height: 820px;
  padding: 16px;
  overflow-y: auto;
}

.panel-title {
  margin-bottom: 12px;
  padding-bottom: 10px;
  color: var(--bs-heading);
  font-size: 14px;
  font-weight: 600;
  border-bottom: 1px solid var(--bs-border);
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
  color: var(--bs-text);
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
  color: var(--bs-muted);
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
  color: var(--bs-text);
  font-size: 13px;
  background: var(--bs-control-bg);
  border: 1px solid var(--bs-border);
  border-radius: 7px;
  cursor: grab;
  transition:
    color 0.2s,
    border-color 0.2s,
    background 0.2s;
}

.component-item:hover {
  color: var(--bs-heading);
  background: var(--bs-control-hover);
  border-color: var(--bs-accent);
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 组件列表悬停预览浮层：不拦截鼠标，避免影响拖拽 */
.component-preview-pop {
  position: fixed;
  z-index: 2100;
  width: 320px;
  padding: 10px;
  pointer-events: none;
  background: var(--bs-panel-elevated);
  border: 1px solid var(--bs-border-strong);
  border-radius: 8px;
  box-shadow: var(--bs-popover-shadow);
}

.component-preview-title {
  margin-bottom: 8px;
  overflow: hidden;
  color: var(--bs-heading);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.component-preview-path {
  margin: -4px 0 8px;
  overflow: hidden;
  color: var(--bs-muted);
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.component-preview-map-tip {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--bs-muted);
  font-size: 12px;
  text-align: center;
}

.component-preview-map-tip small {
  font-size: 10px;
  opacity: 0.8;
}

.component-preview-body {
  position: relative;
  height: 180px;
  overflow: hidden;
}

/* 与画布同一思路：先按 640×360 的真实布局渲染，再整体缩放，保证预览布局与画布一致 */
.component-preview-stage {
  width: 640px;
  height: 360px;
  transform: scale(0.5);
  transform-origin: top left;
}

.component-preview-stage > * {
  width: 100%;
  height: 100%;
}

.component-badge {
  flex: none;
  padding: 1px 5px;
  color: var(--bs-accent-text);
  font-size: 10px;
  background: color-mix(in srgb, var(--bs-accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--bs-accent) 25%, transparent);
  border-radius: 3px;
}

.component-empty-hint {
  display: block;
  margin-top: 4px;
  color: var(--bs-muted);
  font-size: 11px;
  line-height: 1.5;
  white-space: normal;
}

.component-empty,
.drag-tip {
  color: var(--bs-muted);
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
  color: var(--bs-heading);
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

/* 画布按真实分辨率渲染后缩放，外层占位保持缩放后的尺寸；列宽大于画布时水平居中 */
.canvas-stage {
  position: relative;
  flex: none;
  margin: 0 auto;
}

.layout-canvas {
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 16px;
  padding: 12px;
  overflow: hidden;
  box-sizing: border-box;
  background:
    linear-gradient(color-mix(in srgb, var(--bs-canvas-accent) 5%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--bs-canvas-accent) 5%, transparent) 1px, transparent 1px),
    radial-gradient(circle at 50% 0%, var(--bs-canvas-start) 0%, var(--bs-canvas-end) 65%);
  background-size:
    32px 32px,
    32px 32px,
    100% 100%;
  border: 1px solid var(--bs-canvas-border);
  border-radius: 10px;
  box-shadow: inset 0 0 32px color-mix(in srgb, var(--bs-canvas-accent) 4%, transparent);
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
  outline: 2px solid var(--bs-canvas-accent);
  outline-offset: -2px;
}

.canvas-map-caption {
  position: absolute;
  right: 8px;
  bottom: 6px;
  padding: 1px 6px;
  color: var(--bs-canvas-text);
  font-size: 10px;
  background: var(--bs-canvas-overlay-strong);
  border: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 28%, transparent);
  border-radius: 3px;
  pointer-events: none;
  opacity: 0;
  transform: scale(var(--canvas-inverse-scale, 1));
  transform-origin: bottom right;
  transition: opacity 0.2s ease;
}

.canvas-map-layer:hover .canvas-map-caption,
.canvas-map-layer.selected .canvas-map-caption {
  opacity: 1;
}

.canvas-map-toolbar {
  position: absolute;
  top: 8px;
  /* 放在画布左上角，避开各组件右上角的移除按钮 */
  left: 8px;
  z-index: 3;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 2px 9px;
  color: var(--bs-canvas-text);
  font-size: 11px;
  background: var(--bs-canvas-overlay-strong);
  border: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 30%, transparent);
  border-radius: 999px;
  backdrop-filter: blur(4px);
  transform: scale(var(--canvas-inverse-scale, 1));
  transform-origin: top left;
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
  background: var(--bs-header-zone-bg);
  border: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 20%, transparent);
  border-radius: 8px;
  box-shadow: inset 0 0 24px color-mix(in srgb, var(--bs-canvas-accent) 3%, transparent);
  cursor: pointer;
}

.canvas-header-zone.no-padding {
  width: calc(100% + 24px);
  margin-right: -12px;
  margin-left: -12px;
  border-radius: 0;
}

.canvas-header-zone:hover,
.canvas-header-zone.selected {
  outline: 2px solid var(--bs-warning);
  outline-offset: -2px;
}

.canvas-zones {
  flex: 1;
  gap: 16px;
  min-width: 0;
  min-height: 0;
}

.canvas-zone {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 110px;
  padding: 12px;
  overflow: hidden;
  box-sizing: border-box;
  cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 20%, transparent);
  border-radius: 8px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 2%),
    inset 0 0 24px color-mix(in srgb, var(--bs-canvas-accent) 3%, transparent);
}

/* 与展示页一致的装饰角标 */
.canvas-zone::before,
.canvas-zone::after {
  position: absolute;
  width: 14px;
  height: 14px;
  pointer-events: none;
  content: "";
  border-color: color-mix(in srgb, var(--bs-canvas-accent) 42%, transparent);
  border-style: solid;
}

.canvas-zone::before {
  top: 4px;
  left: 4px;
  border-width: 1px 0 0 1px;
  border-top-left-radius: 4px;
}

.canvas-zone::after {
  right: 4px;
  bottom: 4px;
  border-width: 0 1px 1px 0;
  border-bottom-right-radius: 4px;
}

.canvas-zone:hover,
.canvas-zone.selected {
  outline: 2px solid var(--bs-canvas-accent);
  outline-offset: -2px;
}

/* 不使用区域样式：不绘制边框、装饰角标与内边距，背景透明，外观由组件自身样式决定 */
.canvas-zone.is-plain {
  padding: 0;
  border-color: transparent;
  box-shadow: none;
}

.canvas-zone.is-plain::before,
.canvas-zone.is-plain::after {
  display: none;
}

/* 空区域与展示页一致：不显示边框和背景，仅悬停时提示可投放 */
.canvas-zone.is-empty {
  border-color: transparent;
  box-shadow: none;
}

.canvas-zone.is-empty::before,
.canvas-zone.is-empty::after {
  display: none;
}

.canvas-zone.is-empty:hover {
  border-style: dashed;
  border-color: color-mix(in srgb, var(--bs-canvas-accent) 42%, transparent);
}

.canvas-zone.is-empty .zone-empty {
  opacity: 0;
  transition: opacity 0.2s ease;
}

.canvas-zone.is-empty:hover .zone-empty {
  opacity: 1;
}

.zone-title {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  padding-bottom: 6px;
  color: var(--bs-canvas-text);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
  border-bottom: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 18%, transparent);
}

.zone-title::before {
  width: 3px;
  height: 14px;
  background: var(--bs-canvas-accent);
  border-radius: 2px;
  content: "";
}

/* 区域序号仅在悬停/选中时出现，避免干扰与展示页一致的视觉效果 */
.zone-caption {
  position: absolute;
  top: 5px;
  left: 7px;
  z-index: 3;
  padding: 1px 5px;
  color: var(--bs-canvas-muted);
  font-size: 10px;
  background: var(--bs-canvas-overlay);
  border-radius: 3px;
  pointer-events: none;
  opacity: 0;
  transform: scale(var(--canvas-inverse-scale, 1));
  transform-origin: top left;
  transition: opacity 0.2s ease;
}

.canvas-zone:hover .zone-caption,
.canvas-zone.selected .zone-caption {
  opacity: 1;
}

.zone-components {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 0;
}

.canvas-component {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

/* 组件自身有高度时槽位跟随组件高度，其余组件没有高度则均分区域高度 */
.canvas-component.has-own-height {
  flex: 0 0 auto;
}

/* 绝对定位贴底的组件：槽位高度由组件实测高度回填（见 vDockHeight），并贴到区域底部 */
.canvas-component.is-dock-bottom {
  flex: 0 0 auto;
  min-height: 0;
  margin-top: auto;
}

/* 用 flex 拉伸组件根节点，绝对定位的组件（如底部视频面板）保持自身高度 */
.canvas-component > :not(.remove-component):not(.component-path-tag) {
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.header-component {
  flex: 1;
  width: 100%;
}

/* 自定义组件源文件路径：悬停组件时显示，不拦截鼠标，抵消画布缩放保持可读 */
.component-path-tag {
  position: absolute;
  top: 4px;
  left: 6px;
  z-index: 15;
  max-width: calc(100% - 40px);
  overflow: hidden;
  padding: 1px 5px;
  color: var(--bs-canvas-accent);
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: var(--bs-canvas-overlay);
  border: 1px solid color-mix(in srgb, var(--bs-canvas-accent) 20%, transparent);
  border-radius: 3px;
  pointer-events: none;
  opacity: 0;
  transform: scale(var(--canvas-inverse-scale, 1));
  transform-origin: top left;
  transition: opacity 0.15s ease;
}

.canvas-component:hover .component-path-tag,
.canvas-map-layer:hover > .component-path-tag {
  opacity: 1;
}

.remove-component {
  position: absolute;
  top: 4px;
  right: 4px;
  /* 高于「配置地图」等悬浮工具条，避免被遮挡 */
  z-index: 20;
  width: 24px !important;
  height: 24px !important;
  min-height: 24px;
  padding: 0;
  /* 默认隐藏，避免遮挡组件内容；悬停组件时再显示 */
  opacity: 0;
  pointer-events: none;
  transform: scale(var(--canvas-inverse-scale, 1));
  transform-origin: top right;
  transition: opacity 0.15s ease;
}

.canvas-component:hover .remove-component,
.remove-component:focus-visible {
  opacity: 1;
  pointer-events: auto;
}

.zone-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 64px;
  color: var(--bs-canvas-muted);
  font-size: 12px;
  text-align: center;
  transform: scale(var(--canvas-inverse-scale, 1));
}

.component-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 70px;
  color: var(--bs-canvas-muted);
  border: 1px dashed var(--bs-canvas-border);
}

.selected-zone-label {
  margin-bottom: 14px;
  padding: 8px 10px;
  color: var(--bs-accent-text);
  font-size: 13px;
  background: var(--bs-accent-soft);
  border-left: 3px solid var(--bs-accent);
  border-radius: 4px;
}

.property-section {
  margin: 16px 0;
  padding: 12px;
  background: var(--bs-inset-bg);
  border: 1px solid var(--bs-border);
  border-radius: 7px;
}

.property-section-title {
  margin-bottom: 12px;
  color: var(--bs-heading);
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
  background: var(--bs-inset-bg);
  border: 1px solid var(--bs-border);
  border-radius: 7px;
}

.component-properties-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  color: var(--bs-warning);
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid var(--bs-border);
  cursor: pointer;
  user-select: none;
}

/* 折叠时只保留标题行，配置项不渲染 */
.component-properties-title:not(.is-expanded) {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom-color: transparent;
}

.component-expand-icon {
  margin-right: 4px;
  vertical-align: -2px;
  transition: transform 0.15s ease;
}

.component-properties-title.is-expanded .component-expand-icon {
  transform: rotate(90deg);
}

.component-options-tip {
  margin-bottom: 8px;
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
  color: var(--bs-muted);
  font-size: 11px;
  font-weight: 400;
}

.component-option-section {
  margin-bottom: 14px;
  padding: 10px 12px;
  background: color-mix(in srgb, var(--bs-accent) 7%, transparent);
  border: 1px dashed color-mix(in srgb, var(--bs-accent) 24%, transparent);
  border-radius: 7px;
}

.component-option-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--bs-accent-text);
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
  color: var(--bs-success);
  font-size: 13px;
  font-weight: 600;
  border-top: 1px solid var(--bs-border);
}

.component-navigate-title span {
  color: var(--bs-muted);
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
  color: var(--bs-secondary);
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
  color: var(--bs-text);
  background: var(--bs-inset-bg);
  box-shadow: 0 0 0 1px var(--bs-border-strong) inset;
}

.big-screen-config :deep(.el-input__inner),
.big-screen-config :deep(.el-textarea__inner) {
  color: var(--bs-text);
}

.big-screen-config :deep(.el-radio-button__inner) {
  color: var(--bs-secondary);
  background: var(--bs-control-bg);
  border-color: var(--bs-border-strong);
  box-shadow: none;
}

.big-screen-config :deep(.el-empty__description p) {
  color: var(--bs-muted);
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
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 88vh;
  min-height: 480px;
  overflow: hidden;
  background: var(--bs-canvas-end);
  border-radius: 8px;
}

.preview-stage {
  position: relative;
  flex: none;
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
  background: var(--bs-scrollbar);
  border-radius: 6px;
}

@media (max-width: 1500px) {
  .config-body {
    grid-template-columns: 210px minmax(360px, 1fr) 310px;
  }

  .screen-secondary-row {
    gap: 12px 16px;
  }
}

@media (max-width: 1200px) {
  .config-body {
    grid-template-columns: 200px minmax(0, 1fr);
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
}
</style>

<style>
/* 主题变量挂在 body 上，配置页与 teleport 到 body 的弹层可以共享同一套配色 */
body:has(.big-screen-config[data-theme="warm"]) {
  --bs-page-bg: #e8e6e1;
  --bs-panel-bg: #f7f5f0;
  --bs-panel-elevated: #fffdf8;
  --bs-control-bg: #eeece7;
  --bs-control-hover: #e2e8eb;
  --bs-inset-bg: #efede8;
  --bs-text: #41484e;
  --bs-heading: #283139;
  --bs-secondary: #66727a;
  --bs-muted: #7a848a;
  --bs-border: #d8d5ce;
  --bs-border-strong: #bdc3c5;
  --bs-border-soft: #e5e2dc;
  --bs-accent: #6f8ea3;
  --bs-accent-hover: #87a2b4;
  --bs-accent-text: #52748a;
  --bs-accent-soft: #e0e9ee;
  --bs-primary-light-5: #b7c7d2;
  --bs-primary-light-7: #d3dfe6;
  --bs-primary-light-8: #e1e9ee;
  --bs-primary-light-9: #edf3f6;
  --bs-primary-dark-2: #5d7b8f;
  --bs-scrollbar: #b4b9ba;
  --bs-scrollbar-hover: #929da2;
  --bs-panel-shadow: 0 4px 16px rgb(72 64 50 / 7%);
  --bs-popover-shadow: 0 12px 28px rgb(54 61 65 / 14%);
  --bs-preview-cell: #9aadb7;
  --bs-canvas-start: #202b35;
  --bs-canvas-end: #151e27;
  --bs-canvas-border: #3c4a56;
  --bs-canvas-text: #d5dfe5;
  --bs-canvas-muted: #95a5b0;
  --bs-canvas-accent: #96b1c1;
  --bs-canvas-overlay: rgb(15 23 31 / 65%);
  --bs-canvas-overlay-strong: rgb(15 23 31 / 82%);
  --bs-header-zone-bg: #222f3b;
  --bs-warning: #a98b5f;
  --bs-success: #668a73;
}

body:has(.big-screen-config[data-theme="deep"]) {
  --bs-page-bg: #121b2b;
  --bs-panel-bg: #1b2940;
  --bs-panel-elevated: #22334d;
  --bs-control-bg: #233550;
  --bs-control-hover: #2b405e;
  --bs-inset-bg: #16243a;
  --bs-text: #c7d3e4;
  --bs-heading: #e2eaf4;
  --bs-secondary: #a2b3c9;
  --bs-muted: #8295af;
  --bs-border: #30445f;
  --bs-border-strong: #435c7a;
  --bs-border-soft: #273a54;
  --bs-accent: #82a9d8;
  --bs-accent-hover: #9cbce4;
  --bs-accent-text: #a9c8eb;
  --bs-accent-soft: #253d5e;
  --bs-primary-light-5: #526d94;
  --bs-primary-light-7: #354b6c;
  --bs-primary-light-8: #2c405e;
  --bs-primary-light-9: #233550;
  --bs-primary-dark-2: #6b91c2;
  --bs-scrollbar: #465c78;
  --bs-scrollbar-hover: #607996;
  --bs-panel-shadow: 0 8px 24px rgb(3 10 24 / 18%);
  --bs-popover-shadow: 0 12px 28px rgb(3 10 24 / 32%);
  --bs-preview-cell: #627fa5;
  --bs-canvas-start: #182942;
  --bs-canvas-end: #101b2e;
  --bs-canvas-border: #344d6e;
  --bs-canvas-text: #d7e3f1;
  --bs-canvas-muted: #8ea2bc;
  --bs-canvas-accent: #8fb5e3;
  --bs-canvas-overlay: rgb(9 17 31 / 65%);
  --bs-canvas-overlay-strong: rgb(9 17 31 / 82%);
  --bs-header-zone-bg: #1d304c;
  --bs-warning: #c2a779;
  --bs-success: #8fb39d;
}

body:has(.big-screen-config[data-theme="mint"]) {
  --bs-page-bg: #e8ede9;
  --bs-panel-bg: #f7faf6;
  --bs-panel-elevated: #ffffff;
  --bs-control-bg: #edf2ee;
  --bs-control-hover: #e0ebe4;
  --bs-inset-bg: #eff3ef;
  --bs-text: #414c47;
  --bs-heading: #28362f;
  --bs-secondary: #68776f;
  --bs-muted: #7c8982;
  --bs-border: #d4ded7;
  --bs-border-strong: #bac8bf;
  --bs-border-soft: #e2e9e4;
  --bs-accent: #709588;
  --bs-accent-hover: #89aa9e;
  --bs-accent-text: #52786b;
  --bs-accent-soft: #dfebe4;
  --bs-primary-light-5: #b6ccc3;
  --bs-primary-light-7: #d2e1da;
  --bs-primary-light-8: #e0eae5;
  --bs-primary-light-9: #edf4f0;
  --bs-primary-dark-2: #5e8175;
  --bs-scrollbar: #b3bfb7;
  --bs-scrollbar-hover: #91a198;
  --bs-panel-shadow: 0 4px 16px rgb(48 70 58 / 7%);
  --bs-popover-shadow: 0 12px 28px rgb(42 61 51 / 14%);
  --bs-preview-cell: #91aaa0;
  --bs-canvas-start: #22332f;
  --bs-canvas-end: #172622;
  --bs-canvas-border: #3d514a;
  --bs-canvas-text: #d6e1dc;
  --bs-canvas-muted: #96aaa1;
  --bs-canvas-accent: #96b8ab;
  --bs-canvas-overlay: rgb(15 27 23 / 65%);
  --bs-canvas-overlay-strong: rgb(15 27 23 / 82%);
  --bs-header-zone-bg: #243832;
  --bs-warning: #a38d68;
  --bs-success: #5f8870;
}

/* 配置页的弹层（下拉、对话框、消息框、消息提示）挂载到 body；
   用 :has 限定仅在配置页存在时生效，避免影响其他页面 */
body:has(.big-screen-config) .el-popper.is-light,
body:has(.big-screen-config) .el-dialog,
body:has(.big-screen-config) .el-message-box,
body:has(.big-screen-config) .el-message {
  --el-bg-color: var(--bs-panel-elevated);
  --el-bg-color-overlay: var(--bs-panel-elevated);
  --el-fill-color: var(--bs-control-hover);
  --el-fill-color-light: var(--bs-control-bg);
  --el-fill-color-lighter: var(--bs-inset-bg);
  --el-fill-color-blank: var(--bs-panel-elevated);
  --el-text-color-primary: var(--bs-heading);
  --el-text-color-regular: var(--bs-text);
  --el-text-color-secondary: var(--bs-secondary);
  --el-text-color-placeholder: var(--bs-muted);
  --el-border-color: var(--bs-border-strong);
  --el-border-color-light: var(--bs-border);
  --el-border-color-lighter: var(--bs-border-soft);
  --el-disabled-bg-color: var(--bs-inset-bg);
  --el-disabled-text-color: var(--bs-muted);
  --el-disabled-border-color: var(--bs-border-soft);
  --el-switch-off-color: var(--bs-border-strong);
  --el-color-primary: var(--bs-accent);
  --el-color-primary-light-3: var(--bs-accent-hover);
  --el-color-primary-light-5: var(--bs-primary-light-5);
  --el-color-primary-light-7: var(--bs-primary-light-7);
  --el-color-primary-light-8: var(--bs-primary-light-8);
  --el-color-primary-light-9: var(--bs-primary-light-9);
  --el-color-primary-dark-2: var(--bs-primary-dark-2);
}

body:has(.big-screen-config) .el-popper.is-light {
  border-color: var(--bs-border-strong);
}

body:has(.big-screen-config) .el-dialog {
  border: 1px solid var(--bs-border-strong);
}

body:has(.big-screen-config) .el-select-dropdown,
body:has(.big-screen-config) .el-dialog {
  scrollbar-width: thin;
  scrollbar-color: var(--bs-scrollbar) transparent;
}

body:has(.big-screen-config) .el-select-dropdown::-webkit-scrollbar,
body:has(.big-screen-config) .el-dialog::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

body:has(.big-screen-config) .el-select-dropdown::-webkit-scrollbar-thumb,
body:has(.big-screen-config) .el-dialog::-webkit-scrollbar-thumb {
  background: var(--bs-scrollbar);
  border-radius: 4px;
}

body:has(.big-screen-config) .el-select-dropdown::-webkit-scrollbar-track,
body:has(.big-screen-config) .el-dialog::-webkit-scrollbar-track {
  background: transparent;
}
</style>
