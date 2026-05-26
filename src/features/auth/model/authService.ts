import type { User } from './authSlice'

const USERS_KEY = 'sc_users'

interface StoredUser extends User {
  passwordHash: string
}

function simpleHash(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return hash.toString(36)
}

function getUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[]
  } catch {
    return []
  }
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function register(name: string, email: string, password: string): User {
  const users = getUsers()
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Пользователь с таким email уже существует')
  }
  const user: StoredUser = {
    id: `u_${Date.now()}`,
    name: name.trim(),
    email: email.toLowerCase().trim(),
    createdAt: Date.now(),
    passwordHash: simpleHash(password),
  }
  saveUsers([...users, user])
  const { passwordHash: _, ...publicUser } = user
  localStorage.setItem('sc_user', JSON.stringify(publicUser))
  return publicUser
}

export function loginUser(email: string, password: string): User {
  const users = getUsers()
  const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())
  if (!found) throw new Error('Пользователь не найден')
  if (found.passwordHash !== simpleHash(password)) throw new Error('Неверный пароль')
  const { passwordHash: _, ...publicUser } = found
  localStorage.setItem('sc_user', JSON.stringify(publicUser))
  return publicUser
}
