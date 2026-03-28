// WHO mhGAP-aligned rule-based scoring engine
// Used as fallback when both LLM APIs are unavailable

export interface Signals {
  sleep_disturbance: number       // 0-2
  appetite_change: number         // 0-2
  social_withdrawal: number       // 0-2
  trauma_or_loss: number          // 0-2
  reduced_activity: number        // 0-2
  hopelessness: number            // 0-2
  substance_use: number           // 0-2
  self_harm_indicators: number    // 0-2 (high weight)
}

// Weights derived from WHO mhGAP guidelines
const WEIGHTS: Record<keyof Signals, number> = {
  sleep_disturbance:    8,
  appetite_change:      7,
  social_withdrawal:    10,
  trauma_or_loss:       12,
  reduced_activity:     9,
  hopelessness:         15,
  substance_use:        13,
  self_harm_indicators: 26,   // highest — immediate escalation trigger
}

export function computeScore(signals: Signals): number {
  let raw = 0
  let maxPossible = 0
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    const val = signals[key as keyof Signals] ?? 0
    raw += val * weight
    maxPossible += 2 * weight
  }
  return Math.round((raw / maxPossible) * 100)
}

export function scoreToRisk(score: number): 'low' | 'moderate' | 'high' | 'critical' {
  if (score >= 75) return 'critical'
  if (score >= 50) return 'high'
  if (score >= 25) return 'moderate'
  return 'low'
}

export function getRiskLabel(risk: string, lang: 'en' | 'ne' = 'en') {
  const labels: Record<string, Record<string, string>> = {
    low:      { en: 'Low Risk',      ne: 'न्यून जोखिम' },
    moderate: { en: 'Moderate Risk', ne: 'मध्यम जोखिम' },
    high:     { en: 'High Risk',     ne: 'उच्च जोखिम' },
    critical: { en: 'Critical',      ne: 'अत्यावश्यक' },
  }
  return labels[risk]?.[lang] ?? risk
}

export function getRecommendation(risk: string, lang: 'en' | 'ne' = 'en') {
  const recs: Record<string, Record<string, string>> = {
    low: {
      en: 'Continue regular monitoring during routine visits.',
      ne: 'नियमित भ्रमणको क्रममा सामान्य निगरानी जारी राख्नुहोस्।',
    },
    moderate: {
      en: 'Schedule a follow-up visit within 2 weeks. Discuss support systems.',
      ne: '२ हप्ताभित्र अनुगमन भ्रमण तालिका बनाउनुहोस्। सहायता प्रणालीबारे छलफल गर्नुहोस्।',
    },
    high: {
      en: 'Refer to local health post. Inform supervisor immediately.',
      ne: 'स्थानीय स्वास्थ्य चौकीमा रेफर गर्नुहोस्। तुरुन्त पर्यवेक्षकलाई सूचित गर्नुहोस्।',
    },
    critical: {
      en: 'IMMEDIATE escalation required. Contact health post and supervisor now.',
      ne: 'तुरुन्त एस्केलेसन आवश्यक छ। अहिले स्वास्थ्य चौकी र पर्यवेक्षकलाई सम्पर्क गर्नुहोस्।',
    },
  }
  return recs[risk]?.[lang] ?? ''
}
