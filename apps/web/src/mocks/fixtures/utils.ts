export async function mockDelay(ms = 250): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export function mockFailure(message: string): never {
  throw new Error(message)
}
