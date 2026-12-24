"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export function BookingSuccessClient() {
  const params = useSearchParams();
  const [paymentState, setPaymentState] = useState<{
    checked: boolean;
    paid: boolean;
    amount: number | null;
  }>({ checked: false, paid: false, amount: null });

  const sessionId = params.get("session_id") || "";
  const service = params.get("service") || "Chauffeur Transfer";
  const vehicle = params.get("vehicle") || "Mercedes-Benz";
  const pickup = params.get("pickup") || "Vienna";
  const dropoff = params.get("dropoff") || "Destination";
  const date = params.get("date") || "";
  const time = params.get("time") || "";
  const price = params.get("price") || "";
  const name = params.get("name") || "";
  const phone = params.get("phone") || "";
  const flight = params.get("flight") || "";
  const passengers = params.get("passengers") || "";
  const luggage = params.get("luggage") || "";
  const babySeat = params.get("babySeat") || "";
  const childSeatDetails = params.get("childSeatDetails") || "";

  useEffect(() => {
    if (!sessionId) {
      setPaymentState({ checked: true, paid: false, amount: null });
      return;
    }
    fetch(`/api/payment/verify/?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { paid?: boolean; amount?: number | null }) => {
        setPaymentState({
          checked: true,
          paid: Boolean(data?.paid),
          amount: data?.amount ?? null,
        });
      })
      .catch(() => setPaymentState({ checked: true, paid: false, amount: null }));
  }, [sessionId]);

  return (
    <section className="section inner-section">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <div className="summary-box" style={{ padding: "28px" }}>
          <div style={{ marginBottom: 18 }}>
            <p className="eyebrow">
              <span></span>
              {paymentState.paid ? "PAYMENT VERIFIED" : "RESERVATION SUMMARY"}
            </p>
            <h2 style={{ fontSize: "clamp(28px, 3vw, 42px)", marginBottom: 8 }}>
              {paymentState.paid ? "Payment received & booking confirmed" : "Your journey summary"}
            </h2>
            <p style={{ color: "var(--muted)" }}>
              {sessionId && !paymentState.checked
                ? "Verifying payment status with Stripe..."
                : paymentState.paid
                  ? "Thank you. A confirmation email has been dispatched."
                  : "Thank you for booking with TourlyTransfer. Our Vienna dispatch team is ready to assist you."}
            </p>
          </div>

          <div className="summary-row"><span>Service</span><strong>{service}</strong></div>
          <div className="summary-row"><span>Vehicle</span><strong>{vehicle}</strong></div>
          <div className="summary-row"><span>Pick-up</span><strong>{pickup}</strong></div>
          <div className="summary-row"><span>Drop-off</span><strong>{dropoff}</strong></div>
          {(date || time) && (
            <div className="summary-row"><span>Date & time</span><strong>{[date, time].filter(Boolean).join(" at ")}</strong></div>
          )}
          {name && <div className="summary-row"><span>Lead passenger</span><strong>{name}</strong></div>}
          {phone && <div className="summary-row"><span>Phone</span><strong>{phone}</strong></div>}
          {passengers && <div className="summary-row"><span>Passengers</span><strong>{passengers}</strong></div>}
          {luggage && <div className="summary-row"><span>Luggage</span><strong>{luggage}</strong></div>}
          {babySeat === "yes" && (
            <div className="summary-row"><span>Child seat</span><strong>{childSeatDetails || "Requested"}</strong></div>
          )}
          {flight && <div className="summary-row"><span>Flight number</span><strong>{flight}</strong></div>}
          {price && <div className="summary-row total"><span>Total fare</span><strong>€{price}</strong></div>}
          {paymentState.paid && (
            <div className="summary-row">
              <span>Payment status</span>
              <strong style={{ color: "#166534" }}>
                Paid{paymentState.amount ? ` (€${paymentState.amount.toFixed(2)})` : ""}
              </strong>
            </div>
          )}

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
            <a className="btn gold" href="/">Return to homepage</a>
            <a className="btn secondary" href="https://wa.me/436766663733" target="_blank" rel="noopener">
              WhatsApp Dispatch
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
