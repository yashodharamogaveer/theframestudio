// ============================================================================
// FrameStudio Supabase Edge Function: Trusted Admin Provisioning
// ============================================================================
// Allows an authenticated super_admin to invite/create a subordinate admin
// or check trusted server-side admin role verification.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const configuredOrigins = (Deno.env.get('ALLOWED_ORIGIN') || Deno.env.get('SITE_URL') || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const allowOrigin =
    configuredOrigins.length > 0 && configuredOrigins.includes(origin)
      ? origin
      : configuredOrigins[0] || '';

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Missing Authorization token' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !userData.user) {
    return new Response(JSON.stringify({ error: 'Invalid session' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: callerAdmin } = await adminClient
    .from('admins')
    .select('id, role, is_active, email')
    .eq('user_id', userData.user.id)
    .single();

  if (!callerAdmin || !callerAdmin.is_active || callerAdmin.role !== 'super_admin') {
    return new Response(JSON.stringify({ error: 'Forbidden: super_admin role required' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || '').trim().slice(0, 120);
    const role = body.role === 'editor' ? 'editor' : body.role === 'super_admin' ? 'super_admin' : 'admin';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName) {
      return new Response(JSON.stringify({ error: 'Valid email and full_name are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email);
    if (inviteErr || !invited.user) {
      return new Response(JSON.stringify({ error: inviteErr?.message || 'Failed to invite admin' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: createdAdmin, error: dbErr } = await adminClient
      .from('admins')
      .insert({ user_id: invited.user.id, email, role, is_active: true })
      .select()
      .single();

    if (dbErr) {
      return new Response(JSON.stringify({ error: dbErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await adminClient.from('admin_profiles').insert({
      admin_id: createdAdmin.id,
      full_name: fullName,
      job_title: role === 'super_admin' ? 'Executive Producer' : 'Studio Administrator',
    });

    await adminClient.from('admin_activity_logs').insert({
      admin_id: callerAdmin.id,
      actor_email: callerAdmin.email,
      action: 'invite_admin',
      entity_type: 'admins',
      entity_id: createdAdmin.id,
      summary: `Invited ${email} as ${role}`,
    });

    return new Response(JSON.stringify({ ok: true, admin: createdAdmin }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed request body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
