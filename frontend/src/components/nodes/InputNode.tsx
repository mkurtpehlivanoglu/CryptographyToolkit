import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { FileText } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { InputNodeData } from '../../types/nodes';
import { textToBytes, bytesToHex } from '../../crypto/utils';

const HANDLE_STYLE = {
  width: 14,
  height: 14,
  background: '#d1fae5',
  borderColor: '#6ee7b7',
  borderWidth: 2,
  right: -8,
};

function getByteCount(nodeData: InputNodeData): number {
  if (!nodeData.value) return 0;
  if (nodeData.format === 'hex') {
    const clean = nodeData.value.replace(/\s/g, '');
    return Math.floor(clean.length / 2);
  }
  return textToBytes(nodeData.value).length;
}

export function InputNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as InputNodeData;
  const { updateNodeData } = useReactFlow();

  const handleValueChange = (val: string) => {
    updateNodeData(id, { ...nodeData, value: val, processed: false, progress: 0 });
  };

  const toggleFormat = (fmt: 'text' | 'hex') => {
    if (fmt === nodeData.format) return;
    updateNodeData(id, { ...nodeData, format: fmt, processed: false, progress: 0 });
  };

  const togglePadding = () => {
    updateNodeData(id, { ...nodeData, padding: !nodeData.padding, processed: false, progress: 0 });
  };

  const byteCount = getByteCount(nodeData);
  const needsPadding = byteCount > 0 && byteCount < 16;

  // Hex preview of current value
  const hexPreview = nodeData.format === 'text' && nodeData.value
    ? bytesToHex(textToBytes(nodeData.value))
    : null;

  return (
    <BaseNode
      id={id}
      title="Text Input"
      icon={<FileText size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor="#2d6a52"
      helpText="Plaintext veya hex formatında veri girişi. Text modunda girilen değer otomatik hex'e çevrilir. Çıkış 'plaintext' handle'ından akar."
    >
      {/* Format toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        {(['text', 'hex'] as const).map((fmt) => (
          <button
            key={fmt}
            onClick={() => toggleFormat(fmt)}
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '2px 10px',
              borderRadius: 5,
              border: '1px solid',
              cursor: 'pointer',
              background: nodeData.format === fmt ? '#2d6a52' : '#1a2a1a',
              color: nodeData.format === fmt ? '#d1fae5' : '#6b9a8a',
              borderColor: nodeData.format === fmt ? '#4ade80' : '#2a4a3a',
              transition: 'all 0.15s',
            }}
          >
            {fmt.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Input area */}
      <textarea
        style={{
          width: '100%',
          fontSize: 11,
          fontFamily: 'monospace',
          padding: '6px 8px',
          borderRadius: 6,
          border: '1px solid #3a5a3a',
          background: '#1a2a1a',
          color: '#86efac',
          resize: 'vertical',
          outline: 'none',
          minHeight: 64,
          boxSizing: 'border-box',
          lineHeight: 1.5,
        }}
        placeholder={nodeData.format === 'text' ? 'Enter plaintext…' : 'Enter hex bytes (e.g. deadbeef)'}
        value={nodeData.value}
        onChange={(e) => handleValueChange(e.target.value)}
        spellCheck={false}
      />

      {/* Byte counter */}
      {nodeData.value && (
        <div style={{
          fontSize: 10,
          fontFamily: 'monospace',
          color: needsPadding ? '#fbbf24' : '#6b9a8a',
          marginTop: 3,
          marginBottom: 2,
        }}>
          {byteCount} byte ({byteCount * 8} bit){needsPadding ? ' — 128 bitten az' : ''}
        </div>
      )}

      {/* Hex preview for text mode */}
      {hexPreview && (
        <div style={{
          fontSize: 10,
          fontFamily: 'monospace',
          color: '#4a8a6a',
          marginBottom: 4,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          hex: {hexPreview.slice(0, 32)}{hexPreview.length > 32 ? '…' : ''}
        </div>
      )}

      {/* Padding checkbox */}
      <label style={{
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        cursor: 'pointer',
        marginTop: 4,
        marginBottom: 2,
        userSelect: 'none',
      }}>
        <div
          onClick={togglePadding}
          style={{
            width: 16,
            height: 16,
            borderRadius: 4,
            border: `2px solid ${nodeData.padding ? '#4ade80' : '#3a5a3a'}`,
            background: nodeData.padding ? '#2d6a52' : '#1a2a1a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            transition: 'all 0.15s',
            cursor: 'pointer',
          }}
        >
          {nodeData.padding && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 5l2.5 2.5L8 3" stroke="#86efac" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          color: nodeData.padding ? '#86efac' : '#6b9a8a',
          fontFamily: 'monospace',
        }}>
          Padding (sıfır-pad → 128 bit)
        </span>
      </label>

      {/* Padding info hint */}
      {nodeData.padding && needsPadding && (
        <div style={{ fontSize: 10, color: '#4ade80', fontFamily: 'monospace', marginBottom: 2 }}>
          {16 - byteCount} byte sıfır eklenecek → 16 byte
        </div>
      )}

      {/* Output handle + label */}
      <div style={{ position: 'relative', marginTop: 6, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', paddingRight: 18 }}>
        <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace', fontWeight: 600 }}>plaintext</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="plaintext"
        style={HANDLE_STYLE}
      />
    </BaseNode>
  );
}
