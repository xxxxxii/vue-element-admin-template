export async function withMockDelay<T>(result: T): Promise<T> {
  await new Promise<void>((resolve) => setTimeout(resolve, 400))
  return result
}
