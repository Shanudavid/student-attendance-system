import { EMAIL_ERROR, PASSWORD_ERROR, PERSON_NAME_ERROR } from "../validation.js";

export function getSafeApiError(error, fallback = "Unable to complete your request. Please try again later.") {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "The requested information could not be found.";
  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (status >= 500) return "The service is temporarily unavailable. Please try again later.";
  return fallback;
}

export function getSafeFieldError(field, value, { required = false } = {}) {
  const text = String(value ?? "");
  switch (field) {
    case "name":
    case "first_name":
    case "last_name":
      return text.trim() ? PERSON_NAME_ERROR : "Name is required.";
    case "email":
      return text.trim() ? EMAIL_ERROR : required ? "Email is required." : "";
    case "password":
      return text ? PASSWORD_ERROR : required ? "Password is required." : "";
    case "roll_no":
      return text.trim() ? "Please enter a valid roll number." : "Roll number is required.";
    case "username":
      return text.trim() ? "Please enter a valid username." : "Username is required.";
    default:
      return "Please check this field and try again.";
  }
}

export function responseFieldErrors(data, fields, values, requiredFields = []) {
  const result = {};
  fields.forEach((field) => {
    if (data?.[field]) {
      result[field] = getSafeFieldError(field, values[field], { required: requiredFields.includes(field) });
    }
  });
  return result;
}
