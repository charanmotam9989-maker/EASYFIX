import { useEffect, useState } from 'react';
import { BaseCrudService } from '@/integrations';
import { ServiceBookings } from '@/entities';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useMember } from '@/integrations';

export default function ProviderBookingsPage() {
  const [bookings, setBookings] = useState<ServiceBookings[]>([]);
  const [loading, setLoading] = useState(true);
  const { member } = useMember();

  const resolveProviderId = async () => {
    // Try member metadata
    let providerId = (member as any)?.meta?.providerId as string | undefined;
    if (providerId) return providerId;

    // Try localStorage fallback
    if (typeof window !== 'undefined') {
      try {
        const persisted = localStorage.getItem('registeredProviderId');
        if (persisted) return persisted;
      } catch {}
    }

    // Try server mapping by member email
    if (member?.loginEmail) {
      try {
        const { items } = await BaseCrudService.getAll<any>('memberproviderlinks');
        const mapping = items.find((m: any) => m.memberEmail === member.loginEmail);
        if (mapping) return mapping.providerId;
      
        // If no explicit mapping found, try to find a provider record by email
        try {
          const { items: providers } = await BaseCrudService.getAll<any>('serviceproviders');
          const matched = providers.find((p: any) => p.email === member.loginEmail || (p.providerName && p.providerName === (member.profile?.nickname || '')));
          if (matched) return matched._id;
        } catch (err) {
          console.warn('Failed to lookup provider by email', err);
        }
      } catch (err) {
        console.error('Failed to fetch member->provider mapping', err);
      }
    }

    return undefined;
  };

  const loadBookings = async () => {
    setLoading(true);
    try {
      const providerId = await resolveProviderId();
      const { items } = await BaseCrudService.getAll<ServiceBookings>('servicebookings');
      const filtered = providerId ? items.filter(b => b.providerId === providerId) : [];
      // sort by date desc
      filtered.sort((a,b) => {
        const da = a.bookingDate ? new Date(a.bookingDate as any).getTime() : 0;
        const db = b.bookingDate ? new Date(b.bookingDate as any).getTime() : 0;
        return db - da;
      });
      setBookings(filtered);
    } catch (err) {
      console.error('Failed to load bookings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
    // Polling every 30s for updates
    const id = setInterval(loadBookings, 30_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member]);

  const updateStatus = async (booking: ServiceBookings, status: string) => {
    try {
      await BaseCrudService.update<ServiceBookings>('servicebookings', { ...booking, bookingStatus: status });
      await loadBookings();
    } catch (err) {
      console.error('Failed to update booking status', err);
    }
  };

  const openMaps = (address?: string) => {
    if (!address) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    window.open(url, '_blank');
  };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><LoadingSpinner /></div>;

  return (
    <div className="min-h-screen bg-background px-6 py-12">
      <div className="max-w-5xl mx-auto">
        <h1 className="font-heading text-2xl mb-6">Manage Bookings</h1>

        {bookings.length === 0 ? (
          <div className="text-center py-12">No bookings assigned to you yet.</div>
        ) : (
          <div className="space-y-4">
            {bookings.map(b => (
              <Card key={b._id} className="border-contentblockbackground">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">{b.serviceName} — {b.bookingStatus}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-2"><strong>Customer:</strong> {b.customerName} ({b.customerEmail})</div>
                  <div className="mb-2"><strong>Mobile:</strong> {b.customerPhoneNumber || '—'}</div>
                  <div className="mb-2"><strong>When:</strong> {b.bookingDate ? new Date(b.bookingDate as any).toLocaleString() : '—'} {b.bookingTime}</div>
                  <div className="mb-2"><strong>Address:</strong> {b.serviceAddress || '—'}</div>
                  <div className="mb-4"><strong>Notes:</strong> {b.bookingNotes || b.notes || '—'}</div>

                  <div className="flex gap-2">
                    {b.bookingStatus !== 'Accepted' && (
                      <Button onClick={() => updateStatus(b, 'Accepted')} className="bg-primary">Accept</Button>
                    )}
                    {b.bookingStatus !== 'Rejected' && b.bookingStatus !== 'Cancelled' && (
                      <Button onClick={() => updateStatus(b, 'Rejected')} variant="outline">Reject</Button>
                    )}
                    {b.bookingStatus !== 'Completed' && b.bookingStatus !== 'Cancelled' && (
                      <Button onClick={() => updateStatus(b, 'Completed')} variant="ghost">Mark Complete</Button>
                    )}
                    {b.bookingStatus !== 'Cancelled' && (
                      <Button onClick={async () => {
                        const ok = confirm('Are you sure you want to cancel this booking?');
                        if (!ok) return;
                        await updateStatus(b, 'Cancelled');
                      }} variant="destructive">Cancel</Button>
                    )}
                    <Button onClick={() => openMaps(b.serviceAddress)}>Track</Button>
                    {b.customerPhoneNumber && (
                      <Button asChild variant="outline">
                        <a href={`tel:${b.customerPhoneNumber}`}>Call</a>
                      </Button>
                    )}
                    <Button asChild variant="outline">
                      <a href={`mailto:${b.customerEmail}?subject=Regarding your booking ${b.serviceName}`}>Contact</a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
