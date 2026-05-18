import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { BaseNode } from './BaseNode';

interface PasswordHashData {
  label: string;
  progress: number;
  processed: boolean;
  error?: string;
  hashOutput?: string;
  algorithm?: 'bcrypt' | 'scrypt' | 'argon2';
  cost?: number;
  scryptN?: number;
  scryptR?: number;
  scryptP?: number;
  argonMemory?: number;
  argonIterations?: number;
  argonParallelism?: number;
}

export function PasswordHashNode({ id, data, selected }: NodeProps) {
  const d = data as unknown as PasswordHashData;
  const { updateNodeData } = useReactFlow();

  const algo = d.algorithm || 'bcrypt';

  const accentColors = { bcrypt: '#7c3aed', scrypt: '#0891b2', argon2: '#0d9488' };
  const accent = accentColors[algo];

  const updateParam = (key: string, val: unknown) => {
    updateNodeData(id, { ...d, [key]: val, processed: false, progress: 0 });
  };

  return (
    <BaseNode id={id} title="PASSWORD HASH" icon={<span style={{fontSize:14}}>🔒</span>}
      progress={d.progress} processed={d.processed} error={d.error} selected={selected}
      accentColor={accent}
      helpText="Bcrypt / Scrypt / Argon2 — password hashing functions. Slow by design to resist brute-force."
      algoSpec={{ type:'Password KDF', category:'Password Hashing', keySize:'N/A', nonceSize:'Salt (random)', tagSize:'Variable', inputs:[{name:'Password',required:true,note:'Text Input bağlayın'}], notes:['Bcrypt: Blowfish-based (cost 4-31)','Scrypt: Memory-hard (N/r/p params)','Argon2id: Winner of PHC 2015'] }}
    >
      {/* Algorithm selector */}
      <div style={{display:'flex',gap:4,marginBottom:8}}>
        {(['bcrypt','scrypt','argon2'] as const).map(a => (
          <button key={a}
            onClick={() => updateParam('algorithm', a)}
            style={{flex:1,fontSize:9,padding:'3px 2px',borderRadius:4,border:`1px solid ${algo===a?accent:'#1e293b'}`,background:algo===a?`${accent}33`:'#0f172a',color:algo===a?'#f8fafc':'#64748b',cursor:'pointer',fontWeight:algo===a?700:400,textTransform:'uppercase'}}>
            {a}
          </button>
        ))}
      </div>

      {/* Password input label */}
      <div style={{display:'flex',flexDirection:'column',gap:14,paddingLeft:18,marginBottom:8}}>
        <span style={{fontSize:11,color:'#f8fafc',fontFamily:'monospace',fontWeight:600}}>Password</span>
      </div>

      {/* Algorithm params */}
      {algo === 'bcrypt' && (
        <div style={{marginBottom:8}}>
          <span style={{fontSize:10,color:'#c4b5fd',display:'block',marginBottom:3}}>Cost Factor</span>
          <input type="number" min={4} max={16} value={d.cost ?? 10}
            onChange={e=>updateParam('cost',parseInt(e.target.value))}
            style={{width:'100%',padding:'3px 6px',background:'#1e1b4b',border:'1px solid #4338ca',borderRadius:4,color:'#e0e7ff',fontSize:11,fontFamily:'monospace'}}/>
        </div>
      )}

      {algo === 'scrypt' && (
        <div style={{marginBottom:8,display:'flex',flexDirection:'column',gap:4}}>
          <div style={{display:'flex',gap:4}}>
            <div style={{flex:1}}>
              <span style={{fontSize:9,color:'#67e8f9',display:'block'}}>N (power of 2)</span>
              <select value={d.scryptN ?? 1024} onChange={e=>updateParam('scryptN',parseInt(e.target.value))}
                style={{width:'100%',padding:'2px',background:'#0e172a',border:'1px solid #0e7490',borderRadius:4,color:'#a5f3fc',fontSize:10}}>
                {[1024,4096,16384,65536].map(n=><option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div style={{flex:1}}>
              <span style={{fontSize:9,color:'#67e8f9',display:'block'}}>r</span>
              <input type="number" min={1} max={32} value={d.scryptR??8} onChange={e=>updateParam('scryptR',parseInt(e.target.value))}
                style={{width:'100%',padding:'2px 4px',background:'#0e172a',border:'1px solid #0e7490',borderRadius:4,color:'#a5f3fc',fontSize:10}}/>
            </div>
            <div style={{flex:1}}>
              <span style={{fontSize:9,color:'#67e8f9',display:'block'}}>p</span>
              <input type="number" min={1} max={16} value={d.scryptP??1} onChange={e=>updateParam('scryptP',parseInt(e.target.value))}
                style={{width:'100%',padding:'2px 4px',background:'#0e172a',border:'1px solid #0e7490',borderRadius:4,color:'#a5f3fc',fontSize:10}}/>
            </div>
          </div>
        </div>
      )}

      {algo === 'argon2' && (
        <div style={{marginBottom:8,display:'flex',flexDirection:'column',gap:4}}>
          <div style={{display:'flex',gap:4}}>
            <div style={{flex:1}}>
              <span style={{fontSize:9,color:'#5eead4',display:'block'}}>Memory (KB)</span>
              <input type="number" min={64} value={d.argonMemory??65536} onChange={e=>updateParam('argonMemory',parseInt(e.target.value))}
                style={{width:'100%',padding:'2px 4px',background:'#0d1f1e',border:'1px solid #0f766e',borderRadius:4,color:'#99f6e4',fontSize:10}}/>
            </div>
            <div style={{flex:1}}>
              <span style={{fontSize:9,color:'#5eead4',display:'block'}}>Iter</span>
              <input type="number" min={1} max={10} value={d.argonIterations??3} onChange={e=>updateParam('argonIterations',parseInt(e.target.value))}
                style={{width:'100%',padding:'2px 4px',background:'#0d1f1e',border:'1px solid #0f766e',borderRadius:4,color:'#99f6e4',fontSize:10}}/>
            </div>
          </div>
        </div>
      )}

      {/* Output */}
      <div style={{display:'flex',flexDirection:'column',gap:4}}>
        <span style={{fontSize:10,color:'#e2e8f0',fontWeight:600}}>Hash</span>
        <div style={{background:'#00000040',padding:'4px 6px',borderRadius:4,border:'1px solid #1e293b',minHeight:32,wordBreak:'break-all'}}>
          <span style={{fontSize:9,color:'#94a3b8',fontFamily:'monospace'}}>{d.hashOutput || '...'}</span>
        </div>
      </div>

      <Handle type="target" position={Position.Left} id="password" style={{top:'35%',width:10,height:10,background:'#f8fafc',borderColor:'#94a3b8'}}/>
      <Handle type="source" position={Position.Right} id="hash" style={{top:'88%',width:14,height:14,background:'#a78bfa',borderColor:'#7c3aed',borderWidth:2}}/>
    </BaseNode>
  );
}
