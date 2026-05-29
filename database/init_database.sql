-- ============================================================
-- Unique Coffee — Full Database Setup Script
-- ============================================================
-- Run this script in MySQL Workbench or the MySQL CLI to
-- set up the complete database schema and seed data.
-- Command: mysql -u root -p < init_database.sql
-- ============================================================

-- Create and select the database
CREATE DATABASE IF NOT EXISTS uniquecoffee
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE uniquecoffee;

-- ============================================================
-- TABLE: market_rates
-- Stores a dynamic price multiplier per product category.
-- ============================================================
CREATE TABLE IF NOT EXISTS market_rates (
  id            INT           UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category      VARCHAR(50)   NOT NULL UNIQUE,
  multiplier    DECIMAL(5, 4) NOT NULL DEFAULT 1.0000  COMMENT 'e.g. 1.15 = +15% above base price',
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                              ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- TABLE: products
-- Stores all product data with a base_price.
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id            INT           UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  category      VARCHAR(50)   NOT NULL,
  base_price    DECIMAL(10,2) NOT NULL              COMMENT 'Original price before market adjustment',
  image_url     VARCHAR(500)  NOT NULL,
  description   TEXT          NOT NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_product_category
    FOREIGN KEY (category) REFERENCES market_rates(category)
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE: orders
-- Stores customer order details.
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_name  VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(30)  NOT NULL,
  address        TEXT         NOT NULL,
  payment_method ENUM('card','apple_pay','google_pay') NOT NULL,
  total_amount   DECIMAL(10,2) NOT NULL,
  status         ENUM('pending','confirmed') NOT NULL DEFAULT 'confirmed',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- TABLE: order_items
-- Stores items for each order.
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  product_id  INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  quantity    INT          NOT NULL,
  unit_price  DECIMAL(10,2) NOT NULL,
  
  CONSTRAINT fk_order 
    FOREIGN KEY (order_id) REFERENCES orders(id) 
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE: newsletter_subscribers
-- Stores email addresses for the newsletter.
-- ============================================================
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(150) NOT NULL UNIQUE,
  subscribed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA: market_rates
-- ============================================================
INSERT INTO market_rates (category, multiplier) VALUES
  ('Machines',    1.0000),
  ('Grinders',    1.0000),
  ('Accessories', 1.0000),
  ('Beans',       1.0000)
ON DUPLICATE KEY UPDATE multiplier = VALUES(multiplier);

-- ============================================================
-- SEED DATA: products
-- ============================================================
INSERT INTO products (name, category, base_price, image_url, description, created_at) VALUES
  ('The Aurum Pro', 'Machines', 3200.00, 'images/pproduct_charcoal.png', 'Dual boiler precision architecture with PID temperature control and volumetric dosing for unparalleled consistency.', '2026-05-20 22:20:57'),
  ('Vortex Grinder', 'Grinders', 850.00, 'images/product_grinder.png', 'Sleek matte black professional burr grinder with 60-step micro-adjustment and 58mm flat burrs.', '2026-05-20 22:20:57'),
  ('Midnight Reserve', 'Beans', 28.00, 'images/artisanal_bag.png', 'Artisanal specialty coffee beans. Dark roast single-origin blend with notes of dark chocolate and hazelnut.', '2026-05-20 22:20:57'),
  ('Obsidian Lever Machine', 'Machines', 1800.00, 'images/espressomachine.png', 'Manual lever espresso machine with 58mm portafilter and pre-infusion chamber for a tactile brewing experience.', '2026-05-20 22:20:57'),
  ('Precision Tamper Set', 'Accessories', 95.00, 'images/hand_tamper.png', 'Calibrated spring-loaded tamper with a stainless steel base and ergonomic rosewood handle.', '2026-05-20 22:20:57'),
  ('Conical Hand Grinder', 'Grinders', 220.00, 'images/manualgrinder.png', 'Portable titanium-coated conical burr grinder with 40 grind settings. Perfect for travel and pour-over.', '2026-05-20 22:20:57'),
  ('Sunrise Reserve', 'Beans', 28.00, 'images/sunrise_reserve.png', 'Artisanal specialty coffee beans. Dark roast single-origin blend with notes of honey and citrics.', '2026-05-20 22:44:07'),
  ('High Precision Tamper', 'Accessories', 100.00, 'images/happy_tamper.png', 'Happy Tamper Black  The Happy tamper is the perfect tamper; adjustable pressure, automatic leveling and much more ergonomic than a normal tamper.', '2026-05-20 22:46:54')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- ============================================================
-- END OF SCRIPT
-- ============================================================
