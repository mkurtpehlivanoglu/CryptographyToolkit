import { useCallback, useState } from 'react';
import {
  useNodesState,
  useEdgesState,
  addEdge,
  Node,
  Edge,
  Connection,
} from '@xyflow/react';
import { encryptGrain128, decryptGrain128 } from '../api/grain128api';
import { encryptXoodyak, decryptXoodyak, hashXoodyak } from '../api/xoodyakapi';
import { encryptElephant, decryptElephant } from '../api/elephantapi';
import { encryptPhotonBeetle, decryptPhotonBeetle, hashPhotonBeetle } from '../api/photonbeetleapi';
import { computeGroupAHash } from '../api/hashapi';
import { extraCryptoCall, eschHashCall } from '../api/extracryptoapi';
import type { EncodedValue } from '../api/grain128api';
import { textToBytes, bytesToHex } from '../crypto/utils';
import { tigerHash } from '../crypto/tiger';
import { whirlpoolHash } from '../crypto/whirlpool';
import { snefruHash128, snefruHash256 } from '../crypto/snefru';
import { havalHash } from '../crypto/haval';
import { streebog256, streebog512 } from '../crypto/streebog';
import { nonCryptoHashText } from '../crypto/nonCryptoHash';
import { bcryptHashSimple, scryptHash, argon2HashSimple } from '../crypto/passwordHash';
import {
  InputNodeData,
  KeyNodeData,
  Grain128NodeData,
  XoodyakNodeData,
  XoodyakHashNodeData,
  OutputNodeData,
  HashOutputNodeData,
  ElephantNodeData,
  PhotonBeetleNodeData,
  SBoxNodeData,
} from '../types/nodes';
import sboxesData from '../data/sboxes.json';

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

function zeroPadHex(hex: string, targetBytes: number): string {
  return hex.padEnd(targetBytes * 2, '0');
}

function buildEdgeMap(edges: Edge[]) {
  const map = new Map<string, { sourceHandle: string | null; targetHandle: string | null; sourceNodeId: string }[]>();
  for (const edge of edges) {
    if (!edge.target) continue;
    const list = map.get(edge.target) ?? [];
    list.push({
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
      sourceNodeId: edge.source,
    });
    map.set(edge.target, list);
  }
  return map;
}

function inputNodeToEncoded(id: InputNodeData, applyPadding: boolean): EncodedValue {
  if (id.format === 'hex') {
    let hex = id.value.replace(/\s/g, '');
    if (applyPadding && Math.floor(hex.length / 2) < 16) {
      hex = zeroPadHex(hex, 16);
    }
    return { value: hex, encoding: 'hex' };
  }
  if (applyPadding) {
    const bytes = textToBytes(id.value);
    if (bytes.length < 16) {
      let hex = bytesToHex(bytes);
      hex = zeroPadHex(hex, 16);
      return { value: hex, encoding: 'hex' };
    }
  }
  return { value: id.value, encoding: 'utf8' };
}

export function useFlowStore() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [showPaddingWarning, setShowPaddingWarning] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  );

  const executePipeline = useCallback(async () => {
    setIsRunning(true);
    try {
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      const edgesByTarget = buildEdgeMap(edges);
      const updatedNodes: Node[] = nodes.map((n) => ({ ...n }));

      for (let i = 0; i < updatedNodes.length; i++) {
        const node = updatedNodes[i];

        if (node.type === 'inputNode' || node.type === 'keyNode') {
          updatedNodes[i] = {
            ...node,
            data: { ...node.data, progress: 100, processed: true, error: undefined } as unknown as Record<string, unknown>,
          };
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'grain128Node') {
          const gData = node.data as unknown as Grain128NodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput: string | undefined;
          let ivInput: string | undefined;
          let plaintextEncoded: EncodedValue | undefined;
          let adEncoded: EncodedValue = { value: '', encoding: 'hex' };
          let tagInput: string | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key' && sourceNode.type === 'keyNode') keyInput = (sourceNode.data as unknown as KeyNodeData).keyValue;
            if (edge.targetHandle === 'iv' && sourceNode.type === 'keyNode') ivInput = (sourceNode.data as unknown as KeyNodeData).ivValue;
            if (edge.targetHandle === 'plaintext' && sourceNode.type === 'inputNode') plaintextEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, (sourceNode.data as unknown as InputNodeData).padding);
            if (edge.targetHandle === 'ad' && sourceNode.type === 'inputNode') adEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            if (edge.targetHandle === 'tag') {
               if (sourceNode.type && ['grain128Node', 'xoodyakNode', 'elephantNode', 'photonBeetleNode'].includes(sourceNode.type)) {
                 const d = sourceNode.data as any;
                 tagInput = d.tagOutput;
               } else if (sourceNode.type === 'inputNode') {
                 const d = sourceNode.data as unknown as InputNodeData;
                 tagInput = d.value;
               }
            }
          }

          const isDecrypt = gData.mode === 'decrypt';
          const ready = isDecrypt 
            ? (!!keyInput && !!ivInput && !!plaintextEncoded && !!tagInput)
            : (!!keyInput && !!ivInput && !!plaintextEncoded);

          if (!ready) {
            updatedNodes[i] = { ...node, data: { ...gData, error: 'Missing inputs', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            if (isDecrypt) {
              const result = await decryptGrain128({
                key: { value: keyInput!, encoding: 'hex' },
                nonce: { value: ivInput!, encoding: 'hex' },
                ciphertext: plaintextEncoded!,
                tag: { value: tagInput!, encoding: 'hex' },
                associated_data: adEncoded,
                output_encoding: 'hex',
              });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...gData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.plaintext.hex,
                  tagOutput: tagInput,
                  implemented: result.implemented, apiMessage: result.message, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            } else {
              const result = await encryptGrain128({
                key: { value: keyInput!, encoding: 'hex' },
                nonce: { value: ivInput!, encoding: 'hex' },
                plaintext: plaintextEncoded!,
                associated_data: adEncoded,
                output_encoding: 'hex',
                include_core_input_preview: true,
              });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...gData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.ciphertext.hex, ciphertextBase64: result.ciphertext.base64,
                  tagOutput: result.tag.hex, tagBase64: result.tag.base64,
                  nistCiphertextWithTag: result.nist_ciphertext_with_tag.hex,
                  implemented: result.implemented, apiMessage: result.message, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            }
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...gData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'xoodyakNode') {
          const xData = node.data as unknown as XoodyakNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput: string | undefined;
          let ivInput: string | undefined;
          let plaintextEncoded: EncodedValue | undefined;
          let adEncoded: EncodedValue = { value: '', encoding: 'hex' };
          let tagInput: string | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key' && sourceNode.type === 'keyNode') keyInput = (sourceNode.data as unknown as KeyNodeData).keyValue;
            if (edge.targetHandle === 'iv' && sourceNode.type === 'keyNode') ivInput = (sourceNode.data as unknown as KeyNodeData).ivValue;
            if (edge.targetHandle === 'plaintext' && sourceNode.type === 'inputNode') plaintextEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, (sourceNode.data as unknown as InputNodeData).padding);
            if (edge.targetHandle === 'ad' && sourceNode.type === 'inputNode') adEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            if (edge.targetHandle === 'tag') {
               if (sourceNode.type && ['grain128Node', 'xoodyakNode', 'elephantNode', 'photonBeetleNode'].includes(sourceNode.type)) {
                 const d = sourceNode.data as any;
                 tagInput = d.tagOutput;
               } else if (sourceNode.type === 'inputNode') {
                 const d = sourceNode.data as unknown as InputNodeData;
                 tagInput = d.value;
               }
            }
          }

          const isDecrypt = xData.mode === 'decrypt';
          const ready = isDecrypt 
            ? (!!keyInput && !!ivInput && !!plaintextEncoded && !!tagInput)
            : (!!keyInput && !!ivInput && !!plaintextEncoded);

          if (!ready) {
            updatedNodes[i] = { ...node, data: { ...xData, error: 'Missing inputs', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            if (isDecrypt) {
              const result = await decryptXoodyak({ 
                key: keyInput!, 
                nonce: ivInput!, 
                ciphertext: plaintextEncoded!.value, 
                tag: tagInput!,
                ad: adEncoded.value || '' 
              });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.plaintext, 
                  tagOutput: tagInput, // Store input tag
                  implemented: true, apiMessage: "Xoodyak Decryption successful", progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            } else {
              const result = await encryptXoodyak({ key: keyInput!, nonce: ivInput!, plaintext: plaintextEncoded!.value, ad: adEncoded.value || '' });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.ciphertext, tagOutput: result.tag, nistCiphertextWithTag: result.ciphertext + result.tag,
                  implemented: true, apiMessage: "Xoodyak AEAD executed", progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            }
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...xData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'elephantNode') {
          const xData = node.data as unknown as ElephantNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput: string | undefined;
          let ivInput: string | undefined;
          let plaintextEncoded: EncodedValue | undefined;
          let adEncoded: EncodedValue = { value: '', encoding: 'hex' };
          let tagInput: string | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key' && sourceNode.type === 'keyNode') keyInput = (sourceNode.data as unknown as KeyNodeData).keyValue;
            if (edge.targetHandle === 'iv' && sourceNode.type === 'keyNode') ivInput = (sourceNode.data as unknown as KeyNodeData).ivValue;
            if (edge.targetHandle === 'plaintext' && sourceNode.type === 'inputNode') plaintextEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, (sourceNode.data as unknown as InputNodeData).padding);
            if (edge.targetHandle === 'ad' && sourceNode.type === 'inputNode') adEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            if (edge.targetHandle === 'tag') {
               if (sourceNode.type && ['grain128Node', 'xoodyakNode', 'elephantNode', 'photonBeetleNode'].includes(sourceNode.type)) {
                 const d = sourceNode.data as any;
                 tagInput = d.tagOutput;
               } else if (sourceNode.type === 'inputNode') {
                 const d = sourceNode.data as unknown as InputNodeData;
                 tagInput = d.value;
               }
            }
          }

          const isDecrypt = xData.mode === 'decrypt';
          const ready = isDecrypt 
            ? (!!keyInput && !!ivInput && !!plaintextEncoded && !!tagInput)
            : (!!keyInput && !!ivInput && !!plaintextEncoded);

          if (!ready) {
            updatedNodes[i] = { ...node, data: { ...xData, error: 'Missing inputs', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            if (isDecrypt) {
              const result = await decryptElephant({ key: keyInput!, nonce: ivInput!, ciphertext: plaintextEncoded!.value, tag: tagInput!, ad: adEncoded.value || '', variant: xData.variant || '160' });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.plaintext, tagOutput: tagInput,
                  implemented: true, apiMessage: `Elephant ${xData.variant || '160'} Decryption successful`, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            } else {
              const result = await encryptElephant({ key: keyInput!, nonce: ivInput!, plaintext: plaintextEncoded!.value, ad: adEncoded.value || '', variant: xData.variant || '160' });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.ciphertext, tagOutput: result.tag, nistCiphertextWithTag: result.ciphertext + result.tag,
                  implemented: true, apiMessage: `Elephant ${xData.variant || '160'} AEAD executed`, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            }
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...xData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'photonBeetleNode') {
          const xData = node.data as unknown as PhotonBeetleNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput: string | undefined;
          let ivInput: string | undefined;
          let plaintextEncoded: EncodedValue | undefined;
          let adEncoded: EncodedValue = { value: '', encoding: 'hex' };
          let tagInput: string | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key' && sourceNode.type === 'keyNode') keyInput = (sourceNode.data as unknown as KeyNodeData).keyValue;
            if (edge.targetHandle === 'iv' && sourceNode.type === 'keyNode') ivInput = (sourceNode.data as unknown as KeyNodeData).ivValue;
            if (edge.targetHandle === 'plaintext' && sourceNode.type === 'inputNode') plaintextEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, (sourceNode.data as unknown as InputNodeData).padding);
            if (edge.targetHandle === 'ad' && sourceNode.type === 'inputNode') adEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            if (edge.targetHandle === 'tag') {
               if (sourceNode.type && ['grain128Node', 'xoodyakNode', 'elephantNode', 'photonBeetleNode'].includes(sourceNode.type)) {
                 const d = sourceNode.data as any;
                 tagInput = d.tagOutput;
               } else if (sourceNode.type === 'inputNode') {
                 const d = sourceNode.data as unknown as InputNodeData;
                 tagInput = d.value;
               }
            }
          }

          const isDecrypt = xData.mode === 'decrypt';
          const ready = isDecrypt 
            ? (!!keyInput && !!ivInput && !!plaintextEncoded && !!tagInput)
            : (!!keyInput && !!ivInput && !!plaintextEncoded);

          if (!ready) {
            updatedNodes[i] = { ...node, data: { ...xData, error: 'Missing inputs', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            if (isDecrypt) {
              const result = await decryptPhotonBeetle({ key: keyInput!, nonce: ivInput!, ciphertext: plaintextEncoded!.value, tag: tagInput!, ad: adEncoded.value || '', variant: xData.variant || '128' });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.plaintext, tagOutput: tagInput,
                  implemented: true, apiMessage: `Photon-Beetle (rate ${xData.variant || '128'}) Decryption successful`, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            } else {
              const result = await encryptPhotonBeetle({ key: keyInput!, nonce: ivInput!, plaintext: plaintextEncoded!.value, ad: adEncoded.value || '', variant: xData.variant || '128' });
              updatedNodes[i] = {
                ...node,
                data: {
                  ...xData,
                  keyInput, ivInput, plaintextInput: plaintextEncoded!.value, adInput: adEncoded.value || undefined,
                  ciphertextOutput: result.ciphertext, tagOutput: result.tag, nistCiphertextWithTag: result.ciphertext + result.tag,
                  implemented: true, apiMessage: `Photon-Beetle AEAD (rate ${xData.variant || '128'}) executed`, progress: 100, processed: true, error: undefined
                } as unknown as Record<string, unknown>
              };
            }
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...xData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'xoodyakHashNode') {
          const hData = node.data as unknown as XoodyakHashNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const result = await hashXoodyak(inputEncoded.value);
            updatedNodes[i] = {
              ...node,
              data: {
                ...hData, messageInput: inputEncoded.value, hashOutput: result.hash, implemented: true,
                progress: 100, processed: true, error: undefined
              } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'photonBeetleHashNode') {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const result = await hashPhotonBeetle(inputEncoded.value);
            updatedNodes[i] = {
              ...node,
              data: {
                ...hData, messageInput: inputEncoded.value, hashOutput: result.hash, implemented: true,
                apiMessage: 'Photon-Beetle Hash executed', progress: 100, processed: true, error: undefined
              } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'eschNode') {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') {
              inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            let hexMessage = inputEncoded.value;
            if (inputEncoded.encoding === 'utf8') {
              hexMessage = Array.from(new TextEncoder().encode(inputEncoded.value)).map(b => b.toString(16).padStart(2, '0')).join('');
            }
            const result = await eschHashCall({
              message: hexMessage,
              variant: hData.variant || 'esch256',
            });
            updatedNodes[i] = {
              ...node,
              data: {
                ...hData,
                messageInput: inputEncoded.value,
                hashOutput: result.hash,
                implemented: result.implemented,
                progress: 100,
                processed: true,
                error: undefined
              } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'sboxNode') {
          const sData = node.data as unknown as SBoxNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'input' && sourceNode.type === 'inputNode') {
               inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = {
              ...node,
              data: {
                ...sData, inputText: undefined, outputText: undefined, ciphertextOutput: undefined,
                progress: 100, processed: true, error: undefined
              } as unknown as Record<string, unknown>
            };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            let sboxArray: number[] = [];
            if (sData.selectedSBox === 'Custom') {
              if (!sData.customSBoxInput) throw new Error("Custom S-Box is empty");
              sboxArray = sData.customSBoxInput.split(',').map(s => s.trim()).filter(s => s).map(s => {
                 if (s.toLowerCase().startsWith('0x')) return parseInt(s, 16);
                 return parseInt(s, 10);
              });
            } else {
              sboxArray = (sboxesData as Record<string, number[]>)[sData.selectedSBox];
              if (!sboxArray) throw new Error("S-Box not found: " + sData.selectedSBox);
            }

            let hexInput = inputEncoded.value;
            if (inputEncoded.encoding === 'utf8') {
               hexInput = bytesToHex(textToBytes(inputEncoded.value));
            }

            let outHex = "";
            if (sboxArray.length === 16) {
               // 4-bit S-Box (nibble)
               for (let j = 0; j < hexInput.length; j++) {
                  const nibble = parseInt(hexInput[j], 16);
                  if (isNaN(nibble)) { outHex += hexInput[j]; continue; }
                  const sub = sboxArray[nibble] ?? nibble;
                  outHex += sub.toString(16);
               }
            } else {
               // 8-bit or larger S-Box (byte)
               for (let j = 0; j < hexInput.length; j += 2) {
                  const byteStr = hexInput.substring(j, j + 2);
                  if (byteStr.length < 2) { outHex += byteStr; break; }
                  const byteVal = parseInt(byteStr, 16);
                  if (isNaN(byteVal)) { outHex += byteStr; continue; }
                  const sub = sboxArray[byteVal] ?? byteVal;
                  outHex += sub.toString(16).padStart(2, '0');
               }
            }

            updatedNodes[i] = {
              ...node,
              data: {
                ...sData, inputText: hexInput, outputText: outHex, ciphertextOutput: outHex,
                progress: 100, processed: true, error: undefined
              } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...sData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'sboxAnalyzerNode') {
          const aData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let sboxArray: number[] | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode || sourceNode.type !== 'sboxNode') continue;
            
            const sData = sourceNode.data as unknown as SBoxNodeData;
            try {
              if (sData.selectedSBox === 'Custom') {
                if (sData.customSBoxInput) {
                  sboxArray = sData.customSBoxInput.split(',').map(s => s.trim()).filter(s => s).map(s => {
                    if (s.toLowerCase().startsWith('0x')) return parseInt(s, 16);
                    return parseInt(s, 10);
                  });
                }
              } else {
                sboxArray = (sboxesData as Record<string, number[]>)[sData.selectedSBox];
              }
            } catch (e) {}
          }

          if (!sboxArray) {
            updatedNodes[i] = { ...node, data: { ...aData, error: 'S-Box input missing or invalid', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            // dynamic import to avoid dependency cycle or just fetch inline
            const res = await fetch(`/api/sbox/analyze`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sbox: sboxArray }),
            });
            if (!res.ok) throw new Error("S-Box Analysis API failed");
            const analyzerResults = await res.json();
            
            updatedNodes[i] = {
              ...node,
              data: {
                ...aData, analyzerResults,
                progress: 100, processed: true, error: undefined
              } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...aData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Crypto Hash nodes (Tiger, Whirlpool, Snefru, HAVAL, Streebog) ──
        if (['tigerNode','whirlpoolNode','snefruNode','havalNode','streebogNode'].includes(node.type ?? '')) {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') {
              inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const inputBytes = inputEncoded.encoding === 'hex'
              ? new Uint8Array((inputEncoded.value.match(/.{1,2}/g) || []).map(b => parseInt(b, 16)))
              : new TextEncoder().encode(inputEncoded.value);

            let hashOutput = '';
            if (node.type === 'tigerNode') {
              hashOutput = tigerHash(inputBytes);
            } else if (node.type === 'whirlpoolNode') {
              hashOutput = whirlpoolHash(inputBytes);
            } else if (node.type === 'snefruNode') {
              const bits = (hData.outputBits as 128|256) || 256;
              hashOutput = bits === 128 ? snefruHash128(inputBytes) : snefruHash256(inputBytes);
            } else if (node.type === 'havalNode') {
              const bits = (hData.outputBits as 128|160|192|224|256) || 256;
              const passes = (hData.passes as 3|4|5) || 3;
              hashOutput = havalHash(inputBytes, passes, bits);
            } else if (node.type === 'streebogNode') {
              const bits = (hData.outputBits as 256|512) || 256;
              hashOutput = bits === 256 ? streebog256(inputBytes) : streebog512(inputBytes);
            }

            updatedNodes[i] = {
              ...node,
              data: { ...hData, hashOutput, implemented: true, progress: 100, processed: true, error: undefined } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Password Hash node (Bcrypt / Scrypt / Argon2) ─────────────────
        if (node.type === 'passwordHashNode') {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'password' && sourceNode?.type === 'inputNode') {
              inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Password input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const password = inputEncoded.encoding === 'hex' ? inputEncoded.value : inputEncoded.value;
            let hashOutput = '';
            const algo = hData.algorithm || 'bcrypt';

            if (algo === 'bcrypt') {
              const cost = Math.min(hData.cost ?? 10, 12);
              hashOutput = await bcryptHashSimple(password, cost);
            } else if (algo === 'scrypt') {
              const N = hData.scryptN ?? 1024;
              const r = hData.scryptR ?? 8;
              const p = hData.scryptP ?? 1;
              hashOutput = scryptHash(password, 'scrypt-salt', N, r, p, 32);
            } else if (algo === 'argon2') {
              const mem = hData.argonMemory ?? 65536;
              const iters = hData.argonIterations ?? 3;
              const par = hData.argonParallelism ?? 1;
              hashOutput = await argon2HashSimple(password, mem, iters, par);
            }

            updatedNodes[i] = {
              ...node,
              data: { ...hData, hashOutput, implemented: true, progress: 100, processed: true, error: undefined } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Non-Crypto Hash node (MurmurHash / CityHash / xxHash) ─────────
        if (node.type === 'nonCryptoHashNode') {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') {
              inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const text = inputEncoded.encoding === 'hex' ? inputEncoded.value : inputEncoded.value;
            const algo = hData.algorithm || 'murmur';
            const bits = hData.bits || 32;
            const seed = hData.seed ?? 0;
            const hashOutput = nonCryptoHashText(algo, text, seed, bits);

            updatedNodes[i] = {
              ...node,
              data: { ...hData, hashOutput, implemented: true, progress: 100, processed: true, error: undefined } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Extra AEAD (ASCON, GIFT-COFB, ISAP) ──
        if (node.type === 'extraAead') {
          const eData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput, nonceInput, adInput, textInput, tagInput;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key') keyInput = (sourceNode.data as any).keyValue;
            if (edge.targetHandle === 'nonce') nonceInput = (sourceNode.data as any).ivValue;
            if (edge.targetHandle === 'ad') adInput = (sourceNode.data as any).value;
            if (edge.targetHandle === 'plaintext' || edge.targetHandle === 'ciphertext') {
              textInput = (sourceNode.data as any).value || (sourceNode.data as any).ciphertextOutput;
            }
            if (edge.targetHandle === 'tag') tagInput = (sourceNode.data as any).value || (sourceNode.data as any).tagOutput;
          }

          const isDecrypt = eData.mode === 'decrypt';
          if (!keyInput || !nonceInput || !textInput || (isDecrypt && !tagInput)) {
            updatedNodes[i] = { ...node, data: { ...eData, error: 'Missing inputs', progress: 0, processed: false } as any };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const hexText = Array.from(new TextEncoder().encode(textInput)).map(b => b.toString(16).padStart(2, '0')).join('');
            const hexAd = adInput ? Array.from(new TextEncoder().encode(adInput)).map(b => b.toString(16).padStart(2, '0')).join('') : '';
            
            const payload = {
              key: keyInput,
              nonce: nonceInput,
              ad: hexAd,
              [isDecrypt ? 'ciphertext' : 'plaintext']: textInput.match(/^[0-9A-Fa-f]+$/) ? textInput : hexText,
              ...(isDecrypt ? { tag: tagInput } : {})
            };

            const typeMap: Record<string, string> = {
              'asconNode': 'ascon',
              'giftCofbNode': 'gift-cofb',
              'isapNode': 'isap',
              'tinyjambuNode': 'tinyjambu',
              'romulusNode': 'romulus',
              'schwaemmNode': 'schwaemm',
            };
            const algoId = typeMap[node.type ?? ''] || '';
            const res = await extraCryptoCall(algoId, eData.mode, payload);

            updatedNodes[i] = {
              ...node,
              data: { 
                ...eData, 
                ciphertextOutput: res.ciphertext, 
                tagOutput: res.tag, 
                plaintextOutput: res.plaintext,
                implemented: res.implemented, 
                progress: 100, 
                processed: true, 
                error: undefined 
              } as any
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...eData, error: String(e), progress: 0, processed: false } as any };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Stream Ciphers (ChaCha20, Salsa20, HC-128/256, Rabbit, RC4) ──
        if (node.type === 'streamCipher') {
          const sData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let keyInput, nonceInput, textInput;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'key') keyInput = (sourceNode.data as any).keyValue;
            if (edge.targetHandle === 'nonce') nonceInput = (sourceNode.data as any).ivValue;
            if (edge.targetHandle === 'message') textInput = (sourceNode.data as any).value || (sourceNode.data as any).ciphertextOutput;
          }

          if (!keyInput || !textInput) {
            updatedNodes[i] = { ...node, data: { ...sData, error: 'Missing inputs', progress: 0, processed: false } as any };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const hexText = Array.from(new TextEncoder().encode(textInput)).map(b => b.toString(16).padStart(2, '0')).join('');
            
            const payload = {
              key: keyInput,
              nonce: nonceInput || '',
              [sData.mode === 'decrypt' ? 'ciphertext' : 'plaintext']: textInput.match(/^[0-9A-Fa-f]+$/) ? textInput : hexText,
              stream_index: sData.streamIndex || 0
            };

            const typeMap: Record<string, string> = {
              'rc4Node': 'rc4',
              'chacha20Node': 'chacha20poly1305',
              'salsa20Node': 'salsa20',
              'hc128Node': 'hc-128',
              'hc256Node': 'hc-256',
              'rabbitNode': 'rabbit',
              'a51Node': 'a5-1',
              'e0Node': 'e0',
              'triviumNode': 'trivium',
              'mickeyNode': 'mickey',
              'grainStreamNode': 'grainstream'
            };
            const algoId = typeMap[node.type ?? ''] || '';
            const res = await extraCryptoCall(algoId, sData.mode, payload);

            updatedNodes[i] = {
              ...node,
              data: { 
                ...sData, 
                ciphertextOutput: res.ciphertext || res.plaintext, // For stream ciphers, output connects to output
                implemented: res.implemented, 
                progress: 100, 
                processed: true, 
                error: undefined 
              } as any
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...sData, error: String(e), progress: 0, processed: false } as any };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        // ── Group A Hash nodes (MD5, SHA-1, SHA-2, SHA-3, BLAKE2, RIPEMD, GOST) ──
        if (['md5Node','sha1Node','sha2Node','sha3Node','blake2Node','ripemd160Node','gostNode'].includes(node.type ?? '')) {
          const hData = node.data as any;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let inputEncoded: EncodedValue | undefined;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'message' && sourceNode?.type === 'inputNode') {
              inputEncoded = inputNodeToEncoded(sourceNode.data as unknown as InputNodeData, false);
            }
          }

          if (!inputEncoded) {
            updatedNodes[i] = { ...node, data: { ...hData, error: 'Input missing', progress: 0, processed: false } as unknown as Record<string, unknown> };
            nodeMap.set(node.id, updatedNodes[i]);
            continue;
          }

          try {
            const hexMessage = inputEncoded.encoding === 'hex'
              ? inputEncoded.value
              : Array.from(new TextEncoder().encode(inputEncoded.value)).map(b => b.toString(16).padStart(2, '0')).join('');

            const variant = hData.variant;
            if (!variant) throw new Error("No algorithm variant selected");

            const hashOutput = await computeGroupAHash(variant, hexMessage);

            updatedNodes[i] = {
              ...node,
              data: { ...hData, hashOutput, implemented: true, progress: 100, processed: true, error: undefined } as unknown as Record<string, unknown>
            };
          } catch (e) {
            updatedNodes[i] = { ...node, data: { ...hData, error: String(e), progress: 0, processed: false } as unknown as Record<string, unknown> };
          }
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'outputNode') {
          const oData = node.data as unknown as OutputNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let ciphertextInput, ciphertextBase64, tagInput, tagBase64, nist, impl, sourceMode;

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (!sourceNode) continue;
            if (edge.targetHandle === 'ciphertext' && (sourceNode.type === 'grain128Node' || sourceNode.type === 'xoodyakNode' || sourceNode.type === 'elephantNode' || sourceNode.type === 'photonBeetleNode' || sourceNode.type === 'sboxNode' || sourceNode.type === 'extraAead' || sourceNode.type === 'streamCipher')) {
              const d = sourceNode.data as any;
              ciphertextInput = d.ciphertextOutput; ciphertextBase64 = d.ciphertextBase64; nist = d.nistCiphertextWithTag; impl = d.implemented;
              sourceMode = d.mode || 'encrypt';
            }
            if (edge.targetHandle === 'tag' && (sourceNode.type === 'grain128Node' || sourceNode.type === 'xoodyakNode' || sourceNode.type === 'elephantNode' || sourceNode.type === 'photonBeetleNode' || sourceNode.type === 'extraAead')) {
              const d = sourceNode.data as any;
              tagInput = d.tagOutput; tagBase64 = d.tagBase64;
            }
          }
          updatedNodes[i] = {
            ...node,
            data: { ...oData, ciphertextInput, ciphertextBase64, tagInput, tagBase64, nistCiphertextWithTag: nist, implemented: impl, sourceMode, processed: !!ciphertextInput, progress: ciphertextInput ? 100 : 0 } as unknown as Record<string, unknown>
          };
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }

        if (node.type === 'hashOutputNode') {
          const hoData = node.data as unknown as HashOutputNodeData;
          const incomingEdges = edgesByTarget.get(node.id) ?? [];
          let hInput, hB64, impl;

          const hashNodeTypes = ['xoodyakHashNode','photonBeetleHashNode','tigerNode','whirlpoolNode','snefruNode','havalNode','streebogNode','passwordHashNode','nonCryptoHashNode','eschNode'];

          for (const edge of incomingEdges) {
            const sourceNode = nodeMap.get(edge.sourceNodeId);
            if (edge.targetHandle === 'hash' && sourceNode && hashNodeTypes.includes(sourceNode.type ?? '')) {
              const d = sourceNode.data as any;
              hInput = d.hashOutput; impl = d.implemented ?? true;
              if (hInput) {
                try {
                  const bytes = new Uint8Array((hInput.match(/.{1,2}/g) || []).map((b: any) => parseInt(b, 16)));
                  hB64 = btoa(String.fromCharCode(...bytes));
                } catch (e) { hB64 = undefined; }
              }
            }
          }
          updatedNodes[i] = {
            ...node,
            data: { ...hoData, hashInput: hInput, hashBase64: hB64, implemented: impl, processed: !!hInput, progress: hInput ? 100 : 0 } as unknown as Record<string, unknown>
          };
          nodeMap.set(node.id, updatedNodes[i]);
          continue;
        }
      }
      setNodes(updatedNodes);
    } finally {
      setIsRunning(false);
    }
  }, [nodes, edges, setNodes]);

  const runPipeline = useCallback(() => {
    for (const node of nodes) {
      if (node.type === 'inputNode') {
        const id = node.data as unknown as InputNodeData;
        if (id.format === 'text' && !id.padding && id.value) {
          const rawHex = bytesToHex(textToBytes(id.value));
          if (Math.floor(rawHex.length / 2) < 16) { setShowPaddingWarning(true); return; }
        }
      }
    }
    executePipeline();
  }, [nodes, executePipeline]);

  return {
    nodes, edges, onNodesChange, onEdgesChange, onConnect, runPipeline,
    confirmPaddingRun: () => { setShowPaddingWarning(false); executePipeline(); },
    showPaddingWarning, isRunning, clearAll: () => { setNodes([]); setEdges([]); }, setNodes
  };
}
