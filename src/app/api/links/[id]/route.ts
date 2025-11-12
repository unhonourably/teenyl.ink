import { createClient } from '@/lib/supabase/server'
import { isValidUrl, formatUrl, isValidAlias } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const { id } = await params

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data, error } = await supabase
      .from('links')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error || !data) {
      return NextResponse.json(
        { error: 'Link not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const { id } = await params

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const {
      originalUrl,
      customAlias,
      maxUses,
      expiresAt,
      description,
      isActive,
    } = await request.json()

    const { data: existingLink } = await supabase
      .from('links')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (!existingLink) {
      return NextResponse.json(
        { error: 'Link not found' },
        { status: 404 }
      )
    }

    const updateData: any = {}

    if (originalUrl !== undefined) {
      if (!isValidUrl(formatUrl(originalUrl))) {
        return NextResponse.json(
          { error: 'Invalid URL' },
          { status: 400 }
        )
      }
      updateData.original_url = formatUrl(originalUrl)
    }

    if (customAlias !== undefined) {
      if (customAlias && !isValidAlias(customAlias)) {
        return NextResponse.json(
          { error: 'Invalid alias. Must be 3-32 characters and contain only letters, numbers, underscores, and hyphens.' },
          { status: 400 }
        )
      }

      if (customAlias && customAlias !== existingLink.custom_alias && customAlias !== existingLink.short_code) {
        const { data: aliasExists, error: checkError } = await supabase
          .from('links')
          .select('id')
          .or(`short_code.eq.${customAlias},custom_alias.eq.${customAlias}`)
          .neq('id', id)
          .maybeSingle()

        if (checkError && checkError.code !== 'PGRST116') {
          return NextResponse.json(
            { error: 'Error checking alias availability' },
            { status: 500 }
          )
        }

        if (aliasExists) {
          return NextResponse.json(
            { error: 'This alias is already taken' },
            { status: 400 }
          )
        }
        updateData.custom_alias = customAlias
        updateData.short_code = customAlias
      } else if (!customAlias && existingLink.custom_alias) {
        updateData.custom_alias = null
      }
    }

    if (maxUses !== undefined) {
      updateData.max_uses = maxUses && maxUses > 0 ? maxUses : null
    }

    if (expiresAt !== undefined) {
      updateData.expires_at = expiresAt || null
    }

    if (description !== undefined) {
      updateData.description = description || null
    }

    if (isActive !== undefined) {
      updateData.is_active = isActive
    }

    const { data, error } = await supabase
      .from('links')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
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

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const { id } = await params

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { error } = await supabase
      .from('links')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

