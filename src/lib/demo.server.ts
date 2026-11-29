/** The only three accounts the one-click demo buttons may sign in as. Never accept ids from the browser. */
export const DEMO_ACCOUNTS = {
  admin: "u_demo_admin",
  resident: "u_demo_resident",
  owner: "u_demo_owner",
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

export async function issueDemoToken(role: DemoRole) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const seedId = DEMO_ACCOUNTS[role];
  const { data: profile, error } = await supabaseAdmin
    .from("profiles").select("id,display_name,auth_user_id,is_demo").eq("id", seedId).maybeSingle();
  const { data: priv } = await supabaseAdmin.from("profile_private").select("email").eq("profile_id", seedId).maybeSingle();
  const email = priv?.email;
  if (error || !profile || !profile.is_demo || !email) throw new Error("Demo account is not available");
  if (!profile.auth_user_id) await provisionDemoUser(supabaseAdmin, seedId, email, profile.display_name);
  const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link.data.properties?.hashed_token;
  if (link.error || !tokenHash) {
    console.error("demo generateLink failed", link.error?.message);
    throw new Error("Demo sign-in failed");
  }
  return { tokenHash };
}

type AdminClient = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/**
 * Create (or repair) the auth account for a demo profile, then set its demo marker in
 * app metadata, which only this server can write. The database links the account to the
 * demo profile when that marker changes, and copies only the profile's stored roles.
 */
async function provisionDemoUser(admin: AdminClient, seedId: string, email: string, displayName: string) {
  const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (list.error) {
    console.error("demo user lookup failed", list.error.message);
    throw new Error("Demo account is not available");
  }
  let user = list.data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  // Never delete or repurpose an existing auth account to make a demo login work.
  if (user && user.app_metadata?.["demo_seed_id"] !== seedId) {
    throw new Error("The reserved demo email is already attached to a non-demo account. Ask the project administrator to resolve the demo account configuration.");
  }
  if (!user) {
    const created = await admin.auth.admin.createUser({
      email, email_confirm: true, app_metadata: { demo_seed_id: seedId }, user_metadata: { display_name: displayName },
    });
    if (created.error || !created.data.user) {
      console.error("demo createUser failed", created.error?.message);
      throw new Error("Demo account is not available");
    }
    user = created.data.user;
  }
  await admin.auth.admin.updateUserById(user.id, { app_metadata: { demo_seed_id: null } });
  const linked = await admin.auth.admin.updateUserById(user.id, { app_metadata: { demo_seed_id: seedId } });
  if (linked.error) {
    console.error("demo link failed", linked.error.message);
    throw new Error("Demo account is not available");
  }
}
