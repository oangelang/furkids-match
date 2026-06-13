
create policy "public read pet-photos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'pet-photos');

create policy "admins upload pet-photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pet-photos' and public.has_role(auth.uid(), 'admin'));

create policy "admins update pet-photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'pet-photos' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'pet-photos' and public.has_role(auth.uid(), 'admin'));

create policy "admins delete pet-photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pet-photos' and public.has_role(auth.uid(), 'admin'));
