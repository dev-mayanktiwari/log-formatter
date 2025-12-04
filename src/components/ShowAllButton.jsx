import { useState } from 'react'
import './ShowAllButton.css'

function ShowAllButton({ fullText, truncatedText, maxLength = 500 }) {
  const [showAll, setShowAll] = useState(false)

  if (!fullText || fullText.length <= maxLength) {
    return <span>{fullText}</span>
  }

  return (
    <span className="truncated-text-wrapper">
      <span className="truncated-text">
        {showAll ? fullText : truncatedText}
      </span>
      <button
        className="show-all-btn"
        onClick={() => setShowAll(!showAll)}
        title={showAll ? 'Show Less' : 'Show All'}
      >
        {showAll ? '▲ Show Less' : '▼ Show All'}
      </button>
    </span>
  )
}

export default ShowAllButton

