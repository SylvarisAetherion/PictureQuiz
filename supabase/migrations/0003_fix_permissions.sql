-- Grant permissions to authenticated role for administrative actions
-- Even with RLS, the role needs table-level permissions to perform operations.

GRANT ALL ON public.questions TO authenticated;
GRANT ALL ON public.profiles TO authenticated;

-- Also ensure authenticated users can use the storage bucket if needed,
-- but that's already handled by policies in 0001_init.sql.
