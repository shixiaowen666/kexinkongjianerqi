/**
 * sessionStorage / localStorage 统一封装
 * 与各子应用 plugins/cache.ts 功能一致
 */

interface CacheHandler {
  set(key: string, value: string): void
  get(key: string): string | null
  setJSON<T = any>(key: string, value: T): void
  getJSON<T = any>(key: string): T | null
  remove(key: string): void
}

const sessionCache: CacheHandler = {
  set(key, value) {
    if (key != null && value != null) {
      sessionStorage.setItem(key, value)
    }
  },
  get(key) {
    if (key == null) return null
    return sessionStorage.getItem(key)
  },
  setJSON(key, value) {
    if (value != null) {
      this.set(key, JSON.stringify(value))
    }
  },
  getJSON(key) {
    const value = this.get(key)
    if (value == null) return null
    try {
      return JSON.parse(value)
    } catch {
      return null
    }
  },
  remove(key) {
    if (key == null) return
    sessionStorage.removeItem(key)
  }
}

const localCache: CacheHandler = {
  set(key, value) {
    if (key != null && value != null) {
      localStorage.setItem(key, value)
    }
  },
  get(key) {
    if (key == null) return null
    return localStorage.getItem(key)
  },
  setJSON(key, value) {
    if (value != null) {
      this.set(key, JSON.stringify(value))
    }
  },
  getJSON(key) {
    const value = this.get(key)
    if (value == null) return null
    try {
      return JSON.parse(value)
    } catch {
      return null
    }
  },
  remove(key) {
    if (key == null) return
    localStorage.removeItem(key)
  }
}

const cache = {
  session: sessionCache,
  local: localCache
}

export type { CacheHandler }
export { sessionCache, localCache }
export default cache
