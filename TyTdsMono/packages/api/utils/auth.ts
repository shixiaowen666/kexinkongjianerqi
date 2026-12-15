/**
 * Token 管理
 * 与各子应用 utils/auth.ts 功能一致
 */
import { useStorage } from '@vueuse/core'

const TokenKey = 'Admin-Token'

const tokenStorage = useStorage<string | null>(TokenKey, null)

export function getToken(): string | null {
  return tokenStorage.value
}

export function setToken(token: string): void {
  tokenStorage.value = token
}

export function removeToken(): void {
  tokenStorage.value = null
}
