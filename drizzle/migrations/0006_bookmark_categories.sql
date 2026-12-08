CREATE TABLE public.bookmark_categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookmark_categories TO authenticated;
GRANT ALL ON public.bookmark_categories TO service_role;
ALTER TABLE public.bookmark_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own categories" ON public.bookmark_categories FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE UNIQUE INDEX bookmark_categories_owner_name ON public.bookmark_categories (user_id, lower(btrim(name)));
ALTER TABLE public.bookmarks ADD COLUMN category_id uuid;
ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_owned_category_fkey FOREIGN KEY (category_id, user_id) REFERENCES public.bookmark_categories(id, user_id) ON DELETE SET NULL (category_id) ON UPDATE CASCADE;
GRANT UPDATE ON public.bookmarks TO authenticated;
CREATE POLICY "Own bookmarks update" ON public.bookmarks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);