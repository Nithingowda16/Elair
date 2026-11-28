import { z } from 'zod';
import { userProfileSchema } from './aiSchemas.js';

export const savedLocationSchema = z
  .object({
    label: z.string().trim().max(160).optional(),
    q: z.string().trim().max(120).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
  })
  .refine((d) => Boolean(d.q && d.q.length >= 2) || (d.lat !== undefined && d.lon !== undefined), {
    message: 'A valid location is required.',
  });

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name is too long.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(120, 'Email is too long.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password is too long.'),
  defaultCity: z.string().trim().max(120).optional(),
  location: savedLocationSchema.optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const updatePreferencesSchema = z.object({
  location: savedLocationSchema.optional(),
  profile: userProfileSchema.optional(),
  tempUnit: z.enum(['C', 'F']).optional(),
});

export const updateAccountSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(80, 'Name is too long.')
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address.')
      .max(120, 'Email is too long.')
      .optional(),
    phone: z
      .string()
      .trim()
      .max(30, 'Phone number is too long.')
      .refine(
        (val) => val === '' || /^[+\d\s().-]{7,25}$/.test(val),
        'Please enter a valid phone number (7–25 digits) or leave it blank.'
      )
      .nullable()
      .optional(),
    avatarUrl: z
      .string()
      .max(350000, 'Profile image is too large. Please choose a smaller image.')
      .refine(
        (val) => val === '' || /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(val),
        'Profile image must be a valid PNG, JPEG, WebP, or GIF image.'
      )
      .nullable()
      .optional(),
  })
  .refine(
    (d) =>
      d.name !== undefined ||
      d.email !== undefined ||
      d.phone !== undefined ||
      d.avatarUrl !== undefined,
    {
      message: 'Provide at least one field to update.',
    }
  );
