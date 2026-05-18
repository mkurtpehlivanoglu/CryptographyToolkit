import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface NonCryptoHashData {
  label: string;
  progress: number;
  processed: boolean;
  error?: string;
  hashOutput?: string;
  algorithm?: 'murmur' | 'city' | 'xx';
  bits?: number;
  seed?: number;
}

type Algo = 'murmur' | 'city' | 'xx';

export function NonCryptoHashNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as NonCryptoHashData;
  const { updateNodeData } = useReactFlow();

  const algo = d.algorithm || 'murmur';
  const bits = d.bits || 32;

  const accentColors: Record<Algo, string> = { murmur: '#16a34a', city: '#d97706', xx: '#0284c7' };
  const accent = accentColors[algo];

  const bitOptions: Record<Algo, number[]> = { murmur: [32, 128], city: [32, 64, 128], xx: [32, 64] };
  const availBits = bitOptions[algo];

  const algoLabels: Record<Algo, string> = { murmur: 'MurmurHash3', city: 'CityHash', xx: 'xxHash' };

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  const selectAlgo = (a: Algo) => {
    const newBits = bitOptions[a][0];
    updateNodeData(id, { ...d, algorithm: a, bits: newBits, processed: false, progress: 0 });
  };

  const hasSeed = algo !== 'city';

  return (
    <BaseNode id={id} title="NON-CRYPTO HASH" icon={<span style={{fontSize:14}}>⚡</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor={accent}
      helpText="Non-cryptographic hash functions — fast, not security-safe. MurmurHash3, CityHash, xxHash."
      algoSpec={{ type:'Non-Cryptographic Hash', category:'Hash', keySize:'N/A', nonceSize:'Seed (optional)', tagSize:'32/64/128-bit', inputs:[{name:'Message',required:true,note:'Text Input bağlayın'}], notes:['NOT cryptographically secure','Designed for speed & performance','Great for hash tables & checksums'] }}
    >
      {/* Algorithm selector */}
      <div style={{display:'flex',gap:3,marginBottom:8}}>
        {(['murmur','city','xx'] as const).map(a => (
          <button key={a}
            onClick={() => selectAlgo(a)}
            style={{flex:1,fontSize:9,padding:'3px 1px',borderRadius:4,border:`1px solid ${algo===a?accentColors[a]:'#1e293b'}`,background:algo===a?`${accentColors[a]}33`:'#0f172a',color:algo===a?'#f8fafc':'#64748b',cursor:'pointer',fontWeight:algo===a?700:400}}>
            {a.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Bit size */}
      <div style={{display:'flex',gap:4,marginBottom:8}}>
        <span style={{fontSize:10,color:'#94a3b8',alignSelf:'center'}}>Bits:</span>
        {availBits.map(b => (
          <button key={b}
            onClick={() => updateParam('bits', b)}
            style={{fontSize:10,padding:'2px 6px',borderRadius:4,border:`1px solid ${bits===b?accent:'#1e293b'}`,background:bits===b?`${accent}33`:'#0f172a',color:bits===b?'#f8fafc':'#64748b',cursor:'pointer',fontWeight:bits===b?700:400}}>
            {b}
          </button>
        ))}
      </div>

      {/* Seed (for murmur & xx) */}
      {hasSeed && (
        <div style={{marginBottom:8}}>
          <span style={{fontSize:10,color:'#94a3b8',display:'block',marginBottom:2}}>Seed</span>
          <input type="number" value={d.seed ?? 0}
            onChange={e=>updateParam('seed',parseInt(e.target.value))}
            style={{width:'100%',padding:'3px 6px',background:'#1e293b',border:'1px solid #334155',borderRadius:4,color:'#e2e8f0',fontSize:11,fontFamily:'monospace'}}/>
        </div>
      )}

      {/* Input label */}
      <div style={{display:'flex',flexDirection:'column',gap:8,paddingLeft:18,marginBottom:8}}>
        <span style={{fontSize:11,color:'#f8fafc',fontFamily:'monospace',fontWeight:600}}>Message</span>
      </div>

      {/* Output */}
      <div style={{display:'flex',flexDirection:'column',gap:4}}>
        <span style={{fontSize:10,color:'#e2e8f0',fontWeight:600}}>{algoLabels[algo]} ({bits}-bit)</span>
        <div style={{background:'#00000040',padding:'4px 6px',borderRadius:4,border:'1px solid #1e293b',minHeight:18,wordBreak:'break-all'}}>
          <span style={{fontSize:10,color:'#94a3b8',fontFamily:'monospace'}}>{d.hashOutput || '...'}</span>
        </div>
      </div>

      <Handle type="target" position={Position.Left} id="message" style={{top:'45%',width:10,height:10,background:'#f8fafc',borderColor:'#94a3b8'}}/>
      <Handle type="source" position={Position.Right} id="hash" style={{top:'88%',width:14,height:14,background:'#6ee7b7',borderColor:accent,borderWidth:2}}/>
    </BaseNode>
  );
}
