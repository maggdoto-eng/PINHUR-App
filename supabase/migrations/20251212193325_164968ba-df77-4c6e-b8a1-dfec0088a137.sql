-- Assign admin role to admin@pihr.com
INSERT INTO public.user_roles (user_id, role)
VALUES ('488e63cf-4fed-4197-ae95-069b4d833a65', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;