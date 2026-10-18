import { useState, useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import { useGetConversationsQuery, useGetChatHistoryQuery } from './chatApiSlice';
import { 
  useGetUserGroupsQuery, 
  useGetGroupMessagesQuery, 
  useInitGroupPaymentMutation, 
  useAddMemberToGroupMutation,
  useDeleteGroupMutation // 👈 Delete Group Mutation Import
} from '../groups/groupApiSlice';
import { useSelector } from 'react-redux';
import { Send, MessageSquare, Users, Plus, CreditCard, UserPlus, X, Trash2 } from 'lucide-react'; // 👈 Trash2 Icon Added
import { socket } from '../../services/socket';

// Separate Modal Components
import PaymentSuccessModal from '../groups/PaymentSuccessModal';
import PaymentFailedModal from '../groups/PaymentFailedModal';

export default function ChatPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read URL query parameter: ?payment=success / failed / cancelled / expired / error
  const paymentStatus = searchParams.get('payment');

  const initialFriend = location.state?.friend || null;

  // Active chat type: 'friend' or 'group'
  const [chatType, setChatType] = useState('friend'); 
  const [selectedFriend, setSelectedFriend] = useState(initialFriend);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');

  // Group Creation Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Add Member Modal States
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [groupAddMembers, setGroupAddMembers] = useState([]);

  // Delete Group Mutation Hook
  const [deleteGroup, { isLoading: isDeleting }] = useDeleteGroupMutation();

  // Refs to avoid stale closures inside socket listeners
  const selectedFriendRef = useRef(selectedFriend);
  useEffect(() => {
    selectedFriendRef.current = selectedFriend;
  }, [selectedFriend]);

  const selectedGroupRef = useRef(selectedGroup);
  useEffect(() => {
    selectedGroupRef.current = selectedGroup;
  }, [selectedGroup]);

  // Redux Auth State
  const authState = useSelector((state) => state.auth);
  const currentUser = authState?.user;
  const token = authState?.token || authState?.accessToken || localStorage.getItem('token');

  // Safe User ID getter
  const getCurrentUserId = () => {
    if (currentUser?._id) return currentUser._id;
    if (currentUser?.id) return currentUser.id;
    if (token) {
      try {
        const cleanTkn = token.startsWith('Bearer ') ? token.split(' ')[1] : token;
        const base64Url = cleanTkn.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        const decoded = JSON.parse(jsonPayload);
        return decoded._id || decoded.id;
      } catch (e) {
        return null;
      }
    }
    return null;
  };

  const currentUserId = getCurrentUserId();

  // Fetch friend list as chat list
  const { data: friendsRes, isLoading: loadingFriends } = useGetConversationsQuery();
  const friends = friendsRes?.data || [];

  // Fetch user groups list
  const { data: groupsRes, isLoading: loadingGroups, refetch: refetchGroups } = useGetUserGroupsQuery();
  const groups = groupsRes?.data || [];

  // Fetch private chat history from DB
  const { data: historyRes, isLoading: loadingHistory } = useGetChatHistoryQuery(
    selectedFriend?._id,
    { skip: chatType !== 'friend' || !selectedFriend }
  );

  // Fetch group messages from DB
  const { data: groupMessagesRes, isLoading: loadingGroupHistory } = useGetGroupMessagesQuery(
    selectedGroup?._id,
    { skip: chatType !== 'group' || !selectedGroup }
  );

  // RTK Mutations for Group Payment & Adding Members
  const [initGroupPayment, { isLoading: creatingGroup }] = useInitGroupPaymentMutation();
  const [addMemberToGroup] = useAddMemberToGroupMutation();

  const messagesEndRef = useRef(null);

  // Refetch groups if payment was successful
  useEffect(() => {
    if (paymentStatus === 'success') {
      refetchGroups();
    }
  }, [paymentStatus, refetchGroups]);

  // Sync Private Chat History to State
  useEffect(() => {
    if (chatType === 'friend' && historyRes?.data) {
      setMessages(historyRes.data);
    }
  }, [historyRes, chatType]);

  // Sync Group Messages to State
  useEffect(() => {
    if (chatType === 'group' && groupMessagesRes?.data) {
      setMessages(groupMessagesRes.data);
    }
  }, [groupMessagesRes, chatType]);

  // Socket setup and listeners
  useEffect(() => {
    if (!token) return;

    const cleanToken = token.startsWith('Bearer ') ? token.split(' ')[1] : token;
    socket.auth = { token: cleanToken };

    if (socket.connected) {
      socket.disconnect();
    }
    socket.connect();

    socket.on('connect', () => {
      console.log('✅ Socket Connected with ID:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Socket Connection Error:', err.message);
    });

    // Handle incoming private message
    const handleReceiveMessage = (newMessage) => {
      const senderId = typeof newMessage.sender === 'object' ? newMessage.sender?._id || newMessage.sender?.id : newMessage.sender;
      const recipientId = typeof newMessage.recipient === 'object' ? newMessage.recipient?._id || newMessage.recipient?.id : newMessage.recipient;

      const currentSelected = selectedFriendRef.current;
      if (
        chatType === 'friend' &&
        currentSelected &&
        (senderId?.toString() === currentSelected._id?.toString() ||
          recipientId?.toString() === currentSelected._id?.toString())
      ) {
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === newMessage._id);
          return exists ? prev : [...prev, newMessage];
        });
      }
    };

    // Handle acknowledgment of sent private message
    const handleMessageSent = (sentMsg) => {
      const recipientId = typeof sentMsg.recipient === 'object' ? sentMsg.recipient?._id || sentMsg.recipient?.id : sentMsg.recipient;
      const currentSelected = selectedFriendRef.current;
      if (
        chatType === 'friend' &&
        currentSelected &&
        recipientId?.toString() === currentSelected._id?.toString()
      ) {
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === sentMsg._id);
          return exists ? prev : [...prev, sentMsg];
        });
      }
    };

    // Handle incoming group message
    const handleReceiveGroupMessage = (newGroupMsg) => {
      const currentGroup = selectedGroupRef.current;
      const msgGroupId = typeof newGroupMsg.group === 'object' ? newGroupMsg.group?._id : newGroupMsg.group;

      if (
        chatType === 'group' &&
        currentGroup &&
        msgGroupId?.toString() === currentGroup._id?.toString()
      ) {
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === newGroupMsg._id);
          return exists ? prev : [...prev, newGroupMsg];
        });
      }
    };

    const handleErrorMessage = (err) => {
      console.error('⚠️ Socket Error:', err.message);
      alert(err.message || 'Error sending message');
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('receive_group_message', handleReceiveGroupMessage);
    socket.on('error_message', handleErrorMessage);

    return () => {
      socket.off('connect');
      socket.off('connect_error');
      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_sent', handleMessageSent);
      socket.off('receive_group_message', handleReceiveGroupMessage);
      socket.off('error_message', handleErrorMessage);
    };
  }, [token, chatType]);

  // Join selected group room on socket
  useEffect(() => {
    if (chatType === 'group' && selectedGroup?._id) {
      socket.emit('join_group', selectedGroup._id);
    }
  }, [chatType, selectedGroup]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send Message Handler
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    if (!socket.connected) {
      socket.connect();
    }

    const messageContent = inputText.trim();

    if (chatType === 'friend' && selectedFriend) {
      socket.emit('send_message', {
        recipientId: selectedFriend._id,
        message: messageContent,
      });
    } else if (chatType === 'group' && selectedGroup) {
      socket.emit('send_group_message', {
        groupId: selectedGroup._id,
        message: messageContent,
      });
    }

    setInputText('');
  };

  // Handle SSLCommerz Payment Initiation
  const handleCreateGroupSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return alert('Please enter a group name');
    if (selectedMembers.length === 0) return alert('Please select at least one friend');

    try {
      const res = await initGroupPayment({ groupName, members: selectedMembers }).unwrap();
      if (res.success && res.gatewayUrl) {
        window.location.href = res.gatewayUrl;
      }
    } catch (err) {
      alert(err?.data?.message || 'Failed to initiate group payment');
    }
  };

  // Handle Add Members to existing Group
  const handleAddMembersSubmit = async (e) => {
    e.preventDefault();
    if (groupAddMembers.length === 0 || !selectedGroup) return;

    try {
      const res = await addMemberToGroup({ groupId: selectedGroup._id, members: groupAddMembers }).unwrap();
      if (res.success) {
        alert(res.message);
        setSelectedGroup(res.data);
        setIsAddMemberModalOpen(false);
        setGroupAddMembers([]);
      }
    } catch (err) {
      alert(err?.data?.message || 'Failed to add members');
    }
  };

  // Handle Delete Group (Admin Only)
  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    const confirmDelete = window.confirm(`Are you sure you want to delete group "${selectedGroup.name}"?`);
    if (!confirmDelete) return;

    try {
      const res = await deleteGroup(selectedGroup._id).unwrap();
      if (res.success) {
        alert(res.message);
        setSelectedGroup(null);
        setChatType('friend');
      }
    } catch (err) {
      alert(err?.data?.message || 'Failed to delete group');
    }
  };

  // Clear query parameter on closing payment modal
  const handleClosePaymentModal = () => {
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="flex-1 max-w-6xl w-full mx-auto p-4 flex gap-4 h-[calc(100vh-80px)]">
        {/* Left Side: Conversations & Groups List */}
        <div className="w-1/3 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-bold text-gray-800">Messages</h2>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1 bg-blue-600 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Group
            </button>
          </div>

          {/* Toggle Tabs */}
          <div className="flex border-b border-gray-200 bg-gray-50">
            <button
              onClick={() => setChatType('friend')}
              className={`flex-1 py-2.5 text-xs font-semibold transition ${
                chatType === 'friend' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Chats ({friends.length})
            </button>
            <button
              onClick={() => setChatType('group')}
              className={`flex-1 py-2.5 text-xs font-semibold transition ${
                chatType === 'group' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Groups ({groups.length})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {chatType === 'friend' ? (
              loadingFriends ? (
                <p className="text-xs text-gray-500 p-3">Loading friends...</p>
              ) : friends.length === 0 ? (
                <p className="text-xs text-gray-500 p-3">No friends available to chat.</p>
              ) : (
                friends.map((friend) => (
                  <div
                    key={friend._id}
                    onClick={() => {
                      setSelectedFriend(friend);
                      setChatType('friend');
                    }}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition ${
                      chatType === 'friend' && selectedFriend?._id === friend._id
                        ? 'bg-blue-50 border-l-4 border-blue-600'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    {friend.profilePicture?.url ? (
                      <img src={friend.profilePicture.url} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                        {friend.name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 overflow-hidden">
                      <h4 className="text-sm font-semibold text-gray-800 truncate">{friend.name}</h4>
                      <p className="text-xs text-gray-500 truncate">{friend.email}</p>
                    </div>
                  </div>
                ))
              )
            ) : (
              loadingGroups ? (
                <p className="text-xs text-gray-500 p-3">Loading groups...</p>
              ) : groups.length === 0 ? (
                <p className="text-xs text-gray-500 p-3">No groups joined yet. Create one!</p>
              ) : (
                groups.map((group) => (
                  <div
                    key={group._id}
                    onClick={() => {
                      setSelectedGroup(group);
                      setChatType('group');
                    }}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition ${
                      chatType === 'group' && selectedGroup?._id === group._id
                        ? 'bg-blue-50 border-l-4 border-blue-600'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <h4 className="text-sm font-semibold text-gray-800 truncate">{group.name}</h4>
                      <p className="text-xs text-gray-500 truncate">{group.members?.length || 0} members</p>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Right Side: Chat Window */}
        <div className="w-2/3 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col">
          {chatType === 'friend' && selectedFriend ? (
            <>
              <div className="p-4 border-b border-gray-200 flex items-center space-x-3">
                {selectedFriend.profilePicture?.url ? (
                  <img src={selectedFriend.profilePicture.url} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    {selectedFriend.name?.[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-gray-800">{selectedFriend.name}</h3>
                  <p className="text-xs text-gray-500">{selectedFriend.email}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingHistory ? (
                  <p className="text-xs text-gray-500 text-center">Loading chat history...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center my-auto">No messages yet. Send a message to start chatting!</p>
                ) : (
                  messages.map((msg, idx) => {
                    const senderId = typeof msg.sender === 'object' ? msg.sender?._id || msg.sender?.id : msg.sender;
                    const isMe = senderId?.toString() === currentUserId?.toString();

                    return (
                      <div key={msg._id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}`}>
                          {msg.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </>
          ) : chatType === 'group' && selectedGroup ? (
            <>
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{selectedGroup.name}</h3>
                    <p className="text-xs text-gray-500">{selectedGroup.members?.length} members</p>
                  </div>
                </div>

                {/* Admin controls: Add Member & Delete Group */}
                {selectedGroup.admin?.toString() === currentUserId?.toString() && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsAddMemberModalOpen(true)}
                      className="flex items-center gap-1 bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-gray-200 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Add Member
                    </button>
                    <button
                      onClick={handleDeleteGroup}
                      disabled={isDeleting}
                      className="flex items-center gap-1 bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-100 transition"
                      title="Delete Group"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingGroupHistory ? (
                  <p className="text-xs text-gray-500 text-center">Loading group messages...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center my-auto">No group messages yet. Start the conversation!</p>
                ) : (
                  messages.map((msg, idx) => {
                    const senderId = typeof msg.sender === 'object' ? msg.sender?._id || msg.sender?.id : msg.sender;
                    const isMe = senderId?.toString() === currentUserId?.toString();

                    return (
                      <div key={msg._id || idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        {!isMe && <span className="text-[10px] text-gray-500 ml-1 mb-0.5">{msg.sender?.name}</span>}
                        <div className={`max-w-xs px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}`}>
                          {msg.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <MessageSquare className="w-12 h-12 mb-2 stroke-1" />
              <p className="text-sm">Select a chat or group to start messaging</p>
            </div>
          )}

          {((chatType === 'friend' && selectedFriend) || (chatType === 'group' && selectedGroup)) && (
            <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-200 flex items-center space-x-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button type="submit" className="bg-blue-600 text-white p-2.5 rounded-full hover:bg-blue-700 transition">
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Create Group Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center bg-gray-100 px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" /> Create Paid Group (Fee: 100 BDT)
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroupSubmit} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1">Group Name</label>
                <input
                  type="text"
                  placeholder="e.g. Elite Developers"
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
                        onClick={() => {
                          if (selectedMembers.includes(friend._id)) {
                            setSelectedMembers(selectedMembers.filter((id) => id !== friend._id));
                          } else {
                            setSelectedMembers([...selectedMembers, friend._id]);
                          }
                        }}
                        className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                          selectedMembers.includes(friend._id) ? 'bg-blue-100 border-blue-300' : 'hover:bg-gray-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img src={friend.profilePicture?.url || 'https://via.placeholder.com/40'} alt="" className="w-8 h-8 rounded-full object-cover" />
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
                disabled={creatingGroup}
                className="w-full flex items-center justify-center gap-2 bg-green-600 text-white p-3 rounded-lg font-semibold hover:bg-green-700 transition"
              >
                <CreditCard className="w-5 h-5" />
                <span>{creatingGroup ? 'Redirecting to SSLCommerz...' : 'Pay 100 BDT & Create Group'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddMemberModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center bg-gray-100 px-6 py-4 border-b">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" /> Add Friends to {selectedGroup?.name}
              </h3>
              <button onClick={() => setIsAddMemberModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMembersSubmit} className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Select Friends to Add</label>
                <div className="max-h-48 overflow-y-auto border rounded-lg divide-y bg-gray-50 p-2">
                  {friends.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-4">No friends available.</p>
                  ) : (
                    friends
                      .filter((friend) => !selectedGroup?.members?.some((m) => (m._id || m).toString() === friend._id.toString()))
                      .map((friend) => (
                        <div
                          key={friend._id}
                          onClick={() => {
                            if (groupAddMembers.includes(friend._id)) {
                              setGroupAddMembers(groupAddMembers.filter((id) => id !== friend._id));
                            } else {
                              setGroupAddMembers([...groupAddMembers, friend._id]);
                            }
                          }}
                          className={`flex items-center justify-between p-2 rounded cursor-pointer transition ${
                            groupAddMembers.includes(friend._id) ? 'bg-blue-100 border-blue-300' : 'hover:bg-gray-100'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <img src={friend.profilePicture?.url || 'https://via.placeholder.com/40'} alt="" className="w-8 h-8 rounded-full object-cover" />
                            <span className="text-sm font-medium text-gray-800">{friend.name}</span>
                          </div>
                          <input
                            type="checkbox"
                            checked={groupAddMembers.includes(friend._id)}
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
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white p-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                <span>Add Selected Members</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modals Integration */}
      <PaymentSuccessModal
        isOpen={paymentStatus === 'success'}
        onClose={handleClosePaymentModal}
      />

      <PaymentFailedModal
        isOpen={
          paymentStatus === 'failed' ||
          paymentStatus === 'cancelled' ||
          paymentStatus === 'expired' ||
          paymentStatus === 'error'
        }
        status={paymentStatus}
        onClose={handleClosePaymentModal}
      />
    </div>
  );
}