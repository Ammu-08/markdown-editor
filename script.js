// DOM Elements
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const wordCount = document.getElementById('wordCount');
const charCount = document.getElementById('charCount');
const viewToggle = document.getElementById('viewToggle');
const themeToggle = document.getElementById('themeToggle');
const clearBtn = document.getElementById('clearBtn');
const downloadBtn = document.getElementById('downloadBtn');
const mainContainer = document.getElementById('mainContainer');
const saveIndicator = document.getElementById('saveIndicator');
const toolButtons = document.querySelectorAll('.tool-btn');

// State
let viewMode = 'split'; // split, editor, preview
let autoSaveTimeout;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadContent();
    loadTheme();
    updatePreview();
    updateStats();
});

// Event Listeners
editor.addEventListener('input', () => {
    updatePreview();
    updateStats();
    autoSave();
});

viewToggle.addEventListener('click', toggleView);
themeToggle.addEventListener('click', toggleTheme);
clearBtn.addEventListener('click', clearEditor);
downloadBtn.addEventListener('click', downloadHTML);

toolButtons.forEach(btn => {
    btn.addEventListener('click', () => handleToolbarAction(btn.dataset.action));
});

// Keyboard Shortcuts
editor.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch(e.key.toLowerCase()) {
            case 'b':
                e.preventDefault();
                handleToolbarAction('bold');
                break;
            case 'i':
                e.preventDefault();
                handleToolbarAction('italic');
                break;
            case 's':
                e.preventDefault();
                saveContent();
                showSaveIndicator();
                break;
        }
    }
});

// Simple Markdown Parser
function parseMarkdown(text) {
    // Escape HTML
    text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    // Headers
    text = text.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    text = text.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    text = text.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    
    // Bold
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.*?)__/g, '<strong>$1</strong>');
    
    // Italic
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    text = text.replace(/_(.*?)_/g, '<em>$1</em>');
    
    // Strikethrough
    text = text.replace(/~~(.*?)~~/g, '<del>$1</del>');
    
    // Code blocks
    text = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    
    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    
    // Images
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
    
    // Blockquotes
    text = text.replace(/^&gt; (.*$)/gim, '<blockquote>$1</blockquote>');
    
    // Horizontal rule
    text = text.replace(/^---$/gim, '<hr>');
    text = text.replace(/^\*\*\*$/gim, '<hr>');
    
    // Unordered lists
    text = text.replace(/^\* (.*$)/gim, '<li>$1</li>');
    text = text.replace(/^- (.*$)/gim, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    // Ordered lists
    text = text.replace(/^\d+\. (.*$)/gim, '<li>$1</li>');
    
    // Task lists
    text = text.replace(/- \[ \] (.*$)/gim, '<li><input type="checkbox" disabled> $1</li>');
    text = text.replace(/- \[x\] (.*$)/gim, '<li><input type="checkbox" checked disabled> $1</li>');
    
    // Line breaks
    text = text.replace(/\n\n/g, '</p><p>');
    text = text.replace(/\n/g, '<br>');
    
    // Wrap in paragraphs
    text = '<p>' + text + '</p>';
    
    // Clean up
    text = text.replace(/<p><\/p>/g, '');
    text = text.replace(/<p>(<h[1-6]>)/g, '$1');
    text = text.replace(/(<\/h[1-6]>)<\/p>/g, '$1');
    text = text.replace(/<p>(<ul>)/g, '$1');
    text = text.replace(/(<\/ul>)<\/p>/g, '$1');
    text = text.replace(/<p>(<blockquote>)/g, '$1');
    text = text.replace(/(<\/blockquote>)<\/p>/g, '$1');
    text = text.replace(/<p>(<pre>)/g, '$1');
    text = text.replace(/(<\/pre>)<\/p>/g, '$1');
    text = text.replace(/<p><hr><\/p>/g, '<hr>');
    
    return text;
}

// Update Preview
function updatePreview() {
    const markdown = editor.value;
    const html = parseMarkdown(markdown);
    preview.innerHTML = html;
}

// Update Stats
function updateStats() {
    const text = editor.value;
    const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;
    const chars = text.length;
    
    wordCount.textContent = `${words} word${words !== 1 ? 's' : ''}`;
    charCount.textContent = `${chars} character${chars !== 1 ? 's' : ''}`;
}

// Toolbar Actions
function handleToolbarAction(action) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selectedText = editor.value.substring(start, end);
    let replacement = '';
    
    switch(action) {
        case 'bold':
            replacement = `**${selectedText || 'bold text'}**`;
            break;
        case 'italic':
            replacement = `*${selectedText || 'italic text'}*`;
            break;
        case 'heading':
            replacement = `# ${selectedText || 'Heading'}`;
            break;
        case 'code':
            replacement = `\`${selectedText || 'code'}\``;
            break;
        case 'link':
            replacement = `[${selectedText || 'link text'}](url)`;
            break;
        case 'image':
            replacement = `![${selectedText || 'alt text'}](image-url)`;
            break;
        case 'list':
            replacement = `- ${selectedText || 'list item'}`;
            break;
        case 'quote':
            replacement = `> ${selectedText || 'quote'}`;
            break;
        case 'table':
            replacement = `| Header 1 | Header 2 |\n| -------- | -------- |\n| Cell 1   | Cell 2   |`;
            break;
    }
    
    editor.value = editor.value.substring(0, start) + replacement + editor.value.substring(end);
    editor.focus();
    editor.setSelectionRange(start, start + replacement.length);
    
    updatePreview();
    updateStats();
    autoSave();
}

// Toggle View
function toggleView() {
    const modes = ['split', 'editor', 'preview'];
    const currentIndex = modes.indexOf(viewMode);
    viewMode = modes[(currentIndex + 1) % modes.length];
    
    mainContainer.className = 'container';
    if (viewMode === 'editor') {
        mainContainer.classList.add('editor-only');
        viewToggle.textContent = '📝';
    } else if (viewMode === 'preview') {
        mainContainer.classList.add('preview-only');
        viewToggle.textContent = '👁️';
    } else {
        viewToggle.textContent = '⚡';
    }
}

// Toggle Theme
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

function loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
}

// Clear Editor
function clearEditor() {
    if (confirm('Clear all content?')) {
        editor.value = '';
        updatePreview();
        updateStats();
        saveContent();
    }
}

// Download HTML
function downloadHTML() {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Markdown Export</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; line-height: 1.6; }
        code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; }
        pre { background: #f4f4f4; padding: 15px; border-radius: 5px; overflow-x: auto; }
        blockquote { border-left: 4px solid #ddd; padding-left: 20px; color: #666; }
        img { max-width: 100%; }
    </style>
</head>
<body>
${preview.innerHTML}
</body>
</html>`;
    
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'markdown-export.html';
    a.click();
}

// Auto Save
function autoSave() {
    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(() => {
        saveContent();
        showSaveIndicator();
    }, 2000);
}

function saveContent() {
    localStorage.setItem('markdownContent', editor.value);
}

function loadContent() {
    const saved = localStorage.getItem('markdownContent');
    if (saved) {
        editor.value = saved;
    }
}

function showSaveIndicator() {
    saveIndicator.classList.add('show');
    setTimeout(() => {
        saveIndicator.classList.remove('show');
    }, 2000);
}
