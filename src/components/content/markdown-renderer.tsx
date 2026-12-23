'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  // Replace literal '\n' string sequences with actual newline characters
  const formattedContent = (content || '').replace(/\\n/g, '\n');

  return (
    <div className={`prose prose-slate dark:prose-invert lg:prose-xl max-w-none text-foreground/90 leading-relaxed ${className}`.trim()}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
        {formattedContent}
      </ReactMarkdown>
    </div>
  );
}
