import React, { useState, useEffect } from 'react'

export default function AnalyticsDashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/analytics/summary?days=30')
      .then(res => res.json())
      .then(data => {
        setSummary(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="calendar-placeholder">Loading analytics...</div>
  }

  if (!summary) {
    return (
      <div className="calendar-placeholder">
        Could not load analytics. Make sure your Klaviyo API key is configured.
      </div>
    )
  }

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Performance — Last 30 Days</h2>

      <div className="analytics-grid">
        <div className="stat-card">
          <div className="value">{summary.total_campaigns || 0}</div>
          <div className="label">Campaigns Sent</div>
        </div>
        <div className="stat-card">
          <div className="value">{summary.period_days || 30}</div>
          <div className="label">Day Period</div>
        </div>
      </div>

      {summary.campaigns && summary.campaigns.length > 0 && (
        <>
          <h3 style={{ marginBottom: 12 }}>Recent Campaigns</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>
                <th style={{ padding: '8px 12px' }}>Campaign</th>
                <th style={{ padding: '8px 12px' }}>Status</th>
                <th style={{ padding: '8px 12px' }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {summary.campaigns.slice(0, 10).map((c, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '8px 12px' }}>{c.name}</td>
                  <td style={{ padding: '8px 12px' }}>{c.status}</td>
                  <td style={{ padding: '8px 12px' }}>
                    {c.created ? new Date(c.created).toLocaleDateString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
