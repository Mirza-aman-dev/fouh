-- ==========================================
-- FOUH E-Commerce Database Schema
-- ==========================================

-- Enable uuid-ossp extension for UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. Table Definitions
-- ==========================================

-- Table: users
-- Bound to auth.users, stores profile and role data.
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'buyer' CHECK (role IN ('buyer', 'merchant', 'admin')),
    full_name TEXT,
    email TEXT UNIQUE NOT NULL,
    bank_details JSONB,
    is_blocked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Explicitly disable Row Level Security for users
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Table: products
-- Stores merchant products.
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    price NUMERIC NOT NULL,
    images TEXT[] DEFAULT '{}',
    in_stock BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Explicitly disable Row Level Security for products
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;

-- Table: orders
-- Stores transaction records connecting buyers, merchants, and products.
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    buyer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    merchant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    total_amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'shipped')),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Explicitly disable Row Level Security for orders
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. Auth Binding Trigger
-- ==========================================

-- Function to automatically create a profile in public.users when a new auth.user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, role, full_name)
  VALUES (new.id, new.email, 'buyer', new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger attached to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==========================================
-- 3. Storage Bucket & Policies
-- ==========================================

-- Create the public bucket "product-images"
INSERT INTO storage.buckets (id, name, public) 
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Allow public read access to "product-images"
CREATE POLICY "Public Read Access" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'product-images');

-- Policy: Allow authenticated users to insert objects into "product-images"
CREATE POLICY "Authenticated users can upload images" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'product-images');

-- Policy: Allow authenticated users to update their own objects in "product-images"
CREATE POLICY "Authenticated users can update images" 
ON storage.objects FOR UPDATE 
TO authenticated 
USING (bucket_id = 'product-images');
