// Session utilisateur isolée par onglet via sessionStorage (complétée par le JWT gp_token dans client.js).
const KEY = "atelier_user";
export const saveUser = (user) => sessionStorage.setItem(KEY, JSON.stringify(user));
export const getUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
};
export const clearUser = () => {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
};
