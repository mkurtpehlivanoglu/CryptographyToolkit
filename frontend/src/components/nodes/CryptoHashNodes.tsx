// Hash Node components — Tiger, Whirlpool, Snefru, HAVAL, Streebog
// Uses useReactFlow().updateNodeData for proper state management

import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface HashNodeData {
  label?: string;
  progress: number;
  processed: boolean;
  error?: string;
  hashOutput?: string;
  passes?: number;
  outputBits?: number;
}

// ── Tiger ────────────────────────────────────────────────────────────────────

export function TigerNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as HashNodeData;
  return (
    <BaseNode id={id} title="TIGER" icon={<span style={{ fontSize: 14 }}>🐯</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#f97316"
      helpText="Tiger-192 hash — 192-bit output. Designed for 64-bit platforms by Ross Anderson & Eli Biham."
      algoSpec={{ type: 'Tiger', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '192-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['192-bit (24-byte) output', 'Optimized for 64-bit CPUs', 'Designed by Ross Anderson & Eli Biham (1995)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fed7aa', fontWeight: 600 }}>Hash (192-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #431407', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#fb923c', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '30%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '82%', width: 14, height: 14, background: '#fdba74', borderColor: '#f97316', borderWidth: 2 }} />
    </BaseNode>
  );
}

// ── Whirlpool ────────────────────────────────────────────────────────────────

export function WhirlpoolNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as HashNodeData;
  return (
    <BaseNode id={id} title="WHIRLPOOL" icon={<span style={{ fontSize: 14 }}>🌀</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#8b5cf6"
      helpText="Whirlpool-512 — 512-bit output, Miyaguchi-Preneel structure. Endorsed by NESSIE & ISO 10118-3."
      algoSpec={{ type: 'Whirlpool', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '512-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['512-bit (64-byte) output', 'Endorsed by NESSIE & ISO 10118-3', 'Designed by Barreto & Rijmen (2000)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#ddd6fe', fontWeight: 600 }}>Hash (512-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #4c1d95', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#c4b5fd', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '30%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '82%', width: 14, height: 14, background: '#c4b5fd', borderColor: '#8b5cf6', borderWidth: 2 }} />
    </BaseNode>
  );
}

// ── Snefru ───────────────────────────────────────────────────────────────────

export function SnefruNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as HashNodeData;
  const { updateNodeData } = useReactFlow();
  const bits = (d.outputBits as 128 | 256) ?? 256;

  const setBits = (b: 128 | 256) => {
    updateNodeData(id, { ...d, outputBits: b, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="SNEFRU" icon={<span style={{ fontSize: 14 }}>❄️</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#06b6d4"
      helpText="Snefru-2 — 128 or 256-bit output, 8 rounds. Designed by Ralph Merkle (1990)."
      algoSpec={{ type: 'Snefru-2', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '128 or 256-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['128-bit or 256-bit output', '8 rounds', 'Designed by Ralph Merkle (1990)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ marginBottom: 10 }}>
        <span style={{ fontSize: 10, color: '#a5f3fc', display: 'block', marginBottom: 4 }}>Output Bits</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {([128, 256] as const).map(b => (
            <button key={b}
              onClick={() => setBits(b)}
              style={{
                flex: 1, fontSize: 11, padding: '4px 0', borderRadius: 5,
                border: `1.5px solid ${bits === b ? '#06b6d4' : '#1e3a4a'}`,
                background: bits === b ? '#0e7490' : '#0f2030',
                color: bits === b ? '#e0f2fe' : '#64748b',
                cursor: 'pointer', fontWeight: bits === b ? 700 : 400,
                transition: 'all 0.15s',
              }}
            >{b}-bit</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#a5f3fc', fontWeight: 600 }}>Hash ({bits}-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #164e63', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#67e8f9', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '24%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '86%', width: 14, height: 14, background: '#67e8f9', borderColor: '#06b6d4', borderWidth: 2 }} />
    </BaseNode>
  );
}

// ── HAVAL ────────────────────────────────────────────────────────────────────

export function HavalNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as HashNodeData;
  const { updateNodeData } = useReactFlow();
  const passes = (d.passes as 3 | 4 | 5) ?? 3;
  const bits = (d.outputBits as 128 | 160 | 192 | 224 | 256) ?? 256;

  const setPasses = (p: 3 | 4 | 5) => {
    updateNodeData(id, { ...d, passes: p, processed: false, progress: 0 });
  };
  const setBits = (b: 128 | 160 | 192 | 224 | 256) => {
    updateNodeData(id, { ...d, outputBits: b, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="HAVAL" icon={<span style={{ fontSize: 14 }}>📐</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#eab308"
      helpText="HAVAL — variable-length (128-256 bit) and variable passes (3-5). Designed by Zheng, Pieprzyk & Seberry."
      algoSpec={{ type: 'HAVAL', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '128-256-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['Variable output: 128/160/192/224/256-bit', 'Variable passes: 3/4/5', 'Designed by Zheng et al. (1992)'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>

      {/* Passes */}
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#fef08a', display: 'block', marginBottom: 4 }}>Passes</span>
        <div style={{ display: 'flex', gap: 5 }}>
          {([3, 4, 5] as const).map(p => (
            <button key={p}
              onClick={() => setPasses(p)}
              style={{
                flex: 1, fontSize: 11, padding: '4px 0', borderRadius: 5,
                border: `1.5px solid ${passes === p ? '#eab308' : '#2a1f00'}`,
                background: passes === p ? '#713f12' : '#1a1200',
                color: passes === p ? '#fef08a' : '#64748b',
                cursor: 'pointer', fontWeight: passes === p ? 700 : 400,
                transition: 'all 0.15s',
              }}
            >{p}P</button>
          ))}
        </div>
      </div>

      {/* Output bits */}
      <div style={{ marginBottom: 10 }}>
        <span style={{ fontSize: 10, color: '#fef08a', display: 'block', marginBottom: 4 }}>Output Bits</span>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {([128, 160, 192, 224, 256] as const).map(b => (
            <button key={b}
              onClick={() => setBits(b)}
              style={{
                flex: '1 1 auto', fontSize: 10, padding: '3px 2px', borderRadius: 5,
                border: `1.5px solid ${bits === b ? '#eab308' : '#2a1f00'}`,
                background: bits === b ? '#713f12' : '#1a1200',
                color: bits === b ? '#fef08a' : '#64748b',
                cursor: 'pointer', fontWeight: bits === b ? 700 : 400,
                transition: 'all 0.15s',
              }}
            >{b}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fef08a', fontWeight: 600 }}>Hash ({bits}-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #713f12', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#fde047', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '18%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '90%', width: 14, height: 14, background: '#fde047', borderColor: '#eab308', borderWidth: 2 }} />
    </BaseNode>
  );
}

// ── Streebog ─────────────────────────────────────────────────────────────────

export function StreebogNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as HashNodeData;
  const { updateNodeData } = useReactFlow();
  const bits = (d.outputBits as 256 | 512) ?? 256;

  const setBits = (b: 256 | 512) => {
    updateNodeData(id, { ...d, outputBits: b, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="STREEBOG" icon={<span style={{ fontSize: 14 }}>🇷🇺</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor="#dc2626"
      helpText="GOST R 34.11-2012 (Streebog) — Russian Federal Standard, 256 or 512-bit output."
      algoSpec={{ type: 'GOST R 34.11-2012', category: 'Hash', keySize: 'N/A', nonceSize: 'N/A', tagSize: '256 or 512-bit', inputs: [{ name: 'Message', required: true, note: 'Text Input bağlayın' }], notes: ['Russian Federal Standard (GOST)', '256-bit or 512-bit output', 'Replaces GOST R 34.11-94'] }}
    >
      <div style={{ paddingLeft: 18, marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>
      <div style={{ marginBottom: 10 }}>
        <span style={{ fontSize: 10, color: '#fca5a5', display: 'block', marginBottom: 4 }}>Output Bits</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {([256, 512] as const).map(b => (
            <button key={b}
              onClick={() => setBits(b)}
              style={{
                flex: 1, fontSize: 11, padding: '4px 0', borderRadius: 5,
                border: `1.5px solid ${bits === b ? '#dc2626' : '#3f1d1d'}`,
                background: bits === b ? '#7f1d1d' : '#1f0a0a',
                color: bits === b ? '#fca5a5' : '#64748b',
                cursor: 'pointer', fontWeight: bits === b ? 700 : 400,
                transition: 'all 0.15s',
              }}
            >{b}-bit</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fca5a5', fontWeight: 600 }}>Hash ({bits}-bit)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #7f1d1d', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#f87171', fontFamily: 'monospace' }}>{d.hashOutput || '—'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="message" style={{ top: '22%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#fca5a5', borderColor: '#dc2626', borderWidth: 2 }} />
    </BaseNode>
  );
}
