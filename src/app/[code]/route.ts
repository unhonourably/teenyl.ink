import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const supabase = await createClient()
  const { code } = await params

  const { data, error } = await supabase
    .from('links')
    .select('id, original_url, clicks, max_uses, expires_at, is_active, short_code, custom_alias')
    .or(`short_code.eq.${code},custom_alias.eq.${code}`)
    .single()

  if (error || !data) {
    return NextResponse.redirect(new URL('/?error=link_not_found', request.url))
  }

  if (!data.is_active) {
    return NextResponse.redirect(new URL('/?error=link_disabled', request.url))
  }

  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return NextResponse.redirect(new URL('/?error=link_expired', request.url))
  }

  if (data.max_uses && data.clicks >= data.max_uses) {
    return NextResponse.redirect(new URL('/?error=link_limit_reached', request.url))
  }

  await supabase
    .from('links')
    .update({ clicks: (data.clicks || 0) + 1 })
    .eq('id', data.id)

  return NextResponse.redirect(data.original_url)
}

