// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import DinertFilePreview from './src/index.vue'

// 重型依赖（真实核心含 pdfjs/office 渲染）在单元测试中打桩
vi.mock('@open-file-viewer/vue', () => ({
    OpenFileViewer: defineComponent({
        name: 'OpenFileViewer',
        props: ['file', 'fileName', 'plugins', 'fit', 'toolbar', 'theme'],
        emits: ['load', 'error'],
        setup(_props, _ctx) {
            return () => h('div', { class: 'viewer-stub' })
        },
    }),
}))
vi.mock('@open-file-viewer/core', () => ({
    imagePlugin: () => ({ __tag: 'image' }),
    textPlugin: () => ({ __tag: 'text' }),
    pdfPlugin: () => ({ __tag: 'pdf' }),
    officePlugin: () => ({ __tag: 'office' }),
}))

// el-dialog 打桩：只渲染默认插槽，便于断言透传给它的 props
const ElDialogStub = defineComponent({
    name: 'ElDialog',
    props: ['modelValue', 'title', 'width'],
    emits: ['update:modelValue'],
    setup(_props, ctx) {
        return () => h('div', { class: 'el-dialog-stub' }, ctx.slots.default?.())
    },
})

// 官方推荐用 { name } 对象匹配器定位组件（字符串匹配对 stubs 不可靠）
const OPEN_FILE_VIEWER = { name: 'OpenFileViewer' }
const EL_DIALOG = { name: 'ElDialog' }

describe('DinertFilePreview', () => {
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' })

    beforeEach(() => {
        vi.restoreAllMocks()
    })

    const mountComponent = (props: Record<string, unknown> = {}) =>
        mount(DinertFilePreview, {
            props: { modelValue: false, ...props },
            global: {
                stubs: { 'el-dialog': ElDialogStub },
                directives: { loading: {} },
            },
        })

    it('默认标题与宽度 prop 正确传递到 el-dialog', () => {
        const wrapper = mountComponent()
        const dialog = wrapper.findComponent(EL_DIALOG)
        expect(dialog.props('title')).toBe('文件预览')
        expect(dialog.props('width')).toBe('70%')
    })

    it('弹窗关闭时不挂载查看器，打开时才渲染', async () => {
        const wrapper = mountComponent()
        expect(wrapper.findComponent(OPEN_FILE_VIEWER).exists()).toBe(false)

        await wrapper.setProps({ modelValue: true })
        expect(wrapper.findComponent(OPEN_FILE_VIEWER).exists()).toBe(true)
    })

    it('打开时把 file / fileName 透传给查看器', async () => {
        const wrapper = mountComponent({ modelValue: true, file, fileName: 'a.txt' })
        const viewer = wrapper.findComponent(OPEN_FILE_VIEWER)
        expect(viewer.props('file')).toBe(file)
        expect(viewer.props('fileName')).toBe('a.txt')
    })

    it('未传 plugins 时使用内置默认插件（image/text/pdf/office）', async () => {
        const wrapper = mountComponent({ modelValue: true, file })
        const plugins = wrapper.findComponent(OPEN_FILE_VIEWER).props('plugins')
        const tags = (plugins as { __tag: string }[]).map(p => p.__tag)
        expect(tags).toEqual(['image', 'text', 'pdf', 'office'])
    })

    it('传入 plugins 时覆盖默认插件', async () => {
        const custom = [{ __custom: 1 }]
        const wrapper = mountComponent({ modelValue: true, file, plugins: custom })
        expect(wrapper.findComponent(OPEN_FILE_VIEWER).props('plugins')).toStrictEqual(custom)
    })

    it('通过 el-dialog 关闭会向父级 emit update:modelValue(false)', async () => {
        const wrapper = mountComponent({ modelValue: true, file })

        await wrapper.findComponent(EL_DIALOG).vm.$emit('update:modelValue', false)

        expect(wrapper.emitted('update:modelValue')).toBeTruthy()
        expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([false])
    })
})