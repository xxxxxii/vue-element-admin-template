import { QueryClient } from '@tanstack/vue-query'

export const API_QUERY_ROOT = ['api'] as const
export const API_QUERY_STALE_TIME = 15_000

const dependentResources: Record<string, string[]> = {
  auth: ['auth'],
  menus: ['menus', 'roles', 'auth'],
  roles: ['roles', 'auth'],
  users: ['users'],
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: API_QUERY_STALE_TIME,
      gcTime: 5 * 60_000,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})

export const getApiResource = (url: string) => {
  const pathname = url.split(/[?#]/, 1)[0] ?? ''
  return pathname.replace(/^\/+/, '').split('/')[0] ?? ''
}

export const createApiQueryKey = (url: string, params: unknown) =>
  [...API_QUERY_ROOT, getApiResource(url), url, params ?? null] as const

export async function invalidateApiQueries(resource?: string) {
  const resources = resource ? (dependentResources[resource] ?? [resource]) : []
  const queryKeys = resources.length
    ? resources.map((item) => [...API_QUERY_ROOT, item])
    : [API_QUERY_ROOT]

  await Promise.all(
    queryKeys.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey, refetchType: 'none' }),
    ),
  )
}
