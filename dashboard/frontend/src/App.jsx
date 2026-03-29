import React, { useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import CalendarView from './components/CalendarView.jsx'
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx'

const TABS = ['Chat', 'Calendar', 'Analytics']

export default function App() {
  const [activeTab, setActiveTab] = useState('Chat')

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Email Agent</h1>
        <nav className="tab-nav">
          {TABS.map(tab => (
            <button
              key={tab}
              className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main">
        {activeTab === 'Chat' && <ChatPanel />}
        {activeTab === 'Calendar' && <CalendarView />}
        {activeTab === 'Analytics' && <AnalyticsDashboard />}
      </main>
    </div>
  )
}
