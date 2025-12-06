import { useEffect, useState } from 'react';
import { BaseCrudService } from '@/integrations';
import { ProviderNotifications } from '@/entities';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useMember } from '@/integrations';

export default function ProviderDashboardPage() {
  const [notifications, setNotifications] = useState<ProviderNotifications[]>([]);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<any | null>(null);
  const [providerIdState, setProviderIdState] = useState<string | undefined>(undefined);
  const { member } = useMember();

  // Try to infer provider id from member metadata first. If not available
  // (for example immediately after local registration), fall back to the
  // `registeredProviderId` saved in localStorage by the registration flow.
  // initial fallback: try member meta or localStorage — we'll finalize inside effect
  let initialProviderId = (member as any)?.meta?.providerId as string | undefined;
  if (!initialProviderId && typeof window !== 'undefined') {
    try {
      const persisted = localStorage.getItem('registeredProviderId');
      if (persisted) initialProviderId = persisted;
    } catch (err) {
      console.error('Failed to read registeredProviderId from localStorage', err);
    }
  }

  useEffect(() => {
    // Resolve providerId using several fallbacks so providers see their
    // notifications even if the explicit member->provider link wasn't created.
    (async () => {
      try {
        // Resolve provider id from several fallbacks (in order):
        // - initialProviderId (member meta or localStorage)
        // - attempt server-side link using registeredProviderId
        // - match a serviceproviders record by member email/name
        let resolvedId = initialProviderId;

        if (!resolvedId && typeof window !== 'undefined') {
          const persisted = localStorage.getItem('registeredProviderId');
          if (persisted) {
            try {
              const resp = await fetch('/api/link-provider', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ providerId: persisted }),
              });
              if (resp.ok) {
                localStorage.removeItem('registeredProviderId');
                resolvedId = persisted;
              }
            } catch (err) {
              console.warn('server-side link-provider failed', err);
            }
          }
        }

        if (!resolvedId && member?.loginEmail) {
          try {
            const { items: providers } = await BaseCrudService.getAll<any>('serviceproviders');
            const matched = providers.find((p: any) => p.email === member.loginEmail || (p.providerName && p.providerName === (member.profile?.nickname || '')));
            if (matched) resolvedId = matched._id;
          } catch (err) {
            console.warn('Failed to lookup provider by email', err);
          }
        }

        setProviderIdState(resolvedId);
        if (resolvedId) {
          try {
            const prov = await BaseCrudService.getById<any>('serviceproviders', resolvedId);
            setProvider(prov);
          } catch (err) {
            console.warn('Failed to fetch provider record', err);
          }
        }
      } catch (err) {
        console.error('Failed resolving providerId fallbacks', err);
      } finally {
        await loadNotifications();
      }
    })();
  }, [initialProviderId, member?.loginEmail]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const { items } = await BaseCrudService.getAll<ProviderNotifications>('providernotifications');
      const filtered = providerIdState ? items.filter(n => n.providerId === providerIdState) : items;
      // sort newest first
      filtered.sort((a,b) => {
        const da = a._createdDate ? new Date(a._createdDate).getTime() : 0;
        const db = b._createdDate ? new Date(b._createdDate).getTime() : 0;
        return db - da;
      });
      setNotifications(filtered);
    } catch (error) {
      console.error('Error loading provider notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const openMaps = (address?: string) => {
    if (!address) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    window.open(url, '_blank');
  };

    const markAsRead = async (notifId: string) => {
      try {
        const notif = notifications.find(n => n._id === notifId);
        if (!notif) return;
        await BaseCrudService.update('providernotifications', { ...notif, readStatus: 'read' });
        // update local state optimistically
        setNotifications(prev => prev.map(n => n._id === notifId ? { ...n, readStatus: 'read' } : n));
      } catch (err) {
        console.error('Failed to mark notification read', err);
      }
    };

    const markAllRead = async () => {
      try {
        const unread = notifications.filter(n => n.readStatus !== 'read');
        await Promise.all(unread.map(n => BaseCrudService.update('providernotifications', { ...n, readStatus: 'read' })));
        setNotifications(prev => prev.map(n => ({ ...n, readStatus: 'read' })));
      } catch (err) {
        console.error('Failed to mark all as read', err);
      }
    };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><LoadingSpinner /></div>;

  return (
    <div className="min-h-screen bg-background px-6 py-12">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-heading text-2xl">Provider Dashboard</h1>
          <div className="flex items-center space-x-3">
            <div className="text-sm font-medium">Unread: <span className="text-primary">{notifications.filter(n => n.readStatus !== 'read').length}</span></div>
            <Button onClick={markAllRead} variant="outline">Mark All Read</Button>
          </div>
        </div>

        {provider && (
          provider.isApproved ? (
            <div className="mb-4 p-4 rounded-md bg-green-50 text-green-800">
              <strong>You are live:</strong> Your provider profile is active and visible to customers.
            </div>
          ) : (
            <div className="mb-4 p-4 rounded-md bg-yellow-50 text-yellow-800">
              <strong>Pending approval:</strong> Your provider profile is pending. You will receive an email when approved.
            </div>
          )
        )}

        {notifications.length === 0 ? (
          <div className="text-center py-12">No notifications yet.</div>
        ) : (
          <div className="space-y-4">
            {notifications.map(n => {
              const isUnread = n.readStatus !== 'read';
              return (
                <Card key={n._id} className={`border-contentblockbackground ${isUnread ? 'ring-2 ring-primary/30' : ''}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between w-full">
                      <CardTitle className="font-heading text-lg">Booking: {n.bookingId}</CardTitle>
                      {isUnread && <div className="text-sm text-primary font-medium">New</div>}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-2"><strong>Customer:</strong> {n.customerName} ({n.customerEmail})</div>
                    <div className="mb-2"><strong>Mobile:</strong> {n.customerPhone || '—'}</div>
                    <div className="mb-2"><strong>Address:</strong> {n.serviceAddress || '—'}</div>
                    <div className="mb-4"><strong>Problem:</strong> {n.problemDescription || '—'}</div>
                    <div className="flex gap-2">
                      <Button onClick={() => openMaps(n.serviceAddress)} className="bg-primary">Track</Button>
                      {n.customerPhone && (
                        <Button asChild variant="outline">
                          <a href={`tel:${n.customerPhone}`}>Call</a>
                        </Button>
                      )}
                      <Button onClick={() => navigator.clipboard.writeText(n.serviceAddress || '')} variant="outline">Copy Address</Button>
                      {isUnread && (
                        <Button onClick={() => markAsRead(n._id)} variant="ghost">Mark Read</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
        <div className="mt-8 text-right">
          <Button asChild>
            <a href="/provider/bookings">Manage Bookings</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

