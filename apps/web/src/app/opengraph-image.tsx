import { ImageResponse } from 'next/og'
export const alt = 'EventHub — conferences, workshops and meetups'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        background: '#130e27',
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: 70,
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'sans-serif',
        color: '#f8f6ff',
      }}
    >
      <div style={{ display: 'flex', fontSize: 45, fontWeight: 700 }}>
        eventhub<span style={{ color: '#bd9aff' }}>.</span>
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: 110,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacing: -6,
          flexDirection: 'column',
        }}
      >
        <span>Meetups in tech</span>
        <span style={{ color: '#bd9aff' }}>and design.</span>
      </div>
      <div style={{ display: 'flex', fontSize: 26, color: '#c2bbd4' }}>
        Conferences · Workshops · Meetups
      </div>
    </div>,
    size,
  )
}
