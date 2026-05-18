import { useState } from 'react';
import { PaletteItem } from '../../types/nodes';
import { ToolItem } from './ToolItem';

// ── Palette items ────────────────────────────────────────────────────────────

const IO_ITEMS: PaletteItem[] = [
  { nodeType: 'inputNode',      label: 'Text Input',      description: 'Plaintext or hex data source', icon: '📄', color: '#4a9a7a' },
  { nodeType: 'outputNode',     label: 'AEAD Output',     description: 'Display ciphertext & tag',     icon: '🖥️', color: '#f87171' },
  { nodeType: 'hashOutputNode', label: 'Hash Output',     description: 'Display hash result',          icon: '#️⃣', color: '#0ea5e9' },
];

const AEAD_ITEMS: PaletteItem[] = [
  { nodeType: 'keyNode',              label: 'Key / IV',           description: '128-bit key + 96-bit nonce',         icon: '🔑', color: '#a78bfa' },
  { nodeType: 'grain128Node',         label: 'GRAIN-128 AEAD',     description: 'Stream cipher w/ auth tag',          icon: '⚙️', color: '#86efac' },
  { nodeType: 'xoodyakNode',          label: 'XOODYAK AEAD',       description: 'Lightweight permutation AEAD',       icon: '🌀', color: '#93c5fd' },
  { nodeType: 'xoodyakHashNode',      label: 'XOODYAK HASH',       description: 'Lightweight Hash (256-bit)',         icon: '#️⃣', color: '#38bdf8' },
  { nodeType: 'elephantNode',         label: 'ELEPHANT AEAD',      description: 'Lightweight AEAD (Elephant)',        icon: '🐘', color: '#10b981' },
  { nodeType: 'photonBeetleNode',     label: 'PHOTON-BEETLE',      description: 'Lightweight AEAD (Photon-Beetle)',   icon: '🪲', color: '#ef4444' },
  { nodeType: 'photonBeetleHashNode', label: 'PHOTON-BEETLE HASH', description: 'Lightweight Hash (Photon-Beetle)',   icon: '🪲#️⃣', color: '#f43f5e' },
  { nodeType: 'asconNode',            label: 'ASCON-80pq',         description: 'NIST Standard Lightweight AEAD',     icon: '🏆', color: '#9b59b6' },
  { nodeType: 'giftCofbNode',         label: 'GIFT-COFB',          description: 'High-performance Lightweight AEAD',  icon: '🎁', color: '#8e44ad' },
  { nodeType: 'isapNode',             label: 'ISAP',               description: 'Side-channel resistant AEAD',        icon: '🛡️', color: '#2980b9' },
  { nodeType: 'tinyjambuNode',        label: 'TinyJAMBU',          description: 'NIST Lightweight AEAD Finalist',     icon: '🔬', color: '#a8a5e6' },
  { nodeType: 'romulusNode',          label: 'Romulus-N',          description: 'Skinny-based Lightweight AEAD',       icon: '🔱', color: '#c5e6a5' },
  { nodeType: 'schwaemmNode',         label: 'Schwaemm',           description: 'Sparkle-based Lightweight AEAD',       icon: '⚡', color: '#e6a5a8' },
  { nodeType: 'eschNode',             label: 'Esch Hash',          description: 'Sparkle-based Lightweight Hash',       icon: '❇️', color: '#a5e6e3' },
];

const STREAM_CIPHER_ITEMS: PaletteItem[] = [
  { nodeType: 'chacha20Node', label: 'ChaCha20', description: 'Modern Stream Cipher',          icon: '⚡', color: '#f1c40f' },
  { nodeType: 'salsa20Node',  label: 'Salsa20',  description: 'Fast Stream Cipher (256-bit)',  icon: '🔥', color: '#e67e22' },
  { nodeType: 'hc128Node',    label: 'HC-128',   description: 'High-speed Stream Cipher',      icon: '🏎️', color: '#e74c3c' },
  { nodeType: 'hc256Node',    label: 'HC-256',   description: '256-bit High-speed Stream',     icon: '🚀', color: '#c0392b' },
  { nodeType: 'rabbitNode',   label: 'Rabbit',   description: 'Lightweight & Efficient',       icon: '🐇', color: '#2ecc71' },
  { nodeType: 'rc4Node',      label: 'RC4',      description: 'Classic Stream Cipher',         icon: '⏳', color: '#7f8c8d' },
  { nodeType: 'a51Node',         label: 'A5/1',     description: 'GSM mobile stream cipher',      icon: '📱', color: '#f39c12' },
  { nodeType: 'e0Node',          label: 'E0',       description: 'Bluetooth stream cipher',       icon: '🦷', color: '#e67e22' },
  { nodeType: 'triviumNode',     label: 'Trivium',  description: 'eSTREAM portfolio stream cipher',icon: '📐', color: '#e74c3c' },
  { nodeType: 'mickeyNode',      label: 'Mickey 2.0',description: 'Hardware-oriented stream cipher',icon: '🐭', color: '#c0392b' },
  { nodeType: 'grainStreamNode', label: 'Grain-Stream',description: 'Grain portfolio stream cipher',icon: '🌾', color: '#2ecc71' },
];

const SBOX_ITEMS: PaletteItem[] = [
  { nodeType: 'sboxNode',         label: 'S-Box Substitution', description: 'Apply S-Box to input',          icon: '📦', color: '#d946ef' },
  { nodeType: 'sboxAnalyzerNode', label: 'S-Box Analyzer 🔍',  description: 'Computes 42 SageMath features', icon: '📊', color: '#f59e0b' },
];

const CRYPTO_HASH_ITEMS: PaletteItem[] = [
  { nodeType: 'tigerNode',    label: 'TIGER',    description: 'Tiger-192 Hash (64-bit optimized)',    icon: '🐯', color: '#f97316' },
  { nodeType: 'whirlpoolNode',label: 'WHIRLPOOL',description: 'Whirlpool-512 Hash (ISO standard)',    icon: '🌀', color: '#8b5cf6' },
  { nodeType: 'snefruNode',   label: 'SNEFRU',   description: 'Snefru-2 Hash (128/256-bit)',          icon: '❄️', color: '#06b6d4' },
  { nodeType: 'havalNode',    label: 'HAVAL',    description: 'HAVAL Hash (128-256 bit, 3-5 passes)', icon: '📐', color: '#eab308' },
  { nodeType: 'streebogNode', label: 'STREEBOG', description: 'GOST R 34.11-2012 (256/512-bit)',      icon: '🇷🇺', color: '#dc2626' },
];

const PASSWORD_HASH_ITEMS: PaletteItem[] = [
  { nodeType: 'passwordHashNode', label: 'BCRYPT / SCRYPT / ARGON2', description: 'Password hashing functions', icon: '🔒', color: '#7c3aed' },
];

const NON_CRYPTO_ITEMS: PaletteItem[] = [
  { nodeType: 'nonCryptoHashNode', label: 'MURMURHASH / CITYHASH / XXHASH', description: 'Fast non-cryptographic hashes', icon: '⚡', color: '#16a34a' },
];

const GROUP_A_HASH_ITEMS: PaletteItem[] = [
  { nodeType: 'md5Node',       label: 'MD5',        description: 'MD5 Hash (128-bit)',            icon: '🛡️', color: '#ef4444' },
  { nodeType: 'sha1Node',      label: 'SHA-1',      description: 'SHA-1 Hash (160-bit)',          icon: '🔐', color: '#f59e0b' },
  { nodeType: 'sha2Node',      label: 'SHA-2',      description: 'SHA-2 Family (224-512 bit)',    icon: '🔒', color: '#10b981' },
  { nodeType: 'sha3Node',      label: 'SHA-3',      description: 'SHA-3 Family (Keccak)',         icon: '🧊', color: '#3b82f6' },
  { nodeType: 'blake2Node',    label: 'BLAKE2',     description: 'BLAKE2b / BLAKE2s Hash',        icon: '🚀', color: '#06b6d4' },
  { nodeType: 'ripemd160Node', label: 'RIPEMD-160', description: 'RIPEMD-160 Hash',               icon: '🇪🇺', color: '#d946ef' },
  { nodeType: 'gostNode',      label: 'GOST HASH',  description: 'GOST 34.11-94 & Streebog',      icon: '🇷🇺', color: '#e11d48' },
];

// ── Accordion segment ────────────────────────────────────────────────────────

interface SegmentProps {
  title: string;
  items: PaletteItem[];
  color: string;
  defaultOpen?: boolean;
}

function SidebarSegment({ title, items, color, defaultOpen = false }: SegmentProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ borderBottom: '1px solid #1e2e1e' }}>
      {/* Segment header */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '6px 12px', background: 'transparent', border: 'none', cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color }}>
          {title}
        </span>
        <span style={{ fontSize: 11, color, transition: 'transform 0.2s', display: 'inline-block', transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>
          ▶
        </span>
      </button>

      {/* Items */}
      {open && (
        <div style={{ padding: '0 8px 8px 8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {items.map(item => (
            <ToolItem key={item.nodeType} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Sidebar ──────────────────────────────────────────────────────────────────

export function Sidebar() {
  return (
    <div
      className="flex flex-col h-full select-none"
      style={{ width: 235, background: '#111611', borderRight: '1px solid #2a3a2a', flexShrink: 0, overflowY: 'auto', overflowX: 'hidden' }}
    >
      {/* Header */}
      <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid #2a3a2a', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20 }}>🔐</span>
          <div>
            <h1 style={{ margin: 0, fontSize: 13, fontWeight: 800, color: '#fff', letterSpacing: '0.05em' }}>KriptoFlow</h1>
            <p style={{ margin: 0, fontSize: 10, color: '#4a7a4a' }}>Crypto Algorithm Editor</p>
          </div>
        </div>
      </div>

      {/* Segments */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <SidebarSegment title="I / O" items={IO_ITEMS} color="#4a9a7a" defaultOpen={true} />
        <SidebarSegment title="Lightweight AEAD" items={AEAD_ITEMS} color="#86efac" defaultOpen={true} />
        <SidebarSegment title="Stream Ciphers" items={STREAM_CIPHER_ITEMS} color="#f1c40f" defaultOpen={true} />
        <SidebarSegment title="S-Box Analysis" items={SBOX_ITEMS} color="#d946ef" defaultOpen={false} />
        <SidebarSegment title="Standard Hash Functions" items={GROUP_A_HASH_ITEMS} color="#3b82f6" defaultOpen={true} />
        <SidebarSegment title="Cryptographic Hash" items={CRYPTO_HASH_ITEMS} color="#f97316" defaultOpen={false} />
        <SidebarSegment title="Password Hashing" items={PASSWORD_HASH_ITEMS} color="#7c3aed" defaultOpen={false} />
        <SidebarSegment title="Non-Crypto Hash" items={NON_CRYPTO_ITEMS} color="#16a34a" defaultOpen={false} />
      </div>

      {/* Footer */}
      <div style={{ padding: '8px 12px', borderTop: '1px solid #1e2e1e', flexShrink: 0 }}>
        <div style={{ background: '#1a2a1a', border: '1px solid #2a4a2a', borderRadius: 8, padding: '8px 10px' }}>
          <p style={{ margin: '0 0 4px', fontSize: 10, color: '#4ade80', fontWeight: 700 }}>Nasıl kullanılır?</p>
          <ol style={{ margin: 0, paddingLeft: 14, fontSize: 10, color: '#4a7a4a', lineHeight: 1.6 }}>
            <li>Araçları canvas'a sürükle</li>
            <li>Handle'lara tıklayarak bağla</li>
            <li><strong style={{ color: '#4ade80' }}>▶ Run</strong> butonuna bas</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
