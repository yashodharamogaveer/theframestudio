import { useState } from 'react';
import { Clapperboard, Copy, Check, Database, Shield, Terminal } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const ENV_TEMPLATE = `VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_SITE_URL=https://your-domain.vercel.app`;

const ADMIN_SQL_SNIPPET = `DO $$
DECLARE
  v_user_id UUID := 'PASTE_AUTH_USER_UUID_HERE';
  v_email TEXT := 'admin@framestudio.example';
  v_admin_id UUID;
BEGIN
  INSERT INTO public.admins (user_id, email, role, is_active)
  VALUES (v_user_id, lower(trim(v_email)), 'super_admin', true)
  ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = true
  RETURNING id INTO v_admin_id;

  INSERT INTO public.admin_profiles (admin_id, full_name, job_title)
  VALUES (v_admin_id, 'Executive Producer', 'Studio Director')
  ON CONFLICT (admin_id) DO NOTHING;
END $$;`;

export function SupabaseSetupScreen() {
  const [copiedBlock, setCopiedBlock] = useState<'env' | 'sql' | null>(null);

  const handleCopy = async (key: 'env' | 'sql', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedBlock(key);
      window.setTimeout(() => setCopiedBlock(null), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED] px-4 py-8 sm:px-6 lg:px-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#162C22] text-[#C9A962] flex items-center justify-center shrink-0">
            <Clapperboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#16221B]">
              FrameStudio Admin Setup
            </h1>
            <p className="text-sm text-[#5E5B52]">
              Connect your Supabase project to activate authentication, storage, and database modules.
            </p>
          </div>
        </div>

        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#162C22] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl font-semibold text-[#16221B]">
                1. Configure Environment Variables
              </h2>
              <p className="text-sm text-[#5E5B52] leading-relaxed">
                This application enforces real Supabase Auth and Row-Level Security without hardcoded credentials. Add <code className="font-mono text-xs bg-[#EFE9DC] px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> and <code className="font-mono text-xs bg-[#EFE9DC] px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> (without surrounding quotes) to <code className="font-mono text-xs bg-[#EFE9DC] px-1.5 py-0.5 rounded">.env.local</code> locally, or under <strong>Vercel → Settings → Environment Variables</strong> (then click <strong>Redeploy</strong>).
              </p>
            </div>
          </div>

          <div className="relative rounded-xl bg-[#162C22] text-[#F7F4ED] p-4 font-mono text-xs overflow-x-auto">
            <pre className="leading-relaxed">{ENV_TEMPLATE}</pre>
            <div className="mt-3 flex justify-end">
              <Button
                variant="gold"
                size="sm"
                icon={copiedBlock === 'env' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={() => void handleCopy('env', ENV_TEMPLATE)}
              >
                {copiedBlock === 'env' ? 'Copied' : 'Copy .env.local Template'}
              </Button>
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <Terminal className="w-5 h-5 text-[#162C22] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl font-semibold text-[#16221B]">
                2. Apply Database & Storage Migrations
              </h2>
              <p className="text-sm text-[#5E5B52] leading-relaxed">
                Run the SQL migrations located in <code className="font-mono text-xs bg-[#EFE9DC] px-1.5 py-0.5 rounded">/supabase/migrations/</code> inside the Supabase SQL Editor in order:
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-xs font-mono text-[#16221B] bg-[#F7F4ED] border border-[#E4DED1] rounded-xl p-4">
            <li>0001_initial_schema.sql — All 13 tables, constraints, triggers, and CMS seed blocks</li>
            <li>0002_rls_and_security.sql — Row-Level Security, RBAC helpers, and audit functions</li>
            <li>0003_storage_buckets_and_policies.sql — Private Storage buckets & admin policies</li>
            <li>0005_first_admin_bootstrap.sql — One-time initial super_admin bootstrap RPC</li>
            <li>0006_grant_authenticated_table_privileges.sql — RLS-gated authenticated table grants</li>
          </ul>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#162C22] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl font-semibold text-[#16221B]">
                3. Provision First Super Admin
              </h2>
              <p className="text-sm text-[#5E5B52] leading-relaxed">
                Public registration is disabled. Create your first user in Supabase Dashboard under Authentication → Users, copy their User UID, and execute this SQL in the SQL Editor:
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#162C22] text-[#F7F4ED] p-4 font-mono text-xs overflow-x-auto">
            <pre className="leading-relaxed">{ADMIN_SQL_SNIPPET}</pre>
            <div className="mt-3 flex justify-end">
              <Button
                variant="gold"
                size="sm"
                icon={copiedBlock === 'sql' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={() => void handleCopy('sql', ADMIN_SQL_SNIPPET)}
              >
                {copiedBlock === 'sql' ? 'Copied' : 'Copy Provisioning SQL'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
