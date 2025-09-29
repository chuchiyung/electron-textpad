// DOM Elements
const textEditor = document.getElementById('text-editor');
const fileInfo = document.getElementById('file-info');
const cursorPosition = document.getElementById('cursor-position');
const charCount = document.getElementById('char-count');
const findDialog = document.getElementById('find-dialog');
const dialogTitle = document.getElementById('dialog-title');
const findInput = document.getElementById('find-input');
const replaceInput = document.getElementById('replace-input');

// Buttons
const newBtn = document.getElementById('new-btn');
const openBtn = document.getElementById('open-btn');
const saveBtn = document.getElementById('save-btn');
const saveAsBtn = document.getElementById('save-as-btn');
const findBtn = document.getElementById('find-btn');
const replaceBtn = document.getElementById('replace-btn');
const closeDialogBtn = document.getElementById('close-dialog');
const findNextBtn = document.getElementById('find-next-btn');
const findPrevBtn = document.getElementById('find-prev-btn');
const replaceBtnDialog = document.getElementById('replace-btn-dialog');
const replaceAllBtn = document.getElementById('replace-all-btn');

// Checkboxes
const caseSensitive = document.getElementById('case-sensitive');
const wholeWord = document.getElementById('whole-word');

// Application State
let currentFile = null;
let isModified = false;
let findMatches = [];
let currentMatchIndex = -1;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEditor();
    setupEventListeners();
    updateStatus();
});

function initializeEditor() {
    textEditor.focus();
    textEditor.addEventListener('input', handleTextChange);
    textEditor.addEventListener('keyup', updateCursorPosition);
    textEditor.addEventListener('click', updateCursorPosition);
    textEditor.addEventListener('scroll', updateCursorPosition);
}

function setupEventListeners() {
    // File operations
    newBtn.addEventListener('click', newFile);
    openBtn.addEventListener('click', openFile);
    saveBtn.addEventListener('click', saveFile);
    saveAsBtn.addEventListener('click', saveAsFile);

    // Find/Replace
    findBtn.addEventListener('click', openFindDialog);
    replaceBtn.addEventListener('click', openReplaceDialog);
    closeDialogBtn.addEventListener('click', closeFindDialog);
    findNextBtn.addEventListener('click', findNext);
    findPrevBtn.addEventListener('click', findPrevious);
    replaceBtnDialog.addEventListener('click', replaceSelected);
    replaceAllBtn.addEventListener('click', replaceAll);

    // Dialog inputs
    findInput.addEventListener('input', performSearch);
    caseSensitive.addEventListener('change', performSearch);
    wholeWord.addEventListener('change', performSearch);

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Dialog keyboard events
    findDialog.addEventListener('keydown', handleDialogKeydown);

    // Close dialog when clicking outside
    findDialog.addEventListener('click', (e) => {
        if (e.target === findDialog) {
            closeFindDialog();
        }
    });
}

function handleTextChange() {
    isModified = true;
    updateStatus();
    updateCharacterCount();
}

function updateCursorPosition() {
    const textarea = textEditor;
    const text = textarea.value;
    const cursorPos = textarea.selectionStart;

    const textBeforeCursor = text.substring(0, cursorPos);
    const lines = textBeforeCursor.split('\n');
    const currentLine = lines.length;
    const currentCol = lines[lines.length - 1].length + 1;

    cursorPosition.textContent = `Line ${currentLine}, Col ${currentCol}`;
}

function updateCharacterCount() {
    const text = textEditor.value;
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    charCount.textContent = `${chars} chars, ${words} words`;
}

function updateStatus() {
    const fileName = currentFile ? currentFile.split('/').pop() : 'Untitled';
    const modified = isModified ? ' *' : '';
    fileInfo.textContent = fileName + modified;
}

// File Operations
function newFile() {
    if (isModified && !confirm('You have unsaved changes. Continue?')) {
        return;
    }
    textEditor.value = '';
    currentFile = null;
    isModified = false;
    updateStatus();
    updateCharacterCount();
    updateCursorPosition();
    textEditor.focus();
}

async function openFile() {
    if (isModified && !confirm('You have unsaved changes. Continue?')) {
        return;
    }

    try {
        const result = await window.electronAPI.openFile();
        if (result.canceled) {
            return;
        }
        if (result.error) {
            alert(`Error opening file: ${result.error}`);
            return;
        }

        textEditor.value = result.content;
        currentFile = result.filePath;
        isModified = false;
        updateStatus();
        updateCharacterCount();
        updateCursorPosition();
        textEditor.focus();
    } catch (error) {
        alert(`Error opening file: ${error.message}`);
    }
}

async function saveFile() {
    if (currentFile) {
        try {
            const result = await window.electronAPI.saveFile(currentFile, textEditor.value);
            if (result.error) {
                alert(`Error saving file: ${result.error}`);
                return;
            }
            isModified = false;
            updateStatus();
        } catch (error) {
            alert(`Error saving file: ${error.message}`);
        }
    } else {
        saveAsFile();
    }
}

async function saveAsFile() {
    try {
        const result = await window.electronAPI.saveAsFile(textEditor.value);
        if (result.canceled) {
            return;
        }
        if (result.error) {
            alert(`Error saving file: ${result.error}`);
            return;
        }

        currentFile = result.filePath;
        isModified = false;
        updateStatus();
    } catch (error) {
        alert(`Error saving file: ${error.message}`);
    }
}

// Find/Replace Functions
function openFindDialog() {
    dialogTitle.textContent = 'Find';
    replaceInput.classList.add('hidden');
    replaceBtnDialog.classList.add('hidden');
    replaceAllBtn.classList.add('hidden');
    showFindDialog();
}

function openReplaceDialog() {
    dialogTitle.textContent = 'Find and Replace';
    replaceInput.classList.remove('hidden');
    replaceBtnDialog.classList.remove('hidden');
    replaceAllBtn.classList.remove('hidden');
    showFindDialog();
}

function showFindDialog() {
    findDialog.classList.remove('hidden');
    findInput.value = '';
    replaceInput.value = '';
    findInput.focus();
    findMatches = [];
    currentMatchIndex = -1;
}

function closeFindDialog() {
    findDialog.classList.add('hidden');
    clearHighlights();
    textEditor.focus();
}

function performSearch() {
    const searchTerm = findInput.value;
    clearHighlights();

    if (!searchTerm) {
        findMatches = [];
        currentMatchIndex = -1;
        return;
    }

    findMatches = findInText(searchTerm);
    if (findMatches.length > 0) {
        currentMatchIndex = 0;
        highlightMatch(currentMatchIndex);
    }
}

function findInText(searchTerm) {
    const text = textEditor.value;
    const matches = [];
    let flags = 'g';

    if (!caseSensitive.checked) {
        flags += 'i';
    }

    let pattern = searchTerm;
    if (wholeWord.checked) {
        pattern = `\\b${pattern}\\b`;
    }

    const regex = new RegExp(pattern, flags);
    let match;

    while ((match = regex.exec(text)) !== null) {
        matches.push({
            start: match.index,
            end: match.index + match[0].length,
            text: match[0]
        });
    }

    return matches;
}

function findNext() {
    if (findMatches.length === 0) return;

    currentMatchIndex = (currentMatchIndex + 1) % findMatches.length;
    highlightMatch(currentMatchIndex);
}

function findPrevious() {
    if (findMatches.length === 0) return;

    currentMatchIndex = currentMatchIndex <= 0 ? findMatches.length - 1 : currentMatchIndex - 1;
    highlightMatch(currentMatchIndex);
}

function highlightMatch(index) {
    if (index < 0 || index >= findMatches.length) return;

    const match = findMatches[index];
    textEditor.focus();
    textEditor.setSelectionRange(match.start, match.end);
    textEditor.scrollIntoView();
}

function replaceSelected() {
    if (currentMatchIndex === -1 || currentMatchIndex >= findMatches.length) return;

    const match = findMatches[currentMatchIndex];
    const beforeText = textEditor.value.substring(0, match.start);
    const afterText = textEditor.value.substring(match.end);
    const newText = beforeText + replaceInput.value + afterText;

    textEditor.value = newText;
    isModified = true;
    updateStatus();
    updateCharacterCount();

    // Update cursor position after replacement
    const newCursorPos = match.start + replaceInput.value.length;
    textEditor.setSelectionRange(newCursorPos, newCursorPos);

    // Refresh search results
    performSearch();
}

function replaceAll() {
    if (findMatches.length === 0) return;

    let text = textEditor.value;
    const searchTerm = findInput.value;
    const replacement = replaceInput.value;

    let flags = 'g';
    if (!caseSensitive.checked) {
        flags += 'i';
    }

    let pattern = searchTerm;
    if (wholeWord.checked) {
        pattern = `\\b${pattern}\\b`;
    }

    const regex = new RegExp(pattern, flags);
    text = text.replace(regex, replacement);

    textEditor.value = text;
    isModified = true;
    updateStatus();
    updateCharacterCount();

    // Clear search results
    findMatches = [];
    currentMatchIndex = -1;
    clearHighlights();
}

function clearHighlights() {
    // For textarea, we can't directly highlight text, so we just clear selection
    if (document.activeElement !== textEditor) {
        textEditor.setSelectionRange(textEditor.selectionStart, textEditor.selectionStart);
    }
}

// Keyboard Shortcuts
function handleKeyboardShortcuts(e) {
    if (findDialog.classList.contains('hidden')) {
        // Global shortcuts (when dialog is closed)
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'n':
                    e.preventDefault();
                    newFile();
                    break;
                case 'o':
                    e.preventDefault();
                    openFile();
                    break;
                case 's':
                    e.preventDefault();
                    if (e.shiftKey) {
                        saveAsFile();
                    } else {
                        saveFile();
                    }
                    break;
                case 'f':
                    e.preventDefault();
                    openFindDialog();
                    break;
                case 'h':
                    e.preventDefault();
                    openReplaceDialog();
                    break;
            }
        }
    }
}

function handleDialogKeydown(e) {
    switch (e.key) {
        case 'Escape':
            e.preventDefault();
            closeFindDialog();
            break;
        case 'Enter':
            e.preventDefault();
            if (e.shiftKey) {
                findPrevious();
            } else {
                findNext();
            }
            break;
    }
}

// Initialize status on load
updateCursorPosition();
updateCharacterCount();