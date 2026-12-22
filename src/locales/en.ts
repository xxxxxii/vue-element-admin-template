import type zhCn from './zh-cn'

type MessageKey = keyof typeof zhCn

const en: Record<MessageKey, string> = {
  'app.title': 'Vue Admin',

  // Menu
  'menu.dashboard': 'Dashboard',
  'menu.epDemo': 'Components',
  'menu.about': 'About',
  'menu.apiDemo': 'API Demo',
  'menu.proDemo': 'Pro Components',
  'menu.commonComponents': 'Common Components',
  'menu.bigScreen': 'Big Screens',
  'menu.bigScreenConfig': 'Screen Configuration',
  'menu.bigScreenDisplay': 'Screen Display',
  'menu.documentation': 'Documentation',
  'menu.system': 'System',
  'menu.systemUser': 'Users',
  'menu.systemRole': 'Roles',
  'menu.systemMenu': 'Menus',
  'menu.nested': 'Nested Menu',
  'menu.nested1': 'Menu 1',
  'menu.nested1a': 'Menu 1-1',
  'menu.nested1b': 'Menu 1-2',
  'menu.nested2': 'Menu 2',
  'menu.login': 'Sign in',
  'menu.forbidden': 'Forbidden',

  // Layout
  'layout.profile': 'Profile',
  'layout.logout': 'Sign out',
  'layout.logoutSuccess': 'Signed out',
  'layout.toDark': 'Switch to dark mode',
  'layout.toLight': 'Switch to light mode',
  'layout.settings': 'Settings',
  'layout.mockOn': 'Mock data enabled. Refresh or query again to apply.',
  'layout.mockOff': 'Switched to real API. Refresh or query again to apply.',

  // Tags view
  'tags.refresh': 'Refresh',
  'tags.close': 'Close',
  'tags.closeOthers': 'Close others',
  'tags.closeAll': 'Close all',

  // Settings dialog
  'settings.title': 'Settings',
  'settings.themeColor': 'Theme color',
  'settings.size': 'Component size',
  'settings.sizeLarge': 'Large',
  'settings.sizeDefault': 'Default',
  'settings.sizeSmall': 'Small',
  'settings.layout': 'Layout',
  'settings.layoutSide': 'Sidebar',
  'settings.layoutTop': 'Top',
  'settings.layoutMix': 'Mix',
  'settings.showBreadcrumb': 'Show breadcrumbs',
  'settings.showTagsView': 'Show top route tabs',
  'settings.language': 'Language',
  'settings.languageZh': '中文',
  'settings.languageEn': 'English',
  'settings.loadingStyle': 'Loading animation',
  'settings.loadingHalo': 'Halo pulse',
  'settings.loadingDots': 'Bouncing dots',
  'settings.loadingRing': 'Gradient ring',
  'settings.loadingColor': 'Loading color',
  'settings.followTheme': 'Follow theme',
  'settings.reset': 'Reset',
  'settings.resetSuccess': 'Settings restored to default',
  'settings.close': 'Close',

  // Loading
  'loading.text': 'Loading...',

  // Placeholder page
  'placeholder.building': 'Under construction',
}

export default en
