import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { createClient } from '@supabase/supabase-js'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL')
if (!serviceRoleKey) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY')

const supabase = createClient(supabaseUrl, serviceRoleKey)

type Exhibitor = {
  company_name?: string
  name?: string
  logo_url?: string
  profile_url?: string
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function sqlEscape(value: string) {
  return value.replace(/'/g, "''")
}

function getExhibitorKey(item: Exhibitor, companyName: string) {
  const exhid = item.profile_url?.match(/exhid=([^&]+)/)?.[1]
  return exhid || slugify(companyName)
}

function getFileMeta(contentType: string | null, logoUrl: string) {
  const type = contentType || ''

  if (type.includes('image/jpeg')) {
    return { ext: 'jpg', contentType: 'image/jpeg' }
  }

  if (type.includes('image/webp')) {
    return { ext: 'webp', contentType: 'image/webp' }
  }

  if (type.includes('image/svg')) {
    return { ext: 'svg', contentType: 'image/svg+xml' }
  }

  if (type.includes('image/png')) {
    return { ext: 'png', contentType: 'image/png' }
  }

  const extFromUrl = logoUrl.split('.').pop()?.split('?')[0]?.toLowerCase()

  if (extFromUrl === 'jpg' || extFromUrl === 'jpeg') {
    return { ext: 'jpg', contentType: 'image/jpeg' }
  }

  if (extFromUrl === 'webp') {
    return { ext: 'webp', contentType: 'image/webp' }
  }

  if (extFromUrl === 'svg') {
    return { ext: 'svg', contentType: 'image/svg+xml' }
  }

  return { ext: 'png', contentType: 'image/png' }
}

async function main() {
  const jsonPath = path.join(
    process.cwd(),
    'data/ces-2026-exhibitor-details-final.json',
  )

  const outputPath = path.join(
    process.cwd(),
    'scripts/output/update-company-logos.sql',
  )

  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, '', 'utf8')

  const raw = fs.readFileSync(jsonPath, 'utf8')
  const json = JSON.parse(raw)

  const exhibitors: Exhibitor[] = Array.isArray(json)
    ? json
    : json.data || json.exhibitors || []

  console.log(`Found ${exhibitors.length} exhibitors in JSON`)

  for (const item of exhibitors.slice(0, 100)) {
    const logoUrl = item.logo_url
    const companyName = item.company_name || item.name

    if (!logoUrl || !companyName) continue

    try {
      const res = await fetch(logoUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36',
          Referer: 'https://exhibitors.ces.tech/',
        },
      })

      if (!res.ok) {
        console.log('Download failed:', companyName, res.status, logoUrl)
        continue
      }

      const contentTypeFromResponse = res.headers.get('content-type')
      const fileMeta = getFileMeta(contentTypeFromResponse, logoUrl)

      const buffer = Buffer.from(await res.arrayBuffer())
      const safeName = slugify(companyName)
      const exhibitorKey = getExhibitorKey(item, companyName)

      const filePathInBucket = `ces-2026/${exhibitorKey}-${safeName}.${fileMeta.ext}`

      const { error: uploadError } = await supabase.storage
        .from('company-logos')
        .upload(filePathInBucket, buffer, {
          contentType: fileMeta.contentType,
          upsert: true,
        })

      if (uploadError) {
        console.log('Upload error:', companyName, uploadError.message)
        continue
      }

      const { data } = supabase.storage
        .from('company-logos')
        .getPublicUrl(filePathInBucket)

      fs.appendFileSync(
        outputPath,
        `update crm_companies set logo_url = '${sqlEscape(
          data.publicUrl,
        )}', updated_at = now() where company_name = '${sqlEscape(
          companyName,
        )}';\n`,
        'utf8',
      )

      console.log('Uploaded:', companyName)
    } catch (error) {
      console.log('Error:', companyName, error)
    }
  }

  console.log(`Done. SQL generated at: ${outputPath}`)
}

main()