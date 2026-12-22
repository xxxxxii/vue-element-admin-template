<script lang="ts">
export default { label: '地图控制' }
</script>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useScreenMapApi } from '../map-api'

const map = useScreenMapApi()

const connected = ref(false)
const activeStyle = ref('dark')
const activeRegion = ref('china')
const showArea = ref(true)
const showBorder = ref(true)
const view3D = ref(true)

const styles = [
  { key: 'dark', label: '幻影黑' },
  { key: 'darkblue', label: '极夜蓝' },
  { key: 'normal', label: '标准' },
  { key: 'whitesmoke', label: '远山黛' },
] as const

const regions = [
  { key: 'china', label: '全国' },
  { key: '500000', label: '重庆' },
  { key: '510000', label: '四川' },
] as const

onMounted(() => {
  connected.value = map.isAvailable()
  const options = map.getOptions()
  activeStyle.value = options.mapStyle
  activeRegion.value = options.region
  showArea.value = options.showArea
  showBorder.value = options.showBorder
  view3D.value = options.view3D
})

function applyStyle(style: (typeof styles)[number]): void {
  activeStyle.value = style.key
  map.update({ mapStyle: style.key })
}

function applyRegion(region: (typeof regions)[number]): void {
  activeRegion.value = region.key
  map.update({ region: region.key })
}

function toggleArea(): void {
  showArea.value = !showArea.value
  map.update({ showArea: showArea.value })
}

function toggleBorder(): void {
  showBorder.value = !showBorder.value
  map.update({ showBorder: showBorder.value })
}

function toggle3D(): void {
  view3D.value = !view3D.value
  map.update({ view3D: view3D.value })
}

function handleReset(): void {
  map.reset()
  const options = map.getOptions()
  activeStyle.value = options.mapStyle
  activeRegion.value = options.region
  showArea.value = options.showArea
  showBorder.value = options.showBorder
  view3D.value = options.view3D
}
</script>

<template>
  <div class="map-controller">
    <div class="mc-head">
      <span>地图控制</span>
      <span class="mc-status" :class="{ 'is-connected': connected }">
        {{ connected ? '已连接' : '预览/展示时生效' }}
      </span>
    </div>

    <div class="mc-row">
      <span class="mc-label">样式</span>
      <button
        v-for="style in styles"
        :key="style.key"
        type="button"
        class="mc-theme"
        :class="{ active: activeStyle === style.key }"
        @click="applyStyle(style)"
      >
        {{ style.label }}
      </button>
    </div>

    <div class="mc-row">
      <span class="mc-label">区域</span>
      <button
        v-for="region in regions"
        :key="region.key"
        type="button"
        class="mc-theme"
        :class="{ active: activeRegion === region.key }"
        @click="applyRegion(region)"
      >
        {{ region.label }}
      </button>
    </div>

    <div class="mc-row">
      <span class="mc-label">图层</span>
      <button type="button" class="mc-toggle" :class="{ active: showArea }" @click="toggleArea">
        区域面
      </button>
      <button
        type="button"
        class="mc-toggle"
        :class="{ active: showBorder }"
        @click="toggleBorder"
      >
        边界
      </button>
      <button type="button" class="mc-toggle" :class="{ active: view3D }" @click="toggle3D">
        3D
      </button>
      <button type="button" class="mc-reset" @click="handleReset">重置</button>
    </div>
  </div>
</template>

<style scoped>
.map-controller {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 10px 12px;
  overflow: auto;
  box-sizing: border-box;
  background: rgb(9 20 35 / 88%);
  border: 1px solid rgb(64 158 255 / 18%);
  border-radius: 8px;
}

.mc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  color: #e0e6f0;
  font-size: 13px;
  font-weight: 600;
}

.mc-status {
  color: #7f95b3;
  font-size: 10px;
  font-weight: 400;
}

.mc-status.is-connected {
  color: #67c23a;
}

.mc-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin-bottom: 8px;
}

.mc-row:last-child {
  margin-bottom: 0;
}

.mc-label {
  flex: none;
  width: 36px;
  color: #8fa6c4;
  font-size: 11px;
}

.mc-theme,
.mc-toggle,
.mc-reset {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 8px;
  color: #c6d4e6;
  font-size: 11px;
  cursor: pointer;
  background: rgb(24 44 72 / 65%);
  border: 1px solid rgb(64 158 255 / 18%);
  border-radius: 4px;
  transition: all 0.2s;
}

.mc-theme:hover,
.mc-toggle:hover,
.mc-reset:hover {
  border-color: rgb(64 158 255 / 55%);
}

.mc-theme.active {
  color: #e8f2ff;
  background: rgb(64 158 255 / 20%);
  border-color: #409eff;
}

.mc-reset {
  margin-left: auto;
}

.mc-toggle.active {
  color: #1b2432;
  background: #409eff;
  border-color: #409eff;
}
</style>
