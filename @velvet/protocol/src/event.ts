import { encodeString, decodeString } from './utils';

export enum EventType {
  MOUSE_MOVE = 1,
  MOUSE_DOWN = 2,
  MOUSE_UP = 3,
  CLICK = 4,
  KEY_DOWN = 5,
  KEY_UP = 6,
  WINDOW_RESIZE = 7,
}

export interface BinaryEvent {
  type: EventType;
  targetId: number;
  data?: Record<string, any>;
}

// Writer

export class BinaryEventWriter {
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

  writeEvent(event: BinaryEvent): void {
    this.writeU8(event.type);
    this.writeU32(event.targetId);

    switch (event.type) {
      case EventType.MOUSE_MOVE:
      case EventType.CLICK:
        this.writeU32(event.data?.x || 0);
        this.writeU32(event.data?.y || 0);
        break;
      case EventType.KEY_DOWN:
      case EventType.KEY_UP:
        this.writeString(event.data?.key || "");
        break;
      case EventType.WINDOW_RESIZE:
        this.writeU32(event.data?.width || 0);
        this.writeU32(event.data?.height || 0);
        break;
    }
  }
}

// Reader

export class BinaryEventReader {
  private view: DataView;
  private cursor: number = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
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

  readEvent(): BinaryEvent | null {
    if (this.cursor >= this.view.byteLength) return null;

    const type = this.readU8() as EventType;
    const targetId = this.readU32();

    const event: BinaryEvent = { type, targetId, data: {} };

    switch (type) {
      case EventType.MOUSE_MOVE:
        event.data!.x = this.readU32();
        event.data!.y = this.readU32();
        break;
      case EventType.CLICK:
        event.data!.x = this.readU32();
        event.data!.y = this.readU32();
        break;
      case EventType.KEY_DOWN:
      case EventType.KEY_UP:
        event.data!.key = this.readString();
        break;
      case EventType.WINDOW_RESIZE:
        event.data!.width = this.readU32();
        event.data!.height = this.readU32();
        break;
    }

    return event;
  }

  readAll(): BinaryEvent[] {
    const events: BinaryEvent[] = [];
    let event;
    while ((event = this.readEvent()) !== null) {
      events.push(event);
    }
    return events;
  }
}
