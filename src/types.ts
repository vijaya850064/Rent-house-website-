/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Property {
  id: number;
  owner_id: number;
  title: string;
  description: string;
  price: number;
  location: string;
  type: string;
  amenities: string;
  images: string;
  is_approved: number;
  created_at: string;
}

export interface Booking {
  id: number;
  user_id: number;
  property_id: number;
  status: string;
  booking_date: string;
  title?: string;
  location?: string;
  price?: number;
}
