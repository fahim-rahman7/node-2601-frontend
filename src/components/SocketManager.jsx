import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { socket } from '../services/socket';
import { apiSlice } from '../app/apiSlice';

export default function SocketManager() {
  const dispatch = useDispatch();

  const authState = useSelector((state) => state.auth);

  const token =
    authState?.token ||
    localStorage.getItem('accessToken');
  
  const currentUserId =
    authState?.user?._id ||
    authState?.user?.id;

  useEffect(() => {
    if (!token) {
      if (socket.connected) {
        socket.disconnect();
      }

      return;
    }

    const cleanToken = token.startsWith('Bearer ')
      ? token.split(' ')[1]
      : token;

    // Set authentication before connecting
    socket.auth = {
      token: cleanToken,
    };

    const handleConnect = () => {
        console.log(
          '[SOCKET MANAGER] App user ID:',
          currentUserId
        );
      
        console.log(
          '[SOCKET MANAGER] Connected socket ID:',
          socket.id
        );
      
        dispatch(
          apiSlice.util.invalidateTags(['Friends'])
        );
      };

    const handleConnectError = (error) => {
      console.error(
        '[SOCKET MANAGER] Connection error:',
        error.message
      );
    };

    const handleFriendUpdate = (data) => {
      console.log(
        '[SOCKET MANAGER] Friend event received:',
        data
      );

      // Refresh all active queries providing the Friends tag
      dispatch(
        apiSlice.util.invalidateTags(['Friends'])
      );
    };

    socket.on('connect', handleConnect);
    socket.on('connect_error', handleConnectError);

    socket.on(
      'new_friend_request',
      handleFriendUpdate
    );

    socket.on(
      'friend_request_accepted',
      handleFriendUpdate
    );

    socket.on(
      'friend_request_rejected',
      handleFriendUpdate
    );

    socket.on(
      'friend_request_canceled',
      handleFriendUpdate
    );

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('connect_error', handleConnectError);

      socket.off(
        'new_friend_request',
        handleFriendUpdate
      );

      socket.off(
        'friend_request_accepted',
        handleFriendUpdate
      );

      socket.off(
        'friend_request_rejected',
        handleFriendUpdate
      );

      socket.off(
        'friend_request_canceled',
        handleFriendUpdate
      );

      socket.disconnect();
    };
  }, [token, currentUserId, dispatch]);

  return null;
}