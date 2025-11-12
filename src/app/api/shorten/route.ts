import { createClient } from '@/lib/supabase/server'
import { generateShortCode, isValidUrl, formatUrl, isValidAlias } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { 
      url, 
      customAlias, 
      maxUses, 
      expiresAt, 
      description,
      isActive 
    } = await request.json()

    if (!url || !isValidUrl(formatUrl(url))) {
      return NextResponse.json(
        { error: 'Invalid URL' },
        { status: 400 }
      )
    }

    if (customAlias && !isValidAlias(customAlias)) {
      return NextResponse.json(
        { error: 'Invalid alias. Must be 3-32 characters and contain only letters, numbers, underscores, and hyphens.' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const formattedUrl = formatUrl(url)
    
    let code = customAlias || generateShortCode()

    if (customAlias) {
      const { data: existing, error: checkError } = await supabase
        .from('links')
        .select('id')
        .or(`short_code.eq.${customAlias},custom_alias.eq.${customAlias}`)
        .maybeSingle()

      if (checkError && checkError.code !== 'PGRST116') {
        return NextResponse.json(
          { error: 'Error checking alias availability' },
          { status: 500 }
        )
      }

      if (existing) {
        return NextResponse.json(
          { error: 'This alias is already taken' },
          { status: 400 }
        )
      }
    }

    const linkData: any = {
      original_url: formattedUrl,
      short_code: code,
      user_id: user?.id || null,
      is_active: isActive !== undefined ? isActive : true,
    }

    if (customAlias) {
      linkData.custom_alias = customAlias
    }

    if (maxUses && maxUses > 0) {
      linkData.max_uses = maxUses
    }

    if (expiresAt) {
      linkData.expires_at = expiresAt
    }

    if (description) {
      linkData.description = description
    }

    const { data, error } = await supabase
      .from('links')
      .insert(linkData)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'This alias or code is already taken' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      id: data.id,
      shortCode: data.short_code,
      originalUrl: data.original_url,
      customAlias: data.custom_alias,
      maxUses: data.max_uses,
      expiresAt: data.expires_at,
      isActive: data.is_active,
      description: data.description,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

