import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { Cpu, Lock, Unlock } from 'lucide-react';
import { BaseNode, AlgoSpec } from './BaseNode';
import { XoodyakNodeData } from '../../types/nodes';

const XOODYAK_SPEC: AlgoSpec = {
  type: 'Sponge (Xoodoo)',
  category: 'AEAD',
  keySize: '128-bit (16 byte)',
  nonceSize: '128-bit (16 byte)',
  tagSize: '128-bit (16 byte)',
  padding: 'Key ve Nonce hex formatında 16 byte olmalıdır. Plaintext her uzunlukta olabilir.',
  inputs: [
    { name: 'Key', required: true, note: 'Key Node bağlayın (128-bit)' },
    { name: 'Nonce / IV', required: true, note: 'Key Node bağlayın (128-bit)' },
    { name: 'Plaintext / Ciphertext', required: true, note: 'Text Input (HEX) bağlayın' },
    { name: 'Associated Data (AD)', required: false, note: 'AEAD bütünlük koruması' },
    { name: 'Tag (Decrypt modunda)', required: false, note: 'Şifrelemeden gelen 128-bit tag' },
  ],
  notes: [
    'Keccak (SHA-3) tasarımcıları tarafından geliştirilmiştir.',
    'Xoodoo permutasyonu esas alınarak tasarlanmıştır — hızlı ve optimize bir yapı sunar.',
    'NIST Lightweight Cryptography finalist algoritmasıdır.',
    'AEAD işlevine ek olarak Hash modu da mevcuttur (ayrı düğüm).',
  ],
};

function HexField({ label, value, color }: { label: string; value?: string; color: string }) {
  if (!value) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 11, color, fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{
        fontSize: 10,
        fontFamily: 'monospace',
        padding: '5px 8px',
        borderRadius: 5,
        background: '#181818',
        color,
        border: `1px solid ${color}44`,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}>
        {value.slice(0, 56)}{value.length > 56 ? '…' : ''}
      </div>
    </div>
  );
}

export function XoodyakNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as XoodyakNodeData;
  const { updateNodeData } = useReactFlow();

  const isDecrypt = nodeData.mode === 'decrypt';
  
  const hasKey = !!nodeData.keyInput;
  const hasIV = !!nodeData.ivInput;
  const hasPlaintext = !!nodeData.plaintextInput;
  const hasAD = !!nodeData.adInput;
  const hasTag = !!nodeData.tagOutput; // In decrypt mode, tag is an input but stored in same field for logic
  
  const ready = isDecrypt 
    ? (hasKey && hasIV && hasPlaintext && hasTag) 
    : (hasKey && hasIV && hasPlaintext);

  const toggleMode = (mode: 'encrypt' | 'decrypt') => {
    updateNodeData(id, { ...nodeData, mode, processed: false, progress: 0 });
  };

  return (
    <BaseNode
      id={id}
      title="XOODYAK AEAD"
      algoSpec={XOODYAK_SPEC}
      icon={<Cpu size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor={isDecrypt ? "#f59e0b" : "#3b82f6"}
      minWidth={440}
      helpText="Xoodyak AEAD modunda çalışarak şifreleme veya doğrulayarak deşifreleme işlemini gerçekleştirir."
    >
      {/* Mode Toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <button
          onClick={() => toggleMode('encrypt')}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            fontSize: 11, fontWeight: 700, padding: '4px 0', borderRadius: 6, cursor: 'pointer',
            background: !isDecrypt ? '#1e3a8a' : '#1a1a1a',
            color: !isDecrypt ? '#bfdbfe' : '#4a5a6a',
            border: `1px solid ${!isDecrypt ? '#3b82f6' : '#1e293b'}`,
            transition: 'all 0.15s',
          }}
        >
          <Lock size={12} /> ENCRYPT
        </button>
        <button
          onClick={() => toggleMode('decrypt')}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            fontSize: 11, fontWeight: 700, padding: '4px 0', borderRadius: 6, cursor: 'pointer',
            background: isDecrypt ? '#78350f' : '#1a1a1a',
            color: isDecrypt ? '#fde68a' : '#4a5a6a',
            border: `1px solid ${isDecrypt ? '#f59e0b' : '#1e293b'}`,
            transition: 'all 0.15s',
          }}
        >
          <Unlock size={12} /> DECRYPT
        </button>
      </div>

      {/* Implementation status banner */}
      {nodeData.processed && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 5, marginBottom: 8,
          background: nodeData.implemented ? '#1a2a1a' : '#2a1a2a',
          border: `1px solid ${nodeData.implemented ? '#4ade80' : '#8b5cf6'}`,
          fontSize: 10, fontFamily: 'monospace', color: nodeData.implemented ? '#86efac' : '#c4b5fd',
        }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: nodeData.implemented ? '#4ade80' : '#8b5cf6', display: 'inline-block' }} />
          {nodeData.apiMessage ?? 'API entegrasyonu aktif'}
        </div>
      )}

      {/* Input / output ports layout */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[
            { label: 'Key',             ok: hasKey,       color: '#c4b5fd', optional: false },
            { label: 'Nonce',           ok: hasIV,        color: '#93c5fd', optional: false },
            { label: isDecrypt ? 'Ciphertext' : 'Plaintext', ok: hasPlaintext, color: isDecrypt ? '#fca5a5' : '#d1d5db', optional: false },
            { label: 'Associated Data', ok: hasAD,        color: '#fde68a', optional: true  },
            ...(isDecrypt ? [{ label: 'Tag (to verify)', ok: hasTag, color: '#c4b5fd', optional: false }] : []),
          ].map(({ label, ok, color, optional }) => (
            <div
              key={label}
              style={{
                display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, fontFamily: 'monospace',
                padding: '3px 8px', borderRadius: 5, background: ok ? '#1a2a1a' : '#1e1818',
                border: `1px solid ${ok ? color + '80' : optional ? '#3a3a1a' : '#3a2a2a'}`,
                color: ok ? color : optional ? '#5a5a3a' : '#5a4a4a',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: ok ? color : optional ? '#3a3a1a' : '#3a2a2a', flexShrink: 0, display: 'inline-block' }} />
              {label}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center', paddingRight: 18 }}>
          <span style={{ fontSize: 11, color: isDecrypt ? '#d1d5db' : '#fca5a5', fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>
            {isDecrypt ? 'plaintext' : 'ciphertext'}
          </span>
          {!isDecrypt && <span style={{ fontSize: 11, color: '#c4b5fd', fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>tag</span>}
        </div>
      </div>

      {/* Output previews */}
      <HexField label={isDecrypt ? "Decrypted Plaintext" : "Ciphertext"} value={nodeData.ciphertextOutput} color={isDecrypt ? "#d1d5db" : "#fca5a5"} />
      {!isDecrypt && <HexField label="Auth Tag (128-bit)" value={nodeData.tagOutput} color="#c4b5fd" />}
      {!isDecrypt && <HexField label="NIST Combined (CT + Tag)" value={nodeData.nistCiphertextWithTag} color="#fbbf24" />}

      {/* Not ready warning */}
      {!ready && (
        <p style={{ fontSize: 11, color: '#fbbf24', marginTop: 8 }}>
          Tüm girişleri bağla, ardından ▶ Run'a bas.
        </p>
      )}

      {/* Input handles */}
      <Handle type="target" position={Position.Left} id="key"
        style={{ left: -8, top: '23%', width: 14, height: 14, background: '#e9d5ff', borderColor: '#a78bfa', borderWidth: 2 }} />
      <Handle type="target" position={Position.Left} id="iv"
        style={{ left: -8, top: '35%', width: 14, height: 14, background: '#bfdbfe', borderColor: '#60a5fa', borderWidth: 2 }} />
      <Handle type="target" position={Position.Left} id="plaintext"
        style={{ left: -8, top: '47%', width: 14, height: 14, background: '#e5e7eb', borderColor: '#9ca3af', borderWidth: 2 }} />
      <Handle type="target" position={Position.Left} id="ad"
        style={{ left: -8, top: '59%', width: 14, height: 14, background: '#fef08a', borderColor: '#eab308', borderWidth: 2 }} />
      {isDecrypt && (
        <Handle type="target" position={Position.Left} id="tag"
          style={{ left: -8, top: '71%', width: 14, height: 14, background: '#e9d5ff', borderColor: '#a78bfa', borderWidth: 2 }} />
      )}

      {/* Output handles */}
      <Handle type="source" position={Position.Right} id="ciphertext"
        style={{ right: -8, top: '25%', width: 14, height: 14, background: '#fee2e2', borderColor: '#f87171', borderWidth: 2 }} />
      {!isDecrypt && (
        <Handle type="source" position={Position.Right} id="tag"
          style={{ right: -8, top: '42%', width: 14, height: 14, background: '#e9d5ff', borderColor: '#a78bfa', borderWidth: 2 }} />
      )}
    </BaseNode>
  );
}

