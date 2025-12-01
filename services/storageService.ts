import { UserProfile, Message } from '../types';

const USER_KEY = 'neuroguia_user';
const CHAT_KEY = 'neuroguia_chat_history';

export const saveUser = (user: UserProfile): void => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getUser = (): UserProfile | null => {
  const data = localStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveChatHistory = (messages: Message[]): void => {
  localStorage.setItem(CHAT_KEY, JSON.stringify(messages));
};

export const getChatHistory = (): Message[] => {
  const data = localStorage.getItem(CHAT_KEY);
  return data ? JSON.parse(data) : [];
};

export const clearData = (): void => {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(CHAT_KEY);
};
