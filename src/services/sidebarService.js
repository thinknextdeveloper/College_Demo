import apiClient from './apiClient'; // <- the file with the axios code you pasted

const unwrap = (res) => res.data?.data;

export const getAllMenus = () => apiClient.get('/sidebar-menus').then(unwrap);
export const getMyMenus  = () => apiClient.get('/sidebar-menus/my').then(unwrap);
export const getProfiles = () => apiClient.get('/sidebar-menus/profiles').then(unwrap);
export const createMenu  = (body) => apiClient.post('/sidebar-menus', body).then(unwrap);
export const updateMenu  = (id, body) => apiClient.put(`/sidebar-menus/${id}`, body).then(unwrap);
export const deleteMenu  = (id) => apiClient.delete(`/sidebar-menus/${id}`).then(unwrap);