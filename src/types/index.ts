export interface Organization {
  id: string;
  created_at: string;
  name: string | null;
  street: string | null;
  house_number: string | null;
  postal_code: number | null;
  city: string | null;
  country: string | null;
  status: string | null;
}
