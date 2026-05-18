import { memo } from 'react';
import { Handle, Position, NodeProps, type Node, useReactFlow } from '@xyflow/react';
import { StreamCipherNodeData, ExtraAeadNodeData } from '../../types/nodes';
import { BaseNode } from './BaseNode';

// ── STREAM CIPHERS ──

const StreamCipherNode = ({ id, data, label, selected }: NodeProps<Node<StreamCipherNodeData>> & { label: string }) => {
  const { updateNodeData } = useReactFlow();

  const onModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateNodeData(id, { mode: e.target.value as 'encrypt' | 'decrypt', processed: false, progress: 0 });
  };

  const onStreamIndexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateNodeData(id, { streamIndex: parseInt(e.target.value, 10) || 0, processed: false, progress: 0 });
  };

  const isEncrypt = (data.mode || 'encrypt') === 'encrypt';

  // Bespoke configurations for stream ciphers
  const configMap: Record<string, { accentColor: string; icon: string; helpText: string; algoSpec: any }> = {
    'RC4': {
      accentColor: '#d35400',
      icon: '🎛️',
      helpText: 'RC4 (Rivest Cipher 4) — Basit ve hızlı bir akış şifreleyicisi. WEP ve TLS gibi protokollerde kullanılmıştır ancak günümüzde güvensiz kabul edilmektedir.',
      algoSpec: { type: 'Stream Cipher', keySize: '40-2048 bit', nonceSize: 'Yok', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Message', required: true }], notes: ['WPA/WEP ve SSL/TLS standartlarında kullanıldı', 'Tasarım: Ron Rivest (1987)', 'Pratik saldırılar nedeniyle güvensiz kabul edilir'] }
    },
    'ChaCha20': {
      accentColor: '#e67e22',
      icon: '⚡',
      helpText: 'ChaCha20 — Daniel J. Bernstein tarafından tasarlanan, TLS 1.3 ve SSH protokollerinde yaygın olarak kullanılan son derece güvenli ve hızlı bir akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '256-bit (32 B)', nonceSize: '96-bit (12 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Salsa20 temelli ARX (Add-Rotate-XOR) yapısı', 'Google, Cloudflare ve TLS 1.3 tarafından benimsenmiştir', 'Yazılım uygulamalarında son derece hızlıdır'] }
    },
    'Salsa20': {
      accentColor: '#e74c3c',
      icon: '🌶️',
      helpText: "Salsa20 — Bernstein tarafından eSTREAM yarışması için tasarlanan ve ChaCha20'nin temeli olan yüksek performanslı akış şifreleyicisi.",
      algoSpec: { type: 'Stream Cipher', keySize: '256-bit (32 B)', nonceSize: '64-bit (8 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['ARX (Toplama, Döndürme, XOR) çekirdeği', 'eSTREAM yarışmasının yazılım kategorisi kazananı', 'Blok yapısı üzerinde akış üretir'] }
    },
    'HC-128': {
      accentColor: '#f1c40f',
      icon: '🌀',
      helpText: 'HC-128 — eSTREAM portföyünde yer alan, 128-bit anahtar destekleyen ve büyük dahili durum tabloları kullanan son derece verimli bir akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '128-bit (16 B)', nonceSize: '128-bit (16 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Hongjun Wu tarafından eSTREAM için tasarlanmıştır', 'İki adet 512-word dahili tablo (P ve Q) kullanır', 'Yazılımda mükemmel performans sunar'] }
    },
    'HC-256': {
      accentColor: '#f39c12',
      icon: '🌀',
      helpText: "HC-256 — HC-128'in 256-bit anahtar ve nonce destekleyen sürümü. Yazılım uygulamaları için mükemmel performans sunar.",
      algoSpec: { type: 'Stream Cipher', keySize: '256-bit (32 B)', nonceSize: '256-bit (32 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['İki adet 1024-word tablo ile çalışır', 'Güvenlik seviyesi en yüksek akış şifreleyicilerindendir', 'Yazılımsal tasarımlar için optimize edilmiştir'] }
    },
    'Rabbit': {
      accentColor: '#7f8c8d',
      icon: '🐇',
      helpText: 'Rabbit — Yüksek şifreleme hızına sahip, eSTREAM yazılım odaklı portföyünde yer alan güvenli bir akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '128-bit (16 B)', nonceSize: '64-bit (8 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Cryptico tarafından 2003 yılında tasarlanmıştır', 'RFC 4503 olarak standartlaştırılmıştır', 'Dahili 513-bit durum yapısı kullanır'] }
    },
    'A5/1': {
      accentColor: '#2980b9',
      icon: '📻',
      helpText: 'A5/1 — GSM hücresel ağlarında ses gizliliği sağlamak için kullanılan, doğrusal geri beslemeli kaydırma yazmaçlarına (LFSR) dayalı klasik akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '64-bit (8 B)', nonceSize: '22-bit (3 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce (Frame)', required: true }, { name: 'Message', required: true }], notes: ['Üç adet LFSR yazmacının çoğunluk clocking kuralına göre kaydırılmasıyla çalışır', 'GSM ses ağları için geliştirilmiştir', 'Günümüzde pratik saldırılarla kırılmıştır'] }
    },
    'E0': {
      accentColor: '#3498db',
      icon: '📶',
      helpText: 'E0 — Bluetooth kablosuz standardında bağlantı gizliliği sağlamak için kullanılan, LFSR tabanlı akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '128-bit (16 B)', nonceSize: '80-bit (10 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Dört adet LFSR ve bir adet durum makinesine dayanır', 'Bluetooth kablosuz ağ güvenlik katmanında kullanılır', 'Çeşitli korelasyon saldırılarına açıktır'] }
    },
    'Trivium': {
      accentColor: '#8e44ad',
      icon: '🔱',
      helpText: 'Trivium — eSTREAM yarışmasının kazananlarından biri olan, son derece basit ve donanım dostu tasarıma sahip akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '80-bit (10 B)', nonceSize: '80-bit (10 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Toplam 288-bit uzunluğunda 3 adet LFSR kaydırıcısı ile çalışır', 'Donanım verimliliği olağanüstü düzeydedir', 'eSTREAM donanım profili birincisi'] }
    },
    'Mickey 2.0': {
      accentColor: '#34495e',
      icon: '🐭',
      helpText: 'Mickey 2.0 (Mutual Irregular Clocking Keyflow Generator) — Kısıtlı donanımlar için eSTREAM portföyünde yer alan güvenli akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '80-bit (10 B)', nonceSize: '0-80 bit', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Düzensiz clocking mekanizmaları ile korunan LFSR yapısı', 'Steve Babbage ve Matthew Ward tarafından tasarlanmıştır', 'Ultra düşük donanım alanı kaplar'] }
    },
    'Grain-Stream': {
      accentColor: '#27ae60',
      icon: '🌾',
      helpText: 'Grain-Stream — Donanım uygulamaları için eSTREAM portföyünde yer alan, doğrusal ve doğrusal olmayan kaydırma yazmaçları kullanan popüler akış şifreleyicisi.',
      algoSpec: { type: 'Stream Cipher', keySize: '80-bit (10 B)', nonceSize: '64-bit (8 B)', tagSize: 'Yok', category: 'Stream', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Message', required: true }], notes: ['Bir adet LFSR ve bir adet NFSR kaydırıcısına dayanır', 'eSTREAM donanım profili kazananı', 'Martin Hell, Thomas Johansson ve Willi Meier tasarımı'] }
    }
  };

  const cfg = configMap[label] || {
    accentColor: '#f39c12',
    icon: '⚡',
    helpText: 'Akış Şifreleyicisi',
    algoSpec: { type: 'Stream Cipher', keySize: 'Variable', nonceSize: 'Variable', tagSize: 'Yok', category: 'Stream', inputs: [] }
  };

  const hasNonce = label !== 'RC4';

  return (
    <BaseNode
      id={id}
      title={label}
      icon={<span style={{ fontSize: 14 }}>{cfg.icon}</span>}
      progress={data.progress || 0}
      processed={!!data.processed}
      error={data.error}
      selected={selected}
      accentColor={cfg.accentColor}
      helpText={cfg.helpText}
      algoSpec={cfg.algoSpec}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#fcd34d', display: 'block', marginBottom: 2 }}>Mode (Mod)</span>
        <select
          value={data.mode || 'encrypt'}
          onChange={onModeChange}
          style={{ width: '100%', padding: '2px', background: '#2c1a04', border: `1px solid ${cfg.accentColor}`, borderRadius: 4, color: '#fcd34d', fontSize: 10 }}
        >
          <option value="encrypt">Encrypt (Şifrele)</option>
          <option value="decrypt">Decrypt (Deşifre Et)</option>
        </select>
      </div>

      {label === 'Salsa20' && (
        <div style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 10, color: '#fcd34d', display: 'block', marginBottom: 2 }}>Stream Index</span>
          <input
            type="number"
            value={data.streamIndex || 0}
            onChange={onStreamIndexChange}
            min="0"
            style={{ width: '100%', padding: '2px 4px', background: '#2c1a04', border: `1px solid ${cfg.accentColor}`, borderRadius: 4, color: '#fcd34d', fontSize: 10 }}
          />
        </div>
      )}

      {/* Sockets previews */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 8, marginBottom: 8, borderLeft: `1px solid ${cfg.accentColor}44` }}>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• Key (Anahtar Girişi)</div>
        {hasNonce && <div style={{ fontSize: 9, color: '#94a3b8' }}>• Nonce (IV Girişi)</div>}
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• {isEncrypt ? 'Plaintext (Veri Girişi)' : 'Ciphertext (Şifreli Veri Girişi)'}</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#fcd34d', fontWeight: 600 }}>
          {isEncrypt ? 'Ciphertext (Çıktı)' : 'Plaintext (Çıktı)'}
        </span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #78350f', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#fbbf24', fontFamily: 'monospace' }}>
            {data.ciphertextOutput || '—'}
          </span>
        </div>
      </div>

      <Handle type="target" position={Position.Left} id="key" style={{ top: '25%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      {hasNonce && <Handle type="target" position={Position.Left} id="nonce" style={{ top: '45%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />}
      <Handle type="target" position={Position.Left} id="message" style={{ top: hasNonce ? '65%' : '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      
      <Handle type="source" position={Position.Right} id="output" style={{ top: '85%', width: 14, height: 14, background: '#fcd34d', borderColor: '#f39c12', borderWidth: 2 }} />
    </BaseNode>
  );
};

export const Rc4Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="RC4" />);
export const Chacha20Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="ChaCha20" />);
export const Salsa20Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="Salsa20" />);
export const Hc128Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="HC-128" />);
export const Hc256Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="HC-256" />);
export const RabbitNode = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="Rabbit" />);

export const A51Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="A5/1" />);
export const E0Node = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="E0" />);
export const TriviumNode = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="Trivium" />);
export const MickeyNode = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="Mickey 2.0" />);
export const GrainStreamNode = memo((props: NodeProps<Node<StreamCipherNodeData>>) => <StreamCipherNode {...props} label="Grain-Stream" />);


// ── EXTRA AEAD (ASCON, GIFT, ISAP, TINYJAMBU, ROMULUS, SCHWAEMM) ──

const ExtraAeadNode = ({ id, data, label, selected }: NodeProps<Node<ExtraAeadNodeData>> & { label: string }) => {
  const { updateNodeData } = useReactFlow();

  const onModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateNodeData(id, { mode: e.target.value as 'encrypt' | 'decrypt', processed: false, progress: 0 });
  };

  const isEncrypt = (data.mode || 'encrypt') === 'encrypt';

  // Bespoke configurations for AEAD
  const configMap: Record<string, { accentColor: string; icon: string; helpText: string; algoSpec: any }> = {
    'ASCON-80pq': {
      accentColor: '#8e44ad',
      icon: '🏺',
      helpText: 'ASCON-80pq — NIST Hafif Sıklet Kriptografi yarışmasının birincisi olan ASCON ailesinin, kuantum sonrası güvenliğe odaklanan 160-bit anahtarlı varyantı.',
      algoSpec: { type: 'Permutation AEAD', keySize: '160-bit (20 B)', nonceSize: '128-bit (16 B)', tagSize: '128-bit (16 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Associated Data)', required: false }], notes: ['NIST LWC yarışması kazananı', 'Sünger (sponge) yapısına ve SPN permütasyonuna dayanır', 'Kuantum sonrası (post-quantum) güvenliği hedefler'] }
    },
    'GIFT-COFB': {
      accentColor: '#e91e63',
      icon: '🎁',
      helpText: 'GIFT-COFB — GIFT-128 blok şifreleyicisine dayanan, donanım verimliliği yüksek NIST hafif sıklet AEAD adayı.',
      algoSpec: { type: 'Block-based AEAD', keySize: '128-bit (16 B)', nonceSize: '128-bit (16 B)', tagSize: '128-bit (16 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Ek Doğrulama)', required: false }], notes: ['GIFT-128 hafif blok şifresini çekirdek olarak kullanır', 'Geri beslemeli COFB modu ile çalışır', 'Donanım tasarım alanı son derece küçüktür'] }
    },
    'ISAP': {
      accentColor: '#9c27b0',
      icon: '🛡️',
      helpText: 'ISAP — Yan kanal (SCA) ve hata analiz saldırılarına karşı yüksek koruma sunan, e-mobilite ve akıllı kartlar için tasarlanmış hafif sıklet AEAD.',
      algoSpec: { type: 'SCA-Resistant AEAD', keySize: '128-bit (16 B)', nonceSize: '128-bit (16 B)', tagSize: '128-bit (16 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Ek Veri)', required: false }], notes: ['Ascon veya Keccak permütasyonları üzerine inşa edilebilir', 'Yan kanal saldırılarına (DPA) karşı donanımsal koruma gerektirmez', 'Otomatik sistemler ve otomotiv sektörü için idealdir'] }
    },
    'TinyJAMBU': {
      accentColor: '#ff5722',
      icon: '🎺',
      helpText: 'TinyJAMBU — Hafif sıklet bir permütasyon yapısı kullanan, son derece düşük donanım alanı kaplayan NIST hafif sıklet finalistlerinden biri.',
      algoSpec: { type: 'Permutation AEAD', keySize: '128, 192 veya 256 bit', nonceSize: '96-bit (12 B)', tagSize: '64-bit (8 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Ek Veri)', required: false }], notes: ['128-bit durumlu ultra-hafif permütasyon kullanır', 'NIST Hafif Sıklet Kriptografi yarışması finalisti', 'Düşük güç tüketimi gerektiren mikrodenetleyiciler için mükemmeldir'] }
    },
    'Romulus-N': {
      accentColor: '#673ab7',
      icon: '🏛️',
      helpText: 'Romulus-N — Skinny-128 blok şifreleyicisine ve donanımda kanıtlanabilir güvenlik özelliklerine sahip olan, NIST Hafif Sıklet Kriptografi yarışması finalisti.',
      algoSpec: { type: 'Block-based AEAD', keySize: '128-bit (16 B)', nonceSize: '128-bit (16 B)', tagSize: '128-bit (16 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Ek Veri)', required: false }], notes: ['Skinny-128-384 şifresini TBC (Tweakable Block Cipher) olarak kullanır', 'NIST LWC yarışması finalisti', 'Güvenlik kanıtları asgari hata sınırları ile formüle edilmiştir'] }
    },
    'Schwaemm': {
      accentColor: '#00bcd4',
      icon: '🍄',
      helpText: 'Schwaemm — Sparkle permütasyon ailesini kullanan, sünger (sponge) yapısına dayalı yüksek hızlı hafif sıklet AEAD şifreleyicisi.',
      algoSpec: { type: 'Sponge AEAD', keySize: '128-bit (16 B)', nonceSize: '128-bit (16 B)', tagSize: '128-bit (16 B)', category: 'AEAD', inputs: [{ name: 'Key', required: true }, { name: 'Nonce', required: true }, { name: 'Plaintext/Ciphertext', required: true }, { name: 'AD (Ek Veri)', required: false }], notes: ['Beetle sünger şemasının Sparkle permütasyonu ile birleşimidir', 'NIST Hafif Sıklet Kriptografi yarışması finalisti', 'ARX yapısıyla yazılım ve donanım dengesi sağlar'] }
    }
  };

  const cfg = configMap[label] || {
    accentColor: '#9b59b6',
    icon: '🛡️',
    helpText: 'Hafif Sıklet AEAD',
    algoSpec: { type: 'AEAD', keySize: 'Variable', nonceSize: 'Variable', tagSize: 'Variable', category: 'AEAD', inputs: [] }
  };

  return (
    <BaseNode
      id={id}
      title={label}
      icon={<span style={{ fontSize: 14 }}>{cfg.icon}</span>}
      progress={data.progress || 0}
      processed={!!data.processed}
      error={data.error}
      selected={selected}
      accentColor={cfg.accentColor}
      helpText={cfg.helpText}
      algoSpec={cfg.algoSpec}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#c084fc', display: 'block', marginBottom: 2 }}>Mode (Mod)</span>
        <select
          value={data.mode || 'encrypt'}
          onChange={onModeChange}
          style={{ width: '100%', padding: '2px', background: '#25162e', border: `1px solid ${cfg.accentColor}`, borderRadius: 4, color: '#e9d5ff', fontSize: 10 }}
        >
          <option value="encrypt">Encrypt (Şifrele)</option>
          <option value="decrypt">Decrypt (Deşifre Et)</option>
        </select>
      </div>

      {/* Inputs list preview */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 8, marginBottom: 8, borderLeft: `1px solid ${cfg.accentColor}44` }}>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• Key (Anahtar Girişi)</div>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• Nonce (IV Girişi)</div>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• {isEncrypt ? 'Plaintext (Veri Girişi)' : 'Ciphertext (Şifreli Veri)'}</div>
        <div style={{ fontSize: 9, color: '#94a3b8' }}>• AD (Ek Doğrulama Verisi — İsteğe bağlı)</div>
        {!isEncrypt && <div style={{ fontSize: 9, color: '#fca5a5' }}>• Tag (Etiket Girişi)</div>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {isEncrypt ? (
          <>
            <span style={{ fontSize: 10, color: '#c084fc', fontWeight: 600 }}>Ciphertext (Çıktı)</span>
            <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #581c87', minHeight: 22, wordBreak: 'break-all' }}>
              <span style={{ fontSize: 10, color: '#d8b4fe', fontFamily: 'monospace' }}>{data.ciphertextOutput || '—'}</span>
            </div>
            <span style={{ fontSize: 10, color: '#c084fc', fontWeight: 600, marginTop: 4 }}>Tag Output (Etiket)</span>
            <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #581c87', minHeight: 22, wordBreak: 'break-all' }}>
              <span style={{ fontSize: 10, color: '#d8b4fe', fontFamily: 'monospace' }}>{data.tagOutput || '—'}</span>
            </div>
          </>
        ) : (
          <>
            <span style={{ fontSize: 10, color: '#c084fc', fontWeight: 600 }}>Plaintext (Çıktı)</span>
            <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #581c87', minHeight: 22, wordBreak: 'break-all' }}>
              <span style={{ fontSize: 10, color: '#d8b4fe', fontFamily: 'monospace' }}>{data.plaintextOutput || '—'}</span>
            </div>
          </>
        )}
      </div>

      <Handle type="target" position={Position.Left} id="key" style={{ top: '15%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="target" position={Position.Left} id="nonce" style={{ top: '32%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="target" position={Position.Left} id={isEncrypt ? 'plaintext' : 'ciphertext'} style={{ top: '49%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="target" position={Position.Left} id="ad" style={{ top: '66%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      {!isEncrypt && <Handle type="target" position={Position.Left} id="tag" style={{ top: '83%', width: 10, height: 10, background: '#fca5a5', borderColor: '#ef4444' }} />}

      {isEncrypt ? (
        <>
          <Handle type="source" position={Position.Right} id="ciphertext" style={{ top: '35%', width: 14, height: 14, background: '#d8b4fe', borderColor: '#9b59b6', borderWidth: 2 }} />
          <Handle type="source" position={Position.Right} id="tag" style={{ top: '75%', width: 14, height: 14, background: '#d8b4fe', borderColor: '#9b59b6', borderWidth: 2 }} />
        </>
      ) : (
        <Handle type="source" position={Position.Right} id="plaintext" style={{ top: '50%', width: 14, height: 14, background: '#d8b4fe', borderColor: '#9b59b6', borderWidth: 2 }} />
      )}
    </BaseNode>
  );
};

export const AsconNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="ASCON-80pq" />);
export const GiftCofbNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="GIFT-COFB" />);
export const IsapNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="ISAP" />);

export const TinyjambuNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="TinyJAMBU" />);
export const RomulusNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="Romulus-N" />);
export const SchwaemmNode = memo((props: NodeProps<Node<ExtraAeadNodeData>>) => <ExtraAeadNode {...props} label="Schwaemm" />);


// ── ESCH HASH ──

const EschNode = ({ id, data, selected }: NodeProps<Node<any>>) => {
  const { updateNodeData } = useReactFlow();

  const onVariantChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateNodeData(id, { variant: e.target.value as 'esch256' | 'esch384', processed: false, progress: 0 });
  };

  return (
    <BaseNode
      id={id}
      title="Esch Hash"
      icon={<span style={{ fontSize: 14 }}>🧪</span>}
      progress={data.progress || 0}
      processed={!!data.processed}
      error={data.error}
      selected={selected}
      accentColor="#00d2d3"
      helpText="Esch — Sparkle permütasyon ailesini temel alan, yüksek güvenlik ve hız sağlayan sünger yapılı hafif sıklet özet (hash) fonksiyonu."
      algoSpec={{ type: 'Sponge Hash', keySize: 'Yok', nonceSize: 'Yok', tagSize: '256 veya 384 bit', category: 'Hash', inputs: [{ name: 'Message (Mesaj Girişi)', required: true }], notes: ['NIST Hafif Sıklet Kriptografi yarışması finalisti', 'Esch-256 (32 byte) ve Esch-384 (48 byte) varyantları mevcuttur', 'Ultra hızlı ARX tabanlı Sparkle permütasyonuna dayanır'] }}
    >
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#00d2d3', display: 'block', marginBottom: 2 }}>Variant (Varyant)</span>
        <select
          value={data.variant || 'esch256'}
          onChange={onVariantChange}
          style={{ width: '100%', padding: '2px', background: '#002525', border: '1px solid #00d2d3', borderRadius: 4, color: '#e0ffff', fontSize: 10 }}
        >
          <option value="esch256">Esch-256 (32 Byte Çıktı)</option>
          <option value="esch384">Esch-384 (48 Byte Çıktı)</option>
        </select>
      </div>

      <div style={{ paddingLeft: 18, marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#f8fafc', fontFamily: 'monospace', fontWeight: 600 }}>Message</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#00d2d3', fontWeight: 600 }}>Hash Output (Özet Çıktısı)</span>
        <div style={{ background: '#00000040', padding: '5px 7px', borderRadius: 4, border: '1px solid #008b8b', minHeight: 22, wordBreak: 'break-all' }}>
          <span style={{ fontSize: 10, color: '#48dbfb', fontFamily: 'monospace' }}>
            {data.hashOutput || '—'}
          </span>
        </div>
      </div>

      <Handle type="target" position={Position.Left} id="message" style={{ top: '55%', width: 10, height: 10, background: '#f8fafc', borderColor: '#94a3b8' }} />
      <Handle type="source" position={Position.Right} id="hash" style={{ top: '85%', width: 14, height: 14, background: '#a0eef0', borderColor: '#00d2d3', borderWidth: 2 }} />
    </BaseNode>
  );
};

export const EschHashNode = memo(EschNode);
