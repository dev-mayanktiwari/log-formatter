import { useState, useEffect } from 'react'
import ErrorVisualization from './components/ErrorVisualization'
import JsonViewer from './components/JsonViewer'
import InputPanel from './components/InputPanel'
import ErrorBoundary from './components/ErrorBoundary'
import MaximizeModal from './components/MaximizeModal'
import './App.css'

function App() {
  const [input, setInput] = useState('')
  const [parsedData, setParsedData] = useState(null)
  const [viewMode, setViewMode] = useState('error') // 'error' or 'json'
  const [error, setError] = useState(null)
  const [isMaximized, setIsMaximized] = useState(false)

  const handleInputChange = (inputText) => {
    setInput(inputText)
    // Don't auto-format, just update input
  }

  const handleFormat = () => {
    setError(null)

    if (!input.trim()) {
      setParsedData(null)
      return
    }

    try {
      const logData = JSON.parse(input)
      setParsedData(logData)
    } catch (e) {
      setError(`Error parsing JSON: ${e.message}`)
      setParsedData(null)
    }
  }

  const handleClear = () => {
    setInput('')
    setParsedData(null)
    setError(null)
  }

  // Removed auto-formatting - format only happens on button click

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'Enter') {
          e.preventDefault()
          handleFormat()
        } else if (e.key === 'k') {
          e.preventDefault()
          handleClear()
        } else if (e.key === '1') {
          e.preventDefault()
          setViewMode('error')
        } else if (e.key === '2') {
          e.preventDefault()
          setViewMode('json')
        }
        // Removed CMD+C shortcut - let users select and copy manually
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [input, parsedData, viewMode])

  return (
    <div className="container">
      <div className="header">
        <h1>🚀 Loki Log Formatter</h1>
        <p>Transform messy Loki logs into beautiful, readable JSON</p>
      </div>

      <div className="content">
        <InputPanel
          input={input}
          onInputChange={handleInputChange}
          onFormat={handleFormat}
          onClear={handleClear}
        />

        <div className="panel output-panel">
          <div className="panel-header">
            <h2>📤 Formatted Output</h2>
            <div className="controls">
              <div className="view-toggle">
                <button
                  className={`toggle-btn ${viewMode === 'error' ? 'active' : ''}`}
                  onClick={() => setViewMode('error')}
                  disabled={!parsedData}
                >
                  🔍 Error View
                </button>
                <button
                  className={`toggle-btn ${viewMode === 'json' ? 'active' : ''}`}
                  onClick={() => setViewMode('json')}
                  disabled={!parsedData}
                >
                  📄 JSON View
                </button>
              </div>
              {parsedData && (
                <>
                  <button
                    className="btn btn-maximize"
                    onClick={() => setIsMaximized(true)}
                    title="Maximize View"
                  >
                    ⛶ Maximize
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      try {
                        let text = ''
                        if (viewMode === 'error') {
                          text = document.querySelector('.output')?.innerText || ''
                        } else {
                          // Create clean JSON - just parse log field, no extra fields
                          const cleanData = createCleanJson(parsedData)
                          text = JSON.stringify(cleanData, null, 2)
                        }
                        navigator.clipboard.writeText(text).then(() => {
                          showToast('Copied to clipboard!')
                        }).catch(() => {
                          showToast('Failed to copy')
                        })
                      } catch (e) {
                        showToast('Error copying data: ' + e.message)
                      }
                    }}
                    title="Copy (Ctrl/Cmd + C)"
                  >
                    📋 Copy
                  </button>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => {
                      try {
                        let text = ''
                        if (viewMode === 'error') {
                          text = document.querySelector('.output')?.innerText || ''
                        } else {
                          // Create clean JSON - just parse log field, no extra fields
                          const cleanData = createCleanJson(parsedData)
                          text = JSON.stringify(cleanData, null, 2)
                        }
                        const blob = new Blob([text], { 
                          type: viewMode === 'json' ? 'application/json' : 'text/plain' 
                        })
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = `loki-log-${Date.now()}.${viewMode === 'json' ? 'json' : 'txt'}`
                        document.body.appendChild(a)
                        a.click()
                        document.body.removeChild(a)
                        URL.revokeObjectURL(url)
                        showToast('Download started!')
                      } catch (e) {
                        showToast('Error downloading file: ' + e.message)
                      }
                    }}
                  >
                    💾 Download
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="panel-body">
            <div className="output">
              {error && (
                <div className="error-message">
                  <strong>Error parsing log:</strong><br />
                  {error}<br /><br />
                  <small>Make sure you pasted valid JSON</small>
                </div>
              )}
              {!error && !parsedData && (
                <div className="placeholder">
                  Formatted output will appear here...
                </div>
              )}
              {!error && parsedData && viewMode === 'error' && (
                <ErrorBoundary>
                  <ErrorVisualization data={parsedData} />
                </ErrorBoundary>
              )}
              {!error && parsedData && viewMode === 'json' && (
                <ErrorBoundary>
                  <JsonViewer data={parsedData} />
                </ErrorBoundary>
              )}
            </div>
          </div>
        </div>
      </div>

      <MaximizeModal
        isOpen={isMaximized}
        onClose={() => setIsMaximized(false)}
        viewMode={viewMode}
        data={parsedData}
        error={error}
      />

      <div className="toast" id="toast"></div>
    </div>
  )
}

function showToast(message) {
  const toast = document.getElementById('toast')
  toast.textContent = message
  toast.classList.add('show')
  setTimeout(() => {
    toast.classList.remove('show')
  }, 2000)
}

// Helper function to create clean JSON - just parse log field, no extra fields
function createCleanJson(data) {
  if (!data) return data
  
  const clean = { ...data }
  
  // Parse log field if it's a JSON string, otherwise keep as is
  if (clean.log && typeof clean.log === 'string') {
    try {
      clean.log = JSON.parse(clean.log)
    } catch (e) {
      // Keep as plain text string
    }
  }
  
  // Remove any extra fields we might have added
  delete clean.parsedLog
  delete clean.logType
  delete clean.originalLogString
  delete clean.plainTextLog
  delete clean.logContent
  
  return clean
}

export default App
