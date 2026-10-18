import { useState } from 'react';
import { useInitGroupPaymentMutation } from './groupApiSlice';
import { useGetFriendListQuery } from '../friends/friendApiSlice'; // আপনার ফ্রেন্ড লিস্ট ফেচ করার হুক
import { X, Users, CreditCard } from 'lucide-react';

export default function CreateGroupModal({ isOpen, onClose }) {
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  
  const { data: friendsRes } = useGetFriendListQuery();
  const friends = friendsRes?.data || [];

  const [initPayment, { isLoading }] = useInitGroupPaymentMutation();

  const handleToggleMember = (friendId) => {
    if (selectedMembers.includes(friendId)) {
      setSelectedMembers(selectedMembers.filter((id) => id !== friendId));
    } else {
      setSelectedMembers([...selectedMembers, friendId]);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return alert('Please enter a group name');
    if (selectedMembers.length === 0) return alert('Please select at least one friend');

    try {
      const res = await initPayment({ groupName, members: selectedMembers }).unwrap();
      if (res.success && res.gatewayUrl) {
        // SSLCommerz পেমেন্ট পেজে রিডাইরেক্ট করা
        window.location.href = res.gatewayUrl;
      }
    } catch (err) {
      alert(err?.data?.message || 'Failed to initiate payment');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex justify-between items-center bg-gray-100 px-6 py-4 border-b">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" /> Create Paid Group (Fee: 100 BDT)
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreateGroup} className="p-6">
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Group Name</label>
            <input
              type="text"
              placeholder="e.g. Project Team"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full p-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Select Friends ({selectedMembers.length} selected)</label>
            <div className="max-h-48 overflow-y-auto border rounded-lg divide-y bg-gray-50 p-2">
              {friends.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">No friends available to add.</p>
              ) : (
                friends.map((friend) => (
                  <div
                    key={friend._id}
                    onClick={() => handleToggleMember(friend._id)}
                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                      selectedMembers.includes(friend._id) ? 'bg-blue-100 border-blue-300' : 'hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={friend.profilePicture?.url || 'https://via.placeholder.com/40'}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <span className="text-sm font-medium text-gray-800">{friend.name}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(friend._id)}
                      onChange={() => {}}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 transition"
          >
            <CreditCard className="w-5 h-5" />
            <span>{isLoading ? 'Processing...' : 'Pay 100 BDT & Create Group'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}