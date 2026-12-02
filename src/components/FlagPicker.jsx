import React from 'react';
import {
  bigIntToFlagLetters,
  letterToBit,
  parseFlagToBigInt,
} from '../../shared/mangusTables.js';

export default function FlagPicker({ value, onChange, table, title }) {
  const mask = parseFlagToBigInt(value);

  const toggle = (letter) => {
    const bit = letterToBit(letter);
    const nextMask = (mask & bit) !== 0n ? mask & ~bit : mask | bit;
    onChange(bigIntToFlagLetters(nextMask));
  };

  return (
    <div className="field full">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label>{title}</label>
        <input
          className="input input-mono"
          style={{ width: 130, padding: '3px 7px', fontSize: 11.5 }}
          value={value || '0'}
          onChange={(e) => onChange(e.target.value)}
          title="Ham bayrak metni (ör. ABJKWe veya 0)"
        />
      </div>
      <div className="flag-grid">
        {table.map((item) => {
          const isOn = (mask & letterToBit(item.letter)) !== 0n;
          return (
            <button
              key={item.letter}
              type="button"
              className={`flag-pill ${isOn ? 'on' : ''}`}
              onClick={() => toggle(item.letter)}
              title={`${item.letter}: ${item.label}`}
            >
              <span className="flag-letter">{item.letter}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
