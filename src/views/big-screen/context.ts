import type { InjectionKey, Ref } from 'vue'
import type { NavigateToScreen } from './types'

export const navigateToScreenKey: InjectionKey<NavigateToScreen> = Symbol('navigateToScreen')
export const screenQueryKey: InjectionKey<Readonly<Ref<Record<string, string>>>> = Symbol('screenQuery')
