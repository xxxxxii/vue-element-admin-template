<script setup lang="ts">
import { ref } from 'vue'

const inputVal = ref('')
const textareaVal = ref('')
const selectVal = ref('')
const switchVal = ref(true)
const checkVal = ref(true)
const radioVal = ref('a')
const numberVal = ref(1)
const dialogVisible = ref(false)
const progress = ref(60)

const tableData = [
  { date: '2024-05-03', name: '张三', address: '上海市普陀区金沙江路 1518 弄' },
  { date: '2024-05-02', name: '李四', address: '上海市普陀区金沙江路 1517 弄' },
  { date: '2024-05-04', name: '王五', address: '上海市普陀区金沙江路 1519 弄' },
]

const showMessage = () => {
  ElMessage.success('这是一条成功消息')
}
</script>

<template>
  <div class="ep-demo">
    <h1 class="page-title">Element Plus 暗黑模式样式验证</h1>

    <!-- 基础组件 -->
    <section class="demo-block">
      <h2>基础组件</h2>
      <div class="demo-row">
        <el-button>默认按钮</el-button>
        <el-button type="primary">主要按钮</el-button>
        <el-button type="success">成功按钮</el-button>
        <el-button type="info">信息按钮</el-button>
        <el-button type="warning">警告按钮</el-button>
        <el-button type="danger">危险按钮</el-button>
        <el-button circle><el-icon><Search /></el-icon></el-button>
      </div>

      <div class="demo-row">
        <el-tag>标签一</el-tag>
        <el-tag type="success">标签二</el-tag>
        <el-tag type="info">标签三</el-tag>
        <el-tag type="warning">标签四</el-tag>
        <el-tag type="danger">标签五</el-tag>
      </div>
    </section>

    <!-- 表单组件 -->
    <section class="demo-block">
      <h2>表单组件</h2>
      <div class="demo-row">
        <el-input v-model="inputVal" placeholder="请输入内容" clearable style="width: 220px" />
        <el-input v-model="textareaVal" type="textarea" placeholder="请输入内容" style="width: 220px" />
        <el-input-number v-model="numberVal" :min="1" :max="10" />
        <el-select v-model="selectVal" placeholder="请选择" style="width: 200px">
          <el-option label="选项一" value="a" />
          <el-option label="选项二" value="b" />
          <el-option label="选项三" value="c" />
        </el-select>
      </div>
      <div class="demo-row">
        <el-switch v-model="switchVal" />
        <el-checkbox v-model="checkVal">复选框</el-checkbox>
        <el-radio-group v-model="radioVal">
          <el-radio value="a">单选项 A</el-radio>
          <el-radio value="b">单选项 B</el-radio>
        </el-radio-group>
      </div>
    </section>

    <!-- 数据展示 -->
    <section class="demo-block">
      <h2>数据展示</h2>
      <el-card class="demo-card">
        <template #header>卡片标题</template>
        <p>这是卡片内容，用于验证卡片在暗黑模式下的背景与边框表现。</p>
        <el-progress :percentage="progress" />
        <div class="demo-row">
          <el-progress :percentage="100" status="success" />
          <el-progress :percentage="70" status="exception" />
        </div>
      </el-card>

      <el-table :data="tableData" style="width: 100%; margin-top: 16px">
        <el-table-column prop="date" label="日期" width="180" />
        <el-table-column prop="name" label="姓名" width="180" />
        <el-table-column prop="address" label="地址" />
      </el-table>
    </section>

    <!-- 反馈组件 -->
    <section class="demo-block">
      <h2>反馈组件</h2>
      <div class="demo-row">
        <el-button type="primary" @click="dialogVisible = true">打开对话框</el-button>
        <el-button type="success" @click="showMessage">弹出消息</el-button>
      </div>

      <el-alert title="成功提示的文案" type="success" show-icon :closable="false" />
      <el-alert title="消息提示的文案" type="info" show-icon :closable="false" style="margin-top: 12px" />
      <el-alert title="警告提示的文案" type="warning" show-icon :closable="false" style="margin-top: 12px" />
      <el-alert title="错误提示的文案" type="error" show-icon :closable="false" style="margin-top: 12px" />
    </section>

    <el-dialog v-model="dialogVisible" title="对话框标题" width="500px">
      <p>这是对话框内容，验证暗黑模式下 dialog 的背景与文字是否清晰可读。</p>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="dialogVisible = false">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.ep-demo {
  color: var(--el-text-color-regular);
}

.demo-block {
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.demo-block h2 {
  margin-bottom: 16px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.demo-card {
  max-width: 480px;
}
</style>
