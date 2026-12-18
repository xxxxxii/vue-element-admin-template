<script setup lang="ts">
import { ref } from 'vue'

import AppConfirmButton from '@/components/AppConfirmButton.vue'

const result = ref('尚未执行')
</script>

<template>
  <AppConfirmButton
    message="确认执行这个示例操作吗？"
    button-text="执行示例操作"
    @confirm="result = '操作已确认'"
  />
  <span class="demo-result">{{ result }}</span>
</template>

<style scoped>
.demo-result {
  margin-left: 12px;
  color: var(--el-text-color-secondary);
}
</style>
