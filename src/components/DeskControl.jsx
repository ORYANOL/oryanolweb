import React, { useState, useEffect, useRef, useCallback } from 'react';
import '../styles/DeskControl.css';
import {
  MIN_CM,
  MAX_CM,
  TOL_CM,
  CMD,
  RealDesk,
  DemoDesk,
  isBluetoothSupported,
  describeError,
} from '../utils/idasenBle';

const STORAGE_KEY = 'idasen.presets';
const MAX_PRESETS = 8;
const DEFAULT_PRESETS = [
  { name: 'Sit', cm: 72 },
  { name: 'Stand', cm: 110 },
];

const loadPresets = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored) && stored.length) return stored;
  } catch {
    // Storage unavailable or corrupt; fall back to defaults.
  }
  return DEFAULT_PRESETS;
};

const fmt = (cm) => cm.toFixed(1);

const DeskControl = () => {
  const [status, setStatus] = useState('disconnected'); // disconnected | connecting | connected | demo
  const [height, setHeight] = useState(null);
  const [presets, setPresets] = useState(loadPresets);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [activeDir, setActiveDir] = useState(null); // 'up' | 'down' while a button is held
  const [target, setTarget] = useState(null); // cm, while moving to a preset
  const [message, setMessage] = useState('');
  const [connectMessage, setConnectMessage] = useState('');

  const deskRef = useRef(null);
  const heightRef = useRef(null);
  const holdTimer = useRef(null);
  const gotoLoop = useRef(null);

  const supported = isBluetoothSupported();
  const isOn = status === 'connected' || status === 'demo';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage errors.
    }
  }, [presets]);

  const reportError = useCallback((e) => {
    setMessage(`Desk error: ${e && e.message ? e.message : e}`);
  }, []);

  const stopAll = useCallback(() => {
    if (holdTimer.current) {
      clearInterval(holdTimer.current);
      holdTimer.current = null;
    }
    if (gotoLoop.current) {
      clearInterval(gotoLoop.current);
      gotoLoop.current = null;
    }
    setActiveDir(null);
    setTarget(null);
    const desk = deskRef.current;
    if (desk) desk.send(CMD.stop).catch(reportError);
  }, [reportError]);

  const startHold = (dir) => {
    const desk = deskRef.current;
    if (!desk) return;
    stopAll();
    setMessage('');
    setActiveDir(dir);
    const bytes = dir === 'up' ? CMD.up : CMD.down;
    desk.send(bytes).catch(reportError);
    // The desk keeps moving only while commands keep arriving.
    holdTimer.current = setInterval(() => desk.send(bytes).catch(reportError), 200);
  };

  const endHold = (dir) => {
    if (holdTimer.current && activeDir === dir) stopAll();
  };

  const goTo = (cm) => {
    const desk = deskRef.current;
    if (!desk || heightRef.current === null) return;
    stopAll();
    setMessage('');
    setTarget(cm);
    const started = Date.now();
    const push = () => {
      if (Math.abs(heightRef.current - cm) <= TOL_CM || Date.now() - started > 60000) {
        clearInterval(gotoLoop.current);
        gotoLoop.current = null;
        setTarget(null);
        return;
      }
      desk.goto(cm).catch(reportError);
    };
    push();
    gotoLoop.current = setInterval(push, 300);
  };

  const connect = async (demo) => {
    setConnectMessage('');
    if (!demo && !supported) {
      setConnectMessage('This browser has no Web Bluetooth. Use Chrome or Edge, or try demo mode.');
      return;
    }
    const desk = demo ? new DemoDesk() : new RealDesk();
    desk.onHeight = (cm) => {
      heightRef.current = cm;
      setHeight(cm);
    };
    desk.onDisconnect = () => {
      stopAll();
      deskRef.current = null;
      heightRef.current = null;
      setHeight(null);
      setStatus('disconnected');
      setConnectMessage('The desk disconnected.');
    };
    deskRef.current = desk;
    setStatus('connecting');
    try {
      await desk.connect();
      setStatus(demo ? 'demo' : 'connected');
    } catch (e) {
      deskRef.current = null;
      setStatus('disconnected');
      setConnectMessage(describeError(e));
    }
  };

  const disconnect = () => {
    const desk = deskRef.current;
    stopAll();
    deskRef.current = null;
    heightRef.current = null;
    setHeight(null);
    setStatus('disconnected');
    if (desk) desk.disconnect();
  };

  // Never leave the desk moving: stop when the tab is hidden, the window loses focus,
  // Escape is pressed, or the tool is closed.
  useEffect(() => {
    const halt = () => {
      if (holdTimer.current || gotoLoop.current) stopAll();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') halt();
    };
    const onVisibility = () => {
      if (document.hidden) halt();
    };
    window.addEventListener('blur', halt);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', halt);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stopAll]);

  useEffect(
    () => () => {
      clearInterval(holdTimer.current);
      clearInterval(gotoLoop.current);
      const desk = deskRef.current;
      if (desk) {
        desk.send(CMD.stop).catch(() => {});
        desk.disconnect();
      }
    },
    []
  );

  const savePreset = () => {
    if (height === null) return;
    const name = presetName.trim() || `Preset ${presets.length + 1}`;
    setPresets((p) => [...p, { name, cm: Math.round(height * 10) / 10 }]);
    setPresetName('');
    setSaving(false);
  };

  const deletePreset = (index) => setPresets((p) => p.filter((_, i) => i !== index));

  const holdProps = (dir) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      startHold(dir);
    },
    onPointerUp: () => endHold(dir),
    onPointerCancel: () => endHold(dir),
    onLostPointerCapture: () => endHold(dir),
    onKeyDown: (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        startHold(dir);
      }
    },
    onKeyUp: (e) => {
      if (e.key === ' ' || e.key === 'Enter') endHold(dir);
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  const pct =
    height === null ? 0 : Math.max(0, Math.min(100, ((height - MIN_CM) / (MAX_CM - MIN_CM)) * 100));
  const targetPct =
    target === null ? 0 : Math.max(0, Math.min(100, ((target - MIN_CM) / (MAX_CM - MIN_CM)) * 100));

  const statusText = {
    disconnected: 'Disconnected',
    connecting: 'Connecting…',
    connected: 'Connected',
    demo: 'Demo mode',
  }[status];

  if (!isOn) {
    return (
      <div className="dc-container">
        <div className="dc-connect-card">
          <div className="dc-connect-icon">
            <i className="fas fa-up-down"></i>
          </div>
          <p className="dc-help">
            {supported
              ? 'Switch the desk on, then pair it. Close the IKEA Home smart app first, because the desk accepts only one Bluetooth connection at a time.'
              : 'This browser cannot use Web Bluetooth. Open this page in Chrome or Edge to control a desk, or try demo mode to see how it works.'}
          </p>
          <button
            type="button"
            className="dc-btn dc-btn-primary"
            onClick={() => connect(false)}
            disabled={status === 'connecting' || !supported}
          >
            <i className="fab fa-bluetooth-b"></i>
            {status === 'connecting' ? 'Connecting…' : 'Connect to desk'}
          </button>
          <button
            type="button"
            className="dc-btn dc-btn-ghost"
            onClick={() => connect(true)}
            disabled={status === 'connecting'}
          >
            Try demo mode
          </button>
          <p className="dc-message" role="alert">
            {connectMessage}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dc-container">
      <div className="dc-status-row">
        <span className={`dc-pill ${status}`} role="status">
          <span className="dc-dot"></span>
          {statusText}
        </span>
        <button type="button" className="dc-link-btn" onClick={disconnect}>
          Disconnect
        </button>
      </div>

      <div className="dc-readout">
        <div className="dc-label">Current height</div>
        <div className="dc-height">
          <output>{height === null ? '--.-' : fmt(height)}</output>
          <span>cm</span>
        </div>
        <div>
          <div className="dc-track">
            <div className="dc-fill" style={{ width: `${pct}%` }}></div>
            {target !== null && <div className="dc-target" style={{ left: `${targetPct}%` }}></div>}
          </div>
          <div className="dc-scale">
            <span>{MIN_CM} cm</span>
            <span>{MAX_CM} cm</span>
          </div>
        </div>
      </div>

      <div className="dc-moves">
        <button
          type="button"
          className={`dc-move dc-move-up ${activeDir === 'up' ? 'held' : ''}`}
          aria-label="Raise desk, hold to move"
          {...holdProps('up')}
        >
          <i className="fas fa-chevron-up"></i>
          Raise
        </button>
        <button
          type="button"
          className={`dc-move dc-move-down ${activeDir === 'down' ? 'held' : ''}`}
          aria-label="Lower desk, hold to move"
          {...holdProps('down')}
        >
          <i className="fas fa-chevron-down"></i>
          Lower
        </button>
      </div>

      {target !== null && (
        <button type="button" className="dc-btn dc-btn-stop" onClick={stopAll}>
          <i className="fas fa-stop"></i> Stop
        </button>
      )}

      <div className="dc-presets">
        <div className="dc-presets-head">
          <span className="dc-label">Presets</span>
          <button type="button" className="dc-link-btn" onClick={() => setEditing((v) => !v)}>
            {editing ? 'Done' : 'Edit'}
          </button>
        </div>
        <div className="dc-grid">
          {presets.map((p, i) => {
            const current = height !== null && Math.abs(p.cm - height) <= 0.5;
            return (
              <div className="dc-preset-wrap" key={`${p.name}-${i}`}>
                <button
                  type="button"
                  className={`dc-preset ${current ? 'current' : ''}`}
                  onClick={() => !editing && goTo(p.cm)}
                >
                  <b>{p.name}</b>
                  <small>{fmt(p.cm)} cm</small>
                </button>
                {editing && (
                  <button
                    type="button"
                    className="dc-del"
                    aria-label={`Delete preset ${p.name}`}
                    onClick={() => deletePreset(i)}
                  >
                    <i className="fas fa-times"></i>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {saving ? (
        <div className="dc-save-row">
          <input
            type="text"
            className="dc-input"
            value={presetName}
            maxLength={14}
            placeholder="Preset name"
            aria-label="Preset name"
            autoComplete="off"
            autoFocus
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && savePreset()}
          />
          <button type="button" className="dc-btn dc-btn-primary" onClick={savePreset}>
            Save
          </button>
          <button type="button" className="dc-btn dc-btn-ghost" onClick={() => setSaving(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="dc-btn dc-btn-ghost"
          onClick={() => {
            if (presets.length >= MAX_PRESETS) {
              setMessage(`${MAX_PRESETS} presets is the limit. Delete one first.`);
              return;
            }
            setSaving(true);
          }}
        >
          <i className="fas fa-plus"></i> Save current height as preset
        </button>
      )}
      <p className="dc-message" role="alert">
        {message}
      </p>
    </div>
  );
};

export default DeskControl;
