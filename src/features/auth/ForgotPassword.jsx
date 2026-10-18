import { useState } from 'react';
import { useForgotPasswordMutation } from './authApiSlice';
import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await forgotPassword({ email }).unwrap();
      alert(res.message || 'Password reset link sent to your email!');
    } catch (err) {
      alert(err?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-96 border border-gray-200">
        <h2 className="text-2xl font-bold mb-2 text-center text-gray-800">Forgot Password</h2>
        <p className="text-xs text-center text-gray-500 mb-6">Enter your registered email to receive a password reset link.</p>
        <div className="mb-6">
          <input
            type="email"
            placeholder="example@mail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 text-white p-2.5 rounded font-medium hover:bg-blue-700 transition mb-4"
        >
          {isLoading ? 'Sending Link...' : 'Send Reset Link'}
        </button>
        <div className="text-center">
          <Link to="/login" className="text-xs text-gray-600 hover:underline">
            Back to Login
          </Link>
        </div>
      </form>
    </div>
  );
}