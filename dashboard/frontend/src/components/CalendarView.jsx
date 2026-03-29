import React, { useState, useEffect } from 'react'

export default function CalendarView() {
  const [sends, setSends] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/strategy/recent-sends')
      .then(res => res.json())
      .then(data => {
        setSends(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="calendar-placeholder">Loading calendar...</div>
  }

  if (sends.length === 0) {
    return (
      <div className="calendar-placeholder">
        No campaigns sent yet. The calendar will populate as you send emails.
      </div>
    )
  }

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Campaign Timeline</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>
            <th style={{ padding: '8px 12px' }}>Date</th>
            <th style={{ padding: '8px 12px' }}>Product</th>
            <th style={{ padding: '8px 12px' }}>Angle</th>
            <th style={{ padding: '8px 12px' }}>Format</th>
            <th style={{ padding: '8px 12px' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {sends.map((send, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: '8px 12px' }}>
                {send.created_at ? new Date(send.created_at).toLocaleDateString() : 'N/A'}
              </td>
              <td style={{ padding: '8px 12px' }}>{send.product || 'N/A'}</td>
              <td style={{ padding: '8px 12px' }}>{send.angle || 'N/A'}</td>
              <td style={{ padding: '8px 12px' }}>{send.format || 'N/A'}</td>
              <td style={{ padding: '8px 12px' }}>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontSize: 12,
                  background: send.status === 'sent' ? '#d4edda' :
                              send.status === 'scheduled' ? '#fff3cd' : '#f0f0f0',
                }}>
                  {send.status || 'draft'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
