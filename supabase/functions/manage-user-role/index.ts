import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Verify the requesting user is an admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (authError || !requestingUser) {
      throw new Error('Unauthorized')
    }

    // Check if requesting user is admin
    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .eq('role', 'admin')
      .single()

    if (!roleData) {
      throw new Error('Only admins can manage user roles')
    }

    const { userId, role, modules, programIds } = await req.json()

    if (!userId || !role) {
      throw new Error('Missing required fields: userId, role')
    }

    console.log(`Managing role for user ${userId}: role=${role}, modules=${modules?.length || 0}, programs=${programIds?.length || 0}`)

    // Delete existing role
    await supabaseAdmin
      .from('user_roles')
      .delete()
      .eq('user_id', userId)

    // Insert new role if not participant
    if (role !== 'participant') {
      const { error: insertError } = await supabaseAdmin
        .from('user_roles')
        .insert({ user_id: userId, role })
      
      if (insertError) {
        console.error('Error inserting role:', insertError)
        throw new Error(`Failed to insert role: ${insertError.message}`)
      }
    }

    // Clear existing permissions
    await supabaseAdmin
      .from('organizer_permissions')
      .delete()
      .eq('user_id', userId)

    // Clear existing program assignments
    await supabaseAdmin
      .from('program_organizers')
      .delete()
      .eq('user_id', userId)

    // If organizer, set modules and programs
    if (role === 'organizer') {
      if (modules && modules.length > 0) {
        const { error: permError } = await supabaseAdmin
          .from('organizer_permissions')
          .insert(modules.map((module: string) => ({
            user_id: userId,
            module,
          })))
        
        if (permError) {
          console.error('Error inserting permissions:', permError)
        }
      }

      if (programIds && programIds.length > 0) {
        const { error: progError } = await supabaseAdmin
          .from('program_organizers')
          .insert(programIds.map((programId: string) => ({
            user_id: userId,
            program_id: programId,
          })))
        
        if (progError) {
          console.error('Error inserting program assignments:', progError)
        }
      }
    }

    console.log(`Successfully updated role for user ${userId}`)

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    console.error('Error managing user role:', error)
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
