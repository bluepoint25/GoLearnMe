export const config = {
  apiUrl: (import.meta.env.VITE_API_URL || '').replace(/\/$/, ''),
  userPoolId: import.meta.env.VITE_USER_POOL_ID || '',
  clientId: import.meta.env.VITE_USER_POOL_CLIENT_ID || '',
};
