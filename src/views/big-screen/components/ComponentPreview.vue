<script setup lang="ts">
import { provide } from "vue";
import { createScreenMapRegistry, screenMapKey } from "../map-api";

// 预览使用独立的地图 registry，避免悬停预览修改画布上的地图标记与配置
provide(screenMapKey, createScreenMapRegistry());
</script>

<template>
  <slot />
</template>
