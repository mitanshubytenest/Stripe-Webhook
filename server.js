require("dotenv").config();

const express = require("express");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const axios = require("axios");

const app = express();

app.post(
  "/stripe-webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.log("Webhook Error:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    console.log("Event:", event.type);

    // ✅ ONLY trigger on these events
    const targetEvents = [
      "checkout.session.completed",
      "customer.subscription.updated",
      "invoice.paid",
      "subscription_schedule.completed",
      "invoice.payment_succeeded",
      "invoice.payment_failed"
    ];

    if (targetEvents.includes(event.type)) {
      console.log("✅ Processing webhook event");

      try {
        await axios.post(
          "https://opoy.b4a.io/functions/stripeWebhook",
          {
            stripe_event: event, // send full event
          },
          {
            headers: {
              "X-Parse-Application-Id": "AcBB2tKD8bHB8OgKb1AX3qSwnO9ML8ALUEY0sNMX",
              "X-Parse-REST-API-Key": "FQMayDdD3JdtW9YBWSnyolfcXSP8BndmTo4L6rjl",
              "Content-Type": "application/json",
            },
          }
        );

        console.log("✅ Data sent to Back4App");
      } catch (error) {
        console.error("❌ Error sending to Back4App:", error.message);
      }
    }

    res.json({ received: true });
  }
);

app.get("/", (req, res) => {
  res.send("Webhook server running ✅");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});