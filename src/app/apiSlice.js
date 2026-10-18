import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Environment variable থেকে API URL নেওয়া হবে, না থাকলে ডেমো হিসেবে localhost ব্যবহার করবে
const BASE_URL = import.meta.env.VITE_API_URL 
  ? `${import.meta.env.VITE_API_URL}/api/v1` 
  : 'http://localhost:8000/api/v1';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.token || localStorage.getItem('accessToken');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User', 'Friends', 'Chat', 'Groups'],
  endpoints: (builder) => ({}),
});