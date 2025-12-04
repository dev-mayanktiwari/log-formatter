import { useEffect } from 'react'
import ErrorVisualization from './ErrorVisualization'
import JsonViewer from './JsonViewer'
import ErrorBoundary from './ErrorBoundary'
import './MaximizeModal.css'

function MaximizeModal({ isOpen, onClose, viewMode, data, error }) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{viewMode === 'error' ? '🔍 Error View' : '📄 JSON View'}</h2>
          <button className="modal-close-btn" onClick={onClose} title="Close (ESC)">
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div className="output">
            {error ? (
              <div className="error-message">
                <strong>Error:</strong> {error}
              </div>
            ) : data && viewMode === 'error' ? (
              <ErrorBoundary>
                <ErrorVisualization data={data} />
              </ErrorBoundary>
            ) : data && viewMode === 'json' ? (
              <ErrorBoundary>
                <JsonViewer data={data} isMaximized={true} />
              </ErrorBoundary>
            ) : (
              <div className="placeholder">No data to display</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MaximizeModal

