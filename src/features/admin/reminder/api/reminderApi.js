import axios from 'axios';
import { API_BASE_URL } from '../../../../config/api';

const REQUEST_TIMEOUT_MS = 20000;

const getHeaders = token => {
  if (!token) {
    throw new Error('Admin authentication is required to load reminders.');
  }
  return {
    Authorization: `Bearer ${token}`,
    'x-auth-token': token,
  };
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const request = async (config, token) => {
  try {
    const response = await axios({
      timeout: REQUEST_TIMEOUT_MS,
      ...config,
      headers: { ...getHeaders(token), ...(config.headers || {}) },
    });
    if (response.data?.success === false) {
      throw new Error(response.data.message || 'The request failed.');
    }
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Unable to reach the reminders API.'));
  }
};

/* ── Reminders (created by / assigned to the current admin) ── */

export async function fetchReminders({ token } = {}) {
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/reminders`,
    },
    token,
  );
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createReminder({ token, payload } = {}) {
  const data = await request(
    {
      method: 'post',
      url: `${API_BASE_URL}/api/reminders`,
      data: payload || {},
    },
    token,
  );
  return data?.data || null;
}

export async function updateReminder({ token, id, payload } = {}) {
  if (!id) {
    throw new Error('Reminder ID is missing.');
  }
  const data = await request(
    {
      method: 'patch',
      url: `${API_BASE_URL}/api/reminders/${encodeURIComponent(id)}`,
      data: payload || {},
    },
    token,
  );
  return data?.data || null;
}

export async function deleteReminder({ token, id } = {}) {
  if (!id) {
    throw new Error('Reminder ID is missing.');
  }
  await request(
    {
      method: 'delete',
      url: `${API_BASE_URL}/api/reminders/${encodeURIComponent(id)}`,
    },
    token,
  );
  return true;
}

/* ── Supporting lookups ── */

export async function fetchReminderAdmins({ token } = {}) {
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/admin/admins`,
    },
    token,
  );
  return Array.isArray(data?.admins) ? data.admins : [];
}

export async function fetchReminderCompanies({ token } = {}) {
  const data = await request(
    {
      method: 'get',
      url: `${API_BASE_URL}/api/companies`,
    },
    token,
  );
  return Array.isArray(data?.data) ? data.data : [];
}
