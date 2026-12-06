import { createBrowserClient } from "@supabase/ssr";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type JobType = 'fisher' | 'miner' | 'farmer' | 'hunter';

export async function getJobConfig<T>(userId: string, job: JobType): Promise<T | null> {
  const { data, error } = await supabase
    .from('job_configs')
    .select('config')
    .eq('user_id', userId)
    .eq('job', job)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return (data?.config as T) ?? null;
}

export async function saveJobConfig<T>(
  userId: string,
  job: JobType,
  config: T,
  options?: { keepalive?: boolean }
): Promise<void> {
  if (options?.keepalive) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/job_configs?on_conflict=user_id%2Cjob`;
    await fetch(url, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        user_id: userId,
        job,
        config,
        updated_at: new Date().toISOString(),
      }),
    }).catch(() => {});
    return;
  }

  const { error } = await supabase
    .from('job_configs')
    .upsert(
      { user_id: userId, job, config, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,job' }
    );

  if (error) throw error;
}
