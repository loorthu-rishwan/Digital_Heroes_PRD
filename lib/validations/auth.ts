/**
 * Authentication Input Validation Utilities
 * Client & Server validation for email format, password strength, and registration rules
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: 'Email address is required.' };
  }

  const trimmed = email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid email address.' };
  }

  return { isValid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password || typeof password !== 'string') {
    return { isValid: false, error: 'Password is required.' };
  }

  if (password.length < 8) {
    return { isValid: false, error: 'Password must be at least 8 characters long.' };
  }

  // Check for at least one number or letter
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      isValid: false,
      error: 'Password must include at least one letter and one number.',
    };
  }

  return { isValid: true };
}

export function validateRegistrationData(data: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
}): ValidationResult {
  if (!data.fullName || data.fullName.trim().length < 2) {
    return { isValid: false, error: 'Please enter your full name (at least 2 characters).' };
  }

  const emailCheck = validateEmail(data.email);
  if (!emailCheck.isValid) return emailCheck;

  const passwordCheck = validatePassword(data.password);
  if (!passwordCheck.isValid) return passwordCheck;

  if (data.password !== data.confirmPassword) {
    return { isValid: false, error: 'Passwords do not match.' };
  }

  if (!data.agreeTerms) {
    return { isValid: false, error: 'You must agree to the Terms of Service to create an account.' };
  }

  return { isValid: true };
}

export function validateLoginData(data: {
  email: string;
  password: string;
}): ValidationResult {
  const emailCheck = validateEmail(data.email);
  if (!emailCheck.isValid) return emailCheck;

  if (!data.password || data.password.length === 0) {
    return { isValid: false, error: 'Password is required.' };
  }

  return { isValid: true };
}
