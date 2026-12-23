<script setup lang="ts">
import { computed, provide, type CSSProperties } from "vue";
import { hasOwnHeight, resolveScreenComponent } from "../component-registry";
import { withAlpha } from "../color";
import { createScreenMapRegistry, screenMapKey } from "../map-api";
import { getZoneColumnPercent } from "../model";
import type { BigScreen, ScreenComponent, ScreenNavigatePayload, ScreenZone } from "../types";

const props = withDefaults(
  defineProps<{
    screen: BigScreen;
    fixedSize?: boolean;
    showEmptyPlaceholder?: boolean;
  }>(),
  { fixedSize: true, showEmptyPlaceholder: true },
);

const emit = defineEmits<{
  navigate: [payload: ScreenNavigatePayload];
}>();

const mapRegistry = createScreenMapRegistry();
provide(screenMapKey, mapRegistry);

const screenStyle = computed(() =>
  props.fixedSize
    ? { width: `${props.screen.screenWidth}px`, height: `${props.screen.screenHeight}px` }
    : { width: "100%", height: "100%" },
);

const headerStyle = computed<CSSProperties | undefined>(() => {
  const config = props.screen.headerZone.config;
  return config.heightMode === "fixed" ? { height: `${config.height}px`, flex: "none" } : undefined;
});

const mapZone = computed(() => props.screen.mapZone);
const mapFullscreen = computed(() => props.screen.mapZone?.config.fullscreen === true);
const showMap = computed(
  () =>
    !!props.screen.mapZone?.component && (mapFullscreen.value || props.screen.template === "map"),
);
const mapLayerStyle = computed(() => ({
  opacity: props.screen.mapZone?.config.opacity ?? 0.9,
}));
const contentBgOpacity = computed(() => props.screen.mapZone?.config.contentOpacity ?? 1);

const rendererStyle = computed<CSSProperties>(() => ({
  ...screenStyle.value,
  "--map-content-bg": String(contentBgOpacity.value),
}));

/** 全屏地图布局下，左右两列宽度跟随区域内组件的宽度，中间列占剩余空间 */
const bodyStyle = computed<CSSProperties | undefined>(() => {
  if (props.screen.template !== "map") return undefined;
  const [leftZone, , rightZone] = props.screen.zones;
  if (!leftZone || !rightZone) return undefined;
  const screenWidth = props.screen.screenWidth;
  return {
    gridTemplateColumns: `${getZoneColumnPercent(leftZone, screenWidth)} minmax(0, 1fr) ${getZoneColumnPercent(rightZone, screenWidth)}`,
  };
});

/** 透明度只作用于区域背景色，不影响文字与图表内容；未放置组件的区域整体透明 */
function getZoneStyle(zone: ScreenZone): CSSProperties {
  if (zone.components.length === 0 || zone.props.plain) return { background: "transparent" };
  if (!mapFullscreen.value) return { background: zone.props.background };
  return { background: withAlpha(zone.props.background, contentBgOpacity.value) };
}

function handleZoneClick(zone: ScreenZone) {
  if (zone.props.navigateTo.screenId) {
    emit("navigate", { navigateTo: zone.props.navigateTo });
  }
}

function handleComponentClick(event: MouseEvent, component: ScreenComponent) {
  if (!component.navigateTo.screenId) return;
  event.stopPropagation();
  emit("navigate", { navigateTo: component.navigateTo });
}

function handleHeaderClick(event: MouseEvent) {
  const component = props.screen.headerZone.component;
  if (component) handleComponentClick(event, component);
}

function handleComponentItemClick(component: ScreenComponent, clickData: unknown) {
  if (!component.navigateTo.screenId) return;
  emit("navigate", { navigateTo: component.navigateTo, clickData });
}
</script>

<template>
  <div
    class="screen-renderer"
    :class="[`layout-${screen.template}`, { 'map-fullscreen': mapFullscreen }]"
    :style="rendererStyle"
  >
    <div
      v-if="showMap && mapZone?.component"
      class="screen-map-layer"
      :class="mapFullscreen ? 'is-fullscreen' : 'is-center'"
      :style="mapLayerStyle"
    >
      <component
        :is="resolveScreenComponent(mapZone.component)"
        v-if="resolveScreenComponent(mapZone.component)"
        :options="mapZone.component.options"
      />
    </div>

    <header
      v-if="screen.headerZone.component"
      class="screen-header"
      :class="{
        'no-padding': screen.headerZone.config.noPadding,
        'is-navigable': screen.headerZone.component.navigateTo.screenId,
      }"
      :style="headerStyle"
      @click="handleHeaderClick"
    >
      <div class="screen-component">
        <component
          :is="resolveScreenComponent(screen.headerZone.component)"
          v-if="resolveScreenComponent(screen.headerZone.component)"
          :title="screen.headerZone.component.label"
          :data-source="screen.headerZone.component.dataSource"
          :options="screen.headerZone.component.options"
        />
        <div v-else class="component-placeholder">{{ screen.headerZone.component.label }}</div>
      </div>
    </header>

    <main class="screen-body" :style="bodyStyle">
      <section
        v-for="(zone, zoneIndex) in screen.zones"
        :key="zoneIndex"
        class="screen-zone"
        :class="{
          'is-navigable': zone.props.navigateTo.screenId,
          'has-title': zone.props.title,
          'is-empty': zone.components.length === 0,
          'is-plain': zone.props.plain === true,
        }"
        :style="getZoneStyle(zone)"
        @click="handleZoneClick(zone)"
      >
        <div v-if="zone.props.title" class="screen-zone-title">{{ zone.props.title }}</div>
        <div
          v-for="component in zone.components"
          :key="component.id"
          class="screen-component"
          :class="{
            'is-navigable': component.navigateTo.screenId,
            'has-own-height': hasOwnHeight(component),
          }"
          @click="handleComponentClick($event, component)"
        >
          <component
            :is="resolveScreenComponent(component)"
            v-if="resolveScreenComponent(component)"
            :title="component.label"
            :data-source="component.dataSource"
            :options="component.options"
            @item-click="handleComponentItemClick(component, $event)"
          />
          <div v-else class="component-placeholder">{{ component.label || "组件未加载" }}</div>
        </div>
        <div v-if="zone.components.length === 0 && showEmptyPlaceholder" class="zone-placeholder">
          区域 {{ zoneIndex + 1 }}
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.screen-renderer {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-sizing: border-box;
  padding: 12px;
  overflow: hidden;
  color: #e0e6f0;
  background:
    linear-gradient(rgb(64 158 255 / 4%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(64 158 255 / 4%) 1px, transparent 1px),
    radial-gradient(circle at 50% 0%, #101f36 0%, #080f1c 55%, #05070c 100%);
  background-size:
    40px 40px,
    40px 40px,
    100% 100%;
}

.screen-map-layer {
  position: absolute;
  z-index: 0;
  overflow: hidden;
  pointer-events: auto;
  cursor: grab;
  border-radius: 10px;
  transition: opacity 0.3s ease;
}

.screen-map-layer:active {
  cursor: grabbing;
}

.screen-map-layer.is-fullscreen {
  inset: 0;
  border-radius: 0;
}

.screen-map-layer.is-center {
  top: 12%;
  right: 25%;
  bottom: 4%;
  left: 25%;
}

.screen-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: stretch;
  justify-content: center;
  width: 100%;
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgb(64 158 255 / 12%);
  border-radius: 8px;
  background: #16213e;
  box-shadow: inset 0 0 28px rgb(64 158 255 / 5%);
}

.screen-header.no-padding {
  width: calc(100% + 24px);
  margin-right: -12px;
  margin-left: -12px;
  border-radius: 0;
}

.screen-header .screen-component {
  min-height: 80px;
}

.screen-body {
  position: relative;
  z-index: 1;
  display: grid;
  flex: 1;
  gap: 16px;
  min-height: 0;
  overflow: hidden;
  pointer-events: none;
}

.layout-two-column .screen-body {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.layout-three-column .screen-body,
.layout-map .screen-body {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.layout-left-main .screen-body {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
}

.layout-left-main .screen-zone:first-child {
  grid-row: 1 / 3;
}

.layout-dashboard .screen-body {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.layout-dashboard .screen-zone:nth-child(4) {
  grid-column: span 2;
}

.layout-four-grid .screen-body {
  grid-template-rows: repeat(2, minmax(0, 1fr));
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.screen-renderer.map-fullscreen .screen-header {
  background: rgb(12 26 46 / var(--map-content-bg, 0.8));
  backdrop-filter: blur(2px);
}

.screen-zone {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 0;
  padding: 12px;
  overflow: hidden;
  pointer-events: auto;
  border: 1px solid rgb(64 158 255 / 12%);
  border-radius: 8px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 4%),
    inset 0 0 28px rgb(64 158 255 / 4%);
}

/* 不使用区域样式：不绘制边框、装饰角标与内边距，背景透明，外观由组件自身样式决定 */
.screen-zone.is-plain {
  padding: 0;
  border-color: transparent;
  box-shadow: none;
}

.screen-zone.is-plain::before,
.screen-zone.is-plain::after {
  display: none;
}

/* 空区域不绘制边框且不拦截鼠标，让地图可以拖动、缩放 */
.screen-zone.is-empty {
  pointer-events: none;
  border-color: transparent;
  box-shadow: none;
}

.screen-zone.is-empty::before,
.screen-zone.is-empty::after {
  display: none;
}

/* 全屏地图布局：中间列作为地图操作区，区域空白处（含组件外的留白）穿透给地图，组件本身仍可交互 */
.layout-map .screen-zone:nth-child(2),
.layout-map .screen-zone:nth-child(2) .screen-component {
  pointer-events: none;
}

/* 中间列浮层：槽位高度跟随组件自身高度，组件在顶部/底部分布，中间留给地图 */
.layout-map .screen-zone:nth-child(2) {
  justify-content: space-between;
}

.layout-map .screen-zone:nth-child(2) .screen-component {
  flex: 0 0 auto;
  min-height: 120px;
}

/* 组件自带高度时槽位严格跟随组件，不再被最小高度撑开 */
.layout-map .screen-zone:nth-child(2) .screen-component.has-own-height {
  min-height: 0;
}

.layout-map .screen-zone:nth-child(2) .screen-component > * {
  pointer-events: auto;
}

.screen-zone::before,
.screen-zone::after {
  position: absolute;
  width: 14px;
  height: 14px;
  pointer-events: none;
  content: "";
  border-color: rgb(96 176 255 / 45%);
  border-style: solid;
}

.screen-zone::before {
  top: 4px;
  left: 4px;
  border-width: 1px 0 0 1px;
  border-top-left-radius: 4px;
}

.screen-zone::after {
  right: 4px;
  bottom: 4px;
  border-width: 0 1px 1px 0;
  border-bottom-right-radius: 4px;
}

.screen-zone-title {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  padding-bottom: 6px;
  color: #d7e7ff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
  border-bottom: 1px solid rgb(64 158 255 / 18%);
}

.screen-zone-title::before {
  width: 3px;
  height: 14px;
  background: linear-gradient(180deg, #6cc6ff, #409eff);
  border-radius: 2px;
  box-shadow: 0 0 8px rgb(64 158 255 / 60%);
  content: "";
}

.screen-component {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

/* 组件自身有高度时槽位跟随组件高度，其余组件没有高度则均分区域高度 */
.screen-component.has-own-height {
  flex: 0 0 auto;
}

.is-navigable {
  cursor: pointer;
}

.component-placeholder,
.zone-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 60px;
  color: #7f8ba3;
  border: 1px dashed #3d4963;
  border-radius: 6px;
}
</style>
