import { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathTex({ tex, displayMode = false, className = '' }: MathTexProps) {
  const html = useMemo(() => {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  }, [tex, displayMode]);

  return (
    <span
      className={`katex-wrapper ${displayMode ? 'block overflow-x-auto py-1' : 'inline-block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
