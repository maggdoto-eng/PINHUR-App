import { z } from 'zod';

export const INTEREST_OPTIONS = [
  { value: 'leadership', label: 'Leadership' },
  { value: 'skills_jobs', label: 'Skills & Jobs' },
  { value: 'community_service', label: 'Community Service' },
  { value: 'climate', label: 'Climate' },
  { value: 'entrepreneurship', label: 'Entrepreneurship' },
  { value: 'arts_culture', label: 'Arts & Culture' },
  { value: 'human_rights', label: 'Human Rights' },
  { value: 'sports', label: 'Sports' },
  { value: 'health', label: 'Health' },
  { value: 'technology', label: 'Technology' },
] as const;

export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const;

export const signUpSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50, 'First name must be less than 50 characters'),
  lastName: z.string().trim().min(1, 'Last name is required').max(50, 'Last name must be less than 50 characters'),
  email: z.string().trim().email('Invalid email address').max(255, 'Email must be less than 255 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(72, 'Password must be less than 72 characters'),
  phoneNumber: z.string().trim().max(20, 'Phone number must be less than 20 characters').optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  city: z.string().trim().max(100, 'City must be less than 100 characters').optional().or(z.literal('')),
  universityCollege: z.string().trim().max(200, 'University/College must be less than 200 characters').optional().or(z.literal('')),
  interests: z.array(z.string()).default([]),
});

export const signInSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type SignUpFormData = z.infer<typeof signUpSchema>;
export type SignInFormData = z.infer<typeof signInSchema>;
