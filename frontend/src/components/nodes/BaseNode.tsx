import React, { useState } from 'react';
import { X, Minus, HelpCircle, ChevronDown, Key, Hash, Shield, Layers, Info, AlertTriangle } from 'lucide-react';
import { useReactFlow } from '@xyflow/react';

export interface AlgoSpec {
  type: string;          // e.g. "Stream Cipher", "Sponge-based AEAD"
  keySize: string;       // e.g. "128-bit (16 bytes)"
  nonceSize: string;
  tagSize: string;
  category: string;      // e.g. "AEAD", "Hash"
  padding?: string;      // padding info
  inputs: { name: string; required: boolean; note?: string }[];
  notes?: string[];
}

interface BaseNodeProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  progress: number;
  processed: boolean;
  error?: string;
  selected?: boolean;
  accentColor?: string;
  helpText?: string;
  algoSpec?: AlgoSpec;
  minWidth?: number;
  children: React.ReactNode;
}

export function BaseNode({
  id,
  title,
  icon,
  progress,
  processed,
  error,
  selected,
  accentColor = '#4a7a4a',
  helpText,
  algoSpec,
  minWidth = 260,
  children,
}: BaseNodeProps) {
  const { deleteElements } = useReactFlow();
  const [collapsed, setCollapsed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const progressColor = error ? '#ef4444' : processed ? '#22c55e' : '#3a5a3a';

  const handleDelete = () => {
    deleteElements({ nodes: [{ id }] });
  };

  return (
    <div
      style={{
        minWidth,
        background: '#263326',
        border: `2px solid ${selected ? '#86efac' : accentColor}`,
        borderRadius: 10,
        boxShadow: selected
          ? `0 0 0 1px #86efac, 0 8px 32px rgba(0,0,0,0.7)`
          : `0 4px 24px rgba(0,0,0,0.6)`,
        position: 'relative',
        overflow: 'visible',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: accentColor,
          borderRadius: '8px 8px 0 0',
          minHeight: 34,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{ color: 'rgba(255,255,255,0.9)', flexShrink: 0, display: 'flex' }}>{icon}</span>
          <span style={{ color: '#fff', fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {title}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <HeaderBtn title="Algorithm Info" onClick={() => setShowHelp(v => !v)}>
            <HelpCircle size={12} />
          </HeaderBtn>
          <HeaderBtn title={collapsed ? 'Expand' : 'Minimize'} onClick={() => setCollapsed(v => !v)}>
            {collapsed ? <ChevronDown size={12} /> : <Minus size={12} />}
          </HeaderBtn>
          <HeaderBtn title="Delete node" onClick={handleDelete} danger>
            <X size={12} />
          </HeaderBtn>
        </div>
      </div>

      {/* Help Panel */}
      {showHelp && (
        <div
          style={{
            position: 'absolute',
            top: 38,
            right: 0,
            zIndex: 50,
            width: 320,
            background: '#0f1a0f',
            border: `1px solid ${accentColor}`,
            borderRadius: 10,
            boxShadow: '0 12px 40px rgba(0,0,0,0.8)',
            overflow: 'hidden',
          }}
        >
          {/* Panel Header */}
          <div style={{ background: accentColor + '33', borderBottom: `1px solid ${accentColor}44`, padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={13} color={accentColor} />
              <span style={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>{title}</span>
              {algoSpec && (
                <span style={{ background: accentColor + '44', color: accentColor, fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 10, letterSpacing: '0.05em' }}>
                  {algoSpec.category}
                </span>
              )}
            </div>
            <button onClick={() => setShowHelp(false)} style={{ color: '#6a8a6a', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
              <X size={12} />
            </button>
          </div>

          <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>

            {/* Description */}
            {helpText && (
              <p style={{ color: '#9ab89a', fontSize: 11, lineHeight: 1.65, margin: 0 }}>
                {helpText}
              </p>
            )}

            {/* Specs Grid */}
            {algoSpec && (
              <>
                <div style={{ borderTop: `1px solid ${accentColor}22`, paddingTop: 8 }}>
                  <div style={{ color: accentColor, fontSize: 10, fontWeight: 700, marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Teknik Gereksinimler
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <SpecBadge icon={<Key size={10} />} label="Anahtar" value={algoSpec.keySize} color="#c4b5fd" />
                    <SpecBadge icon={<Layers size={10} />} label="Nonce/IV" value={algoSpec.nonceSize} color="#93c5fd" />
                    <SpecBadge icon={<Shield size={10} />} label="Tag" value={algoSpec.tagSize} color="#6ee7b7" />
                    <SpecBadge icon={<Hash size={10} />} label="Yapı" value={algoSpec.type} color="#fbbf24" />
                  </div>
                </div>

                {/* Padding info */}
                {algoSpec.padding && (
                  <div style={{ background: '#1a2a1a', border: '1px solid #2a4a2a', borderRadius: 6, padding: '6px 8px', display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <AlertTriangle size={11} color="#fbbf24" style={{ flexShrink: 0, marginTop: 1 }} />
                    <span style={{ color: '#fde68a', fontSize: 10, lineHeight: 1.5 }}><b>Padding:</b> {algoSpec.padding}</span>
                  </div>
                )}

                {/* Required Inputs */}
                <div style={{ borderTop: `1px solid ${accentColor}22`, paddingTop: 8 }}>
                  <div style={{ color: accentColor, fontSize: 10, fontWeight: 700, marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Bağlantı Gereksinimleri
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {algoSpec.inputs.map(inp => (
                      <div key={inp.name} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 10 }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: inp.required ? '#4ade80' : '#fbbf24', flexShrink: 0, marginTop: 2, display: 'inline-block' }} />
                        <div>
                          <span style={{ color: inp.required ? '#86efac' : '#fde68a', fontWeight: 700 }}>{inp.name}</span>
                          <span style={{ color: inp.required ? '' : '#f59e0b' }}>{inp.required ? '' : ' (isteğe bağlı)'}</span>
                          {inp.note && <span style={{ color: '#6a8a6a', marginLeft: 4 }}>— {inp.note}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                {algoSpec.notes && algoSpec.notes.length > 0 && (
                  <div style={{ borderTop: `1px solid ${accentColor}22`, paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {algoSpec.notes.map((n, i) => (
                      <div key={i} style={{ display: 'flex', gap: 6, fontSize: 10, color: '#8a9a8a', lineHeight: 1.5 }}>
                        <span style={{ color: accentColor, flexShrink: 0 }}>•</span>
                        <span>{n}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Collapsible body */}
      {!collapsed && (
        <>
          <div style={{ padding: '10px 12px 6px' }}>{children}</div>

          {/* Progress bar */}
          <div style={{ padding: '4px 12px 10px' }}>
            {error && (
              <p style={{ color: '#f87171', fontSize: 10, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {error}
              </p>
            )}
            <div style={{ width: '100%', height: 16, borderRadius: 4, overflow: 'hidden', background: '#1a2a1a', border: '1px solid #3a5a3a' }}>
              <div
                style={{
                  width: `${progress}%`,
                  height: '100%',
                  background: progressColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  transition: 'width 0.5s ease',
                  minWidth: progress > 0 ? 28 : 0,
                }}
              >
                {progress > 15 ? `${progress}%` : ''}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Collapsed: slim progress line */}
      {collapsed && (
        <div style={{ height: 3, background: progressColor, borderRadius: '0 0 8px 8px', opacity: 0.8 }} />
      )}
    </div>
  );
}

function SpecBadge({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div style={{ background: '#1a2a1a', border: `1px solid ${color}22`, borderRadius: 6, padding: '5px 7px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: color, marginBottom: 2 }}>
        {icon}
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      </div>
      <div style={{ color: '#d1d5db', fontSize: 10, fontFamily: 'monospace', fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function HeaderBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? (danger ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.15)') : 'transparent',
        border: 'none',
        cursor: 'pointer',
        color: hover && danger ? '#fca5a5' : 'rgba(255,255,255,0.8)',
        padding: '3px 4px',
        borderRadius: 4,
        display: 'flex',
        alignItems: 'center',
        transition: 'background 0.15s, color 0.15s',
      }}
    >
      {children}
    </button>
  );
}
