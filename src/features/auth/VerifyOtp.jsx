import { useState } from 'react';
import { useVerifyOtpMutation } from './authApiSlice';
import { useLocation, useNavigate } from 'react-router-dom';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [verifyOtp, { isLoading }] = useVerifyOtpMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await verifyOtp({ email, otp }).unwrap();
      alert('Account verified successfully! You can now log in.');
      navigate('/login');
    } catch (err) {
      alert(err?.data?.message || 'Invalid or expired OTP');
    }
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-96 border border-gray-200">
        <h2 className="text-2xl font-bold mb-2 text-center text-gray-800">Verify OTP</h2>
        <p className="text-xs text-center text-gray-500 mb-6">Enter the 6-digit code sent to <br/><span className="font-semibold text-gray-700">{email}</span></p>
        
        <div className="mb-6">
          <input
            type="text"
            maxLength="6"
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded text-center tracking-[0.5em] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-green-600 text-white p-2.5 rounded font-medium hover:bg-green-700 transition"
        >
          {isLoading ? 'Verifying...' : 'Verify OTP'}
        </button>
      </form>
    </div>
  );
}