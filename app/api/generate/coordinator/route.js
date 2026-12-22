import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import { createChatCompletion, GROQ_MODEL } from '@/lib/ai/client'

export const maxDuration = 60

function parseJSON(raw, fallback) {
  const cleaned = raw.trim().replace(/^```json\n?/, '').replace(/^```\n?/, '').replace(/\n?```$/, '').trim()
  try { return JSON.parse(cleaned) } catch { return fallback }
}

export async function POST(request) {
  let runId
  let verifiedOwner = false

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    runId = body?.runId
    if (!runId) return NextResponse.json({ error: 'Missing runId' }, { status: 400 })

    const admin = createAdminClient()

    const { data: run } = await admin
      .from('generation_runs')
      .select('*, projects(user_id)')
      .eq('id', runId)
      .single()
    if (!run || run.projects?.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    verifiedOwner = true

    const { data: blueprint } = await admin
      .from('blueprints')
      .select('json')
      .eq('id', run.blueprint_id)
      .single()
    if (!blueprint?.json) {
      return NextResponse.json({ error: 'Blueprint not found' }, { status: 404 })
    }

    const { data: existingFiles } = await admin
      .from('generated_files')
      .select('file_path, content')
      .eq('generation_id', runId)

    // Run coordinator
    const fileList = existingFiles || []
    const preview = fileList
      .map(f => `=== ${f.file_path} ===\n${String(f.content).slice(0, 200)}...`)
      .join('\n\n')
      .slice(0, 4000)

    const r = await createChatCompletion({
      model: GROQ_MODEL,
      max_tokens: 2000,
      messages: [
        { role: 'system', content: `You are a software architect reviewing code. Return JSON: { "fixes": { "filepath": "content" }, "summary": "string" }. Return ONLY valid JSON.` },
        { role: 'user', content: `Review files for "${blueprint.json.projectName}":\n${preview}` }
      ]
    })

    const result = parseJSON(r.choices[0].message.content, { fixes: {}, summary: 'Code generation complete.' })

    // Save fixes
    const fixRows = Object.entries(result.fixes || {}).map(([filePath, content]) => ({
      project_id:    run.project_id,
      generation_id: run.id,
      file_path:     filePath,
      content:       typeof content === 'string' ? content : JSON.stringify(content, null, 2),
      agent:         'coordinator',
    }))

    if (fixRows.length > 0) {
      const { error: insertErr } = await admin.from('generated_files').insert(fixRows)
      if (insertErr) throw insertErr
    }

    const totalFiles = fileList.length + fixRows.length

    // Re-read latest agent_statuses and reconcile completed active agents
    const { data: latestRun } = await admin
      .from('generation_runs')
      .select('agent_statuses')
      .eq('id', run.id)
      .single()

    const tier = run.tier || 1
    const reconciledStatuses = {
      ...(latestRun?.agent_statuses || run.agent_statuses || {}),
      frontend: 'done',
      backend: tier > 1 ? 'done' : 'skipped',
      schema: tier > 1 ? 'done' : 'skipped',
      security: tier > 1 ? 'done' : 'skipped',
      test: 'done',
      coordinator: 'done',
    }

    // Mark complete
    const { error: updateErr } = await admin.from('generation_runs').update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      total_tokens_used: totalFiles,
      agent_statuses: reconciledStatuses,
    }).eq('id', run.id)
    if (updateErr) throw updateErr

    await admin.from('projects').update({ status: 'generated' }).eq('id', run.project_id)

    return NextResponse.json({ success: true, count: totalFiles })

  } catch (err) {
    console.error('Coordinator error:', err)
    if (verifiedOwner && runId) {
      try {
        const admin = createAdminClient()
        const { data: latestRun } = await admin
          .from('generation_runs')
          .select('agent_statuses')
          .eq('id', runId)
          .single()
        await admin.from('generation_runs').update({
          status: 'failed',
          error_message: err.message || 'Coordinator failed',
          completed_at: new Date().toISOString(),
          agent_statuses: { ...(latestRun?.agent_statuses || {}), coordinator: 'error' },
        }).eq('id', runId)
      } catch (statusErr) {
        console.error('Failed to persist coordinator error status:', statusErr)
      }
    }
    return NextResponse.json({ error: err.message || 'Coordinator failed' }, { status: 500 })
  }
}
