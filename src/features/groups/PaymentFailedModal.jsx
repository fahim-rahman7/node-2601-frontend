import React from 'react';
import { XCircle } from 'lucide-react';

export default function PaymentFailedModal({ isOpen, onClose, status }) {
  if (!isOpen) return null;

  const getTitle = () => {
    if (status === 'cancelled') return 'Payment Cancelled';
    if (status === 'expired') return 'Session Expired';
    return 'Payment Failed!';
  };

  const getMessage = () => {
    if (status === 'cancelled') {
      return 'You cancelled the payment process. No money was deducted.';
    }
    if (status === 'expired') {
      return 'Payment session expired or transaction ID was invalid. Please try again.';
    }
    return 'Something went wrong with the payment transaction. Please try again.';
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-10 h-10" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">{getTitle()}</h3>
        <p className="text-sm text-gray-500 mb-6">{getMessage()}</p>
        <button
          onClick={onClose}
          className="w-full bg-gray-800 text-white py-2.5 rounded-xl font-semibold hover:bg-gray-900 transition"
        >
          Back to Chat
        </button>
      </div>
    </div>
  );
}