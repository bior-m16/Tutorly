import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';

/**
 * Shows an AI reply with light Markdown turned into real formatting: **bold**, # headings
 * (shown bold), "- " or "* " bullets (shown as •), and stray *italic* or `code` marks removed.
 * Anything else is shown as plain text, so a reply never shows raw symbols.
 */
export default function RichText({ text, style, selectable }: { text: string; style?: StyleProp<TextStyle>; selectable?: boolean }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return (
    <Text style={style} selectable={selectable}>
      {lines.map((raw, i) => {
        let line = raw;
        let heading = false;
        const h = line.match(/^\s{0,3}#{1,6}\s+(.*)$/);
        if (h) {
          line = h[1];
          heading = true;
        }
        line = line.replace(/^(\s*)[-*+]\s+/, '$1• ');
        return (
          <React.Fragment key={i}>
            {i > 0 ? '\n' : null}
            <Text style={heading ? { fontWeight: '700' } : undefined}>{inline(line)}</Text>
          </React.Fragment>
        );
      })}
    </Text>
  );
}

/** Splits a line on **bold** (or __bold__) runs and strips single * or ` marks. */
function inline(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|__[^_]+__)/g);
  return parts
    .filter((p) => p !== '')
    .map((p, i) => {
      const bold = /^(\*\*|__)[\s\S]+\1$/.test(p);
      const body = clean(bold ? p.slice(2, -2) : p);
      return bold ? (
        <Text key={i} style={{ fontWeight: '700' }}>
          {body}
        </Text>
      ) : (
        body
      );
    });
}

function clean(s: string): string {
  return s
    .replace(/\*\*/g, '')
    .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,!?:;]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1');
}
