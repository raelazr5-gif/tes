const STORAGE_KEY = 'cyberguard_user'

function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function storeUser(user: any) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
}

function clearUser() {
  localStorage.removeItem(STORAGE_KEY)
}

const listeners: Array<(event: string, session: any) => void> = []

export const authService = {
  async signUp(email: string, _password: string, username: string, fullname?: string) {
    const user = {
      id: crypto.randomUUID(),
      email,
      user_metadata: { username, fullname },
      created_at: new Date().toISOString(),
    }
    storeUser(user)
    const session = { user }
    listeners.forEach((cb) => cb('SIGNED_UP', session))
    return { data: { user, session }, error: null }
  },

  async signIn(email: string, _password: string) {
    const stored = getStoredUser()
    if (stored && stored.email === email) {
      const session = { user: stored }
      listeners.forEach((cb) => cb('SIGNED_IN', session))
      return { data: { user: stored, session }, error: null }
    }
    return { data: null, error: { message: 'Invalid credentials' } }
  },

  async signOut() {
    clearUser()
    listeners.forEach((cb) => cb('SIGNED_OUT', null))
    return { error: null }
  },

  async getCurrentUser() {
    const user = getStoredUser()
    return { data: { user }, error: null }
  },

  onAuthStateChange(callback: (event: string, session: any) => void) {
    listeners.push(callback)
    const user = getStoredUser()
    if (user) {
      setTimeout(() => callback('INITIAL_SESSION', { user }), 0)
    }
    return {
      subscription: {
        unsubscribe() {
          const idx = listeners.indexOf(callback)
          if (idx !== -1) listeners.splice(idx, 1)
        },
      },
    }
  },

  async resetPassword(_email: string) {
    return { data: null, error: { message: 'Password reset not available in local mode' } }
  },
}
