import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/auth-store';

/** "Hi <name>" and where to get help. The design's emergency phone number belongs to the old brand, so it is not copied. */
export function GreetingBanner() {
  const name = useAuth((s) => s.user?.name);
  return (
    <section className="dbanner">
      <h2>Hi {name}</h2>
      <p>
        For quick support, <Link to="/security/new-ticket">submit a ticket</Link> and our team will contact you.
      </p>
    </section>
  );
}
