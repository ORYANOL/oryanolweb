// Web Bluetooth driver for IKEA IDÅSEN (Linak DPG) desks, plus a simulated desk for demo mode.
// Both desks expose the same interface:
//   connect(), send(bytes), goto(cm), disconnect(), onHeight(cm), onDisconnect(), name

export const MIN_CM = 62;
export const MAX_CM = 127;
export const TOL_CM = 0.3;

const SVC = {
  control: '99fa0001-338a-1024-8a49-009c0215f78a',
  position: '99fa0020-338a-1024-8a49-009c0215f78a',
  reference: '99fa0030-338a-1024-8a49-009c0215f78a',
};
const CHR = {
  command: '99fa0002-338a-1024-8a49-009c0215f78a',
  height: '99fa0021-338a-1024-8a49-009c0215f78a',
  refInput: '99fa0031-338a-1024-8a49-009c0215f78a',
};

export const CMD = {
  up: [0x47, 0x00],
  down: [0x46, 0x00],
  stop: [0xff, 0x00],
};

// The desk reports height in 0.01 cm above its lowest position (62 cm).
const rawToCm = (raw) => MIN_CM + raw / 100;
const cmToRaw = (cm) => Math.round((cm - MIN_CM) * 100);
const clampCm = (cm) => Math.min(MAX_CM, Math.max(MIN_CM, cm));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function step(label, fn) {
  try {
    return await fn();
  } catch (e) {
    if (e && typeof e === 'object') e.step = label;
    throw e;
  }
}

export const isBluetoothSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.bluetooth;

export function describeError(e) {
  if (e && e.name === 'NotFoundError' && e.step === 'choosing the device') {
    return 'No desk selected.';
  }
  const where = (e && e.step) || 'connecting';
  const what = e && e.message ? `${e.name ? `${e.name}: ` : ''}${e.message}` : String(e);
  return `Failed while ${where}: ${what}`;
}

export function RealDesk() {
  const self = this;
  let device = null;
  let server = null;
  let cmdChr = null;
  let refChr = null;
  let hChr = null;
  let queue = Promise.resolve();
  let poll = null;
  let lastCm = null;

  self.onHeight = () => {};
  self.onDisconnect = () => {};
  self.name = 'Desk';

  const enqueue = (fn) => {
    queue = queue.then(fn, fn);
    return queue;
  };
  const report = (raw) => {
    lastCm = rawToCm(raw);
    self.onHeight(lastCm);
  };
  const onNotify = (e) => report(e.target.value.getUint16(0, true));
  const stopPoll = () => {
    if (poll) {
      clearInterval(poll);
      poll = null;
    }
  };
  const write = (chr, bytes) => {
    const data = new Uint8Array(bytes);
    return chr.writeValueWithoutResponse
      ? chr.writeValueWithoutResponse(data).catch(() => chr.writeValue(data))
      : chr.writeValue(data);
  };

  self.connect = async () => {
    if (!device) {
      device = await step('choosing the device', () =>
        navigator.bluetooth.requestDevice({
          filters: [{ namePrefix: 'Desk' }, { services: [SVC.control] }],
          optionalServices: [SVC.control, SVC.position, SVC.reference],
        })
      );
      device.addEventListener('gattserverdisconnected', () => {
        stopPoll();
        self.onDisconnect();
      });
    }

    server = await step('opening the Bluetooth connection', async () => {
      let err = null;
      for (let i = 0; i < 4; i += 1) {
        try {
          return await device.gatt.connect();
        } catch (e) {
          err = e;
          await sleep(1200);
        }
      }
      throw err;
    });

    const services = await step('finding the desk services', async () => {
      let lastErr = null;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          if (!device.gatt.connected) {
            await sleep(600);
            server = await device.gatt.connect();
          }
          const control = await server.getPrimaryService(SVC.control);
          const position = await server.getPrimaryService(SVC.position);
          let reference = null;
          try {
            reference = await server.getPrimaryService(SVC.reference);
          } catch {
            reference = null;
          }
          return { control, position, reference };
        } catch (e) {
          lastErr = e;
          await sleep(400);
        }
      }
      throw lastErr;
    });

    await step('reading the desk characteristics', async () => {
      cmdChr = await services.control.getCharacteristic(CHR.command);
      hChr = await services.position.getCharacteristic(CHR.height);
      if (services.reference) {
        try {
          refChr = await services.reference.getCharacteristic(CHR.refInput);
        } catch {
          refChr = null;
        }
      }
    });

    await step('reading the current height', async () => {
      report((await hChr.readValue()).getUint16(0, true));
    });

    try {
      hChr.addEventListener('characteristicvaluechanged', onNotify);
      await hChr.startNotifications();
    } catch {
      // Some stacks refuse notifications; fall back to polling.
      poll = setInterval(() => {
        enqueue(() => hChr.readValue().then((v) => report(v.getUint16(0, true)))).catch(() => {});
      }, 300);
    }
    self.name = device.name || 'Desk';
  };

  self.send = (bytes) => enqueue(() => write(cmdChr, bytes));

  self.goto = (cm) => {
    const target = clampCm(cm);
    if (refChr) {
      const raw = cmToRaw(target);
      return enqueue(() => write(refChr, [raw & 0xff, raw >> 8]));
    }
    // No reference-input service: steer with up/down commands instead.
    if (lastCm === null || Math.abs(lastCm - target) <= TOL_CM) return self.send(CMD.stop);
    return self.send(lastCm < target ? CMD.up : CMD.down);
  };

  self.disconnect = () => {
    stopPoll();
    if (device && device.gatt.connected) device.gatt.disconnect();
  };
}

export function DemoDesk() {
  const self = this;
  const SPEED = 3.6; // cm per second, close to the real desk
  let h = 78.4;
  let dir = 0;
  let target = null;
  let timer = null;
  let last = 0;

  self.onHeight = () => {};
  self.onDisconnect = () => {};
  self.name = 'Demo desk';

  const tick = () => {
    const now = performance.now();
    const step = SPEED * ((now - last) / 1000);
    last = now;
    if (target !== null) {
      const d = target - h;
      if (Math.abs(d) <= step) {
        h = target;
        target = null;
        dir = 0;
      } else {
        dir = d > 0 ? 1 : -1;
      }
    }
    if (dir !== 0) h = clampCm(h + dir * step);
    if ((h === MAX_CM && dir > 0) || (h === MIN_CM && dir < 0)) dir = 0;
    self.onHeight(h);
    if (dir === 0 && target === null) {
      clearInterval(timer);
      timer = null;
    }
  };
  const run = () => {
    if (!timer) {
      last = performance.now();
      timer = setInterval(tick, 50);
    }
  };

  self.connect = async () => {
    await sleep(400);
    self.onHeight(h);
  };
  self.send = async (bytes) => {
    if (bytes[0] === CMD.up[0]) {
      target = null;
      dir = 1;
      run();
    } else if (bytes[0] === CMD.down[0]) {
      target = null;
      dir = -1;
      run();
    } else if (bytes[0] === CMD.stop[0]) {
      target = null;
      dir = 0;
    }
  };
  self.goto = async (cm) => {
    target = clampCm(cm);
    run();
  };
  self.disconnect = () => {
    dir = 0;
    target = null;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}
