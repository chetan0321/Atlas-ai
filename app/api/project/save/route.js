import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await request.json()
    const { action, projectId, description, research, blueprint, riskReport, blueprintId } = body

    // Helper to verify the authenticated user owns a project
    async function verifyProjectOwnership(id) {
      if (!id) return null
      const { data: project } = await supabase
        .from('projects')
        .select('id, user_id')
        .eq('id', id)
        .single()
      if (!project || project.user_id !== user.id) return null
      return project
    }

    // ── Save research stage ──
    if (action === 'research') {
      if (!description) return NextResponse.json({ error: 'Description is required' }, { status: 400 })
      if (projectId) {
        const project = await verifyProjectOwnership(projectId)
        if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
        const { error } = await supabase.from('projects').update({
          description, research_brief: research, current_step: 'research'
        }).eq('id', projectId).eq('user_id', user.id)
        if (error) throw error
        return NextResponse.json({ projectId })
      } else {
        const { data, error } = await supabase.from('projects').insert({
          user_id: user.id,
          name: description.slice(0, 60),
          description,
          research_brief: research,
          status: 'draft',
          current_step: 'research'
        }).select().single()
        if (error) throw error
        return NextResponse.json({ projectId: data.id })
      }
    }

    // ── Save blueprint stage ──
    if (action === 'blueprint') {
      const project = await verifyProjectOwnership(projectId)
      if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })

      const { error: projErr } = await supabase.from('projects').update({
        name: blueprint.projectName,
        tier: blueprint.tier,
        current_step: 'blueprint'
      }).eq('id', projectId).eq('user_id', user.id)
      if (projErr) throw projErr

      // Update the existing blueprint in place (preferring explicit blueprintId, otherwise latest for this project)
      // so linked risk_reports and generation_runs stay attached instead of creating duplicate rows.
      if (blueprintId) {
        const { data: targetBp } = await supabase
          .from('blueprints')
          .select('id')
          .eq('id', blueprintId)
          .eq('project_id', projectId)
          .maybeSingle()

        if (targetBp) {
          const { error } = await supabase.from('blueprints').update({ json: blueprint }).eq('id', targetBp.id)
          if (error) throw error
          return NextResponse.json({ blueprintId: targetBp.id })
        }
      }

      const { data: existing } = await supabase
        .from('blueprints')
        .select('id')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (existing) {
        const { error } = await supabase.from('blueprints').update({ json: blueprint }).eq('id', existing.id)
        if (error) throw error
        return NextResponse.json({ blueprintId: existing.id })
      } else {
        const { data, error } = await supabase.from('blueprints').insert({
          project_id: projectId, json: blueprint, approved: false
        }).select().single()
        if (error) throw error
        return NextResponse.json({ blueprintId: data.id })
      }
    }

    // ── Save risk stage ──
    if (action === 'risk') {
      const project = await verifyProjectOwnership(projectId)
      if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })

      const { data: bp } = await supabase
        .from('blueprints')
        .select('id')
        .eq('id', blueprintId)
        .eq('project_id', projectId)
        .maybeSingle()
      if (!bp) return NextResponse.json({ error: 'Blueprint not found' }, { status: 404 })

      // Update project step AND status so dashboard shows the Risk badge
      const { error: projErr } = await supabase
        .from('projects')
        .update({ current_step: 'risk', status: 'risk' })
        .eq('id', projectId)
        .eq('user_id', user.id)
      if (projErr) throw projErr

      // Use admin client to bypass RLS on risk_reports table (ownership verified above)
      const admin = createAdminClient()

      const { data: existing } = await admin
        .from('risk_reports')
        .select('id')
        .eq('blueprint_id', blueprintId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (existing) {
        const { error } = await admin.from('risk_reports').update({ report: riskReport }).eq('id', existing.id)
        if (error) { console.error('Risk update error:', error); throw error }
        return NextResponse.json({ riskReportId: existing.id })
      } else {
        const { data, error } = await admin.from('risk_reports').insert({
          project_id: projectId, blueprint_id: blueprintId, report: riskReport
        }).select().single()
        if (error) { console.error('Risk insert error:', error); throw error }
        return NextResponse.json({ riskReportId: data.id })
      }
    }

    // ── Finalize (Save to Dashboard) ──
    if (action === 'finalize') {
      const project = await verifyProjectOwnership(projectId)
      if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })

      const { error: bpErr } = await supabase.from('blueprints').update({
        approved: true, approved_at: new Date().toISOString()
      }).eq('id', blueprintId).eq('project_id', projectId)
      if (bpErr) throw bpErr

      const { error: projErr } = await supabase.from('projects').update({
        status: 'blueprint', current_step: 'saved'
      }).eq('id', projectId).eq('user_id', user.id)
      if (projErr) throw projErr

      return NextResponse.json({ success: true })
    }

    // ── Mark a generation run as failed (prevents stuck 'running' status in DB) ──
    if (action === 'fail_generation') {
      const { runId, errorMessage } = body
      const project = await verifyProjectOwnership(projectId)
      if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
      if (!runId) return NextResponse.json({ error: 'Missing runId' }, { status: 400 })

      const admin = createAdminClient()
      const { error: runErr } = await admin
        .from('generation_runs')
        .update({
          status: 'failed',
          error_message: errorMessage || 'One or more agents failed.',
          completed_at: new Date().toISOString(),
        })
        .eq('id', runId)
        .eq('project_id', projectId)
      if (runErr) throw runErr

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })

  } catch (error) {
    console.error('Save error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}