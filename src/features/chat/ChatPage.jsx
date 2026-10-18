import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';

import Navbar from '../../components/Navbar';
import CreateGroupModal from '../groups/CreateGroupModal';
import PaymentSuccessModal from '../groups/PaymentSuccessModal';
import PaymentFailedModal from '../groups/PaymentFailedModal';

import {
  useGetConversationsQuery,
  useGetChatHistoryQuery,
} from './chatApiSlice';

import {
  useGetUserGroupsQuery,
  useGetGroupMessagesQuery,
  useAddMemberToGroupMutation,
  useDeleteGroupMutation,
} from '../groups/groupApiSlice';

import {
  Send,
  MessageSquare,
  Users,
  Plus,
  UserPlus,
  X,
  Trash2,
  Pencil,
  AlertCircle,
  CheckCircle,
  LoaderCircle,
  ShieldAlert,
} from 'lucide-react';

import { socket } from '../../services/socket';

// Safely get an ID from a MongoDB document, populated object, or string.
const getEntityId = (value) => {
  if (!value) return null;

  if (typeof value === 'object') {
    return value._id || value.id || null;
  }

  return value;
};

export default function ChatPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const paymentStatus = searchParams.get('payment');
  const initialFriend = location.state?.friend || null;

  // ==========================================
  // CHAT STATE
  // ==========================================

  const [chatType, setChatType] = useState('friend');
  const [selectedFriend, setSelectedFriend] = useState(initialFriend);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [chatError, setChatError] = useState('');

  // ==========================================
  // MODAL STATE
  // ==========================================

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [isAddMemberModalOpen, setIsAddMemberModalOpen] =
    useState(false);

  const [groupAddMembers, setGroupAddMembers] = useState([]);
  const [addMemberError, setAddMemberError] = useState('');

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] =
    useState(false);

  // General feedback for group operations
  const [pageNotice, setPageNotice] = useState(null);

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const authState = useSelector((state) => state.auth);
  const currentUser = authState?.user;

  const token =
    authState?.token ||
    authState?.accessToken ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token');

  const getCurrentUserId = () => {
    const storedId = getEntityId(currentUser);

    if (storedId) return storedId;

    if (!token) return null;

    try {
      const cleanToken = token.startsWith('Bearer ')
        ? token.split(' ')[1]
        : token;

      const base64Url = cleanToken.split('.')[1];

      if (!base64Url) return null;

      const base64 = base64Url
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(
            (character) =>
              '%' +
              ('00' + character.charCodeAt(0).toString(16)).slice(-2)
          )
          .join('')
      );

      const decoded = JSON.parse(jsonPayload);

      return decoded._id || decoded.id || null;
    } catch {
      return null;
    }
  };

  const currentUserId = getCurrentUserId();

  // ==========================================
  // REFS FOR SOCKET EVENT LISTENERS
  // ==========================================

  const selectedFriendRef = useRef(selectedFriend);
  const selectedGroupRef = useRef(selectedGroup);
  const chatTypeRef = useRef(chatType);

  // Keep refs current without repeatedly recreating socket listeners.
  selectedFriendRef.current = selectedFriend;
  selectedGroupRef.current = selectedGroup;
  chatTypeRef.current = chatType;

  const messagesEndRef = useRef(null);

  // ==========================================
  // FETCH CONVERSATIONS
  // ==========================================

  const {
    data: friendsRes,
    isLoading: loadingFriends,
  } = useGetConversationsQuery();

  const friends = friendsRes?.data || [];

  // ==========================================
  // FETCH GROUPS
  // ==========================================

  const {
    data: groupsRes,
    isLoading: loadingGroups,
    refetch: refetchGroups,
  } = useGetUserGroupsQuery();

  const groups = groupsRes?.data || [];

  // ==========================================
  // FETCH PRIVATE CHAT HISTORY
  // ==========================================

  const {
    currentData: historyRes,
    isLoading: loadingHistory,
  } = useGetChatHistoryQuery(
    selectedFriend?._id,
    {
      skip: chatType !== 'friend' || !selectedFriend?._id,
    }
  );

  // ==========================================
  // FETCH GROUP CHAT HISTORY
  // ==========================================

  const {
    currentData: groupMessagesRes,
    isLoading: loadingGroupHistory,
  } = useGetGroupMessagesQuery(
    selectedGroup?._id,
    {
      skip: chatType !== 'group' || !selectedGroup?._id,
    }
  );

  // ==========================================
  // GROUP MUTATIONS
  // ==========================================

  const [
    addMemberToGroup,
    { isLoading: isAddingMembers },
  ] = useAddMemberToGroupMutation();

  const [
    deleteGroup,
    { isLoading: isDeleting },
  ] = useDeleteGroupMutation();

  // ==========================================
  // PAYMENT SUCCESS HANDLING
  // ==========================================

  useEffect(() => {
    if (paymentStatus === 'success') {
      refetchGroups();
    }
  }, [paymentStatus, refetchGroups]);

  const handleClosePaymentModal = () => {
    setSearchParams({}, { replace: true });
  };

  // ==========================================
  // SYNC PRIVATE CHAT HISTORY
  // ==========================================

  useEffect(() => {
    if (chatType === 'friend' && historyRes?.data) {
      setMessages(historyRes.data);
    }
  }, [historyRes, chatType]);

  // ==========================================
  // SYNC GROUP CHAT HISTORY
  // ==========================================

  useEffect(() => {
    if (chatType === 'group' && groupMessagesRes?.data) {
      setMessages(groupMessagesRes.data);
    }
  }, [groupMessagesRes, chatType]);

  // ==========================================
  // SOCKET EVENT LISTENERS
  // ==========================================
  //
  // IMPORTANT:
  // SocketManager in App.jsx owns the connection.
  // ChatPage only registers message listeners.
  // Do not disconnect the global socket here.
  // ==========================================

  useEffect(() => {
    const handleConnect = () => {
      console.log('[CHAT] Socket connected:', socket.id);

      // Rejoin the selected group if the socket reconnects.
      const activeGroup = selectedGroupRef.current;

      if (activeGroup?._id) {
        socket.emit('join_group', activeGroup._id);
      }
    };

    const handleConnectError = (error) => {
      console.error('[CHAT] Socket connection error:', error.message);
      setChatError('Chat connection failed. Please try again.');
    };

    // Receive a private message.
    const handleReceiveMessage = (newMessage) => {
      const senderId = getEntityId(newMessage.sender);
      const recipientId = getEntityId(newMessage.recipient);

      const activeFriend = selectedFriendRef.current;
      const activeChatType = chatTypeRef.current;

      if (activeChatType !== 'friend' || !activeFriend?._id) {
        return;
      }

      const friendId = activeFriend._id.toString();

      const belongsToCurrentConversation =
        senderId?.toString() === friendId ||
        recipientId?.toString() === friendId;

      if (!belongsToCurrentConversation) return;

      setMessages((previousMessages) => {
        const alreadyExists = previousMessages.some(
          (message) =>
            message._id &&
            message._id === newMessage._id
        );

        if (alreadyExists) return previousMessages;

        return [...previousMessages, newMessage];
      });

      setChatError('');
    };

    // Receive acknowledgement for a message sent by this user.
    const handleMessageSent = (sentMessage) => {
      const recipientId = getEntityId(sentMessage.recipient);
      const activeFriend = selectedFriendRef.current;

      if (
        chatTypeRef.current !== 'friend' ||
        !activeFriend?._id ||
        recipientId?.toString() !== activeFriend._id.toString()
      ) {
        return;
      }

      setMessages((previousMessages) => {
        const alreadyExists = previousMessages.some(
          (message) =>
            message._id &&
            message._id === sentMessage._id
        );

        if (alreadyExists) return previousMessages;

        return [...previousMessages, sentMessage];
      });

      setChatError('');
    };

    // Receive a group message.
    const handleReceiveGroupMessage = (newGroupMessage) => {
      const activeGroup = selectedGroupRef.current;
      const messageGroupId = getEntityId(newGroupMessage.group);

      if (
        chatTypeRef.current !== 'group' ||
        !activeGroup?._id ||
        messageGroupId?.toString() !== activeGroup._id.toString()
      ) {
        return;
      }

      setMessages((previousMessages) => {
        const alreadyExists = previousMessages.some(
          (message) =>
            message._id &&
            message._id === newGroupMessage._id
        );

        if (alreadyExists) return previousMessages;

        return [...previousMessages, newGroupMessage];
      });

      setChatError('');
    };

    // Server-side socket validation errors.
    const handleErrorMessage = (error) => {
      const message =
        typeof error === 'string'
          ? error
          : error?.message || 'Unable to send the message.';

      setChatError(message);
    };

    socket.on('connect', handleConnect);
    socket.on('connect_error', handleConnectError);

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('receive_group_message', handleReceiveGroupMessage);
    socket.on('error_message', handleErrorMessage);

    // Handle a socket that was already connected before this page mounted.
    if (socket.connected && selectedGroupRef.current?._id) {
      socket.emit('join_group', selectedGroupRef.current._id);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('connect_error', handleConnectError);

      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_sent', handleMessageSent);
      socket.off('receive_group_message', handleReceiveGroupMessage);
      socket.off('error_message', handleErrorMessage);

      // Do not call socket.disconnect() here.
      // SocketManager owns the connection.
    };
  }, []);

  // ==========================================
  // JOIN SELECTED GROUP ROOM
  // ==========================================

  useEffect(() => {
    if (
      chatType === 'group' &&
      selectedGroup?._id &&
      socket.connected
    ) {
      socket.emit('join_group', selectedGroup._id);
    }
  }, [chatType, selectedGroup]);

  // ==========================================
  // AUTO-SCROLL MESSAGES
  // ==========================================

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages]);

  // ==========================================
  // SELECT CONVERSATION
  // ==========================================

  const handleSelectFriend = (friend) => {
    setChatError('');
    setMessages([]);
    setSelectedFriend(friend);
    setChatType('friend');
  };

  const handleSelectGroup = (group) => {
    setChatError('');
    setMessages([]);
    setSelectedGroup(group);
    setChatType('group');
  };

  // ==========================================
  // SEND CHAT MESSAGE
  // ==========================================

  const handleSendMessage = (event) => {
    event.preventDefault();

    const messageContent = inputText.trim();

    if (!messageContent) return;

    if (!socket.connected) {
      setChatError(
        'Chat is reconnecting. Please wait and try again.'
      );
      return;
    }

    setChatError('');

    if (chatType === 'friend' && selectedFriend?._id) {
      socket.emit('send_message', {
        recipientId: selectedFriend._id,
        message: messageContent,
      });
    } else if (chatType === 'group' && selectedGroup?._id) {
      socket.emit('send_group_message', {
        groupId: selectedGroup._id,
        message: messageContent,
      });
    } else {
      setChatError('Please select a conversation first.');
      return;
    }

    setInputText('');
  };

  // ==========================================
  // OPEN ADD MEMBERS MODAL
  // ==========================================

  const handleOpenAddMemberModal = () => {
    setGroupAddMembers([]);
    setAddMemberError('');
    setIsAddMemberModalOpen(true);
  };

  const handleCloseAddMemberModal = () => {
    if (isAddingMembers) return;

    setGroupAddMembers([]);
    setAddMemberError('');
    setIsAddMemberModalOpen(false);
  };

  const handleToggleAddMember = (friendId) => {
    setGroupAddMembers((previousMembers) =>
      previousMembers.includes(friendId)
        ? previousMembers.filter((id) => id !== friendId)
        : [...previousMembers, friendId]
    );

    setAddMemberError('');
  };

  // ==========================================
  // ADD MEMBERS TO EXISTING GROUP
  // ==========================================

  const handleAddMembersSubmit = async (event) => {
    event.preventDefault();

    if (!selectedGroup?._id) {
      setAddMemberError('Please select a group first.');
      return;
    }

    if (groupAddMembers.length === 0) {
      setAddMemberError('Please select at least one friend.');
      return;
    }

    setAddMemberError('');

    try {
      const response = await addMemberToGroup({
        groupId: selectedGroup._id,
        members: groupAddMembers,
      }).unwrap();

      if (response?.success === false) {
        setAddMemberError(
          response.message || 'Failed to add members.'
        );
        return;
      }

      if (response?.data?._id) {
        setSelectedGroup(response.data);
      }

      await refetchGroups();

      setPageNotice({
        type: 'success',
        message:
          response?.message || 'Group members added successfully.',
      });

      setIsAddMemberModalOpen(false);
      setGroupAddMembers([]);
    } catch (error) {
      setAddMemberError(
        error?.data?.message ||
          error?.error ||
          'Failed to add members. Please try again.'
      );
    }
  };

  // ==========================================
  // DELETE GROUP
  // ==========================================

  const handleDeleteGroup = async () => {
    if (!selectedGroup?._id || isDeleting) return;

    try {
      const response = await deleteGroup(
        selectedGroup._id
      ).unwrap();

      if (response?.success === false) {
        setPageNotice({
          type: 'error',
          message: response.message || 'Failed to delete group.',
        });

        return;
      }

      const deletedGroupName = selectedGroup.name;

      setSelectedGroup(null);
      setChatType('friend');
      setMessages([]);
      setInputText('');
      setIsDeleteConfirmOpen(false);

      await refetchGroups();

      setPageNotice({
        type: 'success',
        message:
          response?.message ||
          `Group "${deletedGroupName}" deleted successfully.`,
      });
    } catch (error) {
      setPageNotice({
        type: 'error',
        message:
          error?.data?.message ||
          error?.error ||
          'Failed to delete group. Please try again.',
      });

      setIsDeleteConfirmOpen(false);
    }
  };

  // ==========================================
  // GROUP ADMIN / MEMBER HELPERS
  // ==========================================

  const groupAdminId = getEntityId(selectedGroup?.admin);

  const isGroupAdmin =
    groupAdminId &&
    currentUserId &&
    groupAdminId.toString() === currentUserId.toString();

  const existingGroupMemberIds = (
    selectedGroup?.members || []
  ).map((member) => getEntityId(member)?.toString());

  const eligibleFriends = friends.filter(
    (friend) =>
      !existingGroupMemberIds.includes(friend._id?.toString())
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 min-h-0 max-w-6xl w-full mx-auto p-3 sm:p-4 flex flex-col gap-3">
        {/* General group operation feedback */}
        {pageNotice && (
          <div
            role={pageNotice.type === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
              pageNotice.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-green-200 bg-green-50 text-green-700'
            }`}
          >
            {pageNotice.type === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0" />
            ) : (
              <CheckCircle className="h-5 w-5 shrink-0" />
            )}

            <p className="flex-1">{pageNotice.message}</p>

            <button
              type="button"
              onClick={() => setPageNotice(null)}
              aria-label="Dismiss message"
              className="rounded p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-4">
          {/* ================================== */}
          {/* LEFT: CONVERSATIONS AND GROUPS */}
          {/* ================================== */}

          <aside className="w-full md:w-1/3 min-h-0 md:min-h-0 md:max-h-full bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
            {/* Sidebar Header */}
            <div className="p-4 border-b border-gray-200 flex justify-between items-center gap-2">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-gray-800">
                  Messages
                </h2>

                <p className="text-xs text-gray-500 mt-1">
                  Chat with friends and groups
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="shrink-0 flex items-center gap-1.5 bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Group</span>
              </button>
            </div>

            {/* Toggle Tabs */}
            <div className="flex border-b border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => {
                  setChatType('friend');
                  setChatError('');
                }}
                className={`flex-1 py-3 text-sm font-semibold transition ${
                  chatType === 'friend'
                    ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Chats ({friends.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatType('group');
                  setChatError('');
                }}
                className={`flex-1 py-3 text-sm font-semibold transition ${
                  chatType === 'group'
                    ? 'bg-white text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Groups ({groups.length})
              </button>
            </div>

            {/* Conversation List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
              {chatType === 'friend' ? (
                loadingFriends ? (
                  <div className="p-6 text-center">
                    <LoaderCircle className="w-5 h-5 animate-spin text-blue-600 mx-auto" />
                    <p className="text-xs text-gray-500 mt-2">
                      Loading chats...
                    </p>
                  </div>
                ) : friends.length === 0 ? (
                  <div className="p-6 text-center">
                    <MessageSquare className="w-8 h-8 text-gray-300 mx-auto" />
                    <p className="text-sm text-gray-600 mt-3">
                      No friends available to chat.
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Add friends first to start a conversation.
                    </p>
                  </div>
                ) : (
                  friends.map((friend) => {
                    const isSelected =
                      chatType === 'friend' &&
                      selectedFriend?._id?.toString() ===
                        friend._id?.toString();

                    return (
                      <button
                        type="button"
                        key={friend._id}
                        onClick={() => handleSelectFriend(friend)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition ${
                          isSelected
                            ? 'bg-blue-50 border-l-4 border-blue-600'
                            : 'hover:bg-gray-50 border-l-4 border-transparent'
                        }`}
                      >
                        {friend.profilePicture?.url ? (
                          <img
                            src={friend.profilePicture.url}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold shrink-0">
                            {friend.name?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-gray-800 truncate">
                            {friend.name}
                          </h4>

                          <p className="text-xs text-gray-500 truncate">
                            {friend.email}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )
              ) : loadingGroups ? (
                <div className="p-6 text-center">
                  <LoaderCircle className="w-5 h-5 animate-spin text-blue-600 mx-auto" />
                  <p className="text-xs text-gray-500 mt-2">
                    Loading groups...
                  </p>
                </div>
              ) : groups.length === 0 ? (
                <div className="p-6 text-center">
                  <Users className="w-8 h-8 text-gray-300 mx-auto" />

                  <p className="text-sm text-gray-600 mt-3">
                    No groups joined yet.
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="mt-3 text-sm text-blue-600 font-semibold hover:underline"
                  >
                    Create your first group
                  </button>
                </div>
              ) : (
                groups.map((group) => {
                  const isSelected =
                    chatType === 'group' &&
                    selectedGroup?._id?.toString() ===
                      group._id?.toString();

                  return (
                    <button
                      type="button"
                      key={group._id}
                      onClick={() => handleSelectGroup(group)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition ${
                        isSelected
                          ? 'bg-blue-50 border-l-4 border-blue-600'
                          : 'hover:bg-gray-50 border-l-4 border-transparent'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                        <Users className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-800 truncate">
                          {group.name}
                        </h4>

                        <p className="text-xs text-gray-500 truncate">
                          {group.members?.length || 0} members
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* ================================== */}
          {/* RIGHT: CHAT WINDOW */}
          {/* ================================== */}

          <section className="w-full md:w-2/3 flex-1 min-h-0 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
            {/* PRIVATE CHAT HEADER */}
            {chatType === 'friend' && selectedFriend ? (
              <>
                <div className="p-4 border-b border-gray-200 flex items-center gap-3">
                  {selectedFriend.profilePicture?.url ? (
                    <img
                      src={selectedFriend.profilePicture.url}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                      {selectedFriend.name?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="font-bold text-gray-800 truncate">
                      {selectedFriend.name}
                    </h3>

                    <p className="text-xs text-gray-500 truncate">
                      {selectedFriend.email}
                    </p>
                  </div>
                </div>

                {/* PRIVATE CHAT MESSAGES */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  {loadingHistory ? (
                    <div className="flex justify-center items-center py-8">
                      <LoaderCircle className="w-5 h-5 animate-spin text-blue-600" />
                      <span className="ml-2 text-xs text-gray-500">
                        Loading chat history...
                      </span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <MessageSquare className="w-10 h-10 text-gray-300" />

                      <p className="text-sm text-gray-500 mt-3">
                        No messages yet
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        Send a message to start chatting!
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      const senderId = getEntityId(message.sender);

                      const isMe =
                        senderId?.toString() ===
                        currentUserId?.toString();

                      return (
                        <div
                          key={message._id || index}
                          className={`flex ${
                            isMe ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[80%] sm:max-w-xs break-words px-4 py-2.5 rounded-2xl text-sm ${
                              isMe
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                            }`}
                          >
                            {message.message}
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
                {/* GROUP CHAT HEADER */}
                <div className="p-4 border-b border-gray-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                      <Users className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-800 truncate">
                        {selectedGroup.name}
                      </h3>

                      <p className="text-xs text-gray-500">
                        {selectedGroup.members?.length || 0} members
                      </p>
                    </div>
                  </div>

                  {/* GROUP ADMIN CONTROLS */}
                  {isGroupAdmin && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleOpenAddMemberModal}
                        className="flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-gray-200 transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          Add Member
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsDeleteConfirmOpen(true)}
                        disabled={isDeleting}
                        className="flex items-center gap-1.5 bg-red-50 text-red-600 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition disabled:opacity-60"
                        title="Delete Group"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          Delete
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* GROUP CHAT MESSAGES */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  {loadingGroupHistory ? (
                    <div className="flex justify-center items-center py-8">
                      <LoaderCircle className="w-5 h-5 animate-spin text-blue-600" />
                      <span className="ml-2 text-xs text-gray-500">
                        Loading group messages...
                      </span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <Users className="w-10 h-10 text-gray-300" />

                      <p className="text-sm text-gray-500 mt-3">
                        No group messages yet
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        Send a message to start the conversation.
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      const senderId = getEntityId(message.sender);

                      const isMe =
                        senderId?.toString() ===
                        currentUserId?.toString();

                      return (
                        <div
                          key={message._id || index}
                          className={`flex flex-col ${
                            isMe ? 'items-end' : 'items-start'
                          }`}
                        >
                          {!isMe && (
                            <span className="text-[11px] text-gray-500 ml-1 mb-1">
                              {message.sender?.name || 'Group member'}
                            </span>
                          )}

                          <div
                            className={`max-w-[80%] sm:max-w-xs break-words px-4 py-2.5 rounded-2xl text-sm ${
                              isMe
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                            }`}
                          >
                            {message.message}
                          </div>
                        </div>
                      );
                    })
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
                <MessageSquare className="w-12 h-12 mb-3 stroke-1" />

                <h3 className="text-sm font-semibold text-gray-600">
                  Select a conversation
                </h3>

                <p className="text-xs text-gray-400 mt-1">
                  Choose a friend or group to start messaging.
                </p>
              </div>
            )}

            {/* CHAT ERROR */}
            {chatError && (
              <div
                role="alert"
                className="mx-3 mb-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />

                <p className="flex-1">{chatError}</p>

                <button
                  type="button"
                  onClick={() => setChatError('')}
                  aria-label="Dismiss chat error"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* MESSAGE INPUT */}
            {((chatType === 'friend' && selectedFriend) ||
              (chatType === 'group' && selectedGroup)) && (
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-gray-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(event) => {
                    setInputText(event.target.value);
                    if (chatError) setChatError('');
                  }}
                  placeholder="Type a message..."
                  maxLength={5000}
                  className="flex-1 min-w-0 border border-gray-300 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  aria-label="Send message"
                  className="shrink-0 bg-blue-600 text-white p-3 rounded-full hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </section>
        </div>
      </main>

      {/* ================================== */}
      {/* REUSABLE CREATE GROUP MODAL */}
      {/* ================================== */}

      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* ================================== */}
      {/* ADD MEMBERS MODAL */}
      {/* ================================== */}

      {isAddMemberModalOpen && selectedGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseAddMemberModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-members-title"
            className="w-full max-w-md max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <h3
                    id="add-members-title"
                    className="font-bold text-gray-800"
                  >
                    Add Group Members
                  </h3>

                  <p className="text-xs text-gray-500 mt-1 truncate">
                    {selectedGroup.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAddMemberModal}
                disabled={isAddingMembers}
                aria-label="Close add members modal"
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleAddMembersSubmit}
              className="flex flex-col min-h-0"
            >
              <div className="p-5 space-y-4 overflow-y-auto">
                {addMemberError && (
                  <div
                    role="alert"
                    className="flex gap-2 items-start rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>{addMemberError}</p>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-sm font-semibold text-gray-800">
                      Available friends
                    </p>

                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {groupAddMembers.length} selected
                    </span>
                  </div>

                  {eligibleFriends.length === 0 ? (
                    <div className="text-center border border-dashed border-gray-200 rounded-xl px-4 py-8">
                      <Users className="w-8 h-8 text-gray-300 mx-auto" />

                      <p className="mt-3 text-sm font-semibold text-gray-700">
                        No available friends
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        All your friends may already be group members.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100">
                      {eligibleFriends.map((friend) => {
                        const isSelected =
                          groupAddMembers.includes(friend._id);

                        return (
                          <label
                            key={friend._id}
                            htmlFor={`add-friend-${friend._id}`}
                            className={`flex items-center justify-between gap-3 px-3 py-3 cursor-pointer transition ${
                              isSelected
                                ? 'bg-blue-50'
                                : 'hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {friend.profilePicture?.url ? (
                                <img
                                  src={friend.profilePicture.url}
                                  alt=""
                                  className="w-9 h-9 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                                  {friend.name?.[0]?.toUpperCase() || '?'}
                                </div>
                              )}

                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-800 truncate">
                                  {friend.name}
                                </p>

                                <p className="text-xs text-gray-500 truncate">
                                  {friend.email}
                                </p>
                              </div>
                            </div>

                            <input
                              id={`add-friend-${friend._id}`}
                              type="checkbox"
                              checked={isSelected}
                              disabled={isAddingMembers}
                              onChange={() =>
                                handleToggleAddMember(friend._id)
                              }
                              className="w-4 h-4 accent-blue-600 shrink-0"
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseAddMemberModal}
                  disabled={isAddingMembers}
                  className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isAddingMembers ||
                    groupAddMembers.length === 0 ||
                    eligibleFriends.length === 0
                  }
                  className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAddingMembers ? (
                    <>
                      <LoaderCircle className="w-4 h-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Add Members
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================== */}
      {/* DELETE GROUP CONFIRMATION MODAL */}
      {/* ================================== */}

      {isDeleteConfirmOpen && selectedGroup && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setIsDeleteConfirmOpen(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-group-title"
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <h3
              id="delete-group-title"
              className="text-lg font-bold text-gray-900 text-center"
            >
              Delete this group?
            </h3>

            <p className="text-sm leading-6 text-gray-500 text-center mt-2">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-800">
                {selectedGroup.name}
              </span>
              ? This action may permanently remove the group and its
              associated data.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                disabled={isDeleting}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteGroup}
                disabled={isDeleting}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <LoaderCircle className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Delete Group
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================== */}
      {/* PAYMENT RESULT MODALS */}
      {/* ================================== */}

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