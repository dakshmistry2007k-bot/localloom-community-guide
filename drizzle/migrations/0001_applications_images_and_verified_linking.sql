CREATE TABLE public.profile_private (
  profile_id text PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text
);
GRANT ALL ON public.profile_private TO service_role;
ALTER TABLE public.profile_private ENABLE ROW LEVEL SECURITY;

INSERT INTO public.profile_private (profile_id, email)
  SELECT id, email FROM public.profiles WHERE email IS NOT NULL
  ON CONFLICT (profile_id) DO UPDATE SET email = EXCLUDED.email;
UPDATE public.profiles SET email = NULL WHERE email IS NOT NULL;
COMMENT ON COLUMN public.profiles.email IS 'DEPRECATED: emails live in profile_private';

CREATE TABLE public.business_applications (
  id text PRIMARY KEY DEFAULT ('app_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  applicant_id text NOT NULL,
  status text NOT NULL DEFAULT 'ai_assessment',
  name text NOT NULL,
  category_id text,
  description text NOT NULL,
  address text,
  service_area text,
  neighbourhood_id text,
  email text NOT NULL,
  phone text NOT NULL,
  website text,
  social text,
  owner_name text NOT NULL,
  ownership_structure text NOT NULL,
  employee_count integer NOT NULL,
  locally_owned boolean NOT NULL,
  affiliation text NOT NULL DEFAULT 'none',
  registration_info text,
  image_paths jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_classification text,
  ai_assessment jsonb,
  rule_flags jsonb NOT NULL DEFAULT '[]'::jsonb,
  duplicate_of text,
  info_request text,
  applicant_response text,
  admin_reason text,
  reviewed_by text,
  decided_at timestamptz,
  published_business_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.business_applications TO authenticated;
GRANT ALL ON public.business_applications TO service_role;
ALTER TABLE public.business_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own applications or admin" ON public.business_applications FOR SELECT TO authenticated
  USING (applicant_id = (SELECT public.current_profile_id()) OR (SELECT public.is_admin()));
CREATE INDEX business_applications_applicant_idx ON public.business_applications (applicant_id, created_at DESC);
CREATE INDEX business_applications_status_idx ON public.business_applications (status, created_at);

ALTER TABLE public.board_posts ADD COLUMN image_paths jsonb NOT NULL DEFAULT '[]'::jsonb;

DROP POLICY IF EXISTS "Public read" ON public.businesses;
CREATE POLICY "Public read" ON public.businesses FOR SELECT TO anon, authenticated USING (status <> 'delisted');

CREATE OR REPLACE FUNCTION public.link_verified_imported_profile(_uid uuid, _email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  matched_id text;
  match_count int;
  old_id text;
BEGIN
  IF _email IS NULL OR trim(_email) = '' THEN RETURN NULL; END IF;
  SELECT count(*), min(p.id) INTO match_count, matched_id
    FROM public.profiles p
    JOIN public.profile_private pp ON pp.profile_id = p.id
    WHERE lower(pp.email) = lower(trim(_email))
      AND p.auth_user_id IS NULL
      AND NOT p.is_demo;
  IF match_count <> 1 OR matched_id IS NULL THEN RETURN NULL; END IF;

  SELECT id INTO old_id FROM public.profiles WHERE auth_user_id = _uid;
  IF old_id IS NOT NULL AND old_id <> matched_id THEN
    UPDATE public.board_posts SET author_id = matched_id WHERE author_id = old_id;
    UPDATE public.replies SET author_id = matched_id WHERE author_id = old_id;
    UPDATE public.review_items SET submitted_by = matched_id WHERE submitted_by = old_id;
    UPDATE public.reactions SET user_id = matched_id WHERE user_id = old_id;
    UPDATE public.moderation_audit SET actor_id = matched_id WHERE actor_id = old_id;
    UPDATE public.business_applications SET applicant_id = matched_id WHERE applicant_id = old_id;
    DELETE FROM public.profiles WHERE id = old_id;
  END IF;

  UPDATE public.profiles SET auth_user_id = _uid WHERE id = matched_id AND auth_user_id IS NULL;
  INSERT INTO public.user_roles (user_id, role)
    SELECT _uid, r.role::public.app_role FROM public.seed_user_roles r
    WHERE r.seed_user_id = matched_id AND r.role IN ('admin', 'moderator', 'resident')
    ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'resident') ON CONFLICT DO NOTHING;
  RETURN matched_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.link_verified_imported_profile(uuid, text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  demo_id text := NEW.raw_app_meta_data->>'demo_seed_id';
  linked text;
  pid text;
BEGIN
  IF demo_id IS NOT NULL THEN
    UPDATE public.profiles SET auth_user_id = NEW.id
      WHERE id = demo_id AND is_demo AND auth_user_id IS NULL
      RETURNING id INTO linked;
  ELSIF NEW.email_confirmed_at IS NOT NULL AND NEW.email IS NOT NULL THEN
    linked := public.link_verified_imported_profile(NEW.id, NEW.email);
  END IF;

  IF linked IS NULL THEN
    pid := 'usr_' || replace(NEW.id::text, '-', '');
    INSERT INTO public.profiles (id, auth_user_id, display_name, joined)
    VALUES (pid, NEW.id,
      left(coalesce(nullif(trim(NEW.raw_user_meta_data->>'display_name'), ''), split_part(NEW.email, '@', 1), 'Neighbour'), 60),
      current_date);
    INSERT INTO public.profile_private (profile_id, email) VALUES (pid, NEW.email) ON CONFLICT (profile_id) DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'resident') ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
      SELECT NEW.id, r.role::public.app_role FROM public.seed_user_roles r
      WHERE r.seed_user_id = linked AND r.role IN ('admin', 'moderator', 'resident')
      ON CONFLICT DO NOTHING;
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'resident') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.handle_auth_user_email_confirmed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND OLD.email_confirmed_at IS NULL
     AND NEW.raw_app_meta_data->>'demo_seed_id' IS NULL
     AND NEW.email IS NOT NULL THEN
    PERFORM public.link_verified_imported_profile(NEW.id, NEW.email);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_email_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_email_confirmed();

CREATE OR REPLACE FUNCTION public.valid_image_paths(_paths jsonb, _uid uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT jsonb_typeof(_paths) = 'array' AND jsonb_array_length(_paths) <= 4
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_paths) e
      WHERE jsonb_typeof(e) <> 'string' OR (e #>> '{}') !~ ('^' || _uid::text || '/[A-Za-z0-9-]+\.(jpg|jpeg|png|webp|gif)$'))
$$;

CREATE OR REPLACE FUNCTION public.submit_business_application(_p jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); new_id text; emp int; dup text; flags jsonb := '[]'::jsonb;
BEGIN
  IF length(trim(coalesce(_p->>'name',''))) < 2 OR length(_p->>'name') > 120 THEN RAISE EXCEPTION 'Business name must be 2 to 120 characters'; END IF;
  IF length(trim(coalesce(_p->>'description',''))) < 20 OR length(_p->>'description') > 2000 THEN RAISE EXCEPTION 'Description must be 20 to 2000 characters'; END IF;
  IF coalesce(trim(_p->>'address'),'') = '' AND coalesce(trim(_p->>'service_area'),'') = '' THEN RAISE EXCEPTION 'Give an address or a service area'; END IF;
  IF coalesce(_p->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Enter a valid business email'; END IF;
  IF length(trim(coalesce(_p->>'phone',''))) < 7 THEN RAISE EXCEPTION 'Enter a business phone number'; END IF;
  IF length(trim(coalesce(_p->>'owner_name',''))) < 2 THEN RAISE EXCEPTION 'Enter the owner or representative name'; END IF;
  IF coalesce(_p->>'ownership_structure','') NOT IN ('sole_proprietorship','partnership','family_owned','local_corporation','franchise','corporate_chain','other') THEN RAISE EXCEPTION 'Choose an ownership structure'; END IF;
  IF coalesce(_p->>'affiliation','') NOT IN ('none','franchise','chain') THEN RAISE EXCEPTION 'Say whether the business is part of a franchise or chain'; END IF;
  IF jsonb_typeof(_p->'locally_owned') <> 'boolean' THEN RAISE EXCEPTION 'Say whether the business is locally owned'; END IF;
  IF coalesce((_p->>'agreed')::boolean, false) IS NOT TRUE THEN RAISE EXCEPTION 'Please confirm the information is accurate and you are authorized'; END IF;
  emp := (_p->>'employee_count')::int;
  IF emp IS NULL OR emp < 0 OR emp > 10000000 THEN RAISE EXCEPTION 'Enter the number of employees'; END IF;
  IF NOT public.valid_image_paths(coalesce(_p->'image_paths','[]'::jsonb), auth.uid()) THEN RAISE EXCEPTION 'Invalid photos'; END IF;
  IF EXISTS (SELECT 1 FROM public.business_applications WHERE applicant_id = pid AND lower(trim(name)) = lower(trim(_p->>'name'))
      AND status NOT IN ('approved','rejected')) THEN RAISE EXCEPTION 'You already have an open application for this business'; END IF;
  IF (SELECT count(*) FROM public.business_applications WHERE applicant_id = pid AND created_at > now() - interval '1 day') >= 5 THEN
    RAISE EXCEPTION 'Too many applications today. Please try again tomorrow.'; END IF;
  SELECT id INTO dup FROM public.businesses WHERE lower(name) = lower(trim(_p->>'name')) LIMIT 1;
  IF dup IS NULL THEN
    SELECT id INTO dup FROM public.business_applications WHERE lower(trim(name)) = lower(trim(_p->>'name')) AND status NOT IN ('rejected') LIMIT 1;
  END IF;
  INSERT INTO public.business_applications (applicant_id, name, category_id, description, address, service_area, neighbourhood_id, email, phone,
    website, social, owner_name, ownership_structure, employee_count, locally_owned, affiliation, registration_info, image_paths, duplicate_of)
  VALUES (pid, trim(_p->>'name'), nullif(_p->>'category_id',''), trim(_p->>'description'), nullif(trim(_p->>'address'),''),
    nullif(trim(_p->>'service_area'),''), nullif(_p->>'neighbourhood_id',''), trim(_p->>'email'), trim(_p->>'phone'),
    left(nullif(trim(_p->>'website'),''), 300), left(nullif(trim(_p->>'social'),''), 500), trim(_p->>'owner_name'), _p->>'ownership_structure', emp,
    (_p->>'locally_owned')::boolean, _p->>'affiliation', left(nullif(trim(_p->>'registration_info'),''), 500), coalesce(_p->'image_paths','[]'::jsonb), dup)
  RETURNING id INTO new_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id) VALUES ('application', new_id, 'submitted', pid);
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.record_application_assessment(_id text, _classification text, _assessment jsonb, _flags jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE next_status text;
BEGIN
  IF _classification NOT IN ('ELIGIBLE','NEEDS_REVIEW','INELIGIBLE') THEN RAISE EXCEPTION 'Unknown classification'; END IF;
  next_status := CASE _classification WHEN 'ELIGIBLE' THEN 'pending_owner_verification' WHEN 'NEEDS_REVIEW' THEN 'pending_review' ELSE 'ai_ineligible' END;
  UPDATE public.business_applications SET ai_classification = _classification, ai_assessment = _assessment, rule_flags = coalesce(_flags,'[]'::jsonb),
    status = next_status, updated_at = now() WHERE id = _id AND status = 'ai_assessment';
  IF NOT FOUND THEN RAISE EXCEPTION 'Application is not awaiting assessment'; END IF;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, detail) VALUES ('application', _id, 'ai_assessed', jsonb_build_object('classification', _classification));
  RETURN next_status;
END $$;
REVOKE EXECUTE ON FUNCTION public.record_application_assessment(text, text, jsonb, jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_application_assessment(text, text, jsonb, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.respond_to_application(_id text, _message text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); a public.business_applications;
BEGIN
  IF length(trim(coalesce(_message,''))) < 3 OR length(_message) > 2000 THEN RAISE EXCEPTION 'Message must be 3 to 2000 characters'; END IF;
  SELECT * INTO a FROM public.business_applications WHERE id = _id AND applicant_id = pid FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF a.status NOT IN ('needs_info','ai_ineligible') THEN RAISE EXCEPTION 'This application is not waiting for a reply'; END IF;
  UPDATE public.business_applications SET applicant_response = trim(_message), status = 'pending_review', updated_at = now() WHERE id = _id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason)
    VALUES ('application', _id, CASE WHEN a.status = 'needs_info' THEN 'info_provided' ELSE 'reconsideration_requested' END, pid, trim(_message));
END $$;

CREATE OR REPLACE FUNCTION public.admin_decide_application(_id text, _decision text, _reason text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid text := public.require_admin(); a public.business_applications; bid text; overrides boolean;
BEGIN
  IF _decision NOT IN ('approve','reject','request_info') THEN RAISE EXCEPTION 'Unknown decision'; END IF;
  SELECT * INTO a FROM public.business_applications WHERE id = _id FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;
  IF a.status IN ('approved','rejected') THEN RAISE EXCEPTION 'This application was already decided'; END IF;
  overrides := (_decision = 'approve' AND a.ai_classification IS DISTINCT FROM 'ELIGIBLE') OR (_decision = 'reject' AND a.ai_classification = 'ELIGIBLE');
  IF (_decision <> 'approve' OR overrides) AND length(trim(coalesce(_reason,''))) < 3 THEN
    RAISE EXCEPTION 'Give a reason (required when rejecting, asking for information or overriding the AI)'; END IF;
  IF _decision = 'request_info' THEN
    UPDATE public.business_applications SET status = 'needs_info', info_request = trim(_reason), reviewed_by = aid, updated_at = now() WHERE id = _id;
  ELSIF _decision = 'reject' THEN
    UPDATE public.business_applications SET status = 'rejected', admin_reason = trim(_reason), reviewed_by = aid, decided_at = now(), updated_at = now() WHERE id = _id;
  ELSE
    bid := left(trim(both '-' from regexp_replace(lower(a.name), '[^a-z0-9]+', '-', 'g')), 50);
    IF bid = '' OR EXISTS (SELECT 1 FROM public.businesses WHERE id = bid) THEN bid := bid || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,6); END IF;
    INSERT INTO public.businesses (id, name, category_id, neighbourhood_id, status, claim_status, data)
    VALUES (bid, a.name, a.category_id, a.neighbourhood_id, 'open', 'verified', jsonb_build_object(
      'id', bid, 'name', a.name, 'category', a.category_id, 'description', a.description, 'status', 'open',
      'address', jsonb_build_object('street', a.address, 'neighbourhood', a.neighbourhood_id),
      'area_served', a.service_area, 'phone', a.phone, 'website', a.website, 'images', a.image_paths,
      'claim', jsonb_build_object('status','verified','owner_user_id', a.applicant_id),
      'last_updated', to_char(now() AT TIME ZONE 'America/Toronto', 'YYYY-MM-DD'),
      'sources', jsonb_build_array(jsonb_build_object('fields', jsonb_build_array('name','description','address','phone','website','area_served'),
        'source', 'owner application, approved by admin', 'as_of', to_char(now() AT TIME ZONE 'America/Toronto', 'YYYY-MM-DD')))));
    INSERT INTO public.business_roles (seed_user_id, business_id, role, verified, public) VALUES (a.applicant_id, bid, 'owner', true, true)
      ON CONFLICT (seed_user_id, business_id, role) DO UPDATE SET verified = true;
    UPDATE public.business_applications SET status = 'approved', admin_reason = nullif(trim(coalesce(_reason,'')),''), reviewed_by = aid,
      decided_at = now(), published_business_id = bid, updated_at = now() WHERE id = _id;
  END IF;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason, detail)
    VALUES ('application', _id, _decision, aid, _reason, jsonb_build_object('overrode_ai', overrides, 'ai', a.ai_classification, 'business_id', bid));
  RETURN coalesce(bid, _id);
END $$;

CREATE OR REPLACE FUNCTION public.report_content(_target_kind text, _target_id text, _reason text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); qid text;
BEGIN
  IF _target_kind NOT IN ('post', 'reply', 'business') THEN RAISE EXCEPTION 'Unknown target'; END IF;
  IF _target_kind = 'business' THEN
    IF _reason NOT IN ('not_small_business', 'not_local', 'closed', 'fake', 'duplicate', 'other') THEN RAISE EXCEPTION 'Unknown reason'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = _target_id) THEN RAISE EXCEPTION 'Business not found'; END IF;
    IF EXISTS (SELECT 1 FROM public.reports WHERE target_kind = 'business' AND target_id = _target_id AND reporter_user_id = pid
        AND created_at > now() - interval '30 days') THEN RAISE EXCEPTION 'You already reported this listing'; END IF;
    SELECT id INTO qid FROM public.review_items WHERE kind = 'reported_business' AND target_id = _target_id AND status = 'pending' LIMIT 1;
    IF qid IS NULL THEN
      INSERT INTO public.review_items (kind, business_id, target_kind, target_id, submitted_by, details)
        VALUES ('reported_business', _target_id, 'business', _target_id, pid, _reason) RETURNING id INTO qid;
    END IF;
  ELSE
    IF _reason NOT IN ('personal_info', 'harassment', 'spam', 'misinformation', 'other') THEN RAISE EXCEPTION 'Unknown reason'; END IF;
    INSERT INTO public.review_items (kind, target_kind, target_id, submitted_by, details)
      VALUES ('reported_' || _target_kind, _target_kind, _target_id, pid, _reason) RETURNING id INTO qid;
  END IF;
  INSERT INTO public.reports (queue_id, target_kind, target_id, reporter_user_id, reason) VALUES (qid, _target_kind, _target_id, pid, _reason);
  RETURN qid;
END $$;

CREATE OR REPLACE FUNCTION public.admin_decide(_item_id text, _decision text, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid text := public.require_admin(); it public.review_items;
BEGIN
  IF _decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Unknown decision'; END IF;
  IF _decision = 'rejected' AND length(trim(coalesce(_reason, ''))) < 3 THEN RAISE EXCEPTION 'Give a reason for rejecting'; END IF;
  SELECT * INTO it FROM public.review_items WHERE id = _item_id FOR UPDATE;
  IF it.id IS NULL THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF it.status <> 'pending' THEN RAISE EXCEPTION 'This item was already decided'; END IF;
  IF _decision = 'approved' THEN
    IF it.kind = 'claim' THEN
      INSERT INTO public.business_roles (seed_user_id, business_id, role, verified, public)
        VALUES (it.submitted_by, it.business_id, 'owner', true, true)
        ON CONFLICT (seed_user_id, business_id, role) DO UPDATE SET verified = true;
      UPDATE public.businesses SET claim_status = 'verified',
        data = jsonb_set(data, '{claim}', jsonb_build_object('status', 'verified', 'owner_user_id', it.submitted_by))
        WHERE id = it.business_id;
    ELSIF it.kind = 'edit' AND it.proposed IS NOT NULL THEN
      PERFORM public.apply_business_changes(it.business_id, it.proposed, 'community edit, approved by admin', aid);
    ELSIF it.kind = 'reported_reply' THEN
      UPDATE public.replies SET status = 'removed', removal_reason = it.details,
        text = '[Removed by a moderator: ' || replace(coalesce(it.details, 'rule break'), '_', ' ') || ']'
        WHERE id = it.target_id;
    ELSIF it.kind = 'reported_post' THEN
      UPDATE public.board_posts SET status = 'rejected', rejection_reason = it.details WHERE id = it.target_id;
    ELSIF it.kind = 'reported_business' THEN
      UPDATE public.businesses SET status = 'delisted', updated_at = now() WHERE id = it.target_id;
    END IF;
  END IF;
  UPDATE public.review_items SET status = _decision, reviewed_by = aid, decision_reason = nullif(trim(coalesce(_reason, '')), ''), decided_at = now() WHERE id = _item_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason)
    VALUES ('review_item', _item_id, _decision, aid, _reason);
END $$;

CREATE OR REPLACE FUNCTION public.submit_post_with_images(_kind text, _title text, _body text, _neighbourhood text, _images jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id text;
BEGIN
  IF NOT public.valid_image_paths(coalesce(_images,'[]'::jsonb), auth.uid()) THEN RAISE EXCEPTION 'Invalid photos'; END IF;
  new_id := public.submit_post(_kind, _title, _body, _neighbourhood);
  UPDATE public.board_posts SET image_paths = coalesce(_images,'[]'::jsonb) WHERE id = new_id;
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.image_is_public(_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.board_posts WHERE status = 'approved' AND image_paths ? _name)
      OR EXISTS (SELECT 1 FROM public.businesses WHERE status <> 'delisted' AND data->'images' ? _name)
$$;

CREATE POLICY "Community images: upload own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'community-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Community images: visitors read public" ON storage.objects FOR SELECT TO anon
  USING (bucket_id = 'community-images' AND public.image_is_public(name));
CREATE POLICY "Community images: read public, own or admin" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'community-images' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR public.image_is_public(name) OR (SELECT public.is_admin())));