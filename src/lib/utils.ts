import { v4 as uuidv4 } from 'uuid'

export function generateShortCode(): string {
  return uuidv4().replace(/-/g, '').substring(0, 8)
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

export function formatUrl(url: string): string {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return `https://${url}`
  }
  return url
}

export function isValidAlias(alias: string): boolean {
  return /^[a-zA-Z0-9_-]+$/.test(alias) && alias.length >= 3 && alias.length <= 32
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toISOString().split('T')[0]
}

