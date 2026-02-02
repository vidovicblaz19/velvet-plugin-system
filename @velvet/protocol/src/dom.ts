// ... existing imports ...
import { encodeString, decodeString } from './utils';

// ============================================================================
// Command Buffer (Sandbox -> Host)
// ============================================================================

export enum UnifiedCommandOp {
  CREATE_NODE = 1,
  SET_TEXT = 2,
  SET_ATTRIBUTE = 3,
  SET_STYLE = 4,
  APPEND_CHILD = 5,
  SET_ROOT = 6,
  ADD_LISTENER = 7,
  REMOVE_NODE = 8,
}

// ... writers/readers ... keep as before ...
export interface CommandWriter {
  writeU8(value: number): void;
  writeU32(value: number): void;
  writeString(value: string): void;
  flush(): Uint8Array;
  reset(): void;
}

export class BinaryCommandWriter implements CommandWriter {
  private buffer: Uint8Array;
  private view: DataView;
  private cursor: number = 0;

  constructor(capacity: number = 4096) {
    this.buffer = new Uint8Array(capacity);
    this.view = new DataView(this.buffer.buffer);
  }

  writeU8(value: number): void {
    if (this.cursor + 1 > this.buffer.length) this.expand();
    this.view.setUint8(this.cursor, value);
    this.cursor += 1;
  }

  writeU32(value: number): void {
    if (this.cursor + 4 > this.buffer.length) this.expand();
    this.view.setUint32(this.cursor, value, true);
    this.cursor += 4;
  }

  writeString(value: string): void {
    const encoded = encodeString(value);
    const len = encoded.length;

    if (this.cursor + 4 > this.buffer.length) this.expand();
    this.view.setUint32(this.cursor, len, true);
    this.cursor += 4;

    if (this.cursor + len > this.buffer.length) this.expand();
    this.buffer.set(encoded, this.cursor);
    this.cursor += len;
  }

  flush(): Uint8Array {
    return this.buffer.slice(0, this.cursor);
  }

  reset(): void {
    this.cursor = 0;
  }

  private expand(): void {
    const newCapacity = this.buffer.length * 2;
    const newBuffer = new Uint8Array(newCapacity);
    newBuffer.set(this.buffer);
    this.buffer = newBuffer;
    this.view = new DataView(this.buffer.buffer);
  }
}

// Writers
export function writeCreateNode(writer: CommandWriter, nodeId: number, tag: string): void {
  writer.writeU8(UnifiedCommandOp.CREATE_NODE);
  writer.writeU32(nodeId);
  writer.writeString(tag);
}

export function writeSetText(writer: CommandWriter, nodeId: number, text: string): void {
  writer.writeU8(UnifiedCommandOp.SET_TEXT);
  writer.writeU32(nodeId);
  writer.writeString(text);
}

export function writeSetAttribute(writer: CommandWriter, nodeId: number, key: string, value: string): void {
  writer.writeU8(UnifiedCommandOp.SET_ATTRIBUTE);
  writer.writeU32(nodeId);
  writer.writeString(key);
  writer.writeString(value);
}

export function writeSetStyle(writer: CommandWriter, nodeId: number, key: string, value: string): void {
  writer.writeU8(UnifiedCommandOp.SET_STYLE);
  writer.writeU32(nodeId);
  writer.writeString(key);
  writer.writeString(value);
}

export function writeAppendChild(writer: CommandWriter, parentId: number, childId: number): void {
  writer.writeU8(UnifiedCommandOp.APPEND_CHILD);
  writer.writeU32(parentId);
  writer.writeU32(childId);
}

export function writeSetRoot(writer: CommandWriter, nodeId: number): void {
  writer.writeU8(UnifiedCommandOp.SET_ROOT);
  writer.writeU32(nodeId);
}

export function writeAddListener(writer: CommandWriter, nodeId: number, event: string): void {
  writer.writeU8(UnifiedCommandOp.ADD_LISTENER);
  writer.writeU32(nodeId);
  writer.writeString(event);
}

export function writeRemoveNode(writer: CommandWriter, nodeId: number): void {
  writer.writeU8(UnifiedCommandOp.REMOVE_NODE);
  writer.writeU32(nodeId);
}


// Readers

export class BinaryCommandReader {
  private view: DataView;
  private cursor: number = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
  }

  hasMore(): boolean {
    return this.cursor < this.view.byteLength;
  }

  readU8(): number {
    const value = this.view.getUint8(this.cursor);
    this.cursor += 1;
    return value;
  }

  readU32(): number {
    const value = this.view.getUint32(this.cursor, true);
    this.cursor += 4;
    return value;
  }

  readString(): string {
    const len = this.readU32();
    const bytes = new Uint8Array(this.view.buffer, this.cursor, len);
    this.cursor += len;
    return decodeString(bytes);
  }
}

export interface Command {
  op: UnifiedCommandOp;
  data: any; 
}

export function readCommand(reader: BinaryCommandReader): Command | null {
  if (!reader.hasMore()) return null;

  const op = reader.readU8() as UnifiedCommandOp;

  switch (op) {
    case UnifiedCommandOp.CREATE_NODE:
      return { op, data: { nodeId: reader.readU32(), tag: reader.readString() } };
    case UnifiedCommandOp.SET_TEXT:
      return { op, data: { nodeId: reader.readU32(), text: reader.readString() } };
    case UnifiedCommandOp.SET_ATTRIBUTE:
      return { op, data: { nodeId: reader.readU32(), key: reader.readString(), value: reader.readString() } };
    case UnifiedCommandOp.SET_STYLE:
        return { op, data: { nodeId: reader.readU32(), key: reader.readString(), value: reader.readString() } };
    case UnifiedCommandOp.APPEND_CHILD:
      return { op, data: { parentId: reader.readU32(), childId: reader.readU32() } };
    case UnifiedCommandOp.SET_ROOT:
      return { op, data: { nodeId: reader.readU32() } };
    case UnifiedCommandOp.ADD_LISTENER:
      return { op, data: { nodeId: reader.readU32(), event: reader.readString() } };
    case UnifiedCommandOp.REMOVE_NODE:
      return { op, data: { nodeId: reader.readU32() } };
    default:
      throw new Error(`Unknown command op: ${op}`);
  }
}

export function readAllCommands(buffer: ArrayBuffer): Command[] {
  const reader = new BinaryCommandReader(buffer);
  const commands: Command[] = [];
  while (reader.hasMore()) {
    const cmd = readCommand(reader);
    if (cmd) commands.push(cmd);
  }
  return commands;
}
