// components/ui/OtpModal.jsx
// 6-box simulated OTP verification dialog for phone identifiers.
// Displays devOtp when returned by the server in development mode.

import { useEffect, useRef, useState } from 'react';
import api from '../../lib/api.js';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

export default function OtpModal({ open, identifier, onClose, onVerified }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const inputsRef = useRef([]);

  async function requestOtp(targetId) {
    setError('');
    setSending(true);
    try {
      const res = await api.post(`/identifiers/${targetId}/otp/send`);
      setDevOtp(res.devOtp || '');
      setDigits(['', '', '', '', '', '']);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (err) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (open && identifier?.id) {
      requestOtp(identifier.id);
    }
  }, [open, identifier?.id]);

  function handleChange(index, val) {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Support pasting all 6 digits into box 0
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((d, i) => {
        next[i] = d;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, 5);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Enter all 6 digits.');
      return;
    }
    setError('');
    setVerifying(true);
    try {
      await api.post(`/identifiers/${identifier.id}/otp/verify`, { code });
      onVerified();
      onClose();
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Verify phone number">
      <p className="text-sm mb-4" style={{ color: 'var(--color-muted)' }}>
        Enter the 6-digit simulated OTP for{' '}
        <span style={{ color: 'var(--color-text)', fontFamily: 'var(--font-mono)' }}>
          {identifier?.maskedValue}
        </span>
      </p>

      {devOtp && (
        <div
          className="mb-4 p-3 rounded-xl border text-xs"
          style={{
            borderColor: 'var(--primary)',
            background: 'var(--primary-soft)',
            color: 'var(--primary)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          DEV OTP (also logged in server console): <strong className="text-sm">{devOtp}</strong>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl border text-sm"
          style={{
            borderColor: 'var(--danger)',
            background: 'var(--danger-soft)',
            color: 'var(--danger)',
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-5">
        <div className="flex justify-between gap-1.5 sm:gap-2" role="group" aria-label="6-digit OTP">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => {
                inputsRef.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={6}
              aria-label={`OTP digit ${i + 1}`}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-11 h-12 sm:w-12 sm:h-14 text-center text-lg font-bold rounded-xl border"
              style={{
                background: 'var(--surface-2)',
                borderColor: 'var(--color-line)',
                color: 'var(--color-text)',
                fontFamily: 'var(--font-mono)',
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={sending}
            onClick={() => requestOtp(identifier.id)}
            className="text-xs underline cursor-pointer min-h-[44px] px-1 disabled:opacity-50"
            style={{ color: 'var(--primary)' }}
          >
            {sending ? 'Sending...' : 'Resend OTP'}
          </button>

          <Button type="submit" variant="success" disabled={verifying || sending}>
            {verifying ? 'Verifying...' : 'Verify OTP'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
