<script setup lang="ts">
// 显式导入组件对象：项目用 unplugin 局部自动导入（未全局注册），
// <component :is="..."> 必须传入组件对象而非字符串，否则 el-option 等无法 inject 到父级
import {
  ElInput,
  ElSelect,
  ElDatePicker,
  ElSwitch,
  ElInputNumber,
  ElRadioGroup,
  ElCheckboxGroup,
} from "element-plus";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Component } from "vue";
import type { FormInstance, FormRules } from "element-plus";
import { ArrowDown, ArrowUp } from "@element-plus/icons-vue";
import type { FormComponent, FormSchema, ProRecord } from "./types";

const props = withDefaults(
  defineProps<{
    schema: FormSchema[];
    rules?: FormRules;
    inline?: boolean;
    labelWidth?: string | number;
    labelPosition?: "left" | "right" | "top";
    disabled?: boolean;
    gutter?: number;
    /** 内联模式下是否启用折叠（字段超出一行时折叠） */
    collapsible?: boolean;
    /** 是否默认折叠 */
    defaultCollapsed?: boolean;
  }>(),
  {
    inline: false,
    labelWidth: "auto",
    disabled: false,
    gutter: 16,
    collapsible: false,
    defaultCollapsed: true,
  },
);

// 表单数据由父组件通过 v-model 传入，直接修改对象字段（共享引用）
const model = defineModel<ProRecord>({ required: true });

const formRef = ref<FormInstance>();

// schema component 字符串 -> Element Plus 组件对象
const componentMap: Record<FormComponent, Component> = {
  input: ElInput,
  textarea: ElInput,
  select: ElSelect,
  "date-picker": ElDatePicker,
  switch: ElSwitch,
  number: ElInputNumber,
  radio: ElRadioGroup,
  checkbox: ElCheckboxGroup,
};

const isVisible = (item: FormSchema) => {
  if (typeof item.show === "function") return item.show(model.value);
  return item.show !== false;
};

const collapsed = ref(props.defaultCollapsed);
const fieldsRef = ref<HTMLElement>();
const hasOverflow = ref(false);
const fieldsRowHeight = ref(0);
const hiddenItemIndexes = ref<number[]>([]);

const visibleSchema = computed(() => props.schema.filter(isVisible));
const collapseEnabled = computed(
  () => props.inline && props.collapsible && hasOverflow.value,
);

let measureFrame = 0;
let lastWidth = 0;
let resizeObserver: ResizeObserver | undefined;

const measure = () => {
  const el = fieldsRef.value;
  if (!el) return;
  const items = Array.from(el.querySelectorAll<HTMLElement>(":scope > .el-form-item"));
  if (!items.length) {
    hasOverflow.value = false;
    fieldsRowHeight.value = 0;
    hiddenItemIndexes.value = [];
    return;
  }
  const first = items[0];
  if (!first) return;
  const firstTop = first.offsetTop;
  let rowHeight = 0;
  let overflow = false;
  const hidden: number[] = [];
  items.forEach((item, index) => {
    if (item.offsetTop === firstTop) {
      rowHeight = Math.max(rowHeight, item.offsetHeight);
    } else {
      overflow = true;
      hidden.push(index);
    }
  });
  hasOverflow.value = overflow;
  fieldsRowHeight.value = rowHeight;
  hiddenItemIndexes.value = hidden;
};

const scheduleMeasure = () => {
  cancelAnimationFrame(measureFrame);
  measureFrame = requestAnimationFrame(measure);
};

const handleFieldsResize = (entries: ResizeObserverEntry[]) => {
  const width = entries[0]?.contentRect.width ?? 0;
  if (width === lastWidth) return;
  lastWidth = width;
  scheduleMeasure();
};

const toggleCollapsed = () => {
  collapsed.value = !collapsed.value;
  nextTick(scheduleMeasure);
};

watch(visibleSchema, () => nextTick(scheduleMeasure));

onMounted(() => {
  window.addEventListener("resize", scheduleMeasure);
  nextTick(() => {
    measure();
    const el = fieldsRef.value;
    if (el) {
      lastWidth = el.clientWidth;
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(handleFieldsResize);
        resizeObserver.observe(el);
      }
    }
  });
  void document.fonts.ready.then(scheduleMeasure).catch(() => {});
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", scheduleMeasure);
  resizeObserver?.disconnect();
  cancelAnimationFrame(measureFrame);
});

const validate = async (): Promise<boolean> => {
  if (!formRef.value) return false;
  try {
    await formRef.value.validate();
    return true;
  } catch {
    return false;
  }
};

const resetFields = () => {
  formRef.value?.resetFields();
};

const clearValidate = (fields?: string | string[]) => {
  formRef.value?.clearValidate(fields);
};

const getFieldsValue = () => model.value;

defineExpose({
  validate,
  resetFields,
  clearValidate,
  getFieldsValue,
  formRef,
  collapsed,
  toggleCollapsed,
});
</script>

<template>
  <el-form
    ref="formRef"
    :model="model"
    :rules="rules"
    :inline="inline"
    :label-width="labelWidth"
    :label-position="labelPosition"
    :disabled="disabled"
  >
    <!-- 普通模式：栅格布局 -->
    <el-row v-if="!inline" :gutter="gutter">
      <el-col v-for="item in visibleSchema" :key="item.prop" :span="item.span ?? 24">
        <el-form-item :label="item.label" :prop="item.prop" v-bind="item.formItemProps">
          <component
            :is="componentMap[item.component]"
            v-model="model[item.prop]"
            v-bind="item.componentProps"
          >
            <template v-if="item.options" #default>
              <template v-if="item.component === 'select'">
                <el-option
                  v-for="opt in item.options"
                  :key="String(opt.value)"
                  :label="opt.label"
                  :value="opt.value"
                />
              </template>
              <template v-else-if="item.component === 'radio'">
                <el-radio v-for="opt in item.options" :key="String(opt.value)" :value="opt.value">
                  {{ opt.label }}
                </el-radio>
              </template>
              <template v-else-if="item.component === 'checkbox'">
                <el-checkbox
                  v-for="opt in item.options"
                  :key="String(opt.value)"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </el-checkbox>
              </template>
            </template>
          </component>
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 内联模式：搜索表单 -->
    <template v-else>
      <div
        ref="fieldsRef"
        class="pro-form__fields"
        :class="{ 'is-collapsed': collapseEnabled && collapsed }"
        :style="
          collapseEnabled && collapsed && fieldsRowHeight > 0
            ? { maxHeight: `${fieldsRowHeight}px` }
            : undefined
        "
      >
        <el-form-item
          v-for="(item, index) in visibleSchema"
          :key="item.prop"
          :class="{
            'is-collapsed-hidden':
              collapseEnabled && collapsed && hiddenItemIndexes.includes(index),
          }"
          :label="item.label"
          :prop="item.prop"
          v-bind="item.formItemProps"
        >
          <component
            :is="componentMap[item.component]"
            v-model="model[item.prop]"
            v-bind="item.componentProps"
          >
            <template v-if="item.options" #default>
              <template v-if="item.component === 'select'">
                <el-option
                  v-for="opt in item.options"
                  :key="String(opt.value)"
                  :label="opt.label"
                  :value="opt.value"
                />
              </template>
              <template v-else-if="item.component === 'radio'">
                <el-radio v-for="opt in item.options" :key="String(opt.value)" :value="opt.value">
                  {{ opt.label }}
                </el-radio>
              </template>
              <template v-else-if="item.component === 'checkbox'">
                <el-checkbox
                  v-for="opt in item.options"
                  :key="String(opt.value)"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </el-checkbox>
              </template>
            </template>
          </component>
        </el-form-item>
      </div>

      <el-form-item v-if="collapseEnabled" class="pro-form__collapse" style="margin-left: auto">
        <el-button link type="primary" class="pro-form__collapse-btn" @click="toggleCollapsed">
          {{ collapsed ? "展开" : "收起" }}
          <el-icon>
            <ArrowDown v-if="collapsed" />
            <ArrowUp v-else />
          </el-icon>
        </el-button>
      </el-form-item>
    </template>
  </el-form>
</template>

<style scoped>
.pro-form__fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px 16px;
  min-width: 0;
}

.pro-form__fields.is-collapsed {
  overflow: hidden;
}

.pro-form__fields.is-collapsed :deep(.el-form-item.is-collapsed-hidden) {
  visibility: hidden;
}

.pro-form__fields :deep(.el-form-item) {
  margin: 0;
}

.pro-form__collapse {
  align-self: flex-start;
  align-items: center;
  height: var(--el-component-size, 32px);
}

.pro-form__collapse-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
