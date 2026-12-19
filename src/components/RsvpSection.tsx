import React, { useState } from 'react';
import { CheckCircle2, Heart, Mail, Plane, Sparkles, Utensils } from 'lucide-react';
import { WEDDING_CONFIG } from '../data/weddingData';

interface RsvpFormState {
  fullName: string;
  email: string;
  attending: 'yes' | 'no';
  guestCount: number;
  companionName: string;
  events: {
    welcome: boolean;
    ceremony: boolean;
    brunch: boolean;
  };
  dietary: string;
  needsShuttle: boolean;
  flightInfo: string;
  songRequest: string;
  noteToCouple: string;
}

const INITIAL_STATE: RsvpFormState = {
  fullName: '',
  email: '',
  attending: 'yes',
  guestCount: 2,
  companionName: '',
  events: {
    welcome: true,
    ceremony: true,
    brunch: true,
  },
  dietary: 'No restrictions',
  needsShuttle: true,
  flightInfo: '',
  songRequest: '',
  noteToCouple: '',
};

export const RsvpSection: React.FC = () => {
  const [form, setForm] = useState<RsvpFormState>(INITIAL_STATE);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.email.includes('@')) {
      setErrorMsg('Please enter your full name and a valid email address so we may send your wedding weekend pass.');
      return;
    }
    setErrorMsg('');
    setSubmitted(true);
  };

  return (
    <section id="rsvp" className="section-block rsvp-section" aria-labelledby="rsvp-heading">
      <div className="container">
        <div className="rsvp-shell reveal-up">
          <div className="rsvp-header">
            <p className="eyebrow">Kindly Reply by {WEDDING_CONFIG.rsvpDeadline}</p>
            <h2 id="rsvp-heading" className="section-title">
              Join Us in Paradise
            </h2>
            <p className="section-lead">
              Reserve your place at our beachfront ceremony, let our chef know of any dietary wishes, and coordinate your complimentary Liberia airport transfer.
            </p>
          </div>

          {submitted ? (
            <div className="rsvp-confirmation" role="status">
              <div className="rsvp-confirm-icon">
                <CheckCircle2 size={34} />
              </div>
              <h3>
                {form.attending === 'yes'
                  ? `We Cannot Wait to Celebrate With You, ${form.fullName}!`
                  : `We Will Miss You Dearly, ${form.fullName}`}
              </h3>
              <p>
                {form.attending === 'yes'
                  ? `Your response for ${form.guestCount} ${form.guestCount === 1 ? 'guest' : 'guests'} has been recorded for June 11–13, 2027 in Playa Conchal. A copy of your weekend pass has been prepared for ${form.email}.`
                  : `Thank you for letting us know. We will raise a glass to you beneath the palms in Costa Rica and send our love from afar.`}
              </p>

              {form.attending === 'yes' && (
                <div className="rsvp-summary-grid">
                  <div>
                    <span>Events Attending</span>
                    <strong>
                      {[
                        form.events.welcome && 'Fri Welcome',
                        form.events.ceremony && 'Sat Ceremony & Reception',
                        form.events.brunch && 'Sun Lagoon Sail',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Saturday Ceremony'}
                    </strong>
                  </div>
                  <div>
                    <span>LIR Airport Transfer</span>
                    <strong>{form.needsShuttle ? 'Requested · Concierge Scheduled' : 'Arriving Independently'}</strong>
                  </div>
                  <div>
                    <span>Dietary Notes</span>
                    <strong>{form.dietary}</strong>
                  </div>
                  {form.songRequest && (
                    <div>
                      <span>Dancefloor Request</span>
                      <strong>“{form.songRequest}”</strong>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSubmitted(false)}
              >
                Update RSVP Details
              </button>
            </div>
          ) : (
            <form className="rsvp-form" onSubmit={handleSubmit} noValidate>
              {/* Attendance Toggle */}
              <div className="rsvp-attendance-toggle" role="radiogroup" aria-label="Attendance choice">
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.attending === 'yes'}
                  className={`attendance-card ${form.attending === 'yes' ? 'is-selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, attending: 'yes' }))}
                >
                  <Heart size={18} />
                  <span>
                    <strong>Joyfully Accepts</strong>
                    <small>Packing linen for Playa Conchal</small>
                  </span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.attending === 'no'}
                  className={`attendance-card ${form.attending === 'no' ? 'is-selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, attending: 'no' }))}
                >
                  <Mail size={18} />
                  <span>
                    <strong>Regretfully Declines</strong>
                    <small>Celebrating with you in spirit</small>
                  </span>
                </button>
              </div>

              <div className="rsvp-grid">
                <label className="form-field">
                  <span>Full Name *</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elena & Marco Morales"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </label>

                <label className="form-field">
                  <span>Email Address *</span>
                  <input
                    type="email"
                    required
                    placeholder="guest@example.com"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  />
                </label>
              </div>

              {form.attending === 'yes' && (
                <>
                  <div className="rsvp-grid">
                    <label className="form-field">
                      <span>Number of Guests in Party</span>
                      <select
                        value={form.guestCount}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, guestCount: Number(e.target.value) }))
                        }
                      >
                        <option value={1}>1 Guest (Just Me)</option>
                        <option value={2}>2 Guests</option>
                        <option value={3}>3 Guests</option>
                        <option value={4}>4 Guests (Family)</option>
                      </select>
                    </label>

                    <label className="form-field">
                      <span>Companion / Partner Name(s)</span>
                      <input
                        type="text"
                        placeholder="Optional if bringing a guest"
                        value={form.companionName}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, companionName: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  {/* Weekend Events Attendance */}
                  <div className="form-fieldset">
                    <span className="fieldset-label">Which Weekend Celebrations Will You Attend?</span>
                    <div className="event-checkbox-grid">
                      <label className="check-pill">
                        <input
                          type="checkbox"
                          checked={form.events.welcome}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              events: { ...f.events, welcome: e.target.checked },
                            }))
                          }
                        />
                        <span>Fri · Sunset Welcome Toast</span>
                      </label>
                      <label className="check-pill">
                        <input
                          type="checkbox"
                          checked={form.events.ceremony}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              events: { ...f.events, ceremony: e.target.checked },
                            }))
                          }
                        />
                        <span>Sat · Ceremony &amp; Reception</span>
                      </label>
                      <label className="check-pill">
                        <input
                          type="checkbox"
                          checked={form.events.brunch}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              events: { ...f.events, brunch: e.target.checked },
                            }))
                          }
                        />
                        <span>Sun · Lagoon Brunch &amp; Sail</span>
                      </label>
                    </div>
                  </div>

                  <div className="rsvp-grid">
                    <label className="form-field">
                      <span>
                        <Utensils size={14} className="inline-icon" /> Dietary Preferences
                      </span>
                      <select
                        value={form.dietary}
                        onChange={(e) => setForm((f) => ({ ...f, dietary: e.target.value }))}
                      >
                        <option value="No restrictions">No restrictions (Chef’s Coastal Menu)</option>
                        <option value="Vegetarian">Vegetarian</option>
                        <option value="Vegan / Plant-based">Vegan / Plant-based</option>
                        <option value="Gluten-free">Gluten-free</option>
                        <option value="Pescatarian">Pescatarian</option>
                        <option value="Shellfish / Nut allergy (detail below)">
                          Shellfish / Nut allergy (detail below)
                        </option>
                      </select>
                    </label>

                    <label className="form-field">
                      <span>
                        <Sparkles size={14} className="inline-icon" /> Song That Brings You to the Sand
                      </span>
                      <input
                        type="text"
                        placeholder="Artist or track for the evening DJ"
                        value={form.songRequest}
                        onChange={(e) => setForm((f) => ({ ...f, songRequest: e.target.value }))}
                      />
                    </label>
                  </div>

                  <div className="rsvp-grid">
                    <label className="form-field check-toggle-box">
                      <input
                        type="checkbox"
                        checked={form.needsShuttle}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, needsShuttle: e.target.checked }))
                        }
                      />
                      <span>
                        <Plane size={15} className="inline-icon" /> Reserve complimentary LIR Airport shuttle transfer
                      </span>
                    </label>

                    <label className="form-field">
                      <span>Arrival Flight / Airline (if known)</span>
                      <input
                        type="text"
                        placeholder="e.g. June 11 · UA 1420 landing 1:45 PM"
                        value={form.flightInfo}
                        onChange={(e) => setForm((f) => ({ ...f, flightInfo: e.target.value }))}
                      />
                    </label>
                  </div>
                </>
              )}

              <label className="form-field">
                <span>Warm Wishes or Allergy Details for Camila &amp; Julian</span>
                <textarea
                  rows={3}
                  placeholder="Share a toast, favorite memory, or specific allergy notes..."
                  value={form.noteToCouple}
                  onChange={(e) => setForm((f) => ({ ...f, noteToCouple: e.target.value }))}
                />
              </label>

              {errorMsg && (
                <p className="rsvp-error" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="rsvp-actions">
                <button type="submit" className="btn-primary rsvp-submit">
                  Send Wedding RSVP
                </button>
                <span className="rsvp-helper">
                  Questions? Reach our guest concierge at{' '}
                  <a href={`mailto:${WEDDING_CONFIG.conciergeEmail}`}>
                    {WEDDING_CONFIG.conciergeEmail}
                  </a>
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
