'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPromptModal() {
  const {
    authPromptOpen,
    authPromptReason,
    closeAuthPrompt,
    signIn,
    signUp,
    isConfigured,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setErrorMsg('');
    setInfoMsg('');
    closeAuthPrompt();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
        setErrorMsg('Please enter a valid 10-digit Indian mobile number, or leave it blank.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        setPassword('');
      } else {
        const res = await signUp({ fullName, phone, email, password });
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        if (res.needsEmailVerification) {
          setInfoMsg(
            'Account created! Please check your email inbox and click the verification link, then sign in here.'
          );
          setMode('login');
          setPassword('');
          return;
        }
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authPromptOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Sign in required"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white border border-[#EFE8E1] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4 font-sans"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close sign in modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EFE8E1] flex items-center justify-center text-[#1C1917] hover:text-[#7A1C3B] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1.5 pr-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6E9EE] border border-[#FADDE3] text-[10px] font-bold uppercase tracking-wider text-[#7A1C3B]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Login Required</span>
              </span>
              <h2 className="font-heading text-2xl text-[#1C1917]">
                {mode === 'login' ? 'Sign In to Continue' : 'Create Your Account'}
              </h2>
              <p className="text-xs text-[#78716C] leading-relaxed">{authPromptReason}</p>
            </div>

            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FAF7F2] border border-[#EFE8E1] text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`py-2 rounded-xl transition cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#7A1C3B] shadow-2xs font-bold' : 'text-[#78716C]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`py-2 rounded-xl transition cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#7A1C3B] shadow-2xs font-bold' : 'text-[#78716C]'
                }`}
              >
                Create Account
              </button>
            </div>

            {!isConfigured && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Supabase client auth is not configured in environment variables yet.
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {infoMsg}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-[#B3261E]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <>
                  <div className="space-y-1">
                    <label htmlFor="modal-cust-name" className="block text-xs font-semibold text-[#1C1917]">
                      Full Name <span className="text-[#B3261E]">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="modal-cust-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F2] border border-[#EFE8E1] rounded-xl text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#7A1C3B]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="modal-cust-phone" className="block text-xs font-semibold text-[#1C1917]">
                      Phone Number <span className="text-[#8C827A] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="modal-cust-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit mobile number (optional)"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F2] border border-[#EFE8E1] rounded-xl text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#7A1C3B]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label htmlFor="modal-cust-email" className="block text-xs font-semibold text-[#1C1917]">
                  Email Address <span className="text-[#B3261E]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="modal-cust-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F2] border border-[#EFE8E1] rounded-xl text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#7A1C3B]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="modal-cust-password" className="block text-xs font-semibold text-[#1C1917]">
                  Password <span className="text-[#B3261E]">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="modal-cust-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#FAF7F2] border border-[#EFE8E1] rounded-xl text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#7A1C3B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#1C1917] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full py-3 px-6 rounded-full bg-[#7A1C3B] hover:bg-[#5A1230] disabled:opacity-60 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition cursor-pointer mt-1"
              >
                <span>
                  {submitting
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Sign In & Continue'
                      : 'Create Account & Continue'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 border-t border-[#EFE8E1] flex items-center justify-between text-[11px] text-[#8C827A]">
              <button
                type="button"
                onClick={handleClose}
                className="hover:text-[#1C1917] font-medium cursor-pointer"
              >
                Continue browsing as guest
              </button>
              <Link
                href="/login"
                onClick={handleClose}
                className="text-[#7A1C3B] font-semibold hover:underline"
              >
                Full login page →
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
