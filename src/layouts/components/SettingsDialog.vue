<script setup lang="ts">
import { computed } from 'vue'

import AppSpinner from '@/components/AppSpinner.vue'
import { useI18n } from '@/locales'
import {
  LOADING_STYLES,
  PRESET_COLORS,
  useSettingsStore,
  type LayoutMode,
} from '@/stores/settings'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

const settings = useSettingsStore()
const { t } = useI18n()

const visible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val),
})

const layoutOptions = computed<Array<{ value: LayoutMode; label: string }>>(() => [
  { value: 'side', label: t('settings.layoutSide') },
  { value: 'top', label: t('settings.layoutTop') },
  { value: 'mix', label: t('settings.layoutMix') },
])

const sizeOptions = computed(() => [
  { value: 'large', label: t('settings.sizeLarge') },
  { value: 'default', label: t('settings.sizeDefault') },
  { value: 'small', label: t('settings.sizeSmall') },
])

const selectColor = (color: string) => {
  settings.themeColor = color
}

// 取色器允许清空，清空时保持原主题色
const handlePickerChange = (value: string | null) => {
  if (value) settings.themeColor = value
}

const presetColorValues = PRESET_COLORS.map((item) => item.color)

// 加载颜色清空时回退为跟随主题色
const handleLoadingColorChange = (value: string | null) => {
  settings.loadingColor = value ?? ''
}

const handleReset = () => {
  settings.resetSettings()
  ElMessage.success(t('settings.resetSuccess'))
}
</script>

<template>
  <el-dialog v-model="visible" :title="t('settings.title')" width="520px" append-to-body>
    <!-- 主题色 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.themeColor') }}</span>
      <div class="setting-content swatches">
        <button
          v-for="item in PRESET_COLORS"
          :key="item.color"
          type="button"
          class="swatch"
          :class="{ 'is-active': settings.themeColor.toLowerCase() === item.color }"
          :style="{ backgroundColor: item.color }"
          :title="item.label"
          @click="selectColor(item.color)"
        />
        <el-color-picker
          :model-value="settings.themeColor"
          @update:model-value="handlePickerChange"
        />
      </div>
    </div>

    <!-- 组件尺寸 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.size') }}</span>
      <div class="setting-content">
        <el-radio-group v-model="settings.componentSize">
          <el-radio-button v-for="item in sizeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <!-- 加载动画 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.loadingStyle') }}</span>
      <div class="setting-content">
        <el-radio-group v-model="settings.loadingStyle">
          <el-radio-button v-for="item in LOADING_STYLES" :key="item.value" :value="item.value">
            {{ t(item.labelKey) }}
          </el-radio-button>
        </el-radio-group>
        <AppSpinner :size="26" class="loading-preview" />
      </div>
    </div>

    <!-- 加载颜色 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.loadingColor') }}</span>
      <div class="setting-content">
        <el-color-picker
          :model-value="settings.loadingColor || settings.themeColor"
          :predefine="presetColorValues"
          @update:model-value="handleLoadingColorChange"
        />
        <span class="setting-hint">
          {{ settings.loadingColor || t('settings.followTheme') }}
        </span>
        <el-button
          v-if="settings.loadingColor"
          link
          type="primary"
          size="small"
          @click="settings.loadingColor = ''"
        >
          {{ t('settings.followTheme') }}
        </el-button>
      </div>
    </div>

    <!-- 布局 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.layout') }}</span>
      <div class="setting-content layout-options">
        <button
          v-for="item in layoutOptions"
          :key="item.value"
          type="button"
          class="layout-option"
          :class="{ 'is-active': settings.layout === item.value }"
          @click="settings.layout = item.value"
        >
          <span class="layout-preview" :class="`layout-preview--${item.value}`">
            <i v-if="item.value !== 'top'" class="preview-aside" />
            <i class="preview-header" />
            <i class="preview-main" />
          </span>
          <span class="layout-label">{{ item.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="settings.layout !== 'top'" class="setting-row">
      <span class="setting-label">{{ t('settings.showBreadcrumb') }}</span>
      <div class="setting-content">
        <el-switch v-model="settings.showBreadcrumb" />
      </div>
    </div>

    <div class="setting-row">
      <span class="setting-label">{{ t('settings.showTagsView') }}</span>
      <div class="setting-content">
        <el-switch v-model="settings.showTagsView" />
      </div>
    </div>

    <!-- 语言 -->
    <div class="setting-row">
      <span class="setting-label">{{ t('settings.language') }}</span>
      <div class="setting-content">
        <el-radio-group v-model="settings.locale">
          <el-radio-button value="zh-cn">{{ t('settings.languageZh') }}</el-radio-button>
          <el-radio-button value="en">{{ t('settings.languageEn') }}</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleReset">{{ t('settings.reset') }}</el-button>
        <el-button type="primary" @click="visible = false">{{ t('settings.close') }}</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
}

.setting-row + .setting-row {
  border-top: 1px solid var(--el-border-color-lighter);
}

.setting-label {
  flex: 0 0 72px;
  font-size: 14px;
  color: var(--el-text-color-regular);
}

.setting-content {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.swatches {
  gap: 10px;
}

.loading-preview {
  margin-left: 6px;
}

.setting-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.swatch {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  outline: none;
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}

.swatch:hover {
  transform: scale(1.1);
}

.swatch.is-active {
  border-color: var(--el-text-color-primary);
  box-shadow: 0 0 0 2px var(--el-bg-color) inset;
}

.layout-options {
  gap: 12px;
}

.layout-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  transition:
    border-color 0.2s,
    color 0.2s;
}

.layout-option:hover {
  border-color: var(--el-color-primary-light-5);
}

.layout-option.is-active {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}

.layout-label {
  font-size: 12px;
  color: inherit;
}

.layout-preview {
  position: relative;
  display: block;
  width: 64px;
  height: 40px;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  background: var(--el-fill-color-light);
  overflow: hidden;
}

.layout-preview i {
  position: absolute;
  display: block;
  border-radius: 1px;
  background: var(--el-color-primary-light-7);
}

.layout-preview .preview-header {
  left: 0;
  top: 0;
  right: 0;
  height: 8px;
}

.layout-preview--side .preview-aside {
  left: 0;
  top: 0;
  bottom: 0;
  width: 16px;
  background: var(--el-color-primary-light-5);
}

.layout-preview--side .preview-header {
  left: 16px;
}

.layout-preview--top .preview-header {
  background: var(--el-color-primary-light-5);
}

.layout-preview--mix .preview-header {
  background: var(--el-color-primary-light-5);
}

.layout-preview--mix .preview-aside {
  left: 0;
  top: 8px;
  bottom: 0;
  width: 16px;
  background: var(--el-color-primary-light-5);
}

.layout-preview .preview-main {
  left: 20px;
  right: 4px;
  top: 12px;
  bottom: 4px;
}

.layout-preview--top .preview-main {
  left: 4px;
}

.dialog-footer {
  display: flex;
  justify-content: space-between;
}
</style>
