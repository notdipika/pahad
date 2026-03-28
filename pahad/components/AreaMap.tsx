'use client'
import { useEffect, useRef } from 'react'

interface Household {
  id: string; code: string; head_of_household: string
  risk_level: string; latest_score: number | null
  lat: number | null; lng: number | null
}

interface Props { households: Household[] }

const RISK_COLORS: Record<string, string> = {
  low: '#2C6B4A', moderate: '#D4762A', high: '#C0392B', critical: '#6B0F1A'
}

export default function AreaMap({ households }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<unknown>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || mapInstance.current) return

    async function init() {
      const L = (await import('leaflet')).default
      await import('leaflet/dist/leaflet.css')

      const mapped = households.filter(h => h.lat && h.lng)
      const center: [number, number] = mapped.length > 0
        ? [mapped.reduce((a, h) => a + h.lat!, 0) / mapped.length,
           mapped.reduce((a, h) => a + h.lng!, 0) / mapped.length]
        : [27.7172, 85.3240] // Kathmandu default

      const map = L.map(mapRef.current!, { zoomControl: true, scrollWheelZoom: false })
      mapInstance.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(map)

      map.setView(center, 12)

      mapped.forEach(h => {
        const color = RISK_COLORS[h.risk_level] ?? '#888'
        const marker = L.circleMarker([h.lat!, h.lng!], {
          radius: h.risk_level === 'critical' ? 14 : h.risk_level === 'high' ? 11 : 8,
          fillColor: color, color: '#fff', weight: 2,
          opacity: 1, fillOpacity: 0.85
        }).addTo(map)
        marker.bindPopup(`
          <div style="font-family: sans-serif; min-width: 150px;">
            <strong style="font-size:0.95rem">${h.head_of_household}</strong><br/>
            <span style="color:#666;font-size:0.8rem">${h.code}</span><br/>
            <span style="display:inline-block;margin-top:4px;padding:2px 8px;background:${color};color:white;border-radius:100px;font-size:0.75rem;font-weight:700;">
              ${h.risk_level.toUpperCase()} · ${h.latest_score ?? '—'}
            </span>
          </div>
        `)
      })

      // Legend
      const legend = (L.control as unknown as (opts: { position: string }) => { onAdd: (f: (map: unknown) => HTMLElement) => unknown; addTo: (map: unknown) => void })({ position: 'bottomright' })
      legend.onAdd = () => {
        const div = document.createElement('div')
        div.style.cssText = 'background:white;padding:8px 12px;border-radius:8px;font-size:11px;box-shadow:0 2px 8px rgba(0,0,0,0.15);'
        div.innerHTML = Object.entries(RISK_COLORS).map(([risk, color]) =>
          `<div style="display:flex;align-items:center;gap:6px;margin:2px 0">
            <span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block"></span>
            <span style="text-transform:capitalize;font-weight:600;color:#333">${risk}</span>
          </div>`
        ).join('')
        return div
      }
      legend.addTo(map)
    }

    init()
    return () => {
      if (mapInstance.current) {
        ;(mapInstance.current as { remove: () => void }).remove()
        mapInstance.current = null
      }
    }
  }, [households])

  return <div id="map" ref={mapRef} style={{ height: '380px', borderRadius: '12px' }} />
}
