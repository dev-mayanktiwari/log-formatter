import { useMemo, useState } from 'react'
import ShowAllButton from './ShowAllButton'
import './JsonViewer.css'

// Helper function to safely stringify JSON, handling circular references
const safeStringify = (obj, space = 2) => {
  const seen = new WeakSet()
  return JSON.stringify(obj, (key, value) => {
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular Reference]'
      }
      seen.add(value)
    }
    return value
  }, space)
}

// Constants for performance optimization
const MAX_DEPTH = 20 // Prevent infinite recursion
const MAX_ARRAY_ITEMS = 1000 // Limit items shown at once to prevent crashes
const MAX_OBJECT_KEYS = 500 // Limit keys shown at once for large objects
const MAX_STRING_LENGTH = 500 // Increased for stack traces

function JsonViewer({ data, isMaximized = false }) {
  const [error, setError] = useState(null)
  const [expandedPaths, setExpandedPaths] = useState(new Set(['root']))

  const processedData = useMemo(() => {
    if (!data) return null

    try {
      // Create a clean copy - just parse the log field if it's JSON, otherwise keep as is
      const cleaned = { ...data }
      
      // Parse nested log string if exists - just replace log field with parsed version
      if (cleaned.log && typeof cleaned.log === 'string') {
        try {
          // Try to parse as JSON - if successful, replace log with parsed object
          cleaned.log = JSON.parse(cleaned.log)
        } catch (e) {
          // Log is plain text, keep it as is
          // No need to do anything, just keep the string
        }
      }

      return cleaned
    } catch (e) {
      setError(`Error processing data: ${e.message}`)
      return null
    }
  }, [data])

  const togglePath = (path) => {
    setExpandedPaths(prev => {
      const newSet = new Set(prev)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return newSet
    })
  }

  const expandAll = () => {
    const allPaths = new Set()
    const collectPaths = (obj, path = 'root') => {
      allPaths.add(path)
      if (typeof obj === 'object' && obj !== null && !Array.isArray(obj)) {
        Object.keys(obj).forEach(key => {
          collectPaths(obj[key], path ? `${path}.${key}` : key)
        })
      } else if (Array.isArray(obj)) {
        obj.forEach((item, index) => {
          collectPaths(item, `${path}.${index}`)
        })
      }
    }
    if (processedData) {
      collectPaths(processedData)
      setExpandedPaths(allPaths)
    }
  }

  const collapseAll = () => {
    setExpandedPaths(new Set(['root']))
  }

  const renderValue = (value, key, path, depth = 0) => {
    try {
      const currentPath = path ? `${path}.${key}` : key
      const isExpanded = expandedPaths.has(currentPath)

      if (depth > MAX_DEPTH) {
        return <span className="json-error">[Max depth reached]</span>
      }

      if (value === null) {
        return <span className="json-null">null</span>
      }

      if (typeof value === 'boolean') {
        return <span className="json-boolean">{value.toString()}</span>
      }

      if (typeof value === 'number') {
        return <span className="json-number">{value}</span>
      }

      if (typeof value === 'string') {
        // Handle long strings - especially important for stack traces
        const isLong = value.length > MAX_STRING_LENGTH
        const displayValue = isLong 
          ? `${value.substring(0, MAX_STRING_LENGTH)}...` 
          : value
        
        return (
          <span className="json-string">
            &quot;
            {isLong ? (
              <ShowAllButton 
                fullText={value} 
                truncatedText={displayValue}
                maxLength={MAX_STRING_LENGTH}
              />
            ) : value}
            &quot;
            {isLong && (
              <span className="json-truncated"> ({value.length} chars)</span>
            )}
          </span>
        )
      }

      if (Array.isArray(value)) {
        const isLargeArray = value.length > MAX_ARRAY_ITEMS
        const itemsToShow = isExpanded ? Math.min(value.length, MAX_ARRAY_ITEMS) : 0
        
        return (
          <div className="json-array">
            <span 
              className="json-toggle"
              onClick={() => togglePath(currentPath)}
            >
              {isExpanded ? '▼' : '▶'}
            </span>
            <span className="json-bracket">[</span>
            <span className="json-count">
              {value.length} items
              {isLargeArray && isExpanded && ` (showing first ${MAX_ARRAY_ITEMS})`}
            </span>
            {isExpanded && (
              <div className="json-content" style={{ marginLeft: `${(depth + 1) * 20}px` }}>
                {value.slice(0, itemsToShow).map((item, index) => (
                  <div key={index} className="json-item">
                    {renderValue(item, index, currentPath, depth + 1)}
                    {index < itemsToShow - 1 && <span className="json-comma">,</span>}
                  </div>
                ))}
                {isLargeArray && (
                  <div className="json-truncated" style={{ marginTop: '8px', padding: '8px', background: '#2d2d2d', borderRadius: '4px' }}>
                    ... and {value.length - MAX_ARRAY_ITEMS} more items (use "Copy JSON" to see full data)
                  </div>
                )}
              </div>
            )}
            <span className="json-bracket">]</span>
          </div>
        )
      }

      if (typeof value === 'object') {
        const keys = Object.keys(value)
        const isLargeObject = keys.length > MAX_OBJECT_KEYS
        const keysToShow = isExpanded ? Math.min(keys.length, MAX_OBJECT_KEYS) : 0
        
        return (
          <div className="json-object">
            <span 
              className="json-toggle"
              onClick={() => togglePath(currentPath)}
            >
              {isExpanded ? '▼' : '▶'}
            </span>
            <span className="json-brace">{'{'}</span>
            <span className="json-count">
              {keys.length} keys
              {isLargeObject && isExpanded && ` (showing first ${MAX_OBJECT_KEYS})`}
            </span>
            {isExpanded && (
              <div className="json-content" style={{ marginLeft: `${(depth + 1) * 20}px` }}>
                {keys.slice(0, keysToShow).map((k, index) => (
                  <div key={k} className="json-item">
                    <span className="json-key">"{k}"</span>
                    <span className="json-colon">: </span>
                    {renderValue(value[k], k, currentPath, depth + 1)}
                    {index < keysToShow - 1 && <span className="json-comma">,</span>}
                  </div>
                ))}
                {isLargeObject && (
                  <div className="json-truncated" style={{ marginTop: '8px', padding: '8px', background: '#2d2d2d', borderRadius: '4px' }}>
                    ... and {keys.length - MAX_OBJECT_KEYS} more keys (use "Copy JSON" to see full data)
                  </div>
                )}
              </div>
            )}
            <span className="json-brace">{'}'}</span>
          </div>
        )
      }

      return <span>{String(value)}</span>
    } catch (err) {
      console.error('Error rendering JSON value:', err)
      return (
        <span className="json-error">
          [Error rendering: {String(err?.message || 'Unknown error')}]
        </span>
      )
    }
  }

  if (!processedData) {
    if (error) {
      return (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )
    }
    return <div className="placeholder">No data to display</div>
  }

  // Use safe stringify to handle any circular references
  let jsonString = ''
  try {
    jsonString = safeStringify(processedData, 2)
  } catch (e) {
    jsonString = 'Error: Could not stringify JSON due to circular reference'
  }

  return (
    <div className="json-viewer">
      <div className="json-viewer-controls">
        <button className="json-control-btn" onClick={expandAll} title="Expand All">
          ⬇ Expand All
        </button>
        <button className="json-control-btn" onClick={collapseAll} title="Collapse All">
          ⬆ Collapse All
        </button>
        <button 
          className="json-control-btn"
          onClick={() => {
            navigator.clipboard.writeText(jsonString).then(() => {
              showToast('Copied to clipboard!')
            }).catch(() => {
              showToast('Failed to copy')
            })
          }}
          title="Copy Raw JSON"
        >
          📋 Copy JSON
        </button>
      </div>
      <div className="json-viewer-wrapper">
        <div className="json-tree">
          {renderValue(processedData, 'root', '', 0)}
        </div>
      </div>
      <div className="json-viewer-info">
        <div className="info-item">
          <span className="info-label">Tip:</span>
          <span className="info-text">Click on ▶/▼ to expand/collapse, use controls above for bulk operations</span>
        </div>
      </div>
    </div>
  )
}

function showToast(message) {
  const toast = document.getElementById('toast')
  if (toast) {
    toast.textContent = message
    toast.classList.add('show')
    setTimeout(() => {
      toast.classList.remove('show')
    }, 2000)
  }
}

export default JsonViewer
