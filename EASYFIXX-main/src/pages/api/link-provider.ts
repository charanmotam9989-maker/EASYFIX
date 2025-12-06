import { json } from 'stream/consumers';
import { BaseCrudService } from '@/integrations';
import { getCurrentMember } from '@/integrations/members/service';

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json();
    const providerId = body?.providerId as string | undefined;
    if (!providerId) {
      return new Response(JSON.stringify({ error: 'providerId is required' }), { status: 400 });
    }

    // Get current logged-in member server-side (relies on Wix session cookie)
    const member = await getCurrentMember();
    if (!member || !member.loginEmail) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401 });
    }

    const mapping = {
      _id: crypto.randomUUID(),
      memberEmail: member.loginEmail,
      providerId,
    };

    await BaseCrudService.create('memberproviderlinks', mapping as any);

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error('link-provider error', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), { status: 500 });
  }
}
