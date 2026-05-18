import { Handle, Position, NodeProps } from '@xyflow/react';
import { Hash } from 'lucide-react';
import { BaseNode, AlgoSpec } from './BaseNode';
import { PhotonBeetleHashNodeData } from '../../types/nodes';

const PB_HASH_SPEC: AlgoSpec = {
  type: 'Sponge (PHOTON)',
  category: 'Hash',
  keySize: 'Gerekmez',
  nonceSize: 'Gerekmez',
  tagSize: '256-bit (32 byte)',
  inputs: [
    { name: 'Message', required: true, note: 'Text Input (HEX) bağlayın' },
  ],
  notes: [
    'Gizli anahtar gerektirmez — tek yönlü özetleme algoritmasıdır.',
    '256-bit (32 byte) sabit uzunlukta hash değeri üretir.',
    'PHOTON permutasyonu üzerine inşa edilmiştir.',
    'NIST Lightweight Cryptography finalist algoritmasıdır.',
  ],
};

export function PhotonBeetleHashNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as PhotonBeetleHashNodeData;

  const hasMessage = !!nodeData.messageInput;
  const ready = hasMessage;

  return (
    <BaseNode
      id={id}
      title="PHOTON-BEETLE HASH"
      algoSpec={PB_HASH_SPEC}
      icon={<Hash size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor="#f43f5e"
      minWidth={380}
      helpText="Photon-Beetle Hash (256-bit) işlemi"
    >
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <div
          style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            fontSize: 11, fontWeight: 700, padding: '4px 0', borderRadius: 6,
            background: '#881337',
            color: '#fecdd3',
            border: `1px solid #e11d48`,
          }}
        >
          <Hash size={12} /> HASH (256-bit)
        </div>
      </div>

      {nodeData.processed && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 5, marginBottom: 12,
          background: nodeData.implemented ? '#1a2a1a' : '#2a1a2a',
          border: `1px solid ${nodeData.implemented ? '#4ade80' : '#8b5cf6'}`,
          fontSize: 10, fontFamily: 'monospace', color: nodeData.implemented ? '#86efac' : '#c4b5fd',
        }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: nodeData.implemented ? '#4ade80' : '#8b5cf6', display: 'inline-block' }} />
          {nodeData.apiMessage ?? 'API entegrasyonu aktif'}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, fontFamily: 'monospace',
            padding: '3px 8px', borderRadius: 5, background: hasMessage ? '#1a2a1a' : '#1e1818',
            border: `1px solid ${hasMessage ? '#e5e7eb80' : '#3a2a2a'}`,
            color: hasMessage ? '#e5e7eb' : '#5a4a4a',
          }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: hasMessage ? '#e5e7eb' : '#3a2a2a', flexShrink: 0, display: 'inline-block' }} />
            Message
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center', paddingRight: 18 }}>
          <span style={{ fontSize: 11, color: '#fca5a5', fontFamily: 'monospace', fontWeight: 600, textAlign: 'right' }}>
            hash
          </span>
        </div>
      </div>

      {nodeData.hashOutput && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: '#fca5a5', fontWeight: 700, marginBottom: 4 }}>Hash Output</div>
          <div style={{
            fontSize: 10, fontFamily: 'monospace', padding: '5px 8px', borderRadius: 5,
            background: '#181818', color: '#fca5a5', border: `1px solid #fca5a544`,
            wordBreak: 'break-all'
          }}>
            {nodeData.hashOutput}
          </div>
        </div>
      )}

      {!ready && (
        <p style={{ fontSize: 11, color: '#fbbf24', marginTop: 8 }}>
          Message girişini bağla, ardından ▶ Run'a bas.
        </p>
      )}

      <Handle type="target" position={Position.Left} id="message"
        style={{ left: -8, top: '45%', width: 14, height: 14, background: '#e5e7eb', borderColor: '#9ca3af', borderWidth: 2 }} />

      <Handle type="source" position={Position.Right} id="hash"
        style={{ right: -8, top: '45%', width: 14, height: 14, background: '#fee2e2', borderColor: '#f87171', borderWidth: 2 }} />
    </BaseNode>
  );
}
