'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import EditLinkModal from '@/components/EditLinkModal'
import Link from 'next/link'

interface Link {
  id: string
  original_url: string
  short_code: string
  custom_alias?: string
  max_uses?: number
  expires_at?: string
  is_active: boolean
  description?: string
  created_at: string
  clicks: number
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [links, setLinks] = useState<Link[]>([])
  const [loading, setLoading] = useState(true)
  const [editingLink, setEditingLink] = useState<Link | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }
      setUser(user)
      await loadLinks()
    }
    checkUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.push('/auth/login')
      } else {
        setUser(session.user)
        loadLinks()
      }
    })

    return () => subscription.unsubscribe()
  }, [router, supabase])

  const loadLinks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('links')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading links:', error)
        setLinks([])
      } else {
        setLinks(data || [])
      }
    } catch (err) {
      console.error('Error:', err)
      setLinks([])
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this link?')) return

    try {
      const response = await fetch(`/api/links/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        loadLinks()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to delete link')
      }
    } catch (err) {
      console.error('Error deleting link:', err)
      alert('Failed to delete link')
    }
  }

  const handleEdit = (link: Link) => {
    setEditingLink(link)
    setIsEditModalOpen(true)
  }

  const handleToggleActive = async (link: Link) => {
    try {
      const response = await fetch(`/api/links/${link.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isActive: !link.is_active,
        }),
      })

      if (response.ok) {
        loadLinks()
      }
    } catch (err) {
      console.error('Error toggling link:', err)
    }
  }

  const getLinkStatus = (link: Link) => {
    if (!link.is_active) return { text: 'Disabled', color: 'text-gray-400' }
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return { text: 'Expired', color: 'text-red-400' }
    }
    if (link.max_uses && link.clicks >= link.max_uses) {
      return { text: 'Limit Reached', color: 'text-yellow-400' }
    }
    return { text: 'Active', color: 'text-green-400' }
  }

  const copyToClipboard = (code: string) => {
    if (typeof window !== 'undefined') {
      const fullUrl = `${window.location.origin}/${code}`
      navigator.clipboard.writeText(fullUrl)
    }
  }

  const totalClicks = links.reduce((sum, link) => sum + (link.clicks || 0), 0)
  const activeLinks = links.filter(link => link.is_active && (!link.expires_at || new Date(link.expires_at) > new Date())).length
  const thisWeekLinks = links.filter(link => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return new Date(link.created_at) > weekAgo
  }).length


  if (loading) {
    return (
      <div className="min-h-screen bg-background flex">
        <Sidebar />
        <div className="flex-1 ml-64 flex items-center justify-center">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Welcome back</h1>
              <p className="text-muted-foreground">Manage your links and track performance</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-400 font-medium">Operational</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-muted/50 border border-border rounded-xl p-6 hover:border-secondary/30 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{links.length}</div>
              <div className="text-sm text-muted-foreground">Total Links</div>
            </div>

            <div className="bg-muted/50 border border-border rounded-xl p-6 hover:border-secondary/30 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{totalClicks}</div>
              <div className="text-sm text-muted-foreground">Total Views</div>
            </div>

            <div className="bg-muted/50 border border-border rounded-xl p-6 hover:border-secondary/30 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{activeLinks}</div>
              <div className="text-sm text-muted-foreground">Active Links</div>
            </div>

            <div className="bg-muted/50 border border-border rounded-xl p-6 hover:border-secondary/30 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="text-3xl font-bold mb-1">{thisWeekLinks}</div>
              <div className="text-sm text-muted-foreground">This Week</div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Your Links</h2>
              <Link
                href="/"
                className="px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/90 transition-colors text-sm font-medium"
              >
                Create New Link
              </Link>
            </div>
            <div className="bg-muted/50 border border-border rounded-xl">
              {links.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  </div>
                  <p className="text-muted-foreground mb-2">No links yet</p>
                  <Link href="/" className="text-secondary hover:underline text-sm">
                    Create your first link →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {links.map((link) => {
                    const status = getLinkStatus(link)
                    const displayCode = link.custom_alias || link.short_code
                    return (
                      <div key={link.id} className="p-5 hover:bg-background/30 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2 flex-wrap">
                              <a
                                href={`/${link.short_code}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-secondary hover:underline font-mono text-sm font-medium"
                              >
                                {typeof window !== 'undefined' ? window.location.host : 'teenyl.ink'}/{displayCode}
                              </a>
                              <button
                                onClick={() => copyToClipboard(link.short_code)}
                                className="text-xs text-muted-foreground hover:text-secondary px-2 py-1 rounded hover:bg-background/50 transition-colors"
                              >
                                Copy
                              </button>
                              <span className={`text-xs px-2 py-0.5 rounded font-medium ${status.color} ${
                                status.text === 'Active' ? 'bg-green-500/10 border border-green-500/20' :
                                status.text === 'Expired' ? 'bg-red-500/10 border border-red-500/20' :
                                status.text === 'Limit Reached' ? 'bg-yellow-500/10 border border-yellow-500/20' :
                                'bg-gray-500/10 border border-gray-500/20'
                              }`}>
                                {status.text}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground truncate mb-2">
                              {link.original_url}
                            </p>
                            {link.description && (
                              <p className="text-xs text-muted-foreground mb-2">{link.description}</p>
                            )}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>{link.clicks || 0} {link.max_uses ? `/ ${link.max_uses}` : ''} clicks</span>
                              <span>•</span>
                              <span>{new Date(link.created_at).toLocaleDateString()}</span>
                              {link.expires_at && (
                                <>
                                  <span>•</span>
                                  <span>Expires {new Date(link.expires_at).toLocaleDateString()}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleActive(link)}
                              className={`px-3 py-1.5 text-xs border rounded-lg transition-colors ${
                                link.is_active
                                  ? 'border-green-500/30 text-green-400 hover:bg-green-500/10'
                                  : 'border-gray-500/30 text-gray-400 hover:bg-gray-500/10'
                              }`}
                            >
                              {link.is_active ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              onClick={() => handleEdit(link)}
                              className="px-3 py-1.5 text-xs text-secondary border border-secondary/30 rounded-lg hover:bg-secondary/10 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(link.id)}
                              className="px-3 py-1.5 text-xs text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <EditLinkModal
        link={editingLink}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingLink(null)
        }}
        onSave={loadLinks}
      />
    </div>
  )
}
