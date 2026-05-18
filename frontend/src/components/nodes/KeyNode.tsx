import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { Key } from 'lucide-react';
import { BaseNode } from './BaseNode';
import { KeyNodeData } from '../../types/nodes';
import { randomHex } from '../../crypto/utils';

export function KeyNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as KeyNodeData;
  const { updateNodeData } = useReactFlow();

  const update = (patch: Partial<KeyNodeData>) => {
    updateNodeData(id, { ...nodeData, ...patch, processed: false, progress: 0 });
  };

  const keyValid = /^[0-9a-fA-F]{32}$/.test(nodeData.keyValue);
  const ivValid = /^[0-9a-fA-F]{24,32}$/.test(nodeData.ivValue);

  return (
    <BaseNode
      id={id}
      title="Key / IV"
      icon={<Key size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor="#4c3a7a"
      helpText="Anahtar (Key) ve Nonce (IV) kaynağı. Algoritmaya göre 96-bit veya 128-bit uzunluğunda IV/nonce girilebilir."
    >
      {/* Key field */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label style={{ fontSize: 11, color: '#c4b5fd', fontWeight: 700 }}>Key (128-bit)</label>
          <button
            onClick={() => update({ keyValue: randomHex(16) })}
            style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#3a2a6a', color: '#c4b5fd', border: '1px solid #6a5aaa', cursor: 'pointer' }}
          >
            Random
          </button>
        </div>
        <input
          style={{
            width: '100%',
            fontSize: 11,
            fontFamily: 'monospace',
            padding: '5px 8px',
            borderRadius: 5,
            border: `1px solid ${keyValid ? '#5a4a9a' : '#ef4444'}`,
            background: '#1a1a2a',
            color: keyValid ? '#c4b5fd' : '#f87171',
            outline: 'none',
            boxSizing: 'border-box',
            letterSpacing: '0.05em',
          }}
          placeholder="32 hex chars (128 bits)"
          value={nodeData.keyValue}
          onChange={(e) => update({ keyValue: e.target.value })}
          maxLength={32}
          spellCheck={false}
        />
        {!keyValid && nodeData.keyValue && (
          <p style={{ color: '#f87171', fontSize: 10, marginTop: 2 }}>32 hex karakter gerekli</p>
        )}
      </div>

      {/* IV field */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label style={{ fontSize: 11, color: '#93c5fd', fontWeight: 700 }}>IV / Nonce (96-128 bit)</label>
          <button
            onClick={() => update({ ivValue: randomHex(16) })}
            style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#1a3040', color: '#93c5fd', border: '1px solid #2a5a7a', cursor: 'pointer' }}
          >
            Random
          </button>
        </div>
        <input
          style={{
            width: '100%',
            fontSize: 11,
            fontFamily: 'monospace',
            padding: '5px 8px',
            borderRadius: 5,
            border: `1px solid ${ivValid ? '#2a5a8a' : '#ef4444'}`,
            background: '#1a2030',
            color: ivValid ? '#93c5fd' : '#f87171',
            outline: 'none',
            boxSizing: 'border-box',
            letterSpacing: '0.05em',
          }}
          placeholder="24 or 32 hex chars"
          value={nodeData.ivValue}
          onChange={(e) => update({ ivValue: e.target.value })}
          maxLength={32}
          spellCheck={false}
        />
        {!ivValid && nodeData.ivValue && (
          <p style={{ color: '#f87171', fontSize: 10, marginTop: 2 }}>24 veya 32 hex karakter gerekli</p>
        )}
      </div>

      {/* Port labels row */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 14, marginTop: 8, paddingRight: 18 }}>
        <span style={{ fontSize: 11, color: '#c4b5fd', fontFamily: 'monospace', fontWeight: 600 }}>key</span>
        <span style={{ fontSize: 11, color: '#93c5fd', fontFamily: 'monospace', fontWeight: 600 }}>iv</span>
      </div>

      {/* Output handles */}
      <Handle
        type="source"
        position={Position.Right}
        id="key"
        style={{ right: -8, top: '42%', width: 14, height: 14, background: '#e9d5ff', borderColor: '#a78bfa', borderWidth: 2 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="iv"
        style={{ right: -8, top: '68%', width: 14, height: 14, background: '#bfdbfe', borderColor: '#60a5fa', borderWidth: 2 }}
      />
    </BaseNode>
  );
}
