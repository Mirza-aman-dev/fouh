import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);

  useEffect(() => {
    // Check if we arrived via a recovery link (Supabase sets session from URL hash automatically)
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovering(true);
      } else if (event === 'SIGNED_IN' && window.location.hash.includes('type=recovery')) {
        setIsRecovering(true);
      }
    });

    // Fallback manual check
    if (window.location.hash.includes('type=recovery')) {
      setIsRecovering(true);
    }
  }, []);

  const handleReset = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (password !== confirmPassword) {
      return setError("Passwords don't match");
    }
    
    if (password.length < 6) {
      return setError("Password must be at least 6 characters");
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: password });
      if (error) throw error;
      
      setSuccess(true);
      
      // Optional: Sign out immediately so their session is clean for mobile login
      await supabase.auth.signOut();
    } catch (err) {
      setError(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-0 left-0 w-full h-96 bg-primary/20 rounded-full blur-[120px] -translate-y-1/2 opacity-50" />
      <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-secondary/10 rounded-full blur-[150px] translate-y-1/3 translate-x-1/3" />
      
      <div className="w-full max-w-md bg-dark-800/80 backdrop-blur-xl border border-dark-700 p-8 rounded-3xl shadow-2xl z-10 relative">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold tracking-tight mb-2">
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              FOH
            </span>
          </h1>
          <p className="text-gray-400 text-lg">Reset your password</p>
        </div>

        {success ? (
          <div className="bg-green-500/10 border border-green-500/50 p-6 rounded-2xl text-center">
            <svg className="w-16 h-16 text-green-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-bold text-white mb-2">Password Updated!</h3>
            <p className="text-gray-300">
              Your password has been changed successfully. You can now close this window and log in to the FOH mobile app.
            </p>
          </div>
        ) : !isRecovering ? (
          <div className="text-center p-6 bg-red-500/10 border border-red-500/30 rounded-2xl">
            <p className="text-red-400">
              Invalid or expired recovery link. Please request a new password reset from the FOH app.
            </p>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-6">
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-xl text-sm text-center">
                {error}
              </div>
            )}
            
            <div className="space-y-4">
              <div>
                <input
                  type="password"
                  placeholder="New Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-700 rounded-xl py-4 px-5 text-white focus:outline-none focus:border-primary transition-colors"
                  required
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-700 rounded-xl py-4 px-5 text-white focus:outline-none focus:border-primary transition-colors"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-primary to-secondary text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-primary/25 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'UPDATING...' : 'UPDATE PASSWORD'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
