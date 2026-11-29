import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Me = { profileId: string | null; displayName: string | null; roles: string[]; ownedBusinessIds: string[] };
type AuthState = { session: Session | null; ready: boolean; me: Me | null; isAdmin: boolean; signOut: () => Promise<void> };

const AuthContext = createContext<AuthState>({ session: null, ready: false, me: null, isAdmin: false, signOut: async () => {} });

async function fetchMe(userId: string): Promise<Me> {
  // Role and ownership shown here only shape the screens; every action is re-checked by the database.
  const [roles, profileId] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userId),
    supabase.rpc("current_profile_id"),
  ]);
  const pid = (profileId.data as string | null) ?? null;
  let displayName: string | null = null;
  let owned: string[] = [];
  if (pid) {
    const [p, br] = await Promise.all([
      supabase.from("profiles").select("display_name").eq("id", pid).maybeSingle(),
      supabase.from("business_roles").select("business_id,verified,role").eq("seed_user_id", pid),
    ]);
    displayName = p.data?.display_name ?? null;
    owned = (br.data ?? []).filter((r) => r.role === "owner" && r.verified).map((r) => r.business_id);
  }
  return { profileId: pid, displayName, roles: (roles.data ?? []).map((r) => r.role), ownedBusinessIds: owned };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setReady(true);
      qc.invalidateQueries({ queryKey: ["me"] });
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, [qc]);

  const userId = session?.user.id;
  const meQuery = useQuery({ queryKey: ["me", userId], queryFn: () => fetchMe(userId!), enabled: !!userId });
  const me = userId ? meQuery.data ?? null : null;

  return (
    <AuthContext.Provider
      value={{
        session, ready, me, isAdmin: !!me?.roles.includes("admin"),
        signOut: async () => { await supabase.auth.signOut(); qc.clear(); },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
