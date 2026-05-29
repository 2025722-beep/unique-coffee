const express   = require('express');
const path      = require('path');
const mysql     = require('mysql2/promise');
const nodemailer = require('nodemailer');

const app  = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json()); // Parse JSON request bodies for POST /api/orders

// ============================================================
// DATABASE CONNECTION POOL
// ============================================================
const pool = mysql.createPool({
  host:            process.env.DB_HOST     || 'localhost',
  user:            process.env.DB_USER     || 'root',
  password:        process.env.DB_PASSWORD || 'R00t2026!',
  database:        process.env.DB_NAME     || 'UniqueCoffee',
  port:            process.env.DB_PORT     || 3306,
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0
});

// ============================================================
// EMAIL — Ethereal (test SMTP, no real sending needed)
// A preview URL is printed to the console after each order.
// ============================================================
let mailer = null;

async function getMailer() {
  if (mailer) return mailer;
  const account = await nodemailer.createTestAccount();
  mailer = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: { user: account.user, pass: account.pass }
  });
  console.log(`📧 Ethereal account ready: ${account.user}`);
  return mailer;
}

async function sendOrderEmail(customer, items, total, orderId) {
  try {
    const transport = await getMailer();

    const itemRows = items.map(i => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #2a2a2a;">${i.name}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #2a2a2a;text-align:center;">${i.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #2a2a2a;text-align:right;color:#d4a373;">
          €${(i.price * i.quantity).toFixed(2)}
        </td>
      </tr>`).join('');

    const vat      = (parseFloat(total) / 1.23 * 0.23).toFixed(2);
    const subtotal = (parseFloat(total) - parseFloat(vat)).toFixed(2);

    const html = `
    <!DOCTYPE html>
    <html>
    <body style="margin:0;padding:0;background:#131313;font-family:'Helvetica Neue',Arial,sans-serif;color:#e4e2e1;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding:40px 20px;">
          <table width="580" cellpadding="0" cellspacing="0" style="background:#1f2020;border-radius:12px;overflow:hidden;">

            <!-- Header -->
            <tr>
              <td style="background:#d4a373;padding:28px 40px;">
                <h1 style="margin:0;font-size:22px;color:#000;letter-spacing:0.1em;">UNIQUE COFFEE</h1>
              </td>
            </tr>

            <!-- Body -->
            <tr><td style="padding:36px 40px;">
              <h2 style="margin:0 0 8px;font-size:26px;">Order Confirmed! ✓</h2>
              <p style="color:#d4c4b7;margin:0 0 24px;">Hi ${customer.name}, thank you for your purchase.</p>

              <p style="font-size:13px;color:#9c8e82;letter-spacing:0.08em;text-transform:uppercase;margin:0 0 12px;">
                Order <strong style="color:#d4a373;">#${orderId}</strong>
              </p>

              <!-- Items table -->
              <table width="100%" cellpadding="0" cellspacing="0"
                     style="border-collapse:collapse;background:#2a2a2a;border-radius:8px;overflow:hidden;margin-bottom:24px;">
                <thead>
                  <tr style="background:#353535;">
                    <th style="padding:12px;text-align:left;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#9c8e82;">Product</th>
                    <th style="padding:12px;text-align:center;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#9c8e82;">Qty</th>
                    <th style="padding:12px;text-align:right;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#9c8e82;">Price</th>
                  </tr>
                </thead>
                <tbody>${itemRows}</tbody>
              </table>

              <!-- Totals -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td style="padding:6px 0;color:#9c8e82;font-size:14px;">Subtotal</td>
                  <td style="padding:6px 0;text-align:right;font-size:14px;">€${subtotal}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:#9c8e82;font-size:14px;">VAT (23%)</td>
                  <td style="padding:6px 0;text-align:right;font-size:14px;">€${vat}</td>
                </tr>
                <tr style="border-top:1px solid #353535;">
                  <td style="padding:14px 0 0;font-size:16px;font-weight:700;">Total</td>
                  <td style="padding:14px 0 0;text-align:right;font-size:18px;font-weight:700;color:#d4a373;">€${parseFloat(total).toFixed(2)}</td>
                </tr>
              </table>

              <!-- Shipping -->
              <div style="background:#2a2a2a;border-radius:8px;padding:20px 24px;margin-bottom:32px;">
                <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#9c8e82;">
                  Shipping To
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;">${customer.address}</p>
              </div>

              <p style="color:#9c8e82;font-size:13px;margin:0;">
                Questions? Email us at
                <a href="mailto:hello@uniquecoffee.ie" style="color:#d4a373;">hello@uniquecoffee.ie</a>
              </p>
            </td></tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 40px;border-top:1px solid #353535;text-align:center;">
                <p style="margin:0;font-size:11px;color:#50453b;letter-spacing:0.1em;text-transform:uppercase;">
                  © 2025 Unique Coffee · 14 Grafton Street, Dublin 2
                </p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>`;

    const info = await transport.sendMail({
      from:    '"Unique Coffee" <noreply@uniquecoffee.ie>',
      to:      customer.email,
      subject: `Order Confirmed #${orderId} — Unique Coffee`,
      html
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`📧 Email preview → ${previewUrl}`);
    return previewUrl;
  } catch (err) {
    console.error('Email error:', err.message);
    return null;
  }
}

// ============================================================
// GET /api/products
// ============================================================
app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id, p.name, p.category,
        p.base_price, mr.multiplier,
        ROUND(p.base_price * mr.multiplier, 2) AS price,
        p.image_url, p.description
      FROM products p
      JOIN market_rates mr ON p.category = mr.category
      ORDER BY p.id ASC
    `);
    const products = rows.map(row => ({
      ...row,
      price:      parseFloat(row.price),
      base_price: parseFloat(row.base_price),
      multiplier: parseFloat(row.multiplier)
    }));
    res.json(products);
  } catch (err) {
    console.error('DB error /api/products:', err.message);
    res.status(500).json({ error: 'Failed to load products from database.' });
  }
});

// ============================================================
// GET /api/market-rates
// ============================================================
app.get('/api/market-rates', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT category, multiplier, updated_at FROM market_rates ORDER BY category'
    );
    res.json(rows);
  } catch (err) {
    console.error('DB error /api/market-rates:', err.message);
    res.status(500).json({ error: 'Failed to load market rates.' });
  }
});

// ============================================================
// POST /api/orders
// Saves order + items in a DB transaction, then sends email.
// Body: { customer: {name,email,phone,address}, items: [], paymentMethod, total }
// ============================================================
app.post('/api/orders', async (req, res) => {
  const { customer, items, paymentMethod, total } = req.body;

  if (!customer || !items?.length || !paymentMethod || !total) {
    return res.status(400).json({ error: 'Missing required order data.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Insert the order header
    const [orderResult] = await conn.query(
      `INSERT INTO orders (customer_name, email, phone, address, payment_method, total_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [customer.name, customer.email, customer.phone, customer.address, paymentMethod, total]
    );
    const orderId = orderResult.insertId;

    // 2. Insert each order line
    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, name, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.id, item.name, item.quantity, item.price]
      );
    }

    await conn.commit();
    console.log(`✅ Order #${orderId} saved — ${customer.name} — €${total}`);

    // 3. Send confirmation email and capture preview URL
    const emailPreviewUrl = await sendOrderEmail(customer, items, total, orderId);

    res.json({ success: true, orderId, emailPreviewUrl });
  } catch (err) {
    await conn.rollback();
    console.error('Order transaction failed:', err.message);
    res.status(500).json({ error: 'Failed to place order. Please try again.' });
  } finally {
    conn.release();
  }
});

// ============================================================
// POST /api/newsletter
// Saves email to newsletter_subscribers table
// ============================================================
app.post('/api/newsletter', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO newsletter_subscribers (email) VALUES (?) ON DUPLICATE KEY UPDATE subscribed_at = CURRENT_TIMESTAMP',
      [email]
    );
    console.log(`✅ Newsletter subscription: ${email}`);
    res.json({ success: true, message: 'Subscribed successfully.' });
  } catch (err) {
    console.error('Newsletter subscription failed:', err.message);
    res.status(500).json({ error: 'Failed to subscribe. Please try again later.' });
  }
});

// ============================================================
// STARTUP
// ============================================================
async function startServer() {
  try {
    const conn = await pool.getConnection();
    console.log(`✅ Connected to MySQL database "${pool.pool.config.connectionConfig.database}"`);
    conn.release();

    app.listen(PORT, () => {
      console.log(`🚀 RetroRevive Coffee running at: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Could not connect to MySQL:', err.message);
    process.exit(1);
  }
}

startServer();
