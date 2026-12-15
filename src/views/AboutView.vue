<template>
  <div class="about">
    <h1>This is an about page</h1>
    <IconTooling />
  </div>
</template>

<script setup lang="ts">
import IconTooling from "@/components/icons/IconTooling.vue";
</script>

<style>
@media (min-width: 1024px) {
  .about {
    min-height: 100vh;
    align-items: center;
  }
}
</style>
