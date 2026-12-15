import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'

/** 导航超过该时长才展示加载层，避免快速切换时闪烁 */
const SHOW_DELAY = 150
/** 加载层最短展示时长，避免一闪而过 */
const MIN_VISIBLE = 260

export function useRouteLoading() {
  const router = useRouter()
  const visible = ref(false)

  let showTimer: ReturnType<typeof setTimeout> | undefined
  let hideTimer: ReturnType<typeof setTimeout> | undefined
  let shownAt = 0

  const start = () => {
    window.clearTimeout(hideTimer)
    window.clearTimeout(showTimer)
    showTimer = window.setTimeout(() => {
      shownAt = Date.now()
      visible.value = true
    }, SHOW_DELAY)
  }

  const stop = () => {
    window.clearTimeout(showTimer)
    if (!visible.value) return

    const elapsed = Date.now() - shownAt
    if (elapsed >= MIN_VISIBLE) {
      visible.value = false
      return
    }
    hideTimer = window.setTimeout(() => {
      visible.value = false
    }, MIN_VISIBLE - elapsed)
  }

  const removeBeforeEach = router.beforeEach(start)
  const removeAfterEach = router.afterEach(stop)
  const removeErrorHandler = router.onError(stop)

  onBeforeUnmount(() => {
    window.clearTimeout(showTimer)
    window.clearTimeout(hideTimer)
    removeBeforeEach()
    removeAfterEach()
    removeErrorHandler()
  })

  return { visible }
}
