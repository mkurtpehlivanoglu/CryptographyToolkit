import React, { useMemo } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { BaseNode, AlgoSpec } from './BaseNode';
import { SBoxNodeData } from '../../types/nodes';
import sboxes from '../../data/sboxes.json';


const groupedSBoxes = (() => {
  const groups: Record<number, string[]> = {};
  Object.keys(sboxes).forEach((name) => {
    const len = sboxes[name as keyof typeof sboxes]?.length || 0;
    const bits = len > 0 ? Math.round(Math.log2(len)) : 0;
    if (!groups[bits]) {
      groups[bits] = [];
    }
    groups[bits].push(name);
  });
  const sortedBits = Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b);
  return sortedBits.map((bits) => ({
    bits,
    options: groups[bits].sort(),
  }));
})();

export function SBoxNode({ id, data, selected }: { id: string; data: SBoxNodeData; selected?: boolean }) {
  const { updateNodeData } = useReactFlow();

  const handleSBoxChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateNodeData(id, { selectedSBox: e.target.value, processed: false, progress: 0 });
  };


  const handleCustomChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateNodeData(id, { customSBoxInput: e.target.value, processed: false, progress: 0 });
  };

  const algoSpec: AlgoSpec = useMemo(
    () => ({
      type: 'Substitution Box (S-Box)',
      keySize: 'N/A',
      nonceSize: 'N/A',
      tagSize: 'N/A',
      category: 'Substitution',
      inputs: [{ name: 'input', required: true, note: 'Hexadecimal string' }],
      notes: [
        'Substitutes input bytes or nibbles dynamically based on S-Box size.',
        'S-Boxes of 16 elements apply per nibble (4-bit), larger S-Boxes apply per byte (8-bit).'
      ],
    }),
    []
  );

  return (
    <BaseNode
      id={id}
      title={data.label || 'S-Box Substitution'}
      icon={<span style={{ color: '#d946ef' }}>📦</span>}
      progress={data.progress}
      processed={data.processed}
      error={data.error}
      selected={selected}
      accentColor="#d946ef"
      algoSpec={algoSpec}
      minWidth={280}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        
        {/* Dropdown for selecting predefined S-boxes or Custom */}
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#f0abfc', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            S-Box Seçimi
          </label>
          <select
            value={data.selectedSBox || 'AES'}
            onChange={handleSBoxChange}
            style={{
              width: '100%',
              background: '#1f1f1f',
              border: '1px solid #4a4a4a',
              color: '#fff',
              fontSize: 12,
              padding: '6px 8px',
              borderRadius: 6,
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="Custom">-- Custom (Özel) --</option>
            {groupedSBoxes.map(({ bits, options }) => (
              <optgroup key={bits} label={`${bits}-Bit S-Boxes (${options.length})`}>
                {options.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Custom Input */}
        {data.selectedSBox === 'Custom' && (
          <div>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#f0abfc', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Özel S-Box Değerleri (Virgülle ayrılmış hex/int)
            </label>
            <textarea
              value={data.customSBoxInput || ''}
              onChange={handleCustomChange}
              placeholder="e.g. 0x63, 0x7c, 0x77..."
              style={{
                width: '100%',
                height: 60,
                background: '#1a1a1a',
                border: '1px solid #4a4a4a',
                color: '#fff',
                fontSize: 12,
                padding: '6px 8px',
                borderRadius: 6,
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
          </div>
        )}

        {/* Preview of Output */}
        {data.processed && data.outputText && (
          <div>
            <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#f0abfc', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Sonuç (Çıktı)
            </label>
            <div
              style={{
                background: '#1a1a1a',
                border: '1px solid #4a4a4a',
                borderRadius: 6,
                padding: '6px 8px',
                fontSize: 12,
                color: '#e879f9',
                fontFamily: 'monospace',
                wordBreak: 'break-all',
                maxHeight: 60,
                overflowY: 'auto'
              }}
            >
              {data.outputText}
            </div>
          </div>
        )}

      </div>

      <Handle
        type="target"
        position={Position.Left}
        id="input"
        style={{ background: '#d946ef', width: 10, height: 10, top: 40 }}
      />
      <span style={{ position: 'absolute', left: -26, top: 32, fontSize: 10, color: '#f0abfc', background: '#263326', padding: '2px 4px', borderRadius: 4, border: '1px solid #d946ef' }}>
        In
      </span>

      <Handle
        type="source"
        position={Position.Right}
        id="ciphertext"
        style={{ background: '#d946ef', width: 10, height: 10, top: '50%' }}
      />
      <span style={{ position: 'absolute', right: -26, top: '44%', fontSize: 10, color: '#f0abfc', background: '#263326', padding: '2px 4px', borderRadius: 4, border: '1px solid #d946ef' }}>
        Out
      </span>

    </BaseNode>
  );
}
