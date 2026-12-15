<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, User } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'

import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

const form = reactive({
  username: 'admin',
  password: '123456',
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const onSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    loading.value = true
    try {
      await userStore.login({ ...form })
      ElMessage.success('登录成功')
      const redirect = (route.query.redirect as string) || '/dashboard'
      router.push(redirect)
    } finally {
      loading.value = false
    }
  })
}
</script>

<template>
  <div class="login-page">
    <!-- 背景装饰：网格 + 柔光色块 -->
    <div class="login-bg" aria-hidden="true">
      <span class="login-grid" />
      <span class="login-blob login-blob--primary" />
      <span class="login-blob login-blob--success" />
    </div>

    <el-card class="login-card" shadow="never">
      <div class="login-header">
        <span class="login-logo">
          <img src="@/assets/logo.svg" alt="logo" />
        </span>
        <h1 class="login-title">Vue Admin</h1>
        <p class="login-subtitle">Element Plus 后台管理模板</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="onSubmit"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            size="large"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="onSubmit"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-btn"
            :loading="loading"
            @click="onSubmit"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>

      <p class="login-tip">默认账号：admin / 123456</p>
    </el-card>

    <p class="login-footer">Vue 3 · Element Plus · TypeScript</p>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 32px 16px;
  overflow: hidden;
  background-color: var(--el-bg-color-page);
}

.login-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.login-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, var(--el-border-color-lighter) 1px, transparent 1px),
    linear-gradient(to bottom, var(--el-border-color-lighter) 1px, transparent 1px);
  background-size: 46px 46px;
  mask-image: radial-gradient(circle at center, #000 0%, transparent 72%);
  opacity: 0.55;
}

.login-blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(72px);
  opacity: 0.55;
}

.login-blob--primary {
  top: -140px;
  right: -80px;
  width: 420px;
  height: 420px;
  background-color: color-mix(in srgb, var(--el-color-primary) 45%, transparent);
}

.login-blob--success {
  bottom: -160px;
  left: -100px;
  width: 380px;
  height: 380px;
  background-color: color-mix(in srgb, var(--el-color-success) 35%, transparent);
}

.login-card {
  position: relative;
  z-index: 1;
  width: 400px;
  max-width: 100%;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 18px;
  background-color: var(--el-bg-color);
  background-color: color-mix(in srgb, var(--el-bg-color) 88%, transparent);
  box-shadow: var(--app-shadow-float);
  backdrop-filter: blur(14px);
}

.login-card :deep(.el-card__body) {
  padding: 36px 32px 28px;
}

.login-header {
  margin-bottom: 28px;
  text-align: center;
}

.login-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background-color: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
}

.login-logo img {
  width: 32px;
  height: 32px;
}

.login-title {
  margin: 16px 0 4px;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.3px;
  color: var(--el-text-color-primary);
}

.login-subtitle {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.login-card :deep(.el-form-item__label) {
  padding-bottom: 6px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.login-card :deep(.el-form-item) {
  margin-bottom: 20px;
}

.login-card :deep(.el-input__wrapper) {
  padding: 2px 14px;
  border-radius: var(--app-radius);
  background-color: var(--el-fill-color-lighter);
  box-shadow: none;
}

.login-card :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--el-border-color) inset;
}

.login-card :deep(.el-input__wrapper.is-focus) {
  background-color: var(--el-bg-color);
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}

.login-btn {
  width: 100%;
  height: 44px;
  margin-top: 4px;
  border: none;
  border-radius: var(--app-radius);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 4px;
  background-image: linear-gradient(
    135deg,
    var(--el-color-primary),
    var(--el-color-primary-light-3)
  );
  box-shadow: 0 10px 20px color-mix(in srgb, var(--el-color-primary) 28%, transparent);
  transition:
    filter var(--app-transition),
    box-shadow var(--app-transition);
}

.login-btn:hover {
  filter: brightness(1.06);
  box-shadow: 0 12px 24px color-mix(in srgb, var(--el-color-primary) 34%, transparent);
}

.login-tip {
  margin-top: 20px;
  padding: 8px 12px;
  border-radius: var(--app-radius-sm);
  background-color: var(--el-fill-color-lighter);
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.login-footer {
  position: relative;
  z-index: 1;
  margin-top: 24px;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

@media (max-width: 480px) {
  .login-card :deep(.el-card__body) {
    padding: 28px 20px 22px;
  }
}
</style>
