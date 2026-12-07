import { Link } from 'react-router-dom';

/** "Hi Demo" and where to get help. The design's emergency phone number belongs to the old brand, so it is not copied. */
export function GreetingBanner() {
  return (
    <section className="dbanner">
      <h2>Hi Demo</h2>
      <p>
        For quick support, <Link to="/security/new-ticket">submit a ticket</Link> and our team will contact you.
      </p>
    </section>
  );
}
