import { useState } from 'react'
import './CopyButton.css'

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      const textToCopy = typeof value === 'object' 
        ? JSON.stringify(value, null, 2)
        : String(value)
      
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  return (
    <button
      className={`copy-field-btn ${copied ? 'copied' : ''}`}
      onClick={handleCopy}
      title={copied ? 'Copied!' : `Copy ${label || 'value'}`}
    >
      {copied ? '✓' : '📋'}
    </button>
  )
}

export default CopyButton

