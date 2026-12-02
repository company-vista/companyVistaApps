// export const API_BASE_URL = 'http://172.27.53.131:5000';
// export const API_BASE_URL = 'http://192.168.1.35:5000';
export const API_BASE_URL = 'https://api.companyvista.com';
// export const API_BASE_URL = 'http://localhost:5000';
export const API_BASE = API_BASE_URL;
export const SOCKET_URL = API_BASE_URL.replace(/^http/, 'ws');
export const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
