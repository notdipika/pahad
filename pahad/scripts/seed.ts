/**
 * PAHAD Demo Seed Script
 * Run: npx tsx scripts/seed.ts
 *
 * Prerequisites:
 *   1. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local
 *   2. Schema must be applied (supabase/schema.sql)
 *   3. Create demo auth users manually in Supabase Auth dashboard OR use Supabase admin API
 *
 * This script seeds: areas, profiles (after users exist), households
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const DEMO_USERS = [
  { email: 'chw1@demo.com',        password: 'demo1234', full_name: 'Sita Kumari Tamang',     role: 'chw',        area_idx: 0 },
  { email: 'chw2@demo.com',        password: 'demo1234', full_name: 'Kamala Devi Shrestha',   role: 'chw',        area_idx: 1 },
  { email: 'chw3@demo.com',        password: 'demo1234', full_name: 'Parbati Rai',            role: 'chw',        area_idx: 2 },
  { email: 'supervisor@demo.com',  password: 'demo1234', full_name: 'Dr. Binod Adhikari',     role: 'supervisor', area_idx: 0 },
]

const AREAS = [
  { name: 'Ward 3, Sindhupalchok', district: 'Sindhupalchok', lat: 27.9597, lng: 85.6890 },
  { name: 'Ward 5, Sindhupalchok', district: 'Sindhupalchok', lat: 27.9750, lng: 85.7010 },
  { name: 'Ward 7, Kavrepalanchok', district: 'Kavrepalanchok', lat: 27.6588, lng: 85.5291 },
]

const HOUSEHOLDS_TEMPLATE = [
  // Low risk
  { code: 'HH-001', head: 'Ram Prasad Adhikari',    address: 'Tallo Gaun',      risk: 'low',      score: 12, lat: 27.9580, lng: 85.6870, area_idx: 0, chw_idx: 0 },
  { code: 'HH-002', head: 'Meena Gurung',           address: 'Maulo Tole',      risk: 'low',      score: 8,  lat: 27.9610, lng: 85.6920, area_idx: 0, chw_idx: 0 },
  { code: 'HH-003', head: 'Hari Bahadur Lama',      address: 'Phedi',           risk: 'low',      score: 18, lat: 27.9630, lng: 85.6950, area_idx: 0, chw_idx: 0 },
  { code: 'HH-004', head: 'Saraswati Thapa',        address: 'Chaur',           risk: 'low',      score: 15, lat: 27.9770, lng: 85.7030, area_idx: 1, chw_idx: 1 },
  { code: 'HH-005', head: 'Ganga Devi Sharma',      address: 'Bazar',           risk: 'low',      score: 10, lat: 27.9790, lng: 85.7050, area_idx: 1, chw_idx: 1 },
  { code: 'HH-006', head: 'Bishnu Prasad Koirala',  address: 'Gairigaun',       risk: 'low',      score: 22, lat: 27.6600, lng: 85.5310, area_idx: 2, chw_idx: 2 },
  { code: 'HH-007', head: 'Indra Kumari Magar',     address: 'Tarkughat',       risk: 'low',      score: 5,  lat: 27.6620, lng: 85.5280, area_idx: 2, chw_idx: 2 },
  { code: 'HH-008', head: 'Nirmala Tamang',         address: 'Kharidhunga',     risk: 'low',      score: 19, lat: 27.6650, lng: 85.5320, area_idx: 2, chw_idx: 2 },
  // Moderate risk
  { code: 'HH-009', head: 'Sunita Khatri',          address: 'Sundarpur',       risk: 'moderate', score: 38, lat: 27.9560, lng: 85.6860, area_idx: 0, chw_idx: 0 },
  { code: 'HH-010', head: 'Dhan Bahadur Rai',       address: 'Madan Pokhari',   risk: 'moderate', score: 44, lat: 27.9740, lng: 85.7020, area_idx: 1, chw_idx: 1 },
  { code: 'HH-011', head: 'Laxmi Devi Poudel',      address: 'Deurali',         risk: 'moderate', score: 31, lat: 27.9760, lng: 85.7000, area_idx: 1, chw_idx: 1 },
  { code: 'HH-012', head: 'Prem Bahadur Pariyar',   address: 'Tallo Tole',      risk: 'moderate', score: 41, lat: 27.6580, lng: 85.5300, area_idx: 2, chw_idx: 2 },
  // High risk
  { code: 'HH-013', head: 'Maya Devi Bhandari',     address: 'Mahadevsthan',    risk: 'high',     score: 62, lat: 27.9640, lng: 85.6900, area_idx: 0, chw_idx: 0 },
  { code: 'HH-014', head: 'Dhana Bahadur Thapa',    address: 'Baluwa',          risk: 'high',     score: 71, lat: 27.9800, lng: 85.7060, area_idx: 1, chw_idx: 1 },
  // Critical
  { code: 'HH-015', head: 'Bimala Kumari Ale',      address: 'Bhanjyang',       risk: 'critical', score: 88, lat: 27.9655, lng: 85.6935, area_idx: 0, chw_idx: 0 },
]

async function seed() {
  console.log('🌱 Starting Pahad seed...\n')

  // 1. Upsert areas
  console.log('📍 Seeding areas...')
  const { data: areas, error: areaErr } = await supabase.from('areas').upsert(AREAS, { onConflict: 'name' }).select()
  if (areaErr) { console.error('Area error:', areaErr.message); process.exit(1) }
  console.log(`   ✓ ${areas?.length} areas`)

  // 2. Create auth users + profiles
  console.log('\n👤 Creating demo users...')
  const userIds: string[] = []
  for (const u of DEMO_USERS) {
    // Try to create user (ignore if already exists)
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: u.email, password: u.password, email_confirm: true,
      user_metadata: { full_name: u.full_name }
    })
    let userId = created?.user?.id
    if (createErr?.message?.includes('already been registered')) {
      // Fetch existing
      const { data: { users } } = await supabase.auth.admin.listUsers()
      userId = users.find(uu => uu.email === u.email)?.id
    } else if (createErr) {
      console.error(`  ✗ ${u.email}:`, createErr.message)
    }
    if (userId) {
      const areaId = areas![u.area_idx]?.id
      await supabase.from('profiles').upsert({
        id: userId, email: u.email, full_name: u.full_name, role: u.role, area_id: areaId
      }, { onConflict: 'id' })
      userIds.push(userId)
      console.log(`   ✓ ${u.email} (${u.role})`)
    }
  }

  // Fetch chw user IDs
  const { data: { users: allUsers } } = await supabase.auth.admin.listUsers()
  const chwIds = DEMO_USERS.filter(u => u.role === 'chw').map(u =>
    allUsers.find(au => au.email === u.email)?.id ?? ''
  )

  // 3. Upsert households
  console.log('\n🏠 Seeding households...')
  const householdRows = HOUSEHOLDS_TEMPLATE.map(h => ({
    code: h.code,
    head_of_household: h.head,
    address: h.address,
    risk_level: h.risk,
    latest_score: h.score,
    status: h.risk === 'critical' ? 'active' : h.risk === 'high' ? 'referred' : 'active',
    lat: h.lat, lng: h.lng,
    area_id: areas![h.area_idx]?.id,
    assigned_chw_id: chwIds[h.chw_idx] ?? null,
    last_visit_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
  }))

  const { error: hhErr } = await supabase.from('households').upsert(householdRows, { onConflict: 'code' })
  if (hhErr) console.error('Household error:', hhErr.message)
  else console.log(`   ✓ ${householdRows.length} households`)

  console.log('\n✅ Seed complete!\n')
  console.log('Demo accounts:')
  DEMO_USERS.forEach(u => console.log(`  ${u.role.padEnd(12)} ${u.email}  /  ${u.password}`))
  console.log('\nOpen http://localhost:3000')
}

seed().catch(console.error)
