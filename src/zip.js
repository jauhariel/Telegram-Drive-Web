const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function updateCrc32(crc, buffer) {
  let value = crc;
  for (let index = 0; index < buffer.length; index += 1) {
    value = CRC_TABLE[(value ^ buffer[index]) & 0xff] ^ (value >>> 8);
  }
  return value >>> 0;
}

function finalizeCrc32(crc) {
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const value = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = Math.max(1980, value.getFullYear());
  const time =
    (value.getHours() << 11) | (value.getMinutes() << 5) | Math.floor(value.getSeconds() / 2);
  const day = ((year - 1980) << 9) | ((value.getMonth() + 1) << 5) | value.getDate();
  return { time: time & 0xffff, date: day & 0xffff };
}

function safeEntryName(name, usedNames) {
  const cleaned =
    String(name || 'file')
      .replace(/[\u0000-\u001f\u007f\\/]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200) || 'file';
  let candidate = cleaned;
  let counter = 1;
  while (usedNames.has(candidate.toLowerCase())) {
    counter += 1;
    const dot = cleaned.lastIndexOf('.');
    candidate =
      dot > 0
        ? `${cleaned.slice(0, dot)} (${counter})${cleaned.slice(dot)}`
        : `${cleaned} (${counter})`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

/**
 * Streaming ZIP writer using stored (uncompressed) entries with data
 * descriptors, so large Telegram files never have to be buffered in memory.
 */
export class ZipStreamWriter {
  constructor(writeChunk) {
    this.writeChunk = writeChunk;
    this.offset = 0;
    this.entries = [];
    this.usedNames = new Set();
  }

  async write(buffer) {
    if (!buffer.length) return;
    await this.writeChunk(buffer);
    this.offset += buffer.length;
  }

  async addStream(name, source, { date = new Date() } = {}) {
    const entryName = safeEntryName(name, this.usedNames);
    const nameBuffer = Buffer.from(entryName, 'utf8');
    const { time, date: dosDate } = dosDateTime(date);
    const flags = 0x0808; // Data descriptor + UTF-8 filename.
    const localOffset = this.offset;

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(flags, 6);
    header.writeUInt16LE(0, 8); // Store.
    header.writeUInt16LE(time, 10);
    header.writeUInt16LE(dosDate, 12);
    header.writeUInt32LE(0, 14); // CRC is in the data descriptor.
    header.writeUInt32LE(0, 18);
    header.writeUInt32LE(0, 22);
    header.writeUInt16LE(nameBuffer.length, 26);
    header.writeUInt16LE(0, 28);
    await this.write(Buffer.concat([header, nameBuffer]));

    let crc = 0xffffffff;
    let size = 0;
    for await (const chunk of source) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      if (!buffer.length) continue;
      crc = updateCrc32(crc, buffer);
      size += buffer.length;
      await this.write(buffer);
    }
    const finalCrc = finalizeCrc32(crc);
    const zip64 = size >= 0xffffffff;
    const descriptor = Buffer.alloc(zip64 ? 24 : 16);
    descriptor.writeUInt32LE(0x08074b50, 0);
    descriptor.writeUInt32LE(finalCrc, 4);
    if (zip64) {
      descriptor.writeBigUInt64LE(BigInt(size), 8);
      descriptor.writeBigUInt64LE(BigInt(size), 16);
    } else {
      descriptor.writeUInt32LE(size, 8);
      descriptor.writeUInt32LE(size, 12);
    }
    await this.write(descriptor);

    this.entries.push({
      nameBuffer,
      crc: finalCrc,
      size,
      offset: localOffset,
      time,
      date: dosDate,
      zip64,
    });
    return entryName;
  }

  async finish() {
    const directoryStart = this.offset;
    for (const entry of this.entries) {
      const sizeOverflow = entry.size >= 0xffffffff;
      const offsetOverflow = entry.offset >= 0xffffffff;
      const needZip64 = entry.zip64 || sizeOverflow || offsetOverflow;
      const extraValues = [];
      if (sizeOverflow) extraValues.push(entry.size, entry.size);
      if (offsetOverflow) extraValues.push(entry.offset);
      let extra = Buffer.alloc(0);
      if (extraValues.length) {
        extra = Buffer.alloc(4 + extraValues.length * 8);
        extra.writeUInt16LE(0x0001, 0);
        extra.writeUInt16LE(extraValues.length * 8, 2);
        extraValues.forEach((value, index) => {
          extra.writeBigUInt64LE(BigInt(value), 4 + index * 8);
        });
      }
      const versionNeeded = needZip64 ? 45 : 20;
      const central = Buffer.alloc(46);
      central.writeUInt32LE(0x02014b50, 0);
      central.writeUInt16LE((3 << 8) | versionNeeded, 4);
      central.writeUInt16LE(versionNeeded, 6);
      central.writeUInt16LE(0x0808, 8);
      central.writeUInt16LE(0, 10); // Store.
      central.writeUInt16LE(entry.time, 12);
      central.writeUInt16LE(entry.date, 14);
      central.writeUInt32LE(entry.crc, 16);
      central.writeUInt32LE(sizeOverflow ? 0xffffffff : entry.size, 20);
      central.writeUInt32LE(sizeOverflow ? 0xffffffff : entry.size, 24);
      central.writeUInt16LE(entry.nameBuffer.length, 28);
      central.writeUInt16LE(extra.length, 30);
      central.writeUInt16LE(0, 32);
      central.writeUInt16LE(0, 34);
      central.writeUInt16LE(0, 36);
      central.writeUInt32LE(0, 38);
      central.writeUInt32LE(offsetOverflow ? 0xffffffff : entry.offset, 42);
      await this.write(Buffer.concat([central, entry.nameBuffer, extra]));
    }

    const directorySize = this.offset - directoryStart;
    const count = this.entries.length;
    const needZip64Directory =
      count >= 0xffff || directoryStart >= 0xffffffff || directorySize >= 0xffffffff;

    if (needZip64Directory) {
      const zip64DirectoryOffset = this.offset;
      const record = Buffer.alloc(56);
      record.writeUInt32LE(0x06064b50, 0);
      record.writeBigUInt64LE(44n, 4);
      record.writeUInt16LE((3 << 8) | 45, 12);
      record.writeUInt16LE(45, 14);
      record.writeUInt32LE(0, 16);
      record.writeUInt32LE(0, 20);
      record.writeBigUInt64LE(BigInt(count), 24);
      record.writeBigUInt64LE(BigInt(count), 32);
      record.writeBigUInt64LE(BigInt(directorySize), 40);
      record.writeBigUInt64LE(BigInt(directoryStart), 48);
      await this.write(record);

      const locator = Buffer.alloc(20);
      locator.writeUInt32LE(0x07064b50, 0);
      locator.writeUInt32LE(0, 4);
      locator.writeBigUInt64LE(BigInt(zip64DirectoryOffset), 8);
      locator.writeUInt32LE(1, 16);
      await this.write(locator);
    }

    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(0, 4);
    end.writeUInt16LE(0, 6);
    end.writeUInt16LE(count >= 0xffff ? 0xffff : count, 8);
    end.writeUInt16LE(count >= 0xffff ? 0xffff : count, 10);
    end.writeUInt32LE(directorySize >= 0xffffffff ? 0xffffffff : directorySize, 12);
    end.writeUInt32LE(directoryStart >= 0xffffffff ? 0xffffffff : directoryStart, 16);
    end.writeUInt16LE(0, 20);
    await this.write(end);
  }
}
