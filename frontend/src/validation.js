export const PERSON_NAME_ERROR = "Please enter a valid name.";
export const EMAIL_ERROR = "Please enter a valid email address.";
export const PASSWORD_ERROR = "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.";

const PERSON_NAME_PATTERN = /^[\p{L}][\p{L}\p{M}]*(?:[ '-][\p{L}][\p{L}\p{M}]*)*$/u;
const EMAIL_PATTERN = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;

export function validatePersonName(value) {
  const name = value.trim();
  if (!name) return "Name is required.";
  return PERSON_NAME_PATTERN.test(name) ? "" : PERSON_NAME_ERROR;
}

export function validateEmail(value, { required = false } = {}) {
  const email = value.trim();
  if (!email) return required ? "Email is required." : "";
  return EMAIL_PATTERN.test(email) ? "" : EMAIL_ERROR;
}

export function validatePassword(value, { required = false } = {}) {
  if (!value) return required ? "Password is required." : "";
  if (value.length < 8 || !/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value) || !/[^\p{L}\p{N}\s]/u.test(value)) {
    return PASSWORD_ERROR;
  }
  return "";
}
