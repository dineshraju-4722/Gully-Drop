import React, { useState } from 'react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { apiClient } from '../../api/client';
import { Mail, Send, CheckCircle2, AlertCircle, Info, Clock } from 'lucide-react';

interface ContactResponseData {
  referenceId: string;
  receivedAt: string;
  deliveryStatus: string;
}

const TOPICS = [
  'Order & Escrow Support',
  'Commuter KYC & Corridor Matching',
  'Merchant Storefront Onboarding',
  'Security & Vulnerability Report',
  'Architecture / Portfolio Inquiry',
];

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ data: ContactResponseData; note: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setReceipt(null);

    if (message.trim().length < 10) {
      setError('Please enter at least 10 characters describing your question or feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post<ContactResponseData>('/api/public/contact', {
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      setReceipt({
        data: res.data,
        note: `Inquiry recorded under reference ${res.data.referenceId}. Outbound automated email notifications require SMTP credentials.`,
      });
      setName('');
      setEmail('');
      setMessage('');
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        'Unable to reach backend /api/public/contact endpoint. Start the Spring Boot server on port 8082 to record inquiries.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="bg-white border-b border-[#E2E8E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <Mail className="w-3.5 h-3.5" /> Contact GullyDrop
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1F17]">
              Send an Inquiry or Support Note
            </h1>
            <p className="text-base text-[#4A5D54] leading-relaxed">
              Submit questions regarding escrow flows, merchant partnerships, commuter KYC checks, or technical architecture directly to the platform’s public intake endpoint.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2E8E4] rounded-2xl p-6 sm:p-8">
          {receipt ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-display text-base font-bold text-emerald-950">
                    Inquiry Logged Successfully
                  </h2>
                  <p className="text-sm text-emerald-900">{receipt.note}</p>
                </div>
              </div>
              <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4 font-mono text-xs space-y-1.5 text-[#0E1F17]">
                <div>Reference ID: {receipt.data.referenceId}</div>
                <div>Recorded At: {receipt.data.receivedAt}</div>
                <div>Delivery Mode: {receipt.data.deliveryStatus}</div>
              </div>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8E4] bg-white hover:bg-slate-50 text-sm font-semibold text-[#0E1F17] cursor-pointer"
              >
                Submit another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0E1F17] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0E1F17] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#0E1F17] mb-1.5">
                  Inquiry Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0E1F17] mb-1.5">
                  Message (10–2000 characters)
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your order issue, corridor question, or engineering feedback..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] focus:bg-white focus:border-emerald-600 focus:outline-none text-sm resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0E1F17]">
              <Info className="w-4 h-4 text-emerald-700" />
              <span>Intake Behavior &amp; Email Notice</span>
            </div>
            <p className="text-xs text-[#4A5D54] leading-relaxed">
              This form calls <code className="font-mono bg-slate-100 px-1 rounded">POST /api/public/contact</code> with strict Jakarta Bean Validation and generates an audit reference ID in the application log. Automated outbound email dispatch is disabled in local/demo profiles unless SMTP credentials are provisioned.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8E4] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0E1F17]">
              <Clock className="w-4 h-4 text-emerald-700" />
              <span>Signed-In Order Support</span>
            </div>
            <p className="text-xs text-[#4A5D54] leading-relaxed">
              Registered buyers, merchants, and commuters with an active order can coordinate directly inside each order’s real-time WebSocket chat thread from their workspace.
            </p>
          </div>
        </aside>
      </section>
    </PublicLayout>
  );
};
