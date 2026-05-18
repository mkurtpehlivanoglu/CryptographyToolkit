import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { Hash, Copy, Check } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { HashOutputNodeData } from '../../types/nodes';
import { useState } from 'react';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      title="Kopyala"
      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, color: copied ? '#22c55e' : '#6b9a8a', display: 'flex' }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

function OutputField({ label, value, color }: { label: string; value?: string; color: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color }}>{label}</span>
        {value && <CopyButton text={value} />}
      </div>
      <div
        style={{
          fontSize: 11,
          fontFamily: 'monospace',
          padding: '6px 8px',
          borderRadius: 5,
          background: '#1a1a1a',
          color: value ? color : '#4a5a4a',
          border: `1px solid ${value ? color + '55' : '#2a3a2a'}`,
          minHeight: 38,
          maxHeight: 120,
          overflowY: 'auto',
          wordBreak: 'break-all',
          lineHeight: 1.5,
        }}
      >
        {value ?? <span style={{ opacity: 0.35 }}>—</span>}
      </div>
    </div>
  );
}

export function HashOutputNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as HashOutputNodeData;
  const { updateNodeData } = useReactFlow();

  const toggleFormat = (fmt: 'hex' | 'base64') => {
    if (fmt === nodeData.format) return;
    updateNodeData(id, { ...nodeData, format: fmt });
  };

  const hashDisplay =
    nodeData.format === 'base64'
      ? nodeData.hashBase64 ?? nodeData.hashInput
      : nodeData.hashInput;

  return (
    <BaseNode
      id={id}
      title="Hash Output"
      icon={<Hash size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor="#0ea5e9"
      helpText="Hash sonucunu gösterir. HEX veya Base64 formatında görüntülenebilir."
    >
      {/* Format toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        {(['hex', 'base64'] as const).map((fmt) => (
          <button
            key={fmt}
            onClick={() => toggleFormat(fmt)}
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 10px',
              borderRadius: 5,
              border: '1px solid',
              cursor: 'pointer',
              background: nodeData.format === fmt ? '#0c4a6e' : '#1a1a1a',
              color: nodeData.format === fmt ? '#7dd3fc' : '#4a5a6a',
              borderColor: nodeData.format === fmt ? '#0ea5e9' : '#1e293b',
              transition: 'all 0.15s',
            }}
          >
            {fmt.toUpperCase()}
          </button>
        ))}
      </div>

      <OutputField label="Hash Result" value={hashDisplay} color="#7dd3fc" />

      {/* Input handles */}
      <Handle type="target" position={Position.Left} id="hash"
        style={{ left: -8, top: '50%', width: 14, height: 14, background: '#bae6fd', borderColor: '#38bdf8', borderWidth: 2 }} />
    </BaseNode>
  );
}
