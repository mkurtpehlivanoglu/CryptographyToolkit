import { Handle, Position, NodeProps } from '@xyflow/react';
import { Hash } from 'lucide-react';
import { BaseNode, AlgoSpec } from './BaseNode';
import { XoodyakHashNodeData } from '../../types/nodes';

const XOODYAK_HASH_SPEC: AlgoSpec = {
  type: 'Sponge (Xoodoo)',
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
    'Keccak (SHA-3) tasarımcıları tarafından geliştirilmiştir.',
    'AEAD modu için ayrı bir Xoodyak AEAD düğümü kullanılır.',
  ],
};

export function XoodyakHashNode({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as XoodyakHashNodeData;

  return (
    <BaseNode
      id={id}
      title="XOODYAK HASH"
      algoSpec={XOODYAK_HASH_SPEC}
      icon={<Hash size={13} />}
      progress={nodeData.progress}
      processed={nodeData.processed}
      error={nodeData.error}
      selected={selected}
      accentColor="#0284c7"
      helpText="Xoodyak Lightweight Hash (32-byte / 256-bit output). Giriş mesajını özetler."
    >
      {/* Target handle labels */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 4, paddingLeft: 18 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>

      <div style={{ height: 12 }} />

      <div style={{ padding: '6px 10px', background: '#0ea5e922', borderLeft: '2px solid #0ea5e9', borderRadius: '0 4px 4px 0', marginBottom: 12 }}>
        <span style={{ fontSize: 10, color: '#38bdf8', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
          Phase: {nodeData.currentPhase || 'Absorb'}
        </span>
      </div>

      {/* Outputs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 10, color: '#e0f2fe', fontWeight: 600, marginBottom: 2 }}>Hash (256-bit)</span>
          <div style={{ background: '#00000040', padding: '4px 6px', borderRadius: 4, border: '1px solid #1e293b', minHeight: 18, wordBreak: 'break-all' }}>
            <span style={{ fontSize: 10, color: '#7dd3fc', fontFamily: 'monospace' }}>
              {nodeData.hashOutput || '...'}
            </span>
          </div>
        </div>
      </div>

      {/* Internal handles */}
      <Handle type="target" position={Position.Left} id="message" style={{ top: '23%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />

      <Handle type="source" position={Position.Right} id="hash" style={{ top: '80%', width: 14, height: 14, background: '#bae6fd', borderColor: '#38bdf8', borderWidth: 2 }} />
    </BaseNode>
  );
}
