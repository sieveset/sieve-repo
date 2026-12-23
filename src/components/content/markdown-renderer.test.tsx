import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MarkdownRenderer } from './markdown-renderer';

describe('MarkdownRenderer', () => {
  it('renders markdown paragraphs, headings, and lists correctly', () => {
    const markdown = `# Title\n\nFirst paragraph with **bold** text.\n\n- Item 1\n- Item 2`;
    const html = renderToString(<MarkdownRenderer content={markdown} />);

    expect(html).toContain('prose');
    expect(html).toContain('<h1');
    expect(html).toContain('Title');
    expect(html).toContain('<p');
    expect(html).toContain('First paragraph with');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<ul');
    expect(html).toContain('<li');
  });

  it('handles escaped line breaks correctly', () => {
    const markdownWithEscapedNewlines = 'Line 1\\nLine 2\\n\\nLine 3';
    const html = renderToString(<MarkdownRenderer content={markdownWithEscapedNewlines} />);

    expect(html).toContain('Line 1');
    expect(html).toContain('Line 2');
    expect(html).toContain('Line 3');
    expect(html).toContain('<br');
  });
});
