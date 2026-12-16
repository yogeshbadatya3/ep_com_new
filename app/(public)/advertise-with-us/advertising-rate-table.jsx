"use client";

import { useEffect, useState } from "react";
import { CommonTable } from "../../../components/CommonTable";

export function AdvertisingRateTable({ rows }) {
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  useEffect(() => {
    if (!selectedCampaign) return;

    const body = document.body;
    const html = document.documentElement;

    const previousBodyOverflow = body.style.overflow;
    const previousHtmlOverflow = html.style.overflow;

    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeCampaign();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      body.style.overflow = previousBodyOverflow;
      html.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCampaign]);
  const [form, setForm] = useState({ name: "", email: "", mobile: "" });

  function openCampaign(row, duration, amount) {
    setSelectedCampaign({ placement: row.placement, duration, amount });
  }

  function closeCampaign() {
    setSelectedCampaign(null);
    setForm({ name: "", email: "", mobile: "" });
  }

  function submitCheckout(event) {
    event.preventDefault();
    const subject = `Advertising enquiry: ${selectedCampaign.placement}`;
    const body = [
      `Ad slot: ${selectedCampaign.placement}`,
      `Duration: ${selectedCampaign.duration}`,
      `Rate: ${selectedCampaign.amount}`,
      "",
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      `Mobile: ${form.mobile}`,
    ].join("\n");

    window.location.href = `mailto:sm@equitypandit.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  const columns = [
    {
      key: "placement",
      title: "Ad placement",
      cellTag: "th",
      cellClassName: "py-2 text-nowrap",
      headerClassName: "text-start text-nowrap py-2",
    },
    {
      key: "size",
      title: "Creative size",
      cellClassName: "py-2 text-nowrap text-end",
      headerClassName: "text-nowrap py-2 text-end",
    },
    {
      key: "monthlyViews",
      title: "Monthly views",
      cellClassName: "py-2 text-end text-nowrap",
      headerClassName: "py-2 text-end text-nowrap",
    },
    {
      key: "cpm",
      title: "CPM",
      cellClassName: "py-2 text-end text-nowrap",
      headerClassName: "py-2 text-end text-nowrap",
    },
    {
      key: "oneMonth",
      title: "Rate (1 Month)",
      cellClassName: "py-2 text-end text-nowrap",
      headerClassName: "py-2 text-end text-nowrap",
      render: (row) => (
        <RateAction
          amount={row.oneMonth}
          onClick={() => openCampaign(row, "1 Month", row.oneMonth)}
        />
      ),
    },
    {
      key: "threeMonths",
      title: "Rate (3 Months)",
      cellClassName: "py-2 text-end text-nowrap",
      headerClassName: "py-2 text-end text-nowrap",
      render: (row) => (
        <RateAction
          amount={row.threeMonths}
          onClick={() => openCampaign(row, "3 Months", row.threeMonths)}
        />
      ),
    },
  ];

  return (
    <>
      <CommonTable
        columns={columns}
        data={rows}
        caption="EquityPandit advertising inventory and rate card"
        // compactMobile
        scrollable
        tableClassName="small screener-stock-table"
        containerClassName="border-0 rounded-0"
        itemLabel="advertising slots"
      />

      {selectedCampaign ? (
        <div
          className="modal fade show d-block bg-dark bg-opacity-50"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="advertise-checkout-title"
          style={{ zIndex: 2000 }}
          onClick={closeCampaign}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-dialog-scrollable"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <div>
                  <h5
                    id="advertise-checkout-title"
                    className="modal-title fw-semibold"
                  >
                    Advertise With Us
                  </h5>

                  <div className="text-secondary small">
                    Ad Slot - {selectedCampaign.placement}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close advertising enquiry form"
                  onClick={closeCampaign}
                />
              </div>

              <form onSubmit={submitCheckout}>
                <div className="modal-body">
                  <div className="mb-4">
                    <div className="text-secondary small">
                      Campaign Duration
                    </div>
                    <div className="fw-semibold">
                      {selectedCampaign.duration}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="text-secondary small">Advertising Rate</div>
                    <div className="fw-semibold">{selectedCampaign.amount}</div>
                  </div>

                  <div className="mb-3">
                    <label
                      htmlFor="advertiser-name"
                      className="form-label fw-semibold"
                    >
                      Name
                    </label>

                    <input
                      id="advertiser-name"
                      type="text"
                      className="form-control"
                      value={form.name}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          name: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label
                      htmlFor="advertiser-email"
                      className="form-label fw-semibold"
                    >
                      Email
                    </label>

                    <input
                      id="advertiser-email"
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          email: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="advertiser-mobile"
                      className="form-label fw-semibold"
                    >
                      Mobile
                    </label>

                    <input
                      id="advertiser-mobile"
                      type="tel"
                      className="form-control"
                      value={form.mobile}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          mobile: event.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="submit" className="btn btn-success">
                    Proceed to Checkout
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function RateAction({ amount, onClick }) {
  return (
    <span className="d-inline-flex align-items-center justify-content-end gap-2">
      {amount}
      <button
        type="button"
        className="btn btn-sm btn-outline-success text-nowrap"
        onClick={onClick}
      >
        Pay Now
      </button>
    </span>
  );
}
