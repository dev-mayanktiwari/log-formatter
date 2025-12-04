import { useMemo } from 'react'
import { convertUTCToIST } from '../utils/timeUtils'
import CopyButton from './CopyButton'
import './ErrorVisualization.css'

function ErrorVisualization({ data }) {
  // Define logDetailKeys at component level to avoid scope issues
  const logDetailKeys = [
    'class',
    'method',
    'file',
    'line',
    'logger',
    'thread',
    'X-Request-Id',
    'X-User-Id',
    'X-Transaction-Id',
    'dd.trace_id',
    'dd.span_id',
    'dd.version',
    'dd.service',
    'dd.env'
  ]

  const formattedData = useMemo(() => {
    try {
      if (!data) return null

      const result = {
        stats: {
          level: 'N/A',
          service: 'N/A',
          timestamp: 'N/A'
        },
        parsedLog: null,
        plainTextLog: null,
        isPlainText: false,
        metadata: {},
        logDetails: {},
        errorInfo: null,
        logMessage: null,
        additionalFields: {},
        parsedLogAdditionalFields: {}
      }

    // Parse nested log if exists
    if (data.log && typeof data.log === 'string') {
      try {
        result.parsedLog = JSON.parse(data.log)
        result.isPlainText = false
      } catch (e) {
        // Log is not JSON, it's plain text
        result.plainTextLog = data.log
        result.isPlainText = true
        
        // Try to extract basic info from plain text log
        const logText = data.log.trim()
        
        // Try to detect log level from plain text
        const levelMatch = logText.match(/\b(ERROR|WARN|INFO|DEBUG|TRACE|FATAL)\b/i)
        if (levelMatch) {
          result.stats.level = levelMatch[1].toUpperCase()
        }
        
        // Try to extract timestamp from common formats
        const timestampPatterns = [
          /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?[+-]\d{2}:\d{2}/, // ISO format
          /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{3})?/, // SQL format
          /\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/, // Bracketed format
        ]
        
        for (const pattern of timestampPatterns) {
          const match = logText.match(pattern)
          if (match) {
            result.stats.timestamp = match[0]
            result.stats.timestampIST = convertUTCToIST(match[0])
            break
          }
        }
      }
    }

    // Extract stats from parsed log
    if (result.parsedLog) {
      result.stats.level = result.parsedLog.level || result.stats.level || 'N/A'
      const rawTimestamp = result.parsedLog.ts || result.parsedLog.timestamp || result.stats.timestamp || 'N/A'
      result.stats.timestamp = rawTimestamp
      result.stats.timestampIST = convertUTCToIST(rawTimestamp)
    }

    result.stats.service = 
      data.container_name || 
      data['dd.service'] || 
      (result.parsedLog && result.parsedLog['dd.service']) || 
      'N/A'

    // Extract metadata (container & infrastructure)
    const metadataKeys = [
      'container_name',
      'container_id',
      'ecs_cluster',
      'ecs_task_definition',
      'ecs_task_arn',
      'ecs_service_name',
      'ec2_instance_id',
      'availability_zone'
    ]

    metadataKeys.forEach(key => {
      if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
        result.metadata[key] = data[key]
      }
    })

    // Extract log details
    if (result.parsedLog) {
      logDetailKeys.forEach(key => {
        if (result.parsedLog[key] !== undefined && result.parsedLog[key] !== null && result.parsedLog[key] !== '') {
          result.logDetails[key] = result.parsedLog[key]
        }
      })

      // Extract error information - only show error section for actual errors
      const isError = result.parsedLog.level === 'ERROR' || result.parsedLog.level === 'FATAL'
      const hasStack = result.parsedLog.stack || result.parsedLog.error?.stack
      const hasErrorField = result.parsedLog.error
      
      if (isError || hasStack || hasErrorField) {
        result.errorInfo = {
          message: result.parsedLog.msg || result.parsedLog.message || 'No error message',
          stack: result.parsedLog.stack || result.parsedLog.error?.stack || null,
          error: result.parsedLog.error || null
        }
      }
      
      // For INFO/DEBUG/WARN logs, show message in a regular message section (not as error)
      const isInfoDebugWarn = ['INFO', 'DEBUG', 'WARN', 'TRACE'].includes(result.parsedLog.level)
      if (isInfoDebugWarn && (result.parsedLog.msg || result.parsedLog.message)) {
        result.logMessage = result.parsedLog.msg || result.parsedLog.message
      }
    }

    // Handle any additional fields in the root logData
    const knownKeys = [
      'container_id',
      'container_name',
      'log',
      'ecs_cluster',
      'ecs_task_arn',
      'ecs_task_definition',
      ...metadataKeys
    ]

    Object.keys(data).forEach(key => {
      if (!knownKeys.includes(key) && data[key] !== undefined && data[key] !== null) {
        result.additionalFields[key] = data[key]
      }
    })

    // Handle any additional fields in parsedLog - create a separate object to avoid circular references
    if (result.parsedLog) {
      const knownParsedKeys = [
        'class',
        'method',
        'file',
        'line',
        'level',
        'logger',
        'thread',
        'msg',
        'message',
        'stack',
        'error',
        'ts',
        'timestamp',
        ...logDetailKeys
      ]

      // Create a separate object for additional fields to avoid circular references
      result.parsedLogAdditionalFields = {}
      const parsedLogKeys = Object.keys(result.parsedLog)
      parsedLogKeys.forEach(key => {
        if (!knownParsedKeys.includes(key) && result.parsedLog[key] !== undefined && result.parsedLog[key] !== null) {
          const value = result.parsedLog[key]
          // Handle different types to avoid circular references
          if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            result.parsedLogAdditionalFields[key] = value
          } else if (value === null) {
            result.parsedLogAdditionalFields[key] = null
          } else {
            // For objects/arrays, try to create a safe copy
            try {
              result.parsedLogAdditionalFields[key] = JSON.parse(JSON.stringify(value))
            } catch (e) {
              // If circular reference or other error, just store as string
              result.parsedLogAdditionalFields[key] = '[Complex Object]'
            }
          }
        }
      })
    }

      return result
    } catch (error) {
      console.error('Error in ErrorVisualization:', error)
      return {
        error: true,
        errorMessage: error?.message || 'An error occurred while processing the log',
        stats: {
          level: 'ERROR',
          service: 'N/A',
          timestamp: 'N/A'
        }
      }
    }
  }, [data, logDetailKeys])

  if (!formattedData) {
    return <div className="placeholder">No data to display</div>
  }

  // Handle error state gracefully
  if (formattedData.error) {
    return (
      <div className="error-message">
        <strong>Error processing log:</strong><br />
        {formattedData.errorMessage || 'An unknown error occurred'}<br /><br />
        <small>Please check the log format and try again</small>
      </div>
    )
  }

  const getLevelColor = (level) => {
    const levelMap = {
      'ERROR': '#ff6b6b',
      'WARN': '#ffa500',
      'INFO': '#28a745',
      'DEBUG': '#17a2b8',
      'TRACE': '#6c757d'
    }
    return levelMap[level?.toUpperCase()] || '#858585'
  }

  const formatLabel = (key) => {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/Dd\./g, 'DD.')
      .replace(/X-/g, 'X-')
      .trim()
  }

  const highlightStackLine = (line) => {
    const isImportant = 
      line.includes('club.cred') || 
      line.includes('Caused by:') ||
      line.includes('at ') ||
      line.includes('Exception')
    
    return isImportant
  }

  const formatStack = (stack) => {
    if (!stack) return null
    const lines = stack.split('\n')
    return lines.map((line, index) => {
      const isImportant = highlightStackLine(line)
      return (
        <div 
          key={index} 
          className={isImportant ? 'stack-line highlight' : 'stack-line'}
        >
          {line || '\u00A0'}
        </div>
      )
    })
  }

  // Parse structured messages like REQUEST logs
  const parseStructuredMessage = (message) => {
    if (!message) return null

    // Check if it's a REQUEST log
    if (message.includes('REQUEST :::')) {
      try {
        // Try to parse the structured REQUEST format: REQUEST ::: method=[POST] path=[/path] headers=[{...}] body=[{...}]
        // Handle nested brackets in headers and body by extracting content between first [ and last ]
        const methodMatch = message.match(/method=\[([^\]]+)\]/)
        const pathMatch = message.match(/path=\[([^\]]+)\]/)
        
        // Extract headers - handle nested brackets
        let headersStr = null
        const headersStart = message.indexOf('headers=[')
        if (headersStart !== -1) {
          const headersContentStart = headersStart + 9 // length of 'headers=['
          let bracketCount = 1
          let i = headersContentStart
          while (i < message.length && bracketCount > 0) {
            if (message[i] === '[') bracketCount++
            if (message[i] === ']') bracketCount--
            i++
          }
          if (bracketCount === 0) {
            headersStr = message.substring(headersContentStart, i - 1)
          }
        }
        
        // Extract body - handle nested brackets and escaped quotes
        let bodyStr = null
        const bodyStart = message.indexOf('body=[')
        if (bodyStart !== -1) {
          const bodyContentStart = bodyStart + 6 // length of 'body=['
          let bracketCount = 1
          let i = bodyContentStart
          while (i < message.length && bracketCount > 0) {
            if (message[i] === '[') bracketCount++
            if (message[i] === ']') bracketCount--
            i++
          }
          if (bracketCount === 0) {
            bodyStr = message.substring(bodyContentStart, i - 1)
          }
        }
        
        if (methodMatch && pathMatch) {
          const method = methodMatch[1]
          const path = pathMatch[1]
          
          return (
            <div className="structured-message">
              <div className="message-field">
                <strong>Method:</strong> {method}
              </div>
              <div className="message-field">
                <strong>Path:</strong> {path}
              </div>
              {headersStr && (
                <div className="message-field">
                  <strong>Headers:</strong>
                  <div className="headers-content">
                    {parseHeaders(headersStr)}
                  </div>
                </div>
              )}
              {bodyStr && (
                <div className="message-field">
                  <strong>Body:</strong>
                  <div className="body-content">
                    {formatJsonBody(bodyStr)}
                  </div>
                </div>
              )}
              <div className="message-raw" style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #4d4d4d' }}>
                <details>
                  <summary style={{ cursor: 'pointer', color: '#858585' }}>View Raw Message</summary>
                  <pre style={{ marginTop: '8px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {message}
                  </pre>
                </details>
              </div>
            </div>
          )
        }
      } catch (e) {
        // If parsing fails, show as regular message
      }
    }

    // Check if it's a RESPONSE log
    if (message.includes('RESPONSE :::')) {
      try {
        const responseMatch = message.match(/RESPONSE ::: (?:status=\[([^\]]+)\])?(?: body=\[([^\]]+)\])?/)
        if (responseMatch) {
          const [, status, bodyStr] = responseMatch
          return (
            <div className="structured-message">
              {status && (
                <div className="message-field">
                  <strong>Status:</strong> {status}
                </div>
              )}
              {bodyStr && (
                <div className="message-field">
                  <strong>Body:</strong>
                  <div className="body-content">
                    {formatJsonBody(bodyStr)}
                  </div>
                </div>
              )}
            </div>
          )
        }
      } catch (e) {
        // If parsing fails, show as regular message
      }
    }

    // Default: show as regular message with copy button
    return (
      <div className="message-text">
        {message}
        <CopyButton value={message} label="Log Message" />
      </div>
    )
  }

  const parseHeaders = (headersStr) => {
    try {
      // Remove outer braces if present: {key=value, ...} -> key=value, ...
      let cleanStr = headersStr.trim()
      if (cleanStr.startsWith('{') && cleanStr.endsWith('}')) {
        cleanStr = cleanStr.slice(1, -1)
      }
      
      // Parse headers as key-value pairs separated by commas
      const headers = {}
      // Split by comma, but be careful with nested structures
      const pairs = cleanStr.split(/(?<!\\), /)
      
      pairs.forEach(pair => {
        const trimmedPair = pair.trim()
        if (trimmedPair) {
          // Find first = that's not escaped
          const equalIndex = trimmedPair.indexOf('=')
          if (equalIndex > 0) {
            const key = trimmedPair.substring(0, equalIndex).trim()
            const value = trimmedPair.substring(equalIndex + 1).trim()
            if (key && value) {
              headers[key] = value
            }
          }
        }
      })
      
      if (Object.keys(headers).length > 0) {
        return (
          <div className="headers-list">
            {Object.entries(headers).map(([key, value]) => (
              <div key={key} className="header-item">
                <span className="header-key">{key}:</span>
                <span className="header-value">{value}</span>
              </div>
            ))}
          </div>
        )
      }
    } catch (e) {
      console.error('Error parsing headers:', e)
      // Fallback to raw display
    }
    
    return <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{headersStr}</pre>
  }

  const formatJsonBody = (bodyStr) => {
    try {
      // Try to parse and pretty-print JSON
      const parsed = JSON.parse(bodyStr.replace(/\\\"/g, '"').replace(/\\n/g, '\n'))
      return (
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {JSON.stringify(parsed, null, 2)}
        </pre>
      )
    } catch (e) {
      // If not valid JSON, show as-is
      return <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{bodyStr}</pre>
    }
  }

  return (
    <div className="error-visualization">
      {/* Stats Bar */}
      <div className="stats-bar">
        <div className="stat-item">
          <div className="stat-label">Level</div>
          <div className="stat-value" style={{ color: getLevelColor(formattedData?.stats?.level) }}>
            {formattedData?.stats?.level || 'N/A'}
            <CopyButton value={formattedData?.stats?.level || ''} label="Level" />
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-label">Service</div>
          <div className="stat-value">
            {formattedData?.stats?.service || 'N/A'}
            <CopyButton value={formattedData?.stats?.service || ''} label="Service" />
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-label">Timestamp</div>
          <div className="stat-value">
            {formattedData?.stats?.timestamp || 'N/A'}
            {formattedData?.stats?.timestampIST && formattedData?.stats?.timestampIST !== 'N/A' && (
              <div className="timestamp-ist">
                ({formattedData.stats.timestampIST})
              </div>
            )}
            <CopyButton value={formattedData?.stats?.timestamp || ''} label="Timestamp" />
          </div>
        </div>
      </div>

      {/* Metadata Section */}
      {formattedData?.metadata && Object.keys(formattedData.metadata).length > 0 && (
        <div className="metadata-section">
          <div className="metadata-title">🏷️ Container & Infrastructure</div>
          <div className="metadata-grid">
            {Object.entries(formattedData.metadata).map(([key, value]) => (
              <div key={key} className="metadata-item">
                <div className="metadata-label">
                  {formatLabel(key)}
                  <CopyButton value={String(value)} label={formatLabel(key)} />
                </div>
                <div className="metadata-value">{String(value)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plain Text Log Section */}
      {formattedData?.isPlainText && formattedData?.plainTextLog && (
        <div className="plain-text-section">
          <div className="plain-text-title">📄 Log Content (Plain Text)</div>
          <div className="plain-text-content">
            {formattedData.plainTextLog.split('\n').map((line, index) => {
              // Try to detect if line contains error patterns
              const isErrorLine = 
                line.toLowerCase().includes('error') ||
                line.toLowerCase().includes('exception') ||
                line.toLowerCase().includes('failed') ||
                line.toLowerCase().includes('fatal')
              
              const isWarningLine = 
                line.toLowerCase().includes('warn') ||
                line.toLowerCase().includes('warning')
              
              return (
                <div 
                  key={index} 
                  className={`plain-text-line ${isErrorLine ? 'error-line' : ''} ${isWarningLine ? 'warning-line' : ''}`}
                >
                  {line || '\u00A0'}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Log Details Section */}
      {formattedData?.logDetails && Object.keys(formattedData.logDetails).length > 0 && (
        <div className="log-section">
          <div className="log-title">📝 Log Details</div>
          <div className="metadata-grid">
            {Object.entries(formattedData.logDetails).map(([key, value]) => (
              <div key={key} className="metadata-item">
                <div className="metadata-label">
                  {formatLabel(key)}
                  <CopyButton value={String(value)} label={formatLabel(key)} />
                </div>
                <div className="metadata-value">{String(value)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log Message Section (for INFO/DEBUG/WARN logs, not errors) */}
      {formattedData?.logMessage && !formattedData?.errorInfo && (
        <div className="log-message-section">
          <div className="log-message-title">💬 Log Message</div>
          <div className="log-message-content">
            {parseStructuredMessage(formattedData.logMessage)}
          </div>
        </div>
      )}

      {/* Error Information Section */}
      {formattedData?.errorInfo && (
        <div className="error-section">
          <div className="error-title">❌ Error Information</div>
          {formattedData.errorInfo.message && (
            <div className="error-message-text">
              <strong>Message:</strong> {formattedData.errorInfo.message}
              <CopyButton value={formattedData.errorInfo.message} label="Error Message" />
            </div>
          )}
          {formattedData.errorInfo.stack && (
            <div className="stack-trace">
              <div className="stack-trace-header">
                <strong>Stack Trace</strong>
                <CopyButton value={formattedData.errorInfo.stack} label="Stack Trace" />
              </div>
              {formatStack(formattedData.errorInfo.stack)}
            </div>
          )}
        </div>
      )}

      {/* Additional Fields from Root */}
      {formattedData?.additionalFields && Object.keys(formattedData.additionalFields).length > 0 && (
        <div className="additional-section">
          <div className="additional-title">🔍 Additional Fields</div>
          <div className="metadata-grid">
            {Object.entries(formattedData.additionalFields).map(([key, value]) => (
              <div key={key} className="metadata-item">
                <div className="metadata-label">
                  {formatLabel(key)}
                  <CopyButton value={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)} label={formatLabel(key)} />
                </div>
                <div className="metadata-value">
                  {typeof value === 'object' ? (
                    <pre>{JSON.stringify(value, null, 2)}</pre>
                  ) : (
                    String(value)
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additional Fields from Parsed Log */}
      {formattedData?.parsedLogAdditionalFields && Object.keys(formattedData.parsedLogAdditionalFields).length > 0 && (
        <div className="additional-section">
          <div className="additional-title">🔍 Additional Log Fields</div>
          <div className="metadata-grid">
            {Object.entries(formattedData.parsedLogAdditionalFields).map(([key, value]) => (
              <div key={key} className="metadata-item">
                <div className="metadata-label">
                  {formatLabel(key)}
                  <CopyButton value={typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : String(value)} label={formatLabel(key)} />
                </div>
                <div className="metadata-value">
                  {typeof value === 'object' && value !== null ? (
                    <pre>{JSON.stringify(value, null, 2)}</pre>
                  ) : (
                    String(value)
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ErrorVisualization
