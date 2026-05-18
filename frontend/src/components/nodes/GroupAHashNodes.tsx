import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface GroupAHashNodeData {
  label?: string;
  progress: number;
  processed: boolean;
  error?: string;
  hashOutput?: string;
  variant?: string;
}

export function MD5Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  return (
    <BaseNode id={id} title="MD5" icon={<span style={{ fontSize: 14 }}>🛡️</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#ef4444"
      helpText="MD5 (Message-Digest Algorithm 5) — 128-bit output. Cryptographically broken but historically significant."
      algoSpec={{ type: 'MD5', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '128-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['128-bit (16-byte) output', 'Cryptographically broken (collision attacks)', 'Designed by Ron Rivest (1992)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fca5a5', fontWeight: 600 }}>Hash (128-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #7f1d1d', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#f87171', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '30%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '82%', width: 14, height: 14, background: '#fca5a5', borderColor: '#ef4444', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function SHA1Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  return (
    <BaseNode id={id} title="SHA-1" icon={<span style={{ fontSize: 14 }}>🔐</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#f59e0b"
      helpText="SHA-1 (Secure Hash Algorithm 1) — 160-bit output. Considered weak against collision attacks."
      algoSpec={{ type: 'SHA-1', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '160-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['160-bit (20-byte) output', 'Vulnerable to collision attacks (SHAttered)', 'Designed by NSA (1995)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fcd34d', fontWeight: 600 }}>Hash (160-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #78350f', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#fbbf24', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '30%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '82%', width: 14, height: 14, background: '#fcd34d', borderColor: '#f59e0b', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function SHA2Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  const { updateNodeData } = useReactFlow();
  const variant = d.variant || 'sha256';

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="SHA-2" icon={<span style={{ fontSize: 14 }}>🔒</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#10b981"
      helpText="SHA-2 Family — Strong cryptographic hash functions (224, 256, 384, 512 bits)."
      algoSpec={{ type: 'SHA-2', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: 'Variable', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['Includes SHA-224, 256, 384, 512, 512/224, 512/256', 'Industry standard secure hash', 'Designed by NSA (2001)'] }}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#6ee7b7', display: 'block', marginBottom: 2 }}>Variant</span>
        <select value={variant} onChange={e => updateParam('variant', e.target.value)}
          style={{ width: '100%', padding: '2px', background: '#022c22', border: '1px solid #059669', borderRadius: 4, color: '#a7f3d0', fontSize: 10 }}>
          <option value="sha224">SHA-224</option>
          <option value="sha256">SHA-256</option>
          <option value="sha384">SHA-384</option>
          <option value="sha512">SHA-512</option>
          <option value="sha512-224">SHA-512/224</option>
          <option value="sha512-256">SHA-512/256</option>
        </select>
      </div>

      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#6ee7b7', fontWeight: 600 }}>Hash Output</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #064e3b', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#34d399', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#6ee7b7', borderColor: '#10b981', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function SHA3Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  const { updateNodeData } = useReactFlow();
  const variant = d.variant || 'sha3_256';

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="SHA-3" icon={<span style={{ fontSize: 14 }}>🧊</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#3b82f6"
      helpText="SHA-3 (Keccak) — Sponge construction based secure hash function."
      algoSpec={{ type: 'SHA-3', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: 'Variable', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['Sponge construction', 'Winner of NIST SHA-3 competition (2012)', 'Completely different structure from SHA-2'] }}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#93c5fd', display: 'block', marginBottom: 2 }}>Variant</span>
        <select value={variant} onChange={e => updateParam('variant', e.target.value)}
          style={{ width: '100%', padding: '2px', background: '#172554', border: '1px solid #2563eb', borderRadius: 4, color: '#bfdbfe', fontSize: 10 }}>
          <option value="sha3_224">SHA3-224</option>
          <option value="sha3_256">SHA3-256</option>
          <option value="sha3_384">SHA3-384</option>
          <option value="sha3_512">SHA3-512</option>
        </select>
      </div>

      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#93c5fd', fontWeight: 600 }}>Hash Output</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #1e3a8a', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#60a5fa', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#93c5fd', borderColor: '#3b82f6', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function Blake2Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  const { updateNodeData } = useReactFlow();
  const variant = d.variant || 'blake2b';

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="BLAKE2" icon={<span style={{ fontSize: 14 }}>🚀</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#06b6d4"
      helpText="BLAKE2 — Extremely fast cryptographic hash function, faster than MD5/SHA-1."
      algoSpec={{ type: 'BLAKE2', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: 'Variable', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['BLAKE2b (64-bit platforms, 512-bit hash)', 'BLAKE2s (8-32 bit platforms, 256-bit hash)', 'Highly optimized and secure'] }}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#67e8f9', display: 'block', marginBottom: 2 }}>Variant</span>
        <select value={variant} onChange={e => updateParam('variant', e.target.value)}
          style={{ width: '100%', padding: '2px', background: '#083344', border: '1px solid #0891b2', borderRadius: 4, color: '#a5f3fc', fontSize: 10 }}>
          <option value="blake2b">BLAKE2b (64-byte output)</option>
          <option value="blake2s">BLAKE2s (32-byte output)</option>
        </select>
      </div>

      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#67e8f9', fontWeight: 600 }}>Hash Output</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #164e63', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#22d3ee', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#67e8f9', borderColor: '#06b6d4', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function Ripemd160Node({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  return (
    <BaseNode id={id} title="RIPEMD-160" icon={<span style={{ fontSize: 14 }}>🇪🇺</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#d946ef"
      helpText="RIPEMD-160 — 160-bit cryptographic hash function, designed by the open academic community."
      algoSpec={{ type: 'RIPEMD-160', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '160-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['160-bit (20-byte) output', 'Developed in Europe (RIPE project)', 'Widely used in Bitcoin (Hash160)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#f0abfc', fontWeight: 600 }}>Hash (160-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #701a75', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#e879f9', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '30%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '82%', width: 14, height: 14, background: '#f0abfc', borderColor: '#d946ef', borderWidth: 2 }} />
    </BaseNode>
  );
}

export function GostNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupAHashNodeData;
  const { updateNodeData } = useReactFlow();
  const variant = d.variant || 'gost_r34_11_94';

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="GOST HASH" icon={<span style={{ fontSize: 14 }}>🇷🇺</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#e11d48"
      helpText="GOST Hash — Russian cryptographic hash standards (GOST R 34.11-94 and Streebog)."
      algoSpec={{ type: 'GOST Hash', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: 'Variable', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['GOST R 34.11-94 (256-bit)', 'Streebog 256/512 (GOST R 34.11-2012)', 'Russian National Standards'] }}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#fda4af', display: 'block', marginBottom: 2 }}>Variant</span>
        <select value={variant} onChange={e => updateParam('variant', e.target.value)}
          style={{ width: '100%', padding: '2px', background: '#4c0519', border: '1px solid #be123c', borderRadius: 4, color: '#fecdd3', fontSize: 10 }}>
          <option value="gost_r34_11_94">GOST R 34.11-94</option>
          <option value="streebog_256">Streebog-256</option>
          <option value="streebog_512">Streebog-512</option>
        </select>
      </div>

      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fda4af', fontWeight: 600 }}>Hash Output</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #881337', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#fb7185', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#fda4af', borderColor: '#e11d48', borderWidth: 2 }} />
    </BaseNode>
  );
}
