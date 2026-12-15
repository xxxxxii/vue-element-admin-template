interface RGB {
  r: number
  g: number
  b: number
}

const hexToRgb = (hex: string): RGB => {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  const num = Number.parseInt(full, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

const rgbToHex = ({ r, g, b }: RGB): string =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

// weight 为目标色占比，其余由 base 补齐
const mix = (target: RGB, base: RGB, weight: number): RGB => ({
  r: target.r * weight + base.r * (1 - weight),
  g: target.g * weight + base.g * (1 - weight),
  b: target.b * weight + base.b * (1 - weight),
})

const WHITE: RGB = { r: 255, g: 255, b: 255 }
const BLACK: RGB = { r: 0, g: 0, b: 0 }
// 暗色主题下 light 色阶以内容底色为基底混合，避免出现刺眼的浅色块
const DARK_BASE: RGB = { r: 20, g: 20, b: 20 }

const isDark = (): boolean => document.documentElement.classList.contains('dark')

/**
 * 写入 Element Plus 主色 CSS 变量，并生成 light-1~9 / dark-2 系列。
 * 亮色：light-i = i*10% 白 + 其余主色，dark-2 = 20% 黑 + 80% 主色；
 * 暗色：light-i = i*10% 深色底 + 其余主色，dark-2 = 20% 白 + 80% 主色。
 * 与主题包规则保持一致，保证暗色模式下浅色背景、hover 态不过亮。
 */
export const applyThemeColor = (color: string): void => {
  const primary = hexToRgb(color)
  const dark = isDark()
  const lightBase = dark ? DARK_BASE : WHITE
  const root = document.documentElement

  root.style.setProperty('--el-color-primary', color)
  for (let i = 1; i <= 9; i++) {
    root.style.setProperty(
      `--el-color-primary-light-${i}`,
      rgbToHex(mix(lightBase, primary, i / 10)),
    )
  }
  root.style.setProperty(
    '--el-color-primary-dark-2',
    rgbToHex(mix(dark ? WHITE : BLACK, primary, 0.2)),
  )
}
