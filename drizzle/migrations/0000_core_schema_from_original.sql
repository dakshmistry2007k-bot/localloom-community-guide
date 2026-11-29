CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'resident');

CREATE TABLE public.town_settings (id text PRIMARY KEY, name text NOT NULL, data jsonb NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE public.categories (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE public.neighbourhoods (id text PRIMARY KEY, name text NOT NULL, data jsonb NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE public.places (id text PRIMARY KEY, name text NOT NULL, neighbourhood_id text, data jsonb NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE public.businesses (
  id text PRIMARY KEY,
  name text NOT NULL,
  category_id text REFERENCES public.categories(id),
  neighbourhood_id text,
  status text NOT NULL DEFAULT 'open',
  claim_status text NOT NULL DEFAULT 'unclaimed',
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX businesses_category_idx ON public.businesses (category_id);
CREATE INDEX businesses_neighbourhood_idx ON public.businesses (neighbourhood_id);
CREATE TABLE public.business_roles (
  id bigserial PRIMARY KEY,
  seed_user_id text NOT NULL,
  business_id text NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  role text NOT NULL,
  since text,
  public boolean NOT NULL DEFAULT true,
  verified boolean NOT NULL DEFAULT false,
  UNIQUE (seed_user_id, business_id, role)
);
CREATE INDEX business_roles_business_idx ON public.business_roles (business_id);
CREATE TABLE public.events (id text PRIMARY KEY, title text NOT NULL, starts timestamptz, ends timestamptz, event_status text, moderation_status text, data jsonb NOT NULL);
CREATE INDEX events_starts_idx ON public.events (starts);
CREATE TABLE public.notices (id text PRIMARY KEY, kind text, issued timestamptz, expires timestamptz, resolved timestamptz, neighbourhood_id text, data jsonb NOT NULL);
CREATE TABLE public.news_outlets (id text PRIMARY KEY, name text NOT NULL, data jsonb NOT NULL);
CREATE TABLE public.news_stories (id text PRIMARY KEY, outlet_id text REFERENCES public.news_outlets(id), published date, data jsonb NOT NULL);
CREATE INDEX news_stories_outlet_idx ON public.news_stories (outlet_id);

GRANT SELECT ON public.town_settings, public.categories, public.neighbourhoods, public.places, public.businesses, public.business_roles, public.events, public.notices, public.news_outlets, public.news_stories TO anon, authenticated;
GRANT ALL ON public.town_settings, public.categories, public.neighbourhoods, public.places, public.businesses, public.business_roles, public.events, public.notices, public.news_outlets, public.news_stories TO service_role;
ALTER TABLE public.town_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neighbourhoods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read" ON public.town_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.neighbourhoods FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.places FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.businesses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public roles only" ON public.business_roles FOR SELECT TO anon, authenticated USING (public);
CREATE POLICY "Approved events" ON public.events FOR SELECT TO anon, authenticated USING (moderation_status = 'approved');
CREATE POLICY "Public read" ON public.notices FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.news_outlets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read" ON public.news_stories FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.profiles (
  id text PRIMARY KEY,
  auth_user_id uuid UNIQUE,
  display_name text NOT NULL,
  is_demo boolean NOT NULL DEFAULT false,
  joined date,
  bio text,
  email text,
  account_status text NOT NULL DEFAULT 'active',
  seed_profile jsonb
);
GRANT SELECT (id, display_name, is_demo, joined) ON public.profiles TO anon, authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Display names are public" ON public.profiles FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.seed_user_roles (seed_user_id text NOT NULL, role text NOT NULL, PRIMARY KEY (seed_user_id, role));
GRANT ALL ON public.seed_user_roles TO service_role;
ALTER TABLE public.seed_user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() AND auth.uid() IS NOT NULL
$$;
REVOKE EXECUTE ON FUNCTION public.current_profile_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_profile_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_verified_owner(_business_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_roles br
    JOIN public.businesses b ON b.id = br.business_id
    WHERE br.business_id = _business_id AND br.role = 'owner' AND br.verified
      AND b.claim_status = 'verified'
      AND br.seed_user_id = public.current_profile_id()
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_verified_owner(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_owner(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  demo_id text := NEW.raw_app_meta_data->>'demo_seed_id';
  linked text;
BEGIN
  IF demo_id IS NOT NULL THEN
    UPDATE public.profiles SET auth_user_id = NEW.id
      WHERE id = demo_id AND is_demo AND auth_user_id IS NULL
      RETURNING id INTO linked;
  END IF;
  IF linked IS NULL THEN
    INSERT INTO public.profiles (id, auth_user_id, display_name, joined, email)
    VALUES ('usr_' || replace(NEW.id::text, '-', ''), NEW.id,
      left(coalesce(nullif(trim(NEW.raw_user_meta_data->>'display_name'), ''), split_part(NEW.email, '@', 1), 'Neighbour'), 60),
      current_date, NEW.email);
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
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE TABLE public.board_posts (
  id text PRIMARY KEY DEFAULT ('post_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  author_id text NOT NULL,
  posting_as jsonb,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  neighbourhood_id text,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending',
  hold_reason text,
  reviewed_by text,
  rejection_reason text,
  reaction_counts jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX board_posts_status_created_idx ON public.board_posts (status, created_at DESC);
CREATE INDEX board_posts_author_idx ON public.board_posts (author_id);
CREATE TABLE public.replies (
  id text PRIMARY KEY DEFAULT ('rep_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  post_id text NOT NULL REFERENCES public.board_posts(id) ON DELETE CASCADE,
  parent_reply_id text REFERENCES public.replies(id) ON DELETE CASCADE,
  depth int NOT NULL DEFAULT 1,
  author_id text NOT NULL,
  posting_as jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  text text NOT NULL,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'hidden_pending_review',
  removal_reason text
);
CREATE INDEX replies_post_idx ON public.replies (post_id, created_at);
CREATE INDEX replies_parent_idx ON public.replies (parent_reply_id);
CREATE INDEX replies_author_idx ON public.replies (author_id);
CREATE TABLE public.reactions (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL,
  target_kind text NOT NULL,
  target_id text NOT NULL,
  kind text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_kind, target_id, kind)
);
CREATE INDEX reactions_target_idx ON public.reactions (target_kind, target_id);

GRANT SELECT ON public.board_posts, public.replies TO anon, authenticated;
GRANT ALL ON public.board_posts, public.replies, public.reactions TO service_role;
ALTER TABLE public.board_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved posts are public" ON public.board_posts FOR SELECT TO anon USING (status = 'approved');
CREATE POLICY "Approved, own or admin" ON public.board_posts FOR SELECT TO authenticated
  USING (status = 'approved' OR author_id = (select public.current_profile_id()) OR (select public.is_admin()));
CREATE POLICY "Visible replies are public" ON public.replies FOR SELECT TO anon USING (status IN ('visible', 'removed'));
CREATE POLICY "Visible, own or admin" ON public.replies FOR SELECT TO authenticated
  USING (status IN ('visible', 'removed') OR author_id = (select public.current_profile_id()) OR (select public.is_admin()));

CREATE TABLE public.review_items (
  id text PRIMARY KEY DEFAULT ('rq_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  kind text NOT NULL,
  business_id text REFERENCES public.businesses(id) ON DELETE CASCADE,
  target_kind text,
  target_id text,
  submitted_by text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending',
  details text,
  proposed jsonb,
  reviewed_by text,
  decision_reason text,
  decided_at timestamptz,
  seed jsonb
);
CREATE INDEX review_items_status_idx ON public.review_items (status, submitted_at);
CREATE INDEX review_items_submitter_idx ON public.review_items (submitted_by);
CREATE INDEX review_items_business_idx ON public.review_items (business_id);
CREATE TABLE public.reports (
  id text PRIMARY KEY DEFAULT ('rpt_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  queue_id text REFERENCES public.review_items(id) ON DELETE SET NULL,
  target_kind text NOT NULL,
  target_id text NOT NULL,
  reporter_user_id text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_queue_idx ON public.reports (queue_id);
CREATE TABLE public.moderation_audit (
  id bigserial PRIMARY KEY,
  subject_kind text NOT NULL,
  subject_id text NOT NULL,
  action text NOT NULL,
  actor_id text,
  reason text,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX moderation_audit_subject_idx ON public.moderation_audit (subject_kind, subject_id, created_at DESC);

GRANT SELECT ON public.review_items, public.reports, public.moderation_audit TO authenticated;
GRANT ALL ON public.review_items, public.reports, public.moderation_audit TO service_role;
ALTER TABLE public.review_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own items or admin" ON public.review_items FOR SELECT TO authenticated
  USING (submitted_by = (select public.current_profile_id()) OR (select public.is_admin()));
CREATE POLICY "Admins read reports" ON public.reports FOR SELECT TO authenticated USING ((select public.is_admin()));
CREATE POLICY "Admins read audit" ON public.moderation_audit FOR SELECT TO authenticated USING ((select public.is_admin()));

CREATE OR REPLACE FUNCTION public.editable_business_field(_key text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT _key IN ('description', 'phone', 'website', 'booking_url', 'hours', 'hours_note', 'owner_content.text', 'status')
      OR _key ~ '^hours\.(mon|tue|wed|thu|fri|sat|sun)$'
$$;

CREATE OR REPLACE FUNCTION public.apply_business_changes(_business_id text, _changes jsonb, _source text, _actor text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  k text; v jsonb; d jsonb; fields text[] := '{}';
BEGIN
  SELECT data INTO d FROM public.businesses WHERE id = _business_id FOR UPDATE;
  IF d IS NULL THEN RAISE EXCEPTION 'Business not found'; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(_changes) LOOP
    IF NOT public.editable_business_field(k) THEN RAISE EXCEPTION 'Field % cannot be edited', k; END IF;
    IF k = 'owner_content.text' THEN
      d := jsonb_set(d, '{owner_content}', coalesce(d->'owner_content', '{}'::jsonb) || jsonb_build_object('text', v, 'edited', to_char(now() AT TIME ZONE 'America/Toronto', 'YYYY-MM-DD'), 'edited_by', _actor));
      fields := fields || 'owner_content';
    ELSIF k LIKE 'hours.%' THEN
      IF jsonb_typeof(d->'hours') IS DISTINCT FROM 'object' THEN d := jsonb_set(d, '{hours}', '{}'::jsonb); END IF;
      d := jsonb_set(d, string_to_array(k, '.'), v);
      fields := fields || 'hours';
    ELSE
      d := jsonb_set(d, ARRAY[k], v);
      fields := fields || k;
    END IF;
  END LOOP;
  d := jsonb_set(d, '{sources}', coalesce(d->'sources', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'fields', to_jsonb(ARRAY(SELECT DISTINCT unnest(fields))), 'source', _source,
        'as_of', to_char(now() AT TIME ZONE 'America/Toronto', 'YYYY-MM-DD'))));
  d := jsonb_set(d, '{last_updated}', to_jsonb(to_char(now() AT TIME ZONE 'America/Toronto', 'YYYY-MM-DD')));
  UPDATE public.businesses SET data = d, status = coalesce(d->>'status', status), updated_at = now() WHERE id = _business_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, detail)
    VALUES ('business', _business_id, 'edit_applied', _actor, jsonb_build_object('changes', _changes, 'source', _source));
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_business_changes(text, jsonb, text, text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.require_profile()
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text;
BEGIN
  pid := public.current_profile_id();
  IF pid IS NULL THEN RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = pid AND account_status <> 'active') THEN
    RAISE EXCEPTION 'This account cannot post' USING ERRCODE = '42501';
  END IF;
  RETURN pid;
END $$;
REVOKE EXECUTE ON FUNCTION public.require_profile() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.require_profile() TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_post(_kind text, _title text, _body text, _neighbourhood text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); new_id text;
BEGIN
  IF _kind NOT IN ('general', 'lost_found', 'event', 'looking_for', 'help_offered', 'road_closure') THEN RAISE EXCEPTION 'Unknown post type'; END IF;
  IF length(trim(_title)) < 3 OR length(_title) > 120 THEN RAISE EXCEPTION 'Title must be 3 to 120 characters'; END IF;
  IF length(trim(_body)) < 3 OR length(_body) > 2000 THEN RAISE EXCEPTION 'Message must be 3 to 2000 characters'; END IF;
  IF (SELECT count(*) FROM public.board_posts WHERE author_id = pid AND created_at > now() - interval '1 hour') >= 5 THEN
    RAISE EXCEPTION 'You have posted a lot in the last hour. Please try again later.';
  END IF;
  INSERT INTO public.board_posts (author_id, kind, title, body, neighbourhood_id, status)
    VALUES (pid, _kind, trim(_title), trim(_body), nullif(_neighbourhood, ''), 'pending') RETURNING id INTO new_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id) VALUES ('post', new_id, 'submitted', pid);
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.submit_reply(_post_id text, _parent_reply_id text, _text text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); new_id text; d int := 1;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.board_posts WHERE id = _post_id AND status = 'approved') THEN RAISE EXCEPTION 'Post not found'; END IF;
  IF length(trim(_text)) < 2 OR length(_text) > 1000 THEN RAISE EXCEPTION 'Reply must be 2 to 1000 characters'; END IF;
  IF _parent_reply_id IS NOT NULL THEN
    SELECT depth + 1 INTO d FROM public.replies WHERE id = _parent_reply_id AND post_id = _post_id AND status = 'visible';
    IF d IS NULL THEN RAISE EXCEPTION 'Reply not found'; END IF;
    IF d > 2 THEN RAISE EXCEPTION 'Replies go two levels deep'; END IF;
  END IF;
  IF (SELECT count(*) FROM public.replies WHERE author_id = pid AND created_at > now() - interval '1 hour') >= 20 THEN
    RAISE EXCEPTION 'You have replied a lot in the last hour. Please try again later.';
  END IF;
  INSERT INTO public.replies (post_id, parent_reply_id, depth, author_id, text, status)
    VALUES (_post_id, _parent_reply_id, d, pid, trim(_text), 'hidden_pending_review') RETURNING id INTO new_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id) VALUES ('reply', new_id, 'submitted', pid);
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.react_to_post(_post_id text, _kind text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); counts jsonb; added boolean;
BEGIN
  IF _kind NOT IN ('helpful', 'thanks', 'same_here') THEN RAISE EXCEPTION 'Unknown reaction'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.board_posts WHERE id = _post_id AND status = 'approved') THEN RAISE EXCEPTION 'Post not found'; END IF;
  DELETE FROM public.reactions WHERE user_id = pid AND target_kind = 'post' AND target_id = _post_id AND kind = _kind;
  added := NOT FOUND;
  IF added THEN INSERT INTO public.reactions (user_id, target_kind, target_id, kind) VALUES (pid, 'post', _post_id, _kind); END IF;
  SELECT coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) INTO counts FROM (
    SELECT kind, count(*) n FROM public.reactions WHERE target_kind = 'post' AND target_id = _post_id GROUP BY kind) s;
  UPDATE public.board_posts SET reaction_counts = counts WHERE id = _post_id;
  RETURN counts;
END $$;

CREATE OR REPLACE FUNCTION public.report_content(_target_kind text, _target_id text, _reason text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); qid text;
BEGIN
  IF _target_kind NOT IN ('post', 'reply') THEN RAISE EXCEPTION 'Unknown target'; END IF;
  IF _reason NOT IN ('personal_info', 'harassment', 'spam', 'misinformation', 'other') THEN RAISE EXCEPTION 'Unknown reason'; END IF;
  INSERT INTO public.review_items (kind, target_kind, target_id, submitted_by, details)
    VALUES ('reported_' || _target_kind, _target_kind, _target_id, pid, _reason) RETURNING id INTO qid;
  INSERT INTO public.reports (queue_id, target_kind, target_id, reporter_user_id, reason) VALUES (qid, _target_kind, _target_id, pid, _reason);
  RETURN qid;
END $$;

CREATE OR REPLACE FUNCTION public.submit_claim(_business_id text, _details text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); qid text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = _business_id) THEN RAISE EXCEPTION 'Business not found'; END IF;
  IF public.is_verified_owner(_business_id) THEN RAISE EXCEPTION 'You are already the verified owner'; END IF;
  IF EXISTS (SELECT 1 FROM public.review_items WHERE kind = 'claim' AND business_id = _business_id AND submitted_by = pid AND status = 'pending') THEN
    RAISE EXCEPTION 'You already have a claim waiting for review';
  END IF;
  IF length(trim(coalesce(_details, ''))) < 10 OR length(_details) > 1000 THEN RAISE EXCEPTION 'Tell us how we can verify you (10 to 1000 characters)'; END IF;
  INSERT INTO public.review_items (kind, business_id, submitted_by, details) VALUES ('claim', _business_id, pid, trim(_details)) RETURNING id INTO qid;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id) VALUES ('review_item', qid, 'submitted', pid);
  RETURN qid;
END $$;

CREATE OR REPLACE FUNCTION public.submit_business_edit(_business_id text, _changes jsonb, _note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); k text; qid text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = _business_id) THEN RAISE EXCEPTION 'Business not found'; END IF;
  IF jsonb_typeof(_changes) <> 'object' OR _changes = '{}'::jsonb THEN RAISE EXCEPTION 'No changes'; END IF;
  FOR k IN SELECT jsonb_object_keys(_changes) LOOP
    IF NOT public.editable_business_field(k) THEN RAISE EXCEPTION 'Field % cannot be edited', k; END IF;
  END LOOP;
  IF public.is_verified_owner(_business_id) THEN
    PERFORM public.apply_business_changes(_business_id, _changes, 'verified owner', pid);
    RETURN jsonb_build_object('status', 'live');
  END IF;
  INSERT INTO public.review_items (kind, business_id, submitted_by, details, proposed)
    VALUES ('edit', _business_id, pid, left(coalesce(_note, ''), 1000), _changes) RETURNING id INTO qid;
  RETURN jsonb_build_object('status', 'queued', 'id', qid);
END $$;

CREATE OR REPLACE FUNCTION public.submit_correction(_business_id text, _details text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pid text := public.require_profile(); qid text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = _business_id) THEN RAISE EXCEPTION 'Business not found'; END IF;
  IF length(trim(coalesce(_details, ''))) < 5 OR length(_details) > 1000 THEN RAISE EXCEPTION 'Describe the mistake (5 to 1000 characters)'; END IF;
  INSERT INTO public.review_items (kind, business_id, submitted_by, details) VALUES ('correction_flag', _business_id, pid, trim(_details)) RETURNING id INTO qid;
  RETURN qid;
END $$;

CREATE OR REPLACE FUNCTION public.require_admin()
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admins only' USING ERRCODE = '42501'; END IF;
  RETURN public.current_profile_id();
END $$;
REVOKE EXECUTE ON FUNCTION public.require_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.require_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_decide(_item_id text, _decision text, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    END IF;
  END IF;
  UPDATE public.review_items SET status = _decision, reviewed_by = aid, decision_reason = nullif(trim(coalesce(_reason, '')), ''), decided_at = now() WHERE id = _item_id;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason)
    VALUES ('review_item', _item_id, _decision, aid, _reason);
END $$;

CREATE OR REPLACE FUNCTION public.admin_moderate_post(_post_id text, _decision text, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid text := public.require_admin();
BEGIN
  IF _decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Unknown decision'; END IF;
  IF _decision = 'rejected' AND length(trim(coalesce(_reason, ''))) < 3 THEN RAISE EXCEPTION 'Give a reason for rejecting'; END IF;
  UPDATE public.board_posts SET status = _decision, reviewed_by = aid,
    rejection_reason = CASE WHEN _decision = 'rejected' THEN _reason END WHERE id = _post_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Post is not waiting for review'; END IF;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason) VALUES ('post', _post_id, _decision, aid, _reason);
END $$;

CREATE OR REPLACE FUNCTION public.admin_moderate_reply(_reply_id text, _decision text, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid text := public.require_admin();
BEGIN
  IF _decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Unknown decision'; END IF;
  IF _decision = 'rejected' AND length(trim(coalesce(_reason, ''))) < 3 THEN RAISE EXCEPTION 'Give a reason for rejecting'; END IF;
  UPDATE public.replies SET status = CASE WHEN _decision = 'approved' THEN 'visible' ELSE 'rejected' END,
    removal_reason = CASE WHEN _decision = 'rejected' THEN _reason END
    WHERE id = _reply_id AND status = 'hidden_pending_review';
  IF NOT FOUND THEN RAISE EXCEPTION 'Reply is not waiting for review'; END IF;
  INSERT INTO public.moderation_audit (subject_kind, subject_id, action, actor_id, reason) VALUES ('reply', _reply_id, _decision, aid, _reason);
END $$;

CREATE OR REPLACE FUNCTION public.admin_edit_business(_business_id text, _changes jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid text := public.require_admin();
BEGIN
  PERFORM public.apply_business_changes(_business_id, _changes, 'site admin', aid);
END $$;

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'submit_post(text,text,text,text)', 'submit_reply(text,text,text)', 'react_to_post(text,text)',
    'report_content(text,text,text)', 'submit_claim(text,text)', 'submit_business_edit(text,jsonb,text)',
    'submit_correction(text,text)', 'admin_decide(text,text,text)', 'admin_moderate_post(text,text,text)',
    'admin_moderate_reply(text,text,text)', 'admin_edit_business(text,jsonb)'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM public, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.link_demo_account(_uid uuid, _demo_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old_id text;
BEGIN
  IF _demo_id IS NULL THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _demo_id AND is_demo AND auth_user_id IS NULL) THEN RETURN; END IF;
  SELECT id INTO old_id FROM public.profiles WHERE auth_user_id = _uid;
  IF old_id IS NOT NULL THEN
    UPDATE public.board_posts SET author_id = _demo_id WHERE author_id = old_id;
    UPDATE public.replies SET author_id = _demo_id WHERE author_id = old_id;
    UPDATE public.review_items SET submitted_by = _demo_id WHERE submitted_by = old_id;
    UPDATE public.reactions SET user_id = _demo_id WHERE user_id = old_id;
    UPDATE public.moderation_audit SET actor_id = _demo_id WHERE actor_id = old_id;
    DELETE FROM public.profiles WHERE id = old_id;
  END IF;
  UPDATE public.profiles SET auth_user_id = _uid WHERE id = _demo_id;
  DELETE FROM public.user_roles WHERE user_id = _uid;
  INSERT INTO public.user_roles (user_id, role)
    SELECT _uid, r.role::public.app_role FROM public.seed_user_roles r
    WHERE r.seed_user_id = _demo_id AND r.role IN ('admin', 'moderator', 'resident')
    ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'resident') ON CONFLICT DO NOTHING;
END $$;
REVOKE EXECUTE ON FUNCTION public.link_demo_account(uuid, text) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_auth_user_metadata()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.raw_app_meta_data->>'demo_seed_id' IS NOT NULL
     AND NEW.raw_app_meta_data->>'demo_seed_id' IS DISTINCT FROM OLD.raw_app_meta_data->>'demo_seed_id' THEN
    PERFORM public.link_demo_account(NEW.id, NEW.raw_app_meta_data->>'demo_seed_id');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_app_metadata AFTER UPDATE OF raw_app_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_metadata();