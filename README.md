# Electron Textpad

A minimal, lightweight text editor built with Electron using only vanilla HTML, CSS, and JavaScript.

## Features

- 📝 **Clean Text Editing** - Native textarea with monospace font
- 💾 **File Operations** - New, Open, Save, Save As with native dialogs
- 🔍 **Find & Replace** - Search with case-sensitive and whole-word options
- ⌨️ **Keyboard Shortcuts** - Standard shortcuts (Ctrl+N, Ctrl+O, Ctrl+S, etc.)
- 📊 **Status Bar** - Shows cursor position, character count, and file info
- 🎨 **Modern UI** - Clean, responsive interface
- 🔒 **Secure** - Context isolation and disabled Node integration

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd electron-textpad

# Install dependencies
npm install

# Run the application
npm start
```

## Development

```bash
# Run in development mode
npm run dev
```

## Dependencies

This project uses minimal dependencies:
- **electron**: The only dependency required

## Project Structure

```
electron-textpad/
├── main.js          # Main Electron process
├── preload.js       # Preload script for secure IPC
├── index.html       # Application UI
├── style.css        # Styling
├── renderer.js      # Renderer process logic
└── package.json     # Project configuration
```

## Keyboard Shortcuts

- `Ctrl+N` - New file
- `Ctrl+O` - Open file
- `Ctrl+S` - Save file
- `Ctrl+Shift+S` - Save as
- `Ctrl+F` - Find
- `Ctrl+H` - Find and replace

## License

MIT