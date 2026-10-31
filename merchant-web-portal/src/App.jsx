import React, { useState } from 'react';
import { supabase } from './lib/supabase';
import { 
  Building2, 
  User, 
  CreditCard, 
  Lock, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  FileText, 
  Landmark,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Loader2
} from 'lucide-react';

function App() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    // Account
    email: '',
    password: '',
    confirmPassword: '',
    // Personal
    fullName: '',
    dob: '',
    phone: '',
    address: '',
    // KYC
    pan: '',
    aadhar: '',
    // Bank
    accountNumber: '',
    bankName: '',
    branch: '',
    ifsc: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const nextStep = () => {
    setError('');
    // Validation
    if (step === 1) {
      if (!formData.email || !formData.password) return setError('Email and Password are required');
      if (formData.password !== formData.confirmPassword) return setError('Passwords do not match');
    }
    if (step === 2) {
      if (!formData.fullName || !formData.phone || !formData.address) return setError('Please fill all personal details');
    }
    if (step === 3) {
      if (!formData.pan || !formData.aadhar) return setError('Please provide your PAN and Aadhar details');
    }
    setStep(s => s + 1);
  };

  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.accountNumber || !formData.ifsc) return setError('Please provide Bank Details');
    
    setLoading(true);
    setError('');

    try {
      // 1. Create Auth Account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
            role: 'merchant'
          }
        }
      });

      if (authError) throw authError;

      if (authData?.user) {
        // 2. Update/Upsert the user profile in the public table
        const { error: dbError } = await supabase
          .from('users')
          .upsert({
            id: authData.user.id,
            email: formData.email,
            full_name: formData.fullName,
            phone_number: formData.phone,
            dob: formData.dob,
            address: formData.address,
            pan_details: formData.pan,
            aadhar_details: formData.aadhar,
            role: 'merchant',
            bank_details: {
              account_number: formData.accountNumber,
              bank_name: formData.bankName,
              branch: formData.branch,
              ifsc: formData.ifsc
            }
          });

        if (dbError) throw dbError;
        
        // Success
        setStep(5);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create merchant account');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => {
    return (
      <div className="flex justify-between items-center mb-10 relative">
        <div className="absolute left-0 top-1/2 w-full h-0.5 bg-dark-700 -z-10 transform -translate-y-1/2"></div>
        <div className="absolute left-0 top-1/2 h-0.5 bg-primary transition-all duration-300 -z-10 transform -translate-y-1/2" style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
        
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step >= i ? 'bg-primary text-dark-900 shadow-[0_0_15px_rgba(255,215,0,0.4)]' : 'bg-dark-800 border border-dark-700 text-text-dim'}`}>
            {step > i ? <CheckCircle size={18} /> : i}
          </div>
        ))}
      </div>
    );
  };

  if (step === 5) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-panel rounded-2xl p-10 max-w-lg w-full text-center border-t border-t-primary/30">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={48} className="text-primary" />
          </div>
          <h2 className="text-3xl font-bold mb-4">Registration Successful!</h2>
          <p className="text-text-dim mb-8 text-lg">
            Welcome to the elite merchant network. Your account has been securely created.
          </p>
          <div className="bg-dark-800 border border-dark-700 rounded-xl p-6 mb-8">
            <p className="text-white font-medium">Download the mobile application and login with your email and password.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="glass-panel w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row">
        
        {/* Left Sidebar */}
        <div className="w-full md:w-1/3 bg-dark-800 p-8 flex flex-col justify-between border-r border-dark-700">
          <div>
            <div className="flex items-center gap-3 mb-12">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                <Building2 className="text-dark-900" size={20} />
              </div>
              <h1 className="text-xl font-bold tracking-wider">MERCHANT<span className="text-primary">.</span></h1>
            </div>
            
            <h2 className="text-2xl font-bold mb-4">Partner With Us</h2>
            <p className="text-text-dim text-sm leading-relaxed mb-8">
              Join the premium commerce platform. Fill in your details to get verified and start selling to high-value customers.
            </p>
          </div>
          
          <div className="hidden md:block">
            <div className="flex items-center gap-2 text-xs text-text-dim">
              <Lock size={12} /> Secure 256-bit Encryption
            </div>
          </div>
        </div>

        {/* Right Form Area */}
        <div className="w-full md:w-2/3 p-8 sm:p-12 relative">
          {renderStepIndicator()}

          <h3 className="text-2xl font-bold mb-2">
            {step === 1 && 'Account Details'}
            {step === 2 && 'Personal Information'}
            {step === 3 && 'KYC Verification'}
            {step === 4 && 'Bank Details'}
          </h3>
          <p className="text-text-dim mb-8 text-sm">
            {step === 1 && 'Set up your login credentials'}
            {step === 2 && 'Tell us a bit about yourself'}
            {step === 3 && 'Required for legal compliance'}
            {step === 4 && 'Where should we send your payouts?'}
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={step === 4 ? handleSubmit : (e) => e.preventDefault()} className="space-y-5">
            
            {/* STEP 1: Account */}
            {step === 1 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email Address" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Create Password" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Re-enter Password" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
              </div>
            )}

            {/* STEP 2: Personal */}
            {step === 2 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Full Legal Name" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                    <input type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors [&::-webkit-calendar-picker-indicator]:invert" />
                  </div>
                  <div className="relative flex-1">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Phone Number" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                  </div>
                </div>
                <div className="relative">
                  <MapPin className="absolute left-4 top-4 text-text-dim" size={18} />
                  <textarea name="address" value={formData.address} onChange={handleChange} placeholder="Full Residential Address" rows={3} className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors resize-none" required />
                </div>
              </div>
            )}

            {/* STEP 3: KYC */}
            {step === 3 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="relative">
                  <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="text" name="pan" value={formData.pan} onChange={handleChange} placeholder="PAN Number (10 Characters)" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors uppercase" maxLength={10} required />
                </div>
                <div className="relative">
                  <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="text" name="aadhar" value={formData.aadhar} onChange={handleChange} placeholder="Aadhar Number (12 Digits)" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" maxLength={12} required />
                </div>
                <div className="bg-dark-800/50 p-4 rounded-xl border border-dark-700/50 mt-4">
                  <p className="text-xs text-text-dim flex items-start gap-2">
                    <Lock size={14} className="mt-0.5 shrink-0" />
                    Your documents are heavily encrypted. We use this information strictly for KYC verification as mandated by government regulations.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4: Bank */}
            {step === 4 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="relative">
                  <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="text" name="accountNumber" value={formData.accountNumber} onChange={handleChange} placeholder="Bank Account Number" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
                <div className="relative">
                  <Landmark className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                  <input type="text" name="bankName" value={formData.bankName} onChange={handleChange} placeholder="Bank Name (e.g. HDFC, SBI)" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                </div>
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                    <input type="text" name="branch" value={formData.branch} onChange={handleChange} placeholder="Branch Name" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors" required />
                  </div>
                  <div className="relative flex-1">
                    <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                    <input type="text" name="ifsc" value={formData.ifsc} onChange={handleChange} placeholder="IFSC Code" className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-primary transition-colors uppercase" required />
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center gap-4 pt-6 mt-8 border-t border-dark-700">
              {step > 1 && (
                <button 
                  type="button" 
                  onClick={prevStep}
                  disabled={loading}
                  className="px-6 py-3 rounded-xl font-medium text-text-dim hover:text-white hover:bg-dark-800 transition-colors flex items-center gap-2"
                >
                  <ArrowLeft size={16} /> Back
                </button>
              )}
              
              {step < 4 ? (
                <button 
                  type="button" 
                  onClick={nextStep}
                  className="flex-1 bg-primary text-dark-900 py-3 rounded-xl font-bold tracking-wide shadow-[0_4px_15px_rgba(255,215,0,0.3)] hover:shadow-[0_6px_20px_rgba(255,215,0,0.4)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                >
                  Continue <ArrowRight size={16} />
                </button>
              ) : (
                <button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1 bg-primary text-dark-900 py-3 rounded-xl font-bold tracking-wide shadow-[0_4px_15px_rgba(255,215,0,0.3)] hover:shadow-[0_6px_20px_rgba(255,215,0,0.4)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : 'Submit Registration'}
                </button>
              )}
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}

export default App;
