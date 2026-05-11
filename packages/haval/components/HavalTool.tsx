import React, { useState } from 'react';
import { computeHaval } from 'crypto-haval';

export const HavalTool: React.FC = () => {
  const [input, setInput] = useState('');
  const [passes, setPasses] = useState<number>(3);
  const [hashLength, setHashLength] = useState<number>(256);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const handleHash = async () => {
    if (!input) return;
    setLoading(true);
    try {
      const hashHex = await computeHaval(input, passes, hashLength);
      setResult(hashHex);
    } catch (err) {
      console.error(err);
      setResult('Hash hesaplanırken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2 style={{ color: '#333' }}>HAVAL Algoritması</h2>
      
      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', fontWeight: 'bold' }}>Girdi Metni:</label>
        <textarea 
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          style={{ width: '100%', padding: '8px', borderRadius: '4px' }}
          placeholder="Hashlenecek metni girin..."
        />
      </div>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Pas Sayısı (Passes):</label>
          <select value={passes} onChange={(e) => setPasses(Number(e.target.value))} style={{ padding: '5px' }}>
            <option value={3}>3 Pas</option>
            <option value={4}>4 Pas</option>
            <option value={5}>5 Pas</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 'bold' }}>Hash Uzunluğu (Bits):</label>
          <select value={hashLength} onChange={(e) => setHashLength(Number(e.target.value))} style={{ padding: '5px' }}>
            <option value={128}>128 Bit</option>
            <option value={160}>160 Bit</option>
            <option value={192}>192 Bit</option>
            <option value={224}>224 Bit</option>
            <option value={256}>256 Bit</option>
          </select>
        </div>
      </div>

      <button 
        onClick={handleHash} 
        disabled={loading}
        style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: '#007BFF', color: 'white', border: 'none', borderRadius: '4px' }}
      >
        {loading ? 'Hesaplanıyor...' : 'Hash Üret'}
      </button>

      {result && (
        <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f4f4f4', borderRadius: '5px', wordBreak: 'break-all' }}>
          <strong>Sonuç (HEX):</strong> <br/>
          <span style={{ fontFamily: 'monospace', color: '#d63384' }}>{result}</span>
        </div>
      )}
    </div>
  );
};