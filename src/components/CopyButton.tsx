'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export const CopyButton: React.FC<{
  text: string;
  label: string;
  copiedLabel: string;
  className: string;
  icon?: React.ReactNode;
  iconOnly?: boolean;
}> = ({ text, label, copiedLabel, className, icon, iconOnly = false }) => {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setCopied(false), 2000);
  };

  const current = copied ? copiedLabel : label;
  return (
    <button
      type="button"
      onClick={copy}
      className={className}
      {...(iconOnly ? { 'aria-label': current, title: current } : {})}
    >
      {copied ? <Check size={16} strokeWidth={1.5} /> : (icon ?? <Copy size={16} strokeWidth={1.5} />)}
      {!iconOnly && <span aria-live="polite">{current}</span>}
    </button>
  );
};
