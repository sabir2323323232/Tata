import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CITIES } from '../data/locations';
import { isValidEmailOrPhone } from '../lib/helpers';
import { UserRole } from '../types/marketplace';

interface AuthViewProps {
  onSuccess: (role: UserRole) => void;
  onCancel: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess, onCancel }) => {
  const {
    login,
    register,
    verifyAccountCode,
    requestPasswordReset,
    checkResetApproval,
    completePasswordReset,
  } = useStore();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'verify'>('login');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Login fields
  const [loginContact, setLoginContact] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('1998-01-01');
  const [regContact, setRegContact] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<Exclude<UserRole, 'admin'>>('customer');
  const [city, setCity] = useState('Swabi');
  const [village, setVillage] = useState('Dagai');
  const [address, setAddress] = useState('');
  const [shopName, setShopName] = useState('');

  // Verification step
  const [pendingUserId, setPendingUserId] = useState('');
  const [pendingRole, setPendingRole] = useState<UserRole>('customer');
  const [generatedCode, setGeneratedCode] = useState('');
  const [codeInput, setCodeInput] = useState('');

  // Forgot password
  const [resetContact, setResetContact] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const selectedCityObj = CITIES.find((c) => c.name === city) || CITIES[0];
  const resetStatus = resetContact.trim() ? checkResetApproval(resetContact) : 'none';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await login(loginContact, loginPassword);
    setLoading(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Could not sign in.');
      return;
    }
    onSuccess(res.user.role);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const kind = isValidEmailOrPhone(regContact);
    if (!kind) {
      setError('Please enter a real email address or a valid 10–14 digit phone number.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    const res = await register({
      firstName,
      lastName,
      dob,
      contact: regContact,
      contactType: kind,
      password: regPassword,
      role: regRole,
      city,
      village,
      address,
      shopName: regRole !== 'customer' ? shopName : undefined,
    });
    setLoading(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Registration failed.');
      return;
    }
    setPendingUserId(res.user.id);
    setPendingRole(res.user.role);
    setGeneratedCode(res.code || '');
    setMode('verify');
    setInfo(
      `Verification code sent to your ${kind} (${regContact}). For preview confirmation, your code is ${res.code}.`
    );
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (verifyAccountCode(pendingUserId, codeInput)) {
      onSuccess(pendingRole);
    } else {
      setError('Incorrect verification code. Please check the 6-digit code and try again.');
    }
  };

  const handleRequestReset = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const res = requestPasswordReset(resetContact);
    if (!res.ok) {
      setError(res.error || 'Could not send reset request.');
      return;
    }
    setInfo('Your reset request has been sent to the Admin Panel. Once Admin approves it, enter your new password below.');
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    const res = await completePasswordReset(resetContact, newPassword);
    if (!res.ok) {
      setError(res.error || 'Could not reset password.');
      return;
    }
    setMode('login');
    setLoginContact(resetContact);
    setLoginPassword('');
    setInfo('Password updated successfully. Please sign in.');
  };

  const quickDemoLogin = async (email: string) => {
    setError('');
    setLoading(true);
    const res = await login(email, 'demo1234');
    setLoading(false);
    if (res.ok && res.user) {
      onSuccess(res.user.role);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm text-[#52605A] hover:text-[#11181C] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </button>

        <div className="bg-[#FFFFFF] border border-[#DFE5E1] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-extrabold text-[#065F46] tracking-tight">
              Tata Marketplace
            </h1>
            <p className="text-sm text-[#52605A] mt-1">
              {mode === 'login' && 'Sign in with your email or phone number.'}
              {mode === 'register' && 'Create a Customer, Shop Owner, Hotel Owner, or Cafe account.'}
              {mode === 'forgot' && 'Request an Admin-approved password reset.'}
              {mode === 'verify' && 'Verify your new account to get started.'}
            </p>
          </div>

          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EEF2EF] rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#11181C] shadow-sm' : 'text-[#52605A] hover:text-[#11181C]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#11181C] shadow-sm' : 'text-[#52605A] hover:text-[#11181C]'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#E8F3EE] border border-[#065F46]/20 text-xs font-medium text-[#065F46]">
              {info}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">
                  Email or Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={loginContact}
                  onChange={(e) => setLoginContact(e.target.value)}
                  placeholder="you@example.com or 03001234567"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setResetContact(loginContact);
                    setError('');
                    setInfo('');
                  }}
                  className="text-xs font-medium text-[#065F46] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <div className="pt-5 mt-5 border-t border-[#EEF2EF]">
                <p className="text-[11px] font-medium text-[#52605A] mb-2.5">
                  Quick preview accounts (password: <span className="font-mono">demo1234</span>)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('customer@tatamarket.pk')}
                    className="px-2 py-2 text-xs font-medium text-[#11181C] bg-[#F6F8F6] hover:bg-[#EEF2EF] border border-[#DFE5E1] rounded-lg cursor-pointer"
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => quickDemoLogin('owner@tatamarket.pk')}
                    className="px-2 py-2 text-xs font-medium text-[#11181C] bg-[#F6F8F6] hover:bg-[#EEF2EF] border border-[#DFE5E1] rounded-lg cursor-pointer"
                  >
                    Shop Owner
                  </button>
                </div>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#11181C] mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ali"
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#11181C] mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Khan"
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Date of Birth</label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">
                  Real Email or Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={regContact}
                  onChange={(e) => setRegContact(e.target.value)}
                  placeholder="name@gmail.com or 03001234567"
                  className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Account Type</label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as Exclude<UserRole, 'admin'>)}
                  className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                >
                  <option value="customer">Customer Account</option>
                  <option value="shop_owner">Grocery / Kiryana Shop Owner</option>
                  <option value="hotel_owner">Hotel &amp; Food Owner</option>
                  <option value="cafe_owner">Cafe &amp; Snacks Owner</option>
                </select>
              </div>

              {regRole !== 'customer' && (
                <div>
                  <label className="block text-xs font-medium text-[#11181C] mb-1">Shop / Hotel / Cafe Name</label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g., Khyber Grocery Store"
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#11181C] mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => {
                      const next = CITIES.find((c) => c.name === e.target.value);
                      setCity(e.target.value);
                      setVillage(next?.villages[0]?.name || '');
                    }}
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  >
                    {CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#11181C] mb-1">Village / Area</label>
                  <select
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  >
                    {selectedCityObj.villages.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">Street / Bazaar Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Optional street or landmark"
                  className="w-full px-3 py-2 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors cursor-pointer disabled:opacity-60 mt-1"
              >
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
              <p className="text-[11px] text-[#52605A] text-center">
                Email or phone registration only. No third-party Google sign-in.
              </p>
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex items-center gap-2.5 text-[#065F46] text-sm font-medium">
                <ShieldCheck className="w-5 h-5" />
                Enter your 6-digit verification code
              </div>
              <input
                type="text"
                required
                maxLength={6}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder={generatedCode || '123456'}
                className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.4em] border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg transition-colors cursor-pointer"
              >
                Verify &amp; Continue
              </button>
              <button
                type="button"
                onClick={() => onSuccess(pendingRole)}
                className="w-full py-2 text-xs text-[#52605A] hover:text-[#11181C] cursor-pointer"
              >
                Skip verification for now
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#11181C]">
                <KeyRound className="w-4 h-4 text-[#065F46]" />
                Admin-Approved Password Reset
              </div>

              <div>
                <label className="block text-xs font-medium text-[#11181C] mb-1">
                  Registered Email or Phone
                </label>
                <input
                  type="text"
                  value={resetContact}
                  onChange={(e) => setResetContact(e.target.value)}
                  placeholder="Enter your email or phone"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                />
              </div>

              {resetStatus === 'approved' ? (
                <form onSubmit={handleCompleteReset} className="space-y-3 pt-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#065F46] bg-[#E8F3EE] px-3 py-2 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Admin approved your reset request! Set your new password.
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (6+ chars)"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DFE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]/30 focus:border-[#065F46]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                  >
                    Save New Password
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRequestReset} className="space-y-3">
                  {resetStatus === 'pending' && (
                    <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 rounded-lg">
                      Waiting for Admin approval in the Admin Panel. Refresh or check back once approved.
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#065F46] hover:bg-[#044C38] rounded-lg cursor-pointer"
                  >
                    Send Reset Request to Admin
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="w-full py-2 text-xs font-medium text-[#52605A] hover:text-[#11181C] cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
