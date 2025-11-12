'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isValidUrl, formatUrl } from '@/lib/utils'
import Navbar from '@/components/Navbar'
import Link from 'next/link'

export default function Home() {
  const [url, setUrl] = useState('')
  const [shortUrl, setShortUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [customAlias, setCustomAlias] = useState('')
  const [maxUses, setMaxUses] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [description, setDescription] = useState('')
  const [recentLinks, setRecentLinks] = useState<any[]>([])
  const supabase = createClient()

  useEffect(() => {
    loadRecentLinks()
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadRecentLinks()
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const loadRecentLinks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('links')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(3)
        setRecentLinks(data || [])
      } else {
        setRecentLinks([])
      }
    } catch (err) {
      console.error('Error loading recent links:', err)
      setRecentLinks([])
    }
  }

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setShortUrl('')

    if (!url.trim()) {
      setError('Please enter a URL')
      return
    }

    if (!isValidUrl(formatUrl(url))) {
      setError('Please enter a valid URL')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url,
          customAlias: customAlias || null,
          maxUses: maxUses ? parseInt(maxUses) : null,
          expiresAt: expiresAt || null,
          description: description || null,
          isActive: true,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to create link')
        setLoading(false)
        return
      }

      const fullShortUrl = `${window.location.origin}/${data.shortCode}`
      setShortUrl(fullShortUrl)
      setUrl('')
      setCustomAlias('')
      setMaxUses('')
      setExpiresAt('')
      setDescription('')
      setShowAdvanced(false)
      setLoading(false)
      loadRecentLinks()
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shortUrl)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div className="space-y-8">
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-muted border border-border rounded-full text-xs text-muted-foreground">
                • Next-generation link shortening
              </span>
              <span className="px-3 py-1 bg-muted border border-border rounded-full text-xs text-muted-foreground">
                • Lightning-fast processing
              </span>
            </div>

            <div className="space-y-6">
              <h1 className="text-6xl font-bold leading-tight">
                Transform<br />
                <span className="text-secondary">Any URL</span><br />
                Instantly
              </h1>
              <p className="text-lg text-muted-foreground max-w-xl">
                Powerful link shortening that handles any URL. Lightning-fast processing with enterprise-grade security.
              </p>
            </div>

            <div className="bg-muted border border-border rounded-xl p-6 space-y-4">
              <form onSubmit={handleShorten} className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/very/long/url"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-secondary placeholder:text-muted-foreground"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-sm text-secondary hover:text-secondary/80 transition-colors"
                >
                  {showAdvanced ? '▼' : '▶'} Advanced Options
                </button>

                {showAdvanced && (
                  <div className="space-y-4 p-4 bg-background border border-border rounded-lg">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-muted-foreground">Custom Alias</label>
                      <input
                        type="text"
                        value={customAlias}
                        onChange={(e) => setCustomAlias(e.target.value)}
                        placeholder="my-custom-link"
                        className="w-full px-4 py-2 bg-muted border border-border rounded text-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Max Uses</label>
                        <input
                          type="number"
                          value={maxUses}
                          onChange={(e) => setMaxUses(e.target.value)}
                          placeholder="No limit"
                          min="1"
                          className="w-full px-4 py-2 bg-muted border border-border rounded text-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Expires At</label>
                        <input
                          type="date"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                          className="w-full px-4 py-2 bg-muted border border-border rounded text-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-muted-foreground">Description</label>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Add a description"
                        rows={2}
                        className="w-full px-4 py-2 bg-muted border border-border rounded text-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm">
                    {error}
                  </div>
                )}

                {shortUrl && (
                  <div className="p-4 bg-background border border-border rounded-lg">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-1">Your short link:</p>
                        <p className="text-secondary font-mono text-sm break-all">{shortUrl}</p>
                      </div>
                      <button
                        type="button"
                        onClick={copyToClipboard}
                        className="px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/90 transition-colors whitespace-nowrap text-sm"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-6 bg-secondary text-white rounded-lg hover:bg-secondary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {loading ? 'Shortening...' : 'Shorten Link →'}
                </button>
              </form>
            </div>

            <div className="flex gap-8 pt-4">
              <div>
                <div className="text-3xl font-bold mb-1">100%</div>
                <div className="text-sm text-muted-foreground">Secure</div>
              </div>
              <div>
                <div className="text-3xl font-bold mb-1">99.9%</div>
                <div className="text-sm text-muted-foreground">Uptime</div>
              </div>
              <div>
                <div className="text-3xl font-bold mb-1">Fast</div>
                <div className="text-sm text-muted-foreground">Processing</div>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <div className="bg-muted border border-border rounded-xl p-6 space-y-4">
              <h3 className="text-lg font-semibold mb-4">Recent Links</h3>
              {recentLinks.length > 0 ? (
                <div className="space-y-3">
                  {recentLinks.map((link) => (
                    <div key={link.id} className="p-4 bg-background border border-border rounded-lg">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground mb-1 truncate">
                            {link.custom_alias || link.short_code}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{link.original_url}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span>{link.clicks || 0} clicks</span>
                            {link.max_uses && <span>• {link.max_uses} max</span>}
                            {link.expires_at && (
                              <span>• Expires {new Date(link.expires_at).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          link.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {link.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No links yet</p>
                  <p className="text-xs mt-1">Create your first link to see it here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
