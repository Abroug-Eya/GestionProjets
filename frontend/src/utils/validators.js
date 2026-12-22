export const validateName = (v) => (v.trim().length < 3 ? "Entrez votre prénom et votre nom." : "");
export const validateEmail = (v) => (/^\S+@\S+\.\S+$/.test(v) ? "" : "Entrez une adresse e-mail valide.");
export const validatePassword = (v) => (v.length < 8 ? "Utilisez au moins 8 caractères." : "");
export const validatePoste = (v) => (v.trim() ? "" : "Indiquez votre poste.");
export const validatePhone = (v) => {
  const phone = String(v || "").trim();
  if (!phone) return "";
  if (!/^\+?[\d\s\-()]{8,20}$/.test(phone)) {
    return "Entrez un numéro de téléphone valide (8 à 15 chiffres).";
  }
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return "Entrez un numéro de téléphone valide (8 à 15 chiffres).";
  }
  if (/^0+$/.test(digits)) {
    return "Le numéro de téléphone ne peut pas être 00000000.";
  }
  return "";
};
