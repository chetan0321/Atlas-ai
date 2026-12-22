import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  try {
    const supabase = await createClient()
    const { id } = await params

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: project, error: projectErr } = await supabase
      .from('projects').select('*').eq('id', id).single()

    if (projectErr || !project || project.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const admin = createAdminClient()

    // Always fetch the latest saved record per stage by project_id so duplicate rows
    // or older blueprint edits never cause .maybeSingle() PGRST116 errors or lost data.
    const [blueprintRes, riskRes, runRes] = await Promise.all([
      admin
        .from('blueprints')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from('risk_reports')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from('generation_runs')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])

    const blueprint = blueprintRes.data || null
    const riskReport = riskRes.data || null
    const generationRun = runRes.data || null

    let generatedFiles = []
    if (generationRun) {
      const { data: files } = await admin
        .from('generated_files')
        .select('file_path, content, agent')
        .eq('generation_id', generationRun.id)
        .order('file_path')
      generatedFiles = files || []
    }

    return NextResponse.json({
      project,
      blueprint,
      riskReport,
      generationRun,
      generatedFiles,
    })
  } catch (error) {
    console.error('Load project error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
