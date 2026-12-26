import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createTiltHandlers } from '../utils/tilt';

const tiltHandlers = createTiltHandlers(4.5);

const BENEFITS = [
  {
    title: 'Catches Hidden Notice Periods',
    desc: 'Many gyms and SaaS contracts require 7–30 days advance notice. SilentKill subtracts that window from your renewal date so you act before you are locked in.',
    accentBg: 'rgba(244, 63, 94, 0.15)',
    accentBorder: 'rgba(244, 63, 94, 0.35)',
    accentColor: '#fb7185',
  },
  {
    title: 'Defends Against Free-Trial Traps',
    desc: 'Track free trials at their real post-trial monthly price so you see the true cash exposure before the trial silently converts.',
    accentBg: 'rgba(245, 158, 11, 0.15)',
    accentBorder: 'rgba(245, 158, 11, 0.35)',
    accentColor: '#fcd34d',
  },
  {
    title: 'Shows Cancellation Friction Upfront',
    desc: 'Know whether cancelling takes a 1-click link, a hidden settings page, a written email notice, or a stubborn phone retention call.',
    accentBg: 'rgba(99, 102, 241, 0.15)',
    accentBorder: 'rgba(99, 102, 241, 0.35)',
    accentColor: '#a5b4fc',
  },
  {
    title: 'Proves Real Money Saved',
    desc: 'Every time you click "Mark as Killed", SilentKill stamps the date and adds the annualized savings straight to your live KPI strip and Analytics.',
    accentBg: 'rgba(16, 185, 129, 0.15)',
    accentBorder: 'rgba(16, 185, 129, 0.35)',
    accentColor: '#34d399',
  },
];

const FAQS = [
  {
    q: 'Does SilentKill require my bank login or credit card?',
    a: 'No. SilentKill is 100% privacy-first. You add subscriptions manually (or explore pre-seeded demo plans) without ever connecting bank accounts or sharing financial passwords.',
  },
  {
    q: 'How is the real lock-in deadline calculated?',
    a: 'SilentKill computes lockInDate = renewalDate − noticePeriodDays using UTC midnight day boundaries (00:00:00Z). That way local timezones or Daylight Saving Time never shift your deadline off by a day.',
  },
  {
    q: 'When does a subscription enter the Urgent Kill Zone?',
    a: 'Any active subscription or free trial with daysUntilLockIn ≤ 3 days (including overdue deadlines) is automatically flagged Urgent with pulsing crimson cues on the KPI strip, Dashboard cards, and Analytics timeline.',
  },
  {
    q: 'What does the ".ics Calendar" button do?',
    a: 'It generates a standard RFC 5545 calendar file directly in your browser with your lock-in date and a 1-day-prior reminder alarm. Open it to add the deadline straight to Google Calendar, Apple Calendar, or Outlook.',
  },
  {
    q: 'How do personalized Cancellation Guides work?',
    a: 'Open the Guides page, type your name and email once in the top bar, and every script automatically fills in placeholders (or adds a clean signature). Click Copy Script or Send via Email to launch your mail client pre-filled.',
  },
  {
    q: 'Is the Login screen storing real passwords?',
    a: 'No. The current Login / Sign Up flow uses a lightweight client-side demo session stored only in localStorage so visitors can explore immediately without touching backend auth.',
  },
];

const HelpPage = () => {
  const [openIndex, setOpenIndex] = useState(0);
  const [imgState, setImgState] = useState('loading');

  return (
    <div className="help-wrapper page-enter">
      {/* Help Hero */}
      <section className="help-hero">
        <div>
          <div className="page-eyebrow">About SilentKill</div>
          <h1 className="page-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.75rem)' }}>
            What is SilentKill &amp; How It Protects Your Wallet
          </h1>
          <p className="page-subtitle" style={{ marginTop: 12, lineHeight: 1.65 }}>
            Most expense apps only alert you <em>after</em> a subscription charges your card.
            SilentKill is built around the <strong>real cancel-by lock-in date</strong>—giving
            you warning before advance notice windows close, plus checklists, scripts, and
            calendar reminders to cancel fast.
          </p>

          <div className="hero-v2-actions" style={{ marginTop: 24 }}>
            <Link to="/dashboard" className="btn btn-primary">
              Open Live Dashboard →
            </Link>
            <Link to="/guides" className="btn btn-secondary">
              Browse Cancel Guides
            </Link>
            <Link to="/analytics" className="btn btn-secondary">
              View Projections
            </Link>
          </div>
        </div>

        <div className="help-media-frame">
          {imgState !== 'error' && (
            <img
              src="/media/hero-3d-visual.jpg"
              alt="3D glassmorphic subscription lock-in radar visualization"
              className="help-media-img ken-burns-slow"
              style={{ opacity: imgState === 'loaded' ? 1 : 0 }}
              onLoad={() => setImgState('loaded')}
              onError={() => setImgState('error')}
            />
          )}
          <div className="help-media-glow" aria-hidden="true" />
        </div>
      </section>

      {/* How It Helps */}
      <section aria-labelledby="how-helps-title">
        <div className="steps-heading" style={{ marginBottom: 20 }}>
          <div className="page-eyebrow">Why People Use It</div>
          <h2 id="how-helps-title" className="page-title">
            How SilentKill Helps You
          </h2>
        </div>

        <div className="help-benefit-grid">
          {BENEFITS.map((item) => (
            <article key={item.title} className="feature-card tilt-glass" {...tiltHandlers}>
              <div className="tilt-sheen" aria-hidden="true" />
              <div className="tilt-content">
                <div
                  className="feature-icon"
                  style={{
                    background: item.accentBg,
                    borderColor: item.accentBorder,
                    color: item.accentColor,
                  }}
                >
                  <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>✓</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Status & Friction Legend */}
      <section className="analytics-panel" aria-labelledby="legend-title">
        <div className="panel-header">
          <h2 id="legend-title" className="panel-title">
            Quick Guide to Badges &amp; Friction Levels
          </h2>
          <span className="panel-meta">What every indicator means</span>
        </div>

        <div className="legend-grid">
          <div className="legend-item">
            <span className="badge mono countdown-urgent">
              <span className="pulse-dot pulse-dot-sm" aria-hidden="true" /> Urgent (≤ 3d)
            </span>
            <p>Active plan whose lock-in deadline is 3 days away or overdue. Act immediately.</p>
          </div>
          <div className="legend-item">
            <span className="badge mono countdown-safe">Active (&gt; 3d)</span>
            <p>Tracked safely outside the 3-day danger zone. Keep watching or add a .ics alert.</p>
          </div>
          <div className="legend-item">
            <span className="badge mono countdown-killed">Killed</span>
            <p>Cancelled via Kill Drawer. Original kill date is stamped and savings are counted.</p>
          </div>
          <div className="legend-item">
            <span className="badge friction-easy">Easy</span>
            <p>Self-serve cancellation link or 1-click toggle inside account settings.</p>
          </div>
          <div className="legend-item">
            <span className="badge friction-medium">Medium</span>
            <p>Cancel flow is hidden behind nested menus, add-ons, or workspace downgrades.</p>
          </div>
          <div className="legend-item">
            <span className="badge friction-hard">Hard</span>
            <p>Requires written email notice, live chat negotiation, or phone retention calls.</p>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="analytics-panel" aria-labelledby="faq-title">
        <div className="panel-header">
          <h2 id="faq-title" className="panel-title">
            Frequently Asked Questions
          </h2>
          <span className="panel-meta">{FAQS.length} quick answers</span>
        </div>

        <div className="faq-list">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.q} className={`faq-item ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="faq-question"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                >
                  <span>{faq.q}</span>
                  <span className="faq-chevron" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && <div className="faq-answer">{faq.a}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default HelpPage;
