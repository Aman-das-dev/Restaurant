import "dotenv/config";
import cors from "cors";
import crypto from "crypto";
import express from "express";
import { promises as fs } from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient, ObjectId } from "mongodb";
import Razorpay from "razorpay";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, "data");
const menuSeedFile = path.join(dataDir, "menu.json");
const uploadsDir = path.join(__dirname, "uploads");
const clientDistDir = path.join(__dirname, "..", "dist");
const clientIndexFile = path.join(clientDistDir, "index.html");
const validStatuses = new Set(["pending", "preparing", "ready", "delivered"]);
const validCategories = new Set(["starters", "mains", "biryani", "desserts"]);
const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/spice&soul";
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || "";
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || "";
const legacyMockOrderIds = ["ORD-001", "ORD-002", "ORD-003"];
const defaultSiteSettings = {
  key: "site",
  brandName: "Spice & Soul",
  heroBadge: "Authentic Indian Cuisine",
  heroTitleLineOne: "Where Every Bite",
  heroTitleHighlight: "Tells a Story",
  heroDescription: "Experience the rich flavors of India crafted with love, tradition, and the finest ingredients.",
  footerDescription: "Crafting authentic Indian flavors with passion and tradition since 2020.",
  contactAddress: "123 Food Street, Mumbai",
  contactPhone: "+91 98765 43210",
  contactEmail: "hello@spiceandsoul.com",
  hoursWeekday: "Mon - Fri: 11:00 AM - 11:00 PM",
  hoursWeekend: "Sat - Sun: 10:00 AM - 12:00 AM",
  copyrightText: "© 2025 Spice & Soul. All rights reserved.",
};

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use("/uploads", express.static(uploadsDir));

const sanitizePhone = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");

  if (digits.length === 10) {
    return digits;
  }

  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }

  return "";
};

const sanitizeOrderId = (value) => {
  const raw = String(value ?? "").trim().toUpperCase();

  if (/^ORD-\d+$/.test(raw)) {
    return `ORD-${raw.slice(4).padStart(3, "0")}`;
  }

  if (/^\d+$/.test(raw)) {
    return `ORD-${raw.padStart(3, "0")}`;
  }

  return "";
};

const buildOrderIdQuery = (value) => {
  const raw = String(value ?? "").trim().toUpperCase();
  const normalizedId = sanitizeOrderId(raw);

  if (!raw && !normalizedId) {
    return null;
  }

  const source = normalizedId || raw;
  const numericPart = source.match(/\d+/)?.[0];

  if (numericPart) {
    return {
      id: {
        $regex: `^ORD-0*${Number(numericPart)}\\s*$`,
        $options: "i",
      },
    };
  }

  return {
    id: { $in: [raw, normalizedId].filter(Boolean) },
  };
};

const getRelativeTime = (value) => {
  const diffInMinutes = Math.max(
    1,
    Math.round((Date.now() - new Date(value).getTime()) / 60000),
  );

  if (diffInMinutes < 60) {
    return `${diffInMinutes} min ago`;
  }

  const diffInHours = Math.round(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hr ago`;
  }

  const diffInDays = Math.round(diffInHours / 24);
  return `${diffInDays} day ago`;
};

const readSeedJson = async (filePath) => {
  const content = await fs.readFile(filePath, "utf8");
  return JSON.parse(content);
};

await fs.mkdir(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadsDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    callback(null, `menu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const razorpay = razorpayKeyId && razorpayKeySecret
  ? new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    })
  : null;

const mapOrderItems = (items) =>
  items.map((item) => ({
    name: String(item.name),
    qty: Number(item.qty),
    price: Number(item.price),
  }));

const calculateOrderTotal = (items) =>
  items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

const getNextOrderId = async () => {
  const latestOrder = await database.ordersCollection.find({}, { projection: { id: 1, _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(1)
    .next();
  const lastOrderNumber = latestOrder ? Number(String(latestOrder.id).replace("ORD-", "")) : 0;
  return `ORD-${String(lastOrderNumber + 1).padStart(3, "0")}`;
};

const createLocalOrderRecord = async ({
  customerName,
  phone,
  items,
  paymentId,
  gatewayOrderId,
  paymentStatus = "paid",
}) => {
  const normalizedItems = mapOrderItems(items);
  const order = {
    id: await getNextOrderId(),
    customerName: customerName.trim(),
    phone,
    items: normalizedItems,
    total: calculateOrderTotal(normalizedItems),
    status: "pending",
    paymentId,
    paymentStatus,
    gatewayOrderId,
    createdAt: new Date().toISOString(),
  };

  await database.ordersCollection.insertOne(order);
  return order;
};

const serializeOrder = (order) => ({
  ...order,
  mongoId: order._id instanceof ObjectId ? order._id.toString() : undefined,
  _id: undefined,
  time: getRelativeTime(order.createdAt),
});

const client = new MongoClient(mongoUri);

const ensureSeedData = async (db) => {
  const menuCollection = db.collection("menu");
  const settingsCollection = db.collection("settings");
  const menuCount = await menuCollection.countDocuments();
  const siteSettings = await settingsCollection.findOne({ key: "site" });

  if (menuCount === 0) {
    const seedMenu = await readSeedJson(menuSeedFile);
    if (seedMenu.length > 0) {
      await menuCollection.insertMany(seedMenu);
    }
  }

  if (!siteSettings) {
    await settingsCollection.insertOne(defaultSiteSettings);
  }
};

const removeLegacyMockOrders = async (db) => {
  const ordersCollection = db.collection("orders");
  const [totalOrders, legacyOrders] = await Promise.all([
    ordersCollection.countDocuments(),
    ordersCollection
      .find({ id: { $in: legacyMockOrderIds } }, { projection: { _id: 0, id: 1 } })
      .toArray(),
  ]);

  if (
    totalOrders === legacyMockOrderIds.length &&
    legacyOrders.length === legacyMockOrderIds.length
  ) {
    await ordersCollection.deleteMany({ id: { $in: legacyMockOrderIds } });
  }
};

const connectDatabase = async () => {
  await client.connect();
  const db = client.db();
  await ensureSeedData(db);
  await removeLegacyMockOrders(db);
  return {
    db,
    menuCollection: db.collection("menu"),
    ordersCollection: db.collection("orders"),
    settingsCollection: db.collection("settings"),
  };
};

const database = await connectDatabase();
const hasClientBuild = await fs.access(clientIndexFile).then(() => true).catch(() => false);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, database: client.db().databaseName });
});

app.get("/api/menu", async (_req, res, next) => {
  try {
    const menu = await database.menuCollection.find({}, { projection: { _id: 0 } }).toArray();
    res.json(menu);
  } catch (error) {
    next(error);
  }
});

app.post("/api/menu", upload.single("imageFile"), async (req, res, next) => {
  try {
    const payload = req.body ?? {};

    if (!payload.name?.trim() || !validCategories.has(payload.category) || Number(payload.price) <= 0) {
      return res.status(400).json({ message: "Invalid menu item payload." });
    }

    const item = {
      id: `item-${Date.now()}`,
      name: payload.name.trim(),
      description: String(payload.description ?? "").trim(),
      price: Number(payload.price),
      image: req.file ? `/uploads/${req.file.filename}` : String(payload.image || "/placeholder.svg"),
      category: payload.category,
      isVeg: String(payload.isVeg) === "true",
    };

    await database.menuCollection.insertOne(item);
    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
});

app.put("/api/menu/:id", upload.single("imageFile"), async (req, res, next) => {
  try {
    const payload = req.body ?? {};
    if (!payload.name?.trim() || !validCategories.has(payload.category) || Number(payload.price) <= 0) {
      return res.status(400).json({ message: "Invalid menu item payload." });
    }

    const updatedItem = {
      name: payload.name.trim(),
      description: String(payload.description ?? "").trim(),
      price: Number(payload.price),
      image: req.file ? `/uploads/${req.file.filename}` : String(payload.image || "/placeholder.svg"),
      category: payload.category,
      isVeg: String(payload.isVeg) === "true",
    };

    const result = await database.menuCollection.findOneAndUpdate(
      { id: req.params.id },
      { $set: updatedItem },
      { returnDocument: "after", projection: { _id: 0 } },
    );

    if (!result) {
      return res.status(404).json({ message: "Menu item not found." });
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/menu/:id", async (req, res, next) => {
  try {
    const result = await database.menuCollection.deleteOne({ id: req.params.id });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Menu item not found." });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders", async (req, res, next) => {
  try {
    const phone = sanitizePhone(req.query.phone);
    const idQuery = buildOrderIdQuery(req.query.id);
    const query = idQuery ?? (phone ? { phone } : {});
    const orders = await database.ordersCollection
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    res.json(orders.map(serializeOrder));
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const payload = req.body ?? {};
    const phone = sanitizePhone(payload.phone);
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (!payload.customerName?.trim() || phone.length !== 10 || items.length === 0) {
      return res.status(400).json({ message: "Invalid order payload." });
    }

    const order = await createLocalOrderRecord({
      customerName: payload.customerName,
      phone,
      items,
      paymentStatus: "paid",
    });
    res.status(201).json(serializeOrder(order));
  } catch (error) {
    next(error);
  }
});

app.post("/api/payments/create-order", async (req, res, next) => {
  try {
    if (!razorpay) {
      return res.status(503).json({
        message: "Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the server environment.",
      });
    }

    const payload = req.body ?? {};
    const phone = sanitizePhone(payload.phone);
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (!payload.customerName?.trim() || phone.length !== 10 || items.length === 0) {
      return res.status(400).json({ message: "Invalid payment payload." });
    }

    const normalizedItems = mapOrderItems(items);
    const total = calculateOrderTotal(normalizedItems);
    const paymentOrder = await razorpay.orders.create({
      amount: Math.round(total * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: {
        customerName: payload.customerName.trim(),
        phone,
      },
    });

    res.status(201).json({
      keyId: razorpayKeyId,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
      razorpayOrderId: paymentOrder.id,
      customerName: payload.customerName.trim(),
      customerPhone: phone,
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/payments/verify", async (req, res, next) => {
  try {
    if (!razorpayKeySecret) {
      return res.status(503).json({
        message: "Razorpay is not configured. Add RAZORPAY_KEY_SECRET to the server environment.",
      });
    }

    const payload = req.body ?? {};
    const phone = sanitizePhone(payload.phone);
    const items = Array.isArray(payload.items) ? payload.items : [];
    const razorpayOrderId = String(payload.razorpayOrderId ?? "").trim();
    const razorpayPaymentId = String(payload.razorpayPaymentId ?? "").trim();
    const razorpaySignature = String(payload.razorpaySignature ?? "").trim();

    if (
      !payload.customerName?.trim() ||
      phone.length !== 10 ||
      items.length === 0 ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return res.status(400).json({ message: "Invalid payment verification payload." });
    }

    const expectedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      return res.status(400).json({ message: "Payment verification failed." });
    }

    const existingOrder = await database.ordersCollection.findOne(
      { paymentId: razorpayPaymentId },
      { projection: { _id: 0 } },
    );

    if (existingOrder) {
      return res.json(serializeOrder(existingOrder));
    }

    const order = await createLocalOrderRecord({
      customerName: payload.customerName,
      phone,
      items,
      paymentId: razorpayPaymentId,
      gatewayOrderId: razorpayOrderId,
      paymentStatus: "paid",
    });

    res.status(201).json(serializeOrder(order));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/orders/:id/status", async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!validStatuses.has(status)) {
      return res.status(400).json({ message: "Invalid order status." });
    }

    const result = await database.ordersCollection.findOneAndUpdate(
      buildOrderIdQuery(req.params.id) ?? { id: req.params.id },
      { $set: { status } },
      { returnDocument: "after" },
    );

    if (!result) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.json(serializeOrder(result));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/orders/:id", async (req, res, next) => {
  try {
    const rawId = String(req.params.id ?? "").trim();
    const deleteQuery = ObjectId.isValid(rawId)
      ? { _id: new ObjectId(rawId) }
      : buildOrderIdQuery(rawId) ?? { id: rawId };
    const result = await database.ordersCollection.deleteOne(deleteQuery);

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get("/api/dashboard/stats", async (_req, res, next) => {
  try {
    const [total, pending, preparing, ready, revenueResult] = await Promise.all([
      database.ordersCollection.countDocuments(),
      database.ordersCollection.countDocuments({ status: "pending" }),
      database.ordersCollection.countDocuments({ status: "preparing" }),
      database.ordersCollection.countDocuments({ status: "ready" }),
      database.ordersCollection.aggregate([
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]).toArray(),
    ]);

    res.json({
      total,
      pending,
      preparing,
      ready,
      revenue: revenueResult[0]?.total ?? 0,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/settings/site", async (_req, res, next) => {
  try {
    const settings = await database.settingsCollection.findOne(
      { key: "site" },
      { projection: { _id: 0, key: 0 } },
    );
    res.json(settings ?? { ...defaultSiteSettings, key: undefined });
  } catch (error) {
    next(error);
  }
});

app.put("/api/settings/site", async (req, res, next) => {
  try {
    const payload = req.body ?? {};
    const settings = {
      brandName: String(payload.brandName ?? "").trim(),
      heroBadge: String(payload.heroBadge ?? "").trim(),
      heroTitleLineOne: String(payload.heroTitleLineOne ?? "").trim(),
      heroTitleHighlight: String(payload.heroTitleHighlight ?? "").trim(),
      heroDescription: String(payload.heroDescription ?? "").trim(),
      footerDescription: String(payload.footerDescription ?? "").trim(),
      contactAddress: String(payload.contactAddress ?? "").trim(),
      contactPhone: String(payload.contactPhone ?? "").trim(),
      contactEmail: String(payload.contactEmail ?? "").trim(),
      hoursWeekday: String(payload.hoursWeekday ?? "").trim(),
      hoursWeekend: String(payload.hoursWeekend ?? "").trim(),
      copyrightText: String(payload.copyrightText ?? "").trim(),
    };

    if (!settings.brandName || !settings.heroTitleLineOne || !settings.heroTitleHighlight) {
      return res.status(400).json({ message: "Brand name and hero title fields are required." });
    }

    await database.settingsCollection.updateOne(
      { key: "site" },
      { $set: { key: "site", ...settings } },
      { upsert: true },
    );

    res.json(settings);
  } catch (error) {
    next(error);
  }
});

if (hasClientBuild) {
  app.use(express.static(clientDistDir));

  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
    res.sendFile(clientIndexFile);
  });
}

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`);
  console.log(`MongoDB connected: ${mongoUri}`);
});
