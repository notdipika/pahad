import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { computeScore, scoreToRisk, getRecommendation, type Signals } from '@/lib/score'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

interface ScoreRequest {
  household_id: string
  chw_id: string
  signals: Signals
  notes?: string
}

async function tryGemini(signals: Signals, fallbackScore: number, fallbackRisk: string): Promise<{ explanation_en: string; explanation_ne: string } | null> {
  if (!process.env.GEMINI_API_KEY) return null
  try {
    const prompt = `You are a WHO mhGAP mental health screening assistant for community health workers in Nepal.

Screening signals observed during a household visit:
- Sleep disturbance: ${signals.sleep_disturbance}/2
- Appetite change: ${signals.appetite_change}/2
- Social withdrawal: ${signals.social_withdrawal}/2
- Trauma or recent loss: ${signals.trauma_or_loss}/2
- Reduced daily activity: ${signals.reduced_activity}/2
- Expressions of hopelessness: ${signals.hopelessness}/2
- Substance use: ${signals.substance_use}/2
- Self-harm indicators: ${signals.self_harm_indicators}/2

Risk score: ${fallbackScore}/100
Risk level: ${fallbackRisk}

Write a short 2-sentence explanation for the community health worker explaining what these signals suggest and what action to take.
IMPORTANT: Respond ONLY with JSON in this exact format, no other text:
{"explanation_en": "English explanation here.", "explanation_ne": "नेपाली व्याख्या यहाँ।"}`

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    })
    if (!res.ok) return null
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const clean = text.replace(/```json|```/g, '').trim()
    return JSON.parse(clean)
  } catch {
    return null
  }
}

async function tryMinimax(signals: Signals, fallbackScore: number, fallbackRisk: string): Promise<{ explanation_en: string; explanation_ne: string } | null> {
  if (!process.env.MINIMAX_API_KEY) return null
  try {
    const prompt = `Community health screening in Nepal. Risk score: ${fallbackScore}/100 (${fallbackRisk}). Key signals: hopelessness=${signals.hopelessness}, self_harm=${signals.self_harm_indicators}, withdrawal=${signals.social_withdrawal}. Write a 2-sentence explanation for a CHW. Return ONLY JSON: {"explanation_en":"...","explanation_ne":"..."}`

    const res = await fetch('https://api.minimax.io/v1/text/chatcompletion_v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.MINIMAX_API_KEY}` },
      body: JSON.stringify({
        model: 'abab6.5s-chat',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300
      })
    })
    if (!res.ok) return null
    const data = await res.json()
    const text = data.choices?.[0]?.message?.content ?? ''
    const clean = text.replace(/```json|```/g, '').trim()
    return JSON.parse(clean)
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: ScoreRequest = await request.json()
    const { household_id, chw_id, signals, notes } = body

    // 1. Compute rule-based score
    const score = computeScore(signals)
    const risk_level = scoreToRisk(score)

    // 2. Try LLMs for explanation
    let explanations = await tryGemini(signals, score, risk_level)
    if (!explanations) explanations = await tryMinimax(signals, score, risk_level)

    // 3. Fallback explanations from rule-based system
    if (!explanations) {
      explanations = {
        explanation_en: getRecommendation(risk_level, 'en'),
        explanation_ne: getRecommendation(risk_level, 'ne'),
      }
    }

    // 4. Save visit to DB
    const { data: visit, error: visitErr } = await supabase.from('visits').insert({
      household_id,
      chw_id,
      ...signals,
      notes: notes ?? null,
      score,
      risk_level,
      explanation_en: explanations.explanation_en,
      explanation_ne: explanations.explanation_ne,
    }).select().single()

    if (visitErr) {
      console.error('Visit insert error:', visitErr)
      return NextResponse.json({ error: 'Failed to save visit' }, { status: 500 })
    }

    // 5. Update household latest score
    await supabase.from('households').update({
      latest_score: score,
      risk_level,
      last_visit_at: new Date().toISOString(),
    }).eq('id', household_id)

    return NextResponse.json({
      score,
      risk_level,
      explanation_en: explanations.explanation_en,
      explanation_ne: explanations.explanation_ne,
      visit_id: visit.id,
    })
  } catch (err) {
    console.error('Score API error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
