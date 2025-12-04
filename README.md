# 🚀 Loki Log Formatter

A modern React-based tool to transform messy Loki logs into beautiful, readable formats with both error visualization and clean JSON viewing capabilities.

## Features

- ✨ **Dual View Modes**:
  - 🔍 **Error Visualization**: Beautifully formatted error view with color-coded sections
  - 📄 **JSON Viewer**: Interactive JSON viewer with syntax highlighting

- 🎨 **Rich Formatting**:
  - Color-coded log levels (ERROR, WARN, INFO, DEBUG, TRACE)
  - Highlighted stack traces with important lines emphasized
  - Organized metadata sections (Container, Infrastructure, Log Details)
  - Automatic handling of additional/unknown fields

- ⚡ **Powerful Features**:
  - Auto-format on paste
  - Copy to clipboard
  - Download formatted output
  - Keyboard shortcuts
  - Responsive design

- 🛡️ **Robust Error Handling**:
  - Handles missing fields gracefully
  - Parses nested JSON logs automatically
  - Shows clear error messages for invalid input
  - Handles edge cases and unexpected data structures

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:3000`

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Usage

1. Paste your Loki log JSON into the input area
2. The log will automatically format on paste, or click the "Format" button
3. Toggle between **Error View** and **JSON View** using the buttons or keyboard shortcuts
4. Copy or download the formatted output as needed

## Keyboard Shortcuts

- `Ctrl/Cmd + Enter`: Format the log
- `Ctrl/Cmd + K`: Clear input
- `Ctrl/Cmd + 1`: Switch to Error View
- `Ctrl/Cmd + 2`: Switch to JSON View
- `Ctrl/Cmd + C`: Copy output (when not in input field)

## Supported Log Format

The tool expects Loki logs in the following format:

```json
{
  "container_id": "...",
  "container_name": "...",
  "log": "{\"level\":\"ERROR\",\"msg\":\"...\",\"stack\":\"...\"}",
  "ecs_cluster": "...",
  "ecs_task_arn": "...",
  "ecs_task_definition": "..."
}
```

**Important**: The `log` field can be either:
- **JSON string**: Will be parsed and displayed with structured formatting
- **Plain text**: Will be displayed as-is with automatic formatting

The tool will automatically:
- Parse nested JSON in the `log` field (if it's valid JSON)
- Handle plain text logs in the `log` field gracefully with readable formatting
- Extract metadata from container and ECS fields
- Handle additional fields gracefully
- Display errors with highlighted stack traces
- Auto-detect log levels (ERROR, WARN, INFO, etc.) from plain text logs
- Auto-detect timestamps from common formats in plain text logs
- Highlight error and warning lines in plain text logs

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Custom JSON Viewer** - Built-in interactive JSON viewer with syntax highlighting
- **Modern CSS** - Beautiful gradients and styling

## Project Structure

```
error-formatter/
├── src/
│   ├── components/
│   │   ├── ErrorVisualization.jsx    # Error view component
│   │   ├── ErrorVisualization.css
│   │   ├── JsonViewer.jsx            # JSON viewer component
│   │   ├── JsonViewer.css
│   │   ├── InputPanel.jsx            # Input panel component
│   │   └── InputPanel.css
│   ├── App.jsx                       # Main app component
│   ├── App.css
│   ├── main.jsx                      # Entry point
│   └── index.css                     # Global styles
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## License

MIT
