import { useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  ReactFlowInstance,
  Node,
  NodeChange,
  EdgeChange,
  Connection,
  Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { InputNode } from '../nodes/InputNode';
import { KeyNode } from '../nodes/KeyNode';
import { Grain128Node } from '../nodes/Grain128Node';
import { XoodyakNode } from '../nodes/XoodyakNode';
import { XoodyakHashNode } from '../nodes/XoodyakHashNode';
import { OutputNode } from '../nodes/OutputNode';
import { HashOutputNode } from '../nodes/HashOutputNode';
import { ElephantNode } from '../nodes/ElephantNode';
import { PhotonBeetleNode } from '../nodes/PhotonBeetleNode';
import { PhotonBeetleHashNode } from '../nodes/PhotonBeetleHashNode';
import { SBoxNode } from './../nodes/SBoxNode';
import { SBoxAnalyzerNode } from '../nodes/SBoxAnalyzerNode';
import { TigerNode, WhirlpoolNode, SnefruNode, HavalNode, StreebogNode } from '../nodes/CryptoHashNodes';
import { PasswordHashNode } from '../nodes/PasswordHashNode';
import { NonCryptoHashNode } from '../nodes/NonCryptoHashNode';
import { MD5Node, SHA1Node, SHA2Node, SHA3Node, Blake2Node, Ripemd160Node, GostNode } from '../nodes/GroupAHashNodes';
import { 
  Rc4Node, Chacha20Node, Salsa20Node, Hc128Node, Hc256Node, RabbitNode,
  AsconNode, GiftCofbNode, IsapNode,
  A51Node, E0Node, TriviumNode, MickeyNode, GrainStreamNode,
  TinyjambuNode, RomulusNode, SchwaemmNode, EschHashNode
} from '../nodes/ExtraCryptoNodes';
import { NodeType } from '../../types/nodes';
import { randomHex } from '../../crypto/utils';

const nodeTypes = {
  inputNode: InputNode,
  keyNode: KeyNode,
  grain128Node: Grain128Node,
  xoodyakNode: XoodyakNode,
  xoodyakHashNode: XoodyakHashNode,
  elephantNode: ElephantNode,
  photonBeetleNode: PhotonBeetleNode,
  photonBeetleHashNode: PhotonBeetleHashNode,
  sboxNode: SBoxNode,
  sboxAnalyzerNode: SBoxAnalyzerNode,
  outputNode: OutputNode,
  hashOutputNode: HashOutputNode,
  tigerNode: TigerNode,
  whirlpoolNode: WhirlpoolNode,
  snefruNode: SnefruNode,
  havalNode: HavalNode,
  streebogNode: StreebogNode,
  passwordHashNode: PasswordHashNode,
  nonCryptoHashNode: NonCryptoHashNode,
  md5Node: MD5Node,
  sha1Node: SHA1Node,
  sha2Node: SHA2Node,
  sha3Node: SHA3Node,
  blake2Node: Blake2Node,
  ripemd160Node: Ripemd160Node,
  gostNode: GostNode,
  asconNode: AsconNode,
  giftCofbNode: GiftCofbNode,
  isapNode: IsapNode,
  rc4Node: Rc4Node,
  chacha20Node: Chacha20Node,
  salsa20Node: Salsa20Node,
  hc128Node: Hc128Node,
  hc256Node: Hc256Node,
  rabbitNode: RabbitNode,
  a51Node: A51Node,
  e0Node: E0Node,
  triviumNode: TriviumNode,
  mickeyNode: MickeyNode,
  grainStreamNode: GrainStreamNode,
  tinyjambuNode: TinyjambuNode,
  romulusNode: RomulusNode,
  schwaemmNode: SchwaemmNode,
  eschNode: EschHashNode,
};

function makeDefaultData(type: NodeType) {
  switch (type) {
    case 'inputNode':
      return { label: 'Text Input', type: 'input', value: '', format: 'text', padding: false, progress: 0, processed: false, outputType: 'plaintext' };
    case 'keyNode':
      return { label: 'Key / IV', type: 'key', keyValue: randomHex(16), ivValue: randomHex(12), progress: 0, processed: false };
    case 'grain128Node':
      return { label: 'GRAIN-128 AEAD', type: 'grain128', progress: 0, processed: false, lfsrState: new Array(128).fill(0), nfsrState: new Array(128).fill(0), currentRound: 0 };
    case 'xoodyakNode':
      return { label: 'XOODYAK AEAD', type: 'xoodyak', mode: 'encrypt', progress: 0, processed: false, xoodooState: new Array(48).fill(0), currentPhase: 'Idle' };
    case 'xoodyakHashNode':
      return { label: 'XOODYAK HASH', type: 'xoodyakHash', progress: 0, processed: false, currentPhase: 'Idle' };
    case 'elephantNode':
      return { label: 'ELEPHANT AEAD', type: 'elephant', mode: 'encrypt', progress: 0, processed: false };
    case 'photonBeetleNode':
      return { label: 'PHOTON-BEETLE', type: 'photonbeetle', mode: 'encrypt', progress: 0, processed: false };
    case 'photonBeetleHashNode':
      return { label: 'PHOTON-BEETLE HASH', type: 'photonbeetlehash', progress: 0, processed: false };
    case 'sboxNode':
      return { label: 'S-Box Substitution', type: 'sboxNode', selectedSBox: 'AES', customSBoxInput: '', progress: 0, processed: false };
    case 'sboxAnalyzerNode':
      return { label: 'S-Box Analyzer', type: 'sboxAnalyzerNode', progress: 0, processed: false };
    case 'outputNode':
      return { label: 'Output', type: 'output', format: 'hex', progress: 0, processed: false };
    case 'hashOutputNode':
      return { label: 'Hash Output', type: 'hashOutput', format: 'hex', progress: 0, processed: false };
    case 'tigerNode':
      return { label: 'TIGER', type: 'cryptoHash', algorithm: 'tiger', progress: 0, processed: false };
    case 'whirlpoolNode':
      return { label: 'WHIRLPOOL', type: 'cryptoHash', algorithm: 'whirlpool', progress: 0, processed: false };
    case 'snefruNode':
      return { label: 'SNEFRU', type: 'cryptoHash', algorithm: 'snefru', outputBits: 256, progress: 0, processed: false };
    case 'havalNode':
      return { label: 'HAVAL', type: 'cryptoHash', algorithm: 'haval', outputBits: 256, passes: 3, progress: 0, processed: false };
    case 'streebogNode':
      return { label: 'STREEBOG', type: 'cryptoHash', algorithm: 'streebog', outputBits: 256, progress: 0, processed: false };
    case 'passwordHashNode':
      return { label: 'PASSWORD HASH', type: 'passwordHash', algorithm: 'bcrypt', cost: 10, scryptN: 1024, scryptR: 8, scryptP: 1, argonMemory: 65536, argonIterations: 3, argonParallelism: 1, progress: 0, processed: false };
    case 'nonCryptoHashNode':
      return { label: 'NON-CRYPTO HASH', type: 'nonCryptoHash', algorithm: 'murmur', bits: 32, seed: 0, progress: 0, processed: false };
    case 'md5Node':
      return { label: 'MD5', type: 'groupAHash', variant: 'md5', progress: 0, processed: false };
    case 'sha1Node':
      return { label: 'SHA-1', type: 'groupAHash', variant: 'sha1', progress: 0, processed: false };
    case 'sha2Node':
      return { label: 'SHA-2', type: 'groupAHash', variant: 'sha256', progress: 0, processed: false };
    case 'sha3Node':
      return { label: 'SHA-3', type: 'groupAHash', variant: 'sha3_256', progress: 0, processed: false };
    case 'blake2Node':
      return { label: 'BLAKE2', type: 'groupAHash', variant: 'blake2b', progress: 0, processed: false };
    case 'ripemd160Node':
      return { label: 'RIPEMD-160', type: 'groupAHash', variant: 'ripemd160', progress: 0, processed: false };
    case 'gostNode':
      return { label: 'GOST HASH', type: 'groupAHash', variant: 'gost_r34_11_94', progress: 0, processed: false };
    case 'asconNode': return { label: 'ASCON-80pq', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'giftCofbNode': return { label: 'GIFT-COFB', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'isapNode': return { label: 'ISAP', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'rc4Node': return { label: 'RC4', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'chacha20Node': return { label: 'ChaCha20', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'salsa20Node': return { label: 'Salsa20', type: 'streamCipher', mode: 'encrypt', streamIndex: 0, progress: 0, processed: false };
    case 'hc128Node': return { label: 'HC-128', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'hc256Node': return { label: 'HC-256', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'rabbitNode': return { label: 'Rabbit', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'a51Node': return { label: 'A5/1', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'e0Node': return { label: 'E0', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'triviumNode': return { label: 'Trivium', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'mickeyNode': return { label: 'Mickey 2.0', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'grainStreamNode': return { label: 'Grain-Stream', type: 'streamCipher', mode: 'encrypt', progress: 0, processed: false };
    case 'tinyjambuNode': return { label: 'TinyJAMBU', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'romulusNode': return { label: 'Romulus-N', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'schwaemmNode': return { label: 'Schwaemm', type: 'extraAead', mode: 'encrypt', progress: 0, processed: false };
    case 'eschNode': return { label: 'Esch Hash', type: 'esch', variant: 'esch256', progress: 0, processed: false };
  }
}

interface FlowCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  onAddNode: (node: Node) => void;
  onRun: () => void;
  onClear: () => void;
  isRunning?: boolean;
}

export function FlowCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onAddNode,
  onRun,
  onClear,
  isRunning = false,
}: FlowCanvasProps) {
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const nodeType = event.dataTransfer.getData('application/reactflow') as NodeType;
      if (!nodeType || !rfInstanceRef.current) return;

      const position = rfInstanceRef.current.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node = {
        id: `${nodeType}-${Date.now()}`,
        type: nodeType,
        position,
        data: makeDefaultData(nodeType) as unknown as Record<string, unknown>,
      };

      onAddNode(newNode);
    },
    [onAddNode]
  );

  return (
    <div className="relative w-full h-full">
      {/* Toolbar */}
      <div className="absolute top-3 right-3 flex gap-2" style={{ zIndex: 10 }}>
        <button
          onClick={onRun}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 active:scale-95"
          style={{
            background: isRunning
              ? 'linear-gradient(135deg, #166534, #14532d)'
              : 'linear-gradient(135deg, #16a34a, #15803d)',
            color: isRunning ? '#86efac88' : '#fff',
            border: '1px solid #4ade80',
            boxShadow: '0 2px 8px rgba(22,163,74,0.4)',
            cursor: isRunning ? 'not-allowed' : 'pointer',
            opacity: isRunning ? 0.7 : 1,
          }}
        >
          {isRunning ? '⏳ Running…' : '▶ Run'}
        </button>
        <button
          onClick={onClear}
          className="px-3 py-1.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 active:scale-95"
          style={{
            background: '#2a1a1a',
            color: '#f87171',
            border: '1px solid #7f1d1d',
          }}
        >
          Clear
        </button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={(instance) => { rfInstanceRef.current = instance; }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        fitView
        deleteKeyCode="Delete"
        multiSelectionKeyCode="Shift"
        style={{ background: '#1a1f1a' }}
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: '#4a7a4a', strokeWidth: 2 },
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#2a3a2a"
        />
        <Controls position="bottom-right" showInteractive={false} />
        <MiniMap
          position="bottom-left"
          nodeColor={(n) => {
            if (n.type === 'inputNode') return '#3a6a5a';
            if (n.type === 'keyNode') return '#5a4a8a';
            if (n.type === 'grain128Node') return '#5a6a3a';
            if (n.type === 'xoodyakNode') return '#3b82f6';
            if (n.type === 'xoodyakHashNode') return '#0284c7';
            if (n.type === 'elephantNode') return '#10b981';
            if (n.type === 'photonBeetleNode') return '#ef4444';
            if (n.type === 'photonBeetleHashNode') return '#f59e0b';
            if (n.type === 'sboxNode') return '#d946ef';
            if (n.type === 'sboxAnalyzerNode') return '#f59e0b';
            if (n.type === 'outputNode') return '#6a3a3a';
            if (n.type === 'a51Node' || n.type === 'e0Node' || n.type === 'triviumNode' || n.type === 'mickeyNode' || n.type === 'grainStreamNode') return '#f39c12';
            if (n.type === 'tinyjambuNode' || n.type === 'romulusNode' || n.type === 'schwaemmNode') return '#9b59b6';
            if (n.type === 'eschNode') return '#00d2d3';
            return '#4a7a4a';
          }}
          maskColor="rgba(17, 22, 17, 0.7)"
        />
      </ReactFlow>

      {/* Empty state hint */}
      {nodes.length === 0 && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          style={{ zIndex: 5 }}
        >
          <div
            className="text-center p-6 rounded-xl"
            style={{
              background: 'rgba(42,58,42,0.6)',
              border: '2px dashed #4a7a4a',
              maxWidth: 320,
            }}
          >
            <p className="text-2xl mb-2">⚙️</p>
            <p className="text-green-300 font-semibold mb-1">Canvas Boş</p>
            <p className="text-green-600 text-sm">
              Sol paneldeki araçları buraya sürükle-bırak ile ekle ve birbirine bağla.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
// trigger hmr
