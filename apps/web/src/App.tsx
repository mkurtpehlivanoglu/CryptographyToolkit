
import {
  addEdge,
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react'
import type { ComponentType } from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { Connection, Edge, Node, NodeProps } from '@xyflow/react'
import type { DragEvent } from 'react'
import { BLOCK_CATALOG, createBlock } from '../../../packages/blocks/src'
import type { BlockType, WorkflowBlock, WorkflowEdge } from '../../../packages/core/src'
import { executeWorkflow } from '../../../packages/runtime/src'
import './App.css'
import '@xyflow/react/dist/style.css'

const ALGO_COLORS: Record<string, string> = {
  'text-input': 'gray', 'ad-input': 'gray', 'key-input': 'gray',
  'nonce-input': 'gray', 'iv-input': 'gray', 'padding': 'gray', 'output': 'gray',
  'photon-encrypt': 'teal',
  'elephant160-encrypt': 'violet', 'elephant176-encrypt': 'violet', 'elephant200-encrypt': 'violet',
  'tinyjambu128-encrypt': 'amber', 'tinyjambu192-encrypt': 'amber', 'tinyjambu256-encrypt': 'amber',
  'romulus-n-encrypt': 'emerald', 'romulus-t-encrypt': 'emerald', 'romulus-m-encrypt': 'emerald',
  'schwaemm128128-encrypt': 'rose', 'schwaemm192192-encrypt': 'rose',
  'schwaemm256128-encrypt': 'rose', 'schwaemm256256-encrypt': 'rose', 'esch-hash': 'rose',
  'grain-stream': 'sky',
  'mickey20-stream': 'indigo',
  'trivium-stream': 'fuchsia',
  'e0-stream': 'cyan',
  'a51-stream': 'orange',
  'whirlpool-hash': 'purple', 'tiger-hash': 'purple', 'snefru-hash': 'purple',
  'haval-hash': 'purple', 'streebog-hash': 'purple', 'bcrypt-hash': 'purple',
  'scrypt-hash': 'purple', 'argon2-hash': 'purple', 'murmur-hash': 'purple',
  'city-hash': 'purple', 'xx-hash': 'purple',
}

type PaletteFamily = { label: string; color: string; types: BlockType[] }

type PaletteNode =
  | { kind: 'group'; label: string; color: string; types: BlockType[] }
  | { kind: 'aead'; label: string; color: string; families: PaletteFamily[] }

/** Top-level palette: Inputs, AEAD (nested families), Stream Ciphers. */
const PALETTE_TREE: PaletteNode[] = [
  {
    kind: 'group',
    label: 'Inputs & Output',
    color: 'gray',
    types: ['text-input', 'ad-input', 'key-input', 'nonce-input', 'iv-input', 'padding', 'output'],
  },
  {
    kind: 'aead',
    label: 'AEAD',
    color: 'slate',
    families: [
      { label: 'PHOTON-Beetle', color: 'teal', types: ['photon-encrypt'] },
      {
        label: 'Elephant',
        color: 'violet',
        types: ['elephant160-encrypt', 'elephant176-encrypt', 'elephant200-encrypt'],
      },
      {
        label: 'TinyJAMBU',
        color: 'amber',
        types: ['tinyjambu128-encrypt', 'tinyjambu192-encrypt', 'tinyjambu256-encrypt'],
      },
      {
        label: 'Romulus',
        color: 'emerald',
        types: ['romulus-n-encrypt', 'romulus-t-encrypt', 'romulus-m-encrypt'],
      },
      {
        label: 'SPARKLE',
        color: 'rose',
        types: [
          'schwaemm128128-encrypt',
          'schwaemm192192-encrypt',
          'schwaemm256128-encrypt',
          'schwaemm256256-encrypt',
          'esch-hash',
        ],
      },
    ],
  },
  {
    kind: 'group',
    label: 'Stream Ciphers',
    color: 'sky',
    types: ['grain-stream', 'mickey20-stream', 'trivium-stream', 'e0-stream', 'a51-stream'],
  },
  {
    kind: 'aead',
    label: 'Hash Functions',
    color: 'purple',
    families: [
      {
        label: 'Cryptographic Hash',
        color: 'purple',
        types: ['whirlpool-hash', 'tiger-hash', 'snefru-hash', 'haval-hash', 'streebog-hash'] as BlockType[],
      },
      {
        label: 'Password Hashing',
        color: 'purple',
        types: ['bcrypt-hash', 'scrypt-hash', 'argon2-hash'] as BlockType[],
      },
      {
        label: 'Non-Cryptographic Hash',
        color: 'purple',
        types: ['murmur-hash', 'city-hash', 'xx-hash'] as BlockType[],
      },
    ],
  },
]

function catalogItemsForGroup(types: BlockType[], q: string) {
  const query = q.trim().toLowerCase()
  return BLOCK_CATALOG.filter(
    (item) =>
      types.includes(item.type) &&
      (!query || item.name.toLowerCase().includes(query) || item.type.toLowerCase().includes(query)),
  )
}

function App() {
  return (
    <ReactFlowProvider>
      <WorkflowEditor />
    </ReactFlowProvider>
  )
}

type NoncryptoConfig = {
  algo: 'murmur' | 'city' | 'xx'
  bits: '32' | '64' | '128'
  seed: string
}

type PasshashConfig = {
  cost: string
  N: string
  r: string
  p: string
  memory: string
  iterations: string
  parallelism: string
}

type TigerConfig = {
  bits: '128' | '160' | '192'
}

type BlockNodeData = {
  label: string
  value: string
  blockType: WorkflowBlock['type']
  noncrypto?: NoncryptoConfig
  passhash?: PasshashConfig
  tiger?: TigerConfig
  onValueChange: (id: string, value: string) => void
  onNoncryptoChange: (id: string, cfg: NoncryptoConfig) => void
  onPasshashChange: (id: string, cfg: PasshashConfig) => void
  onTigerChange: (id: string, cfg: TigerConfig) => void
  onDelete: (id: string) => void
}

type FlowNode = Node<BlockNodeData, 'blockNode'>

function WorkflowEditor() {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const { screenToFlowPosition } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [blocks, setBlocks] = useState<WorkflowBlock[]>([])
  const [logs, setLogs] = useState<string[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(['Inputs & Output']))
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const graph = useMemo(
    () => ({
      blocks,
      edges: edges.map(
        (edge): WorkflowEdge => ({
          id: edge.id,
          from: edge.source,
          to: edge.target,
        }),
      ),
    }),
    [blocks, edges],
  )

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((currentEdges) =>
        addEdge(
          {
            ...params,
            type: 'smoothstep',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { strokeWidth: 2 },
          },
          currentEdges,
        ),
      )
    },
    [setEdges],
  )

  const removeBlock = useCallback(
    (nodeId: string) => {
      setBlocks((current) => current.filter((b) => b.id !== nodeId))
      setNodes((current) => current.filter((n) => n.id !== nodeId))
      setEdges((current) => current.filter((e) => e.source !== nodeId && e.target !== nodeId))
    },
    [setBlocks, setNodes, setEdges],
  )

  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/toolkit-node-type') as WorkflowBlock['type']
      if (!type) return

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      const block = createBlock(type, `${type}-${Date.now()}`)
      const node: FlowNode = {
        id: block.id,
        type: 'blockNode',
        position,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: block.name,
          value: '',
          blockType: block.type,
          noncrypto: NON_CRYPTO_TYPES.includes(block.type)
            ? { algo: 'murmur', bits: '32', seed: '0' }
            : undefined,
          passhash: PASS_HASH_TYPES.includes(block.type)
            ? { cost: '12', N: '16384', r: '8', p: '1', memory: '65536', iterations: '3', parallelism: '1' }
            : undefined,
          tiger: block.type === 'tiger-hash' ? { bits: '192' } : undefined,
          onValueChange: (nodeId, value) => {
            setBlocks((cb) => cb.map((b) => b.id === nodeId ? { ...b, data: { ...b.data, value } } : b))
            setNodes((cn) => cn.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, value } } : n))
          },
          onNoncryptoChange: (nodeId, cfg) => {
            setBlocks((cb) => cb.map((b) => b.id === nodeId ? { ...b, data: { ...b.data, noncrypto: cfg } } : b))
            setNodes((cn) => cn.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, noncrypto: cfg } } : n))
          },
          onPasshashChange: (nodeId, cfg) => {
            setBlocks((cb) => cb.map((b) => b.id === nodeId ? { ...b, data: { ...b.data, passhash: cfg } } : b))
            setNodes((cn) => cn.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, passhash: cfg } } : n))
          },
          onTigerChange: (nodeId, cfg) => {
            setBlocks((cb) => cb.map((b) => b.id === nodeId ? { ...b, data: { ...b.data, tiger: cfg } } : b))
            setNodes((cn) => cn.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, tiger: cfg } } : n))
          },
          onDelete: removeBlock,
        },
      }

      setBlocks((currentBlocks) => [...currentBlocks, block])
      setNodes((currentNodes) => [...currentNodes, node])
    },
    [screenToFlowPosition, setNodes, removeBlock],
  )

  const runFlow = useCallback(async () => {
    setIsRunning(true)
    try {
      const result = await executeWorkflow(graph)
      setLogs(result)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setLogs([`workflow failed: ${message}`])
    } finally {
      setIsRunning(false)
    }
  }, [graph])

  const toggleGroup = useCallback((label: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }, [])

  const nodeTypes = useMemo(
    () => ({ blockNode: BlockNode as ComponentType<NodeProps<FlowNode>> }),
    [],
  )

  return (
    <div className="page">
      <header>
        <h1>Lightweight AEAD Workflow Builder</h1>
        <p>AEAD aileleri ve Stream Ciphers (Grain, Mickey 2.0, Trivium, E0, A5/1). Key / IV veya Nonce / Text ile bağlayıp çalıştırın.</p>
      </header>

      <section className="layout">
        <aside className="panel palette">
          <div className="palette-header">
            <h2>Node Palette</h2>
            <button
              type="button"
              className={`palette-search-btn${searchOpen ? ' active' : ''}`}
              aria-label="Ara"
              onClick={() => {
                setSearchOpen((o) => !o)
                setSearchQuery('')
              }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="6.5" cy="6.5" r="4.5" />
                <line x1="10.5" y1="10.5" x2="14" y2="14" />
              </svg>
            </button>
          </div>

          {searchOpen && (
            <input
              autoFocus
              className="palette-search-input"
              placeholder="node ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          )}

          {PALETTE_TREE.map((node) => {
            const q = searchQuery.trim().toLowerCase()

            if (node.kind === 'group') {
              const items = catalogItemsForGroup(node.types, q)
              if (items.length === 0) return null
              const isOpen = q ? true : openGroups.has(node.label)
              return (
                <div key={node.label} className="palette-group">
                  <button
                    type="button"
                    className="palette-group-header"
                    onClick={() => {
                      if (!q) toggleGroup(node.label)
                    }}
                    aria-expanded={isOpen}
                  >
                    <span className={`group-dot algo-dot-${node.color}`} />
                    <span className="group-label">{node.label}</span>
                    <span className="group-chevron">{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div className="palette-group-items">
                      {items.map((item) => (
                        <PaletteItem
                          key={item.type}
                          type={item.type}
                          name={item.name}
                          color={ALGO_COLORS[item.type] ?? node.color}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )
            }

            const folderKey = node.label
            const nestedWithItems = node.families
              .map((fam) => ({
                ...fam,
                items: catalogItemsForGroup(fam.types, q),
              }))
              .filter((fam) => fam.items.length > 0)
            if (nestedWithItems.length === 0) return null

            const folderOpen = q ? true : openGroups.has(folderKey)
            return (
              <div key={folderKey} className="palette-folder">
                <button
                  type="button"
                  className="palette-folder-header"
                  onClick={() => {
                    if (!q) toggleGroup(folderKey)
                  }}
                  aria-expanded={folderOpen}
                >
                  <span className={`group-dot algo-dot-${node.color}`} />
                  <span className="group-label">{node.label}</span>
                  <span className="group-chevron">{folderOpen ? '▲' : '▼'}</span>
                </button>
                {folderOpen && (
                  <div className="palette-folder-body">
                    {nestedWithItems.map((fam) => {
                      const nestedKey = `${folderKey}/${fam.label}`
                      const isOpen = q ? true : openGroups.has(nestedKey)
                      return (
                        <div key={nestedKey} className="palette-group palette-nested">
                          <button
                            type="button"
                            className="palette-group-header palette-subgroup-header"
                            onClick={() => {
                              if (!q) toggleGroup(nestedKey)
                            }}
                            aria-expanded={isOpen}
                          >
                            <span className={`group-dot algo-dot-${fam.color}`} />
                            <span className="group-label">{fam.label}</span>
                            <span className="group-chevron">{isOpen ? '▲' : '▼'}</span>
                          </button>
                          {isOpen && (
                            <div className="palette-group-items">
                              {fam.items.map((item) => (
                                <PaletteItem
                                  key={item.type}
                                  type={item.type}
                                  name={item.name}
                                  color={ALGO_COLORS[item.type] ?? fam.color}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </aside>

        <main className="flow-wrapper" ref={wrapperRef}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={{ type: 'smoothstep' }}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDragOver={onDragOver}
            onDrop={onDrop}
            fitView
          >
            <MiniMap />
            <Controls />
            <Background />
          </ReactFlow>
        </main>

        <div className="panel terminal">
          <div className="terminal-controls">
            <button type="button" className="run-btn" onClick={runFlow} disabled={isRunning}>
              {isRunning ? '⏳ Running...' : '▶ Run Workflow'}
            </button>
            {logs.length > 0 && (
              <span className="log-count">{logs.length} line{logs.length !== 1 ? 's' : ''}</span>
            )}
          </div>
          <div className="logs">
            {logs.length === 0
              ? <span className="logs-empty">No run yet. Build a workflow and press Run.</span>
              : logs.map((line, i) => <span key={i} className="log-line">{line}</span>)}
          </div>
        </div>
      </section>
    </div>
  )
}

function PaletteItem(props: { type: WorkflowBlock['type']; name: string; color: string }) {
  return (
    <button
      type="button"
      className={`palette-item algo-item-${props.color}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('application/toolkit-node-type', props.type)
        event.dataTransfer.effectAllowed = 'move'
      }}
    >
      {props.name}
    </button>
  )
}

const NON_CRYPTO_TYPES: WorkflowBlock['type'][] = ['murmur-hash', 'city-hash', 'xx-hash']
const PASS_HASH_TYPES: WorkflowBlock['type'][] = ['bcrypt-hash', 'scrypt-hash', 'argon2-hash']

function BlockNode({ id, data }: NodeProps<FlowNode>) {
  const color = ALGO_COLORS[data.blockType] ?? 'gray'
  const isNonCrypto = NON_CRYPTO_TYPES.includes(data.blockType)
  const isPassHash = PASS_HASH_TYPES.includes(data.blockType)

  const cfg: NoncryptoConfig = data.noncrypto ?? { algo: 'murmur', bits: '32', seed: '0' }
  const pCfg: PasshashConfig = data.passhash ?? { cost: '12', N: '16384', r: '8', p: '1', memory: '65536', iterations: '3', parallelism: '1' }
  const tCfg: TigerConfig = data.tiger ?? { bits: '192' }

  function updateCfg(patch: Partial<NoncryptoConfig>) {
    data.onNoncryptoChange(id, { ...cfg, ...patch })
  }

  function updatePCfg(patch: Partial<PasshashConfig>) {
    data.onPasshashChange(id, { ...pCfg, ...patch })
  }

  function updateTCfg(patch: Partial<TigerConfig>) {
    data.onTigerChange(id, { ...tCfg, ...patch })
  }

  return (
    <article className={`flow-node algo-node-${color}`}>
      <button
        type="button"
        className="flow-node-delete nodrag"
        aria-label="Bloku sil"
        onClick={(event) => {
          event.stopPropagation()
          data.onDelete(id)
        }}
      >
        ×
      </button>
      <Handle type="target" position={Position.Left} />
      <strong>{data.label}</strong>
      <small>{data.blockType}</small>

      {data.blockType.endsWith('-input') && (
        <input
          value={data.value}
          placeholder="value"
          className="nodrag"
          onChange={(event) => data.onValueChange(id, event.target.value)}
        />
      )}

      {data.blockType === 'haval-hash' && (
        <div className="noncrypto-controls nodrag">
          {(() => {
            const [passes, bits] = (data.value || '5-256').split('-');
            return (
              <>
                <label className="noncrypto-label">Passes</label>
                <div className="noncrypto-row">
                  {(['3', '4', '5'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`noncrypto-chip${passes === p ? ' active' : ''}`}
                      onClick={() => data.onValueChange(id, `${p}-${bits}`)}
                    >
                      {p} Pass
                    </button>
                  ))}
                </div>
                <label className="noncrypto-label">Length</label>
                <div className="noncrypto-row">
                  {(['128', '160', '192', '224', '256'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      className={`noncrypto-chip${bits === b ? ' active' : ''}`}
                      onClick={() => data.onValueChange(id, `${passes}-${b}`)}
                    >
                      {b}-bit
                    </button>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}


      {isNonCrypto && (
        <div className="noncrypto-controls nodrag">
          <label className="noncrypto-label">Algorithm</label>
          <div className="noncrypto-row">
            {(['murmur', 'city', 'xx'] as const).map((a) => (
              <button
                key={a}
                type="button"
                className={`noncrypto-chip${cfg.algo === a ? ' active' : ''}`}
                onClick={() => updateCfg({ algo: a })}
              >
                {a === 'murmur' ? 'Murmur' : a === 'city' ? 'City' : 'xx'}
              </button>
            ))}
          </div>

          <label className="noncrypto-label">Bit Width</label>
          <div className="noncrypto-row">
            {(['32', '64', '128'] as const)
              .filter((b) => !(cfg.algo === 'city' && b === '32') === false || cfg.algo !== 'city')
              .map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`noncrypto-chip${cfg.bits === b ? ' active' : ''}`}
                  onClick={() => updateCfg({ bits: b })}
                >
                  {b}-bit
                </button>
              ))}
          </div>

          {cfg.algo !== 'city' && (
            <>
              <label className="noncrypto-label">Seed</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                min="0"
                placeholder="0"
                value={cfg.seed}
                onChange={(e) => updateCfg({ seed: e.target.value })}
              />
            </>
          )}
        </div>
      )}

      {isPassHash && (
        <div className="noncrypto-controls nodrag">
          {data.blockType === 'bcrypt-hash' && (
            <>
              <label className="noncrypto-label">Cost (2^X rounds)</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                min="4"
                max="31"
                value={pCfg.cost}
                onChange={(e) => updatePCfg({ cost: e.target.value })}
              />
            </>
          )}
          {data.blockType === 'scrypt-hash' && (
            <>
              <label className="noncrypto-label">N (Cost, power of 2)</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.N}
                onChange={(e) => updatePCfg({ N: e.target.value })}
              />
              <label className="noncrypto-label">r (Block Size)</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.r}
                onChange={(e) => updatePCfg({ r: e.target.value })}
              />
              <label className="noncrypto-label">p (Parallelization)</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.p}
                onChange={(e) => updatePCfg({ p: e.target.value })}
              />
            </>
          )}
          {data.blockType === 'argon2-hash' && (
            <>
              <label className="noncrypto-label">Memory (KB)</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.memory}
                onChange={(e) => updatePCfg({ memory: e.target.value })}
              />
              <label className="noncrypto-label">Iterations</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.iterations}
                onChange={(e) => updatePCfg({ iterations: e.target.value })}
              />
              <label className="noncrypto-label">Parallelism</label>
              <input
                className="noncrypto-seed nodrag"
                type="number"
                value={pCfg.parallelism}
                onChange={(e) => updatePCfg({ parallelism: e.target.value })}
              />
            </>
          )}
        </div>
      )}

      {data.blockType === 'tiger-hash' && (
        <div className="noncrypto-controls nodrag">
          <label className="noncrypto-label">Bit Width</label>
          <div className="noncrypto-row">
            {(['128', '160', '192'] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={`noncrypto-chip${tCfg.bits === b ? ' active' : ''}`}
                onClick={() => updateTCfg({ bits: b })}
              >
                {b}-bit
              </button>
            ))}
          </div>
        </div>
      )}

      <Handle type="source" position={Position.Right} />

    </article>
  )
}

export default App
