import './InputPanel.css'

function InputPanel({ input, onInputChange, onFormat, onClear }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2>📥 Raw Loki Log (Paste Here)</h2>
        <div className="controls">
          <button className="btn btn-primary" onClick={onFormat}>
            ✨ Format
          </button>
          <button className="btn btn-secondary" onClick={onClear}>
            🗑️ Clear
          </button>
        </div>
      </div>
      <div className="panel-body">
        <textarea
          id="input"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Paste your raw Loki log here, then click Format..."
          spellCheck={false}
        />
      </div>
    </div>
  )
}

export default InputPanel
