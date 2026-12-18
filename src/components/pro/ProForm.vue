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
import AppUpload from "../AppUpload.vue";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from "vue";
import type { Component, CSSProperties } from "vue";
import type { FormInstance, FormRules } from "element-plus";
import { ArrowDown, ArrowUp } from "@element-plus/icons-vue";
import type { FormComponent, FormSchema, ProRecord } from "./types";

const props = withDefaults(
  defineProps<{
    schema: FormSchema[];
    rules?: FormRules;
    inline?: boolean;
    showLabel?: boolean;
    labelWidth?: string | number;
    labelPosition?: "left" | "right" | "top";
    disabled?: boolean;
    gutter?: number;
    /** 内联模式下是否启用折叠（字段超出一行时折叠） */
    collapsible?: boolean;
    /** 是否默认折叠 */
    defaultCollapsed?: boolean;
    /** 下拉/日期弹层是否挂载到 body，全屏时需关闭 */
    teleported?: boolean;
  }>(),
  {
    inline: false,
    showLabel: true,
    labelWidth: "auto",
    disabled: false,
    gutter: 16,
    collapsible: false,
    defaultCollapsed: true,
    teleported: true,
  },
);

const emit = defineEmits<{
  (event: "overflow-change", value: boolean): void;
}>();

// 表单数据由父组件通过 v-model 传入，直接修改对象字段（共享引用）
const model = defineModel<ProRecord>({ required: true });
const slots = useSlots();
const initialRangeValues = new Map<string, unknown>();

props.schema.forEach((item) => {
  item.rangeKey?.forEach((key) => {
    if (!initialRangeValues.has(key)) initialRangeValues.set(key, model.value[key]);
  });
});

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
  upload: AppUpload,
};

const supportsTeleport = (component: FormComponent) =>
  component === "select" || component === "date-picker";

const getModelValue = (item: FormSchema) => {
  if (!item.rangeKey || item.component !== "date-picker") return model.value[item.prop];
  return item.rangeKey.map((key) => model.value[key] ?? null);
};

const setModelValue = (item: FormSchema, value: unknown) => {
  if (!item.rangeKey || item.component !== "date-picker") {
    model.value[item.prop] = value;
    return;
  }
  const [startKey, endKey] = item.rangeKey;
  const range = Array.isArray(value) ? value : [];
  model.value[startKey] = range[0] ?? null;
  model.value[endKey] = range[1] ?? null;
};

const getFormItemProp = (item: FormSchema) =>
  item.rangeKey && item.component === "date-picker" ? item.rangeKey[0] : item.prop;

const hasComponentWidth = (item: FormSchema) => {
  const style = item.componentProps?.style;
  return (
    typeof style === "object" &&
    style !== null &&
    !Array.isArray(style) &&
    "width" in style &&
    style.width !== undefined
  );
};

const getInlineItemStyle = (item: FormSchema): CSSProperties | undefined => {
  if (hasComponentWidth(item)) {
    return {
      flex: "0 0 auto",
      "--pro-form-inline-span-basis": "max-content",
    };
  }
  const configuredSpan = item.span ?? item.componentProps?.span;
  const span = configuredSpan ?? 6;
  if (typeof span !== "number" || !Number.isFinite(span) || span <= 0 || span > 24) {
    return undefined;
  }
  const percent = (span / 24) * 100;
  const gap = ((24 - span) / 24) * 16;
  return {
    flex: `0 0 calc(${percent}% - ${gap}px)`,
    "--pro-form-inline-span-basis": `calc(${percent}cqw - ${gap}px)`,
  };
};

const getComponentProps = (item: FormSchema) => {
  const componentProps = { ...item.componentProps };
  delete componentProps.span;
  if (item.rangeKey && item.component === "date-picker") {
    componentProps.type ??= "daterange";
  }
  return componentProps;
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
const collapseEnabled = computed(() => props.inline && props.collapsible && hasOverflow.value);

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

watch(hasOverflow, (value) => emit("overflow-change", value), { immediate: true });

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
  props.schema.forEach((item) => {
    if (!item.rangeKey) return;
    item.rangeKey.forEach((key) => {
      model.value[key] = initialRangeValues.get(key);
    });
  });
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
    class="pro-form"
    :class="{
      'is-inline': inline,
      'has-hidden-labels': !showLabel,
    }"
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
        <el-form-item
          :label="showLabel ? item.label : ''"
          :label-width="showLabel ? undefined : '0px'"
          :prop="getFormItemProp(item)"
          v-bind="item.formItemProps"
        >
          <template v-if="slots[`item-${item.prop}`]">
            <slot
              :name="`item-${item.prop}`"
              :value="getModelValue(item)"
              :model="model"
              :item="item"
            />
          </template>
          <component
            v-else
            :is="componentMap[item.component]"
            :model-value="getModelValue(item)"
            v-bind="getComponentProps(item)"
            :teleported="supportsTeleport(item.component) ? teleported : undefined"
            @update:model-value="setModelValue(item, $event)"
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
        :class="{
          'is-collapsed': collapseEnabled && collapsed,
        }"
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
            'has-component-width': hasComponentWidth(item),
          }"
          :label="showLabel ? item.label : ''"
          :label-width="showLabel ? undefined : '0px'"
          :prop="getFormItemProp(item)"
          :style="getInlineItemStyle(item)"
          v-bind="item.formItemProps"
        >
          <template v-if="slots[`item-${item.prop}`]">
            <slot
              :name="`item-${item.prop}`"
              :value="getModelValue(item)"
              :model="model"
              :item="item"
            />
          </template>
          <component
            v-else
            :is="componentMap[item.component]"
            :model-value="getModelValue(item)"
            v-bind="getComponentProps(item)"
            :teleported="supportsTeleport(item.component) ? teleported : undefined"
            @update:model-value="setModelValue(item, $event)"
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
.pro-form:not(.is-inline) :deep(.el-row) {
  row-gap: 16px;
}

.pro-form:not(.is-inline) :deep(.el-form-item) {
  margin-bottom: 0;
}

.pro-form.is-inline {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px 16px;
  min-width: 0;
}

.pro-form.is-inline :deep(.el-form-item) {
  margin: 0;
}

.pro-form__fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px 16px;
  min-width: 0;
}

.pro-form__fields {
  container-name: pro-form-fields;
  container-type: inline-size;
}

.pro-form__fields.is-collapsed {
  overflow: hidden;
}

.pro-form__fields.is-collapsed :deep(.el-form-item.is-collapsed-hidden) {
  visibility: hidden;
}

.pro-form__fields :deep(.el-form-item) {
  margin: 0;
  min-width: 0;
}

.pro-form__fields :deep(.el-form-item__content) {
  flex: 1;
  min-width: 0;
}

.pro-form__fields :deep(.el-form-item__content > .el-input),
.pro-form__fields :deep(.el-form-item__content > .el-select),
.pro-form__fields :deep(.el-form-item__content > .el-date-editor),
.pro-form__fields :deep(.el-form-item__content > .el-input-number) {
  width: 100%;
  min-width: 0;
}

.pro-form.has-hidden-labels :deep(.el-form-item__label) {
  display: none;
}

@container pro-form-fields (max-width: 760px) {
  .pro-form__fields :deep(.el-form-item:not(.has-component-width)) {
    flex-basis: calc(50% - 8px) !important;
  }
}

@container pro-form-fields (max-width: 480px) {
  .pro-form__fields :deep(.el-form-item:not(.has-component-width)) {
    flex-basis: 100% !important;
  }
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
