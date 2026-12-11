-- Takes out everything supabase/social.sql added. Existing data (profiles, reviews, cafes) is untouched.
do $$ begin
  begin alter publication supabase_realtime drop table public.saved_list_items; exception when others then null; end;
end $$;
drop table if exists public.saved_list_items;
drop table if exists public.saved_lists;
