require("dotenv").config();
const express = require("express");
const cors = require("cors");

const authRoutes = require("../modules/auth/auth.routes");
const walletRoutes = require("../modules/wallets/wallet.routes");
const pricingRoutes = require("../modules/pricing/pricing.routes");
const bookingRoutes = require("../modules/Bookings/booking.routes");
const adminRefundRoutes = require("../modules/admin/refunds/refund.routes");
const adminBookingRoutes = require("../modules/admin/bookings/admin-booking.routes");
const adminZonesRoutes = require("../modules/admin/zones/admin-zones.routes");
const adminVehiclesRoutes = require("../modules/admin/vehicles/admin-vehicles.routes");
const zoneRoutes = require("../modules/zones/zone.routes");
const vehicleRoutes = require("../modules/vehicles/vehicle.routes");
const packageRoutes = require("../modules/packages/package.routes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Suryami API running" });
});

// Routes
app.use("/auth", authRoutes);
app.use("/wallet", walletRoutes);
app.use("/pricing", pricingRoutes);
app.use("/bookings", bookingRoutes);
app.use("/admin/refunds", adminRefundRoutes);
app.use("/admin/bookings", adminBookingRoutes);
app.use("/admin/zones", adminZonesRoutes);
app.use("/admin/vehicles", adminVehiclesRoutes);
app.use("/zones", zoneRoutes);
app.use("/vehicles", vehicleRoutes);
app.use("/packages", packageRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});
